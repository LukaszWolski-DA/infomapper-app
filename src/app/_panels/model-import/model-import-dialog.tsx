"use client";

// «Import a model onto {canvas}» (slice 62, AC-1 to AC-6; prototype 19.1's `LDM`): two steps, File and Review, as the
// source import's wizard. File: the template, the instructions for an AI agent (Copy, and as a file) and the JSON Schema,
// made by the server for this workspace (L5); a filled file dropped, chosen or pasted, read and planned in the browser
// (the reader loads on demand, D-T5), its errors listed all at once and its warnings (L3). Review: the counts, the names
// `_IMP` changed, the key copies, the keys that became copies, the warnings, each concept's entities and attributes, the
// relationships. «Import onto {canvas}» sends the text gzipped to `/w/{ws}/model-import`, where the server reads and plans
// again and writes one undo step. **Every answer while the dialog is open is drawn in it** (D-T14, prototype 19.1's
// lesson: a toast lies under the modal): Copy's, a download's failure, a refusal. Only success closes it, then the toast
// with Undo on the page and the view on what was imported (AC-6).

import { useRouter } from "next/navigation";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ActionResult } from "@/app/_lib/run-command";
import { CanvasUiCtx } from "@/canvas/context";
import type { ModelImportOutcome } from "@/domain/commands/model-import";
import { LDM_FORMAT, LDM_MAX_TEXT } from "@/domain/ldm/format";
import type { LdmPlan } from "@/domain/ldm/plan";
import { importModelToast, ldmWorkspaceOf, plural } from "@/domain/ldm/words";
import type { WorkspaceModel } from "@/domain/types";
import { buttonVariants } from "@/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { textareaVariants } from "@/ui/components/input";
import { useToast } from "@/ui/components/toast";
import { HelpTerm } from "@/ui/help-term";
import { helpState, subscribeHelp } from "@/ui/help-store";
import { gzipJson, MAX_UPLOAD_BYTES, UPLOAD_TYPE } from "@/ui/import-upload";
import { cn } from "@/ui/lib/utils";
import { reportSave } from "@/ui/save-state";
import { Drop } from "../import/source-step";

type Step = 1 | 2;
type FileKind = "template" | "instructions" | "schema";

export const MODEL_IMPORT_TEXTS = {
  copied: "Instructions copied. Paste them to your AI agent (Claude, ChatGPT…) with a description of the business, or upload them as a document. Then paste its answer here with «Paste the text instead».",
  copyRefused: "The browser did not allow copying here. Select the text below (Ctrl+A in the box, then Ctrl+C), or download the instructions as a file.",
  fileFailed: "The file could not be made. Try again.",
  tooLarge: "The file is too large for one import (at most 10 MB of text).",
  failed: "Something went wrong. Nothing was imported.",
  footNone: "Choose a filled file, or paste its text.",
  footErrors: "Fix the file to continue.",
  footReview: "Nothing is written until you import. The import is one undo step.",
} as const;

/** The browser's day, `yyyy-mm-dd`, for the template's first lines. */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const filesUrl = (ws: string, file: FileKind) => `/w/${ws}/model-import?file=${file}&day=${today()}`;
const nameOf = (r: Response, fallback: string) => /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? fallback;

const sectionClass = "mb-5";
const headClass = "mb-2 text-[13px] font-semibold";
const hintClass = "mt-1.5 text-xs text-im-ink-3";
const linkClass = "text-im-logical underline";
const calloutClass = "mb-3 rounded-lg px-3 py-2.5";
const codeClass = cn(textareaVariants(), "overflow-auto whitespace-pre px-2 font-mono text-xs leading-normal");

export function ModelImportDialog({
  workspaceId,
  canvasId,
  canvasName,
  model,
  onClose,
}: {
  workspaceId: string;
  canvasId: string;
  canvasName: string;
  model: WorkspaceModel;
  onClose: () => void;
}) {
  const ui = useContext(CanvasUiCtx);
  const toast = useToast();
  const router = useRouter();
  const workspace = useMemo(() => ldmWorkspaceOf(model, workspaceId), [model, workspaceId]);
  const [step, setStep] = useState<Step>(1);
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [plan, setPlan] = useState<LdmPlan | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [copy, setCopy] = useState<"copied" | "refused" | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const pasteRef = useRef<HTMLTextAreaElement>(null);
  const manualRef = useRef<HTMLTextAreaElement>(null);

  // the help page lies over the app: a modal dialog would keep it from being clicked, so it closes when the help opens
  useEffect(() => subscribeHelp(() => helpState().topic !== null && onClose()), [onClose]);

  // the instructions are fetched when the dialog opens, so Copy writes the clipboard in the click itself (§9)
  const [instructions, setInstructions] = useState<string | null>(null);
  useEffect(() => {
    let gone = false;
    fetch(filesUrl(workspaceId, "instructions"))
      .then((r) => (r.ok ? r.text() : null))
      .then((t) => {
        if (gone) return;
        setInstructions(t);
        if (t === null) setFileError(MODEL_IMPORT_TEXTS.fileFailed);
      })
      .catch(() => !gone && setFileError(MODEL_IMPORT_TEXTS.fileFailed));
    return () => {
      gone = true;
    };
  }, [workspaceId]);
  useEffect(() => {
    if (copy === "refused") manualRef.current?.select();
  }, [copy]);

  const ok = !!plan && !plan.errors.length;

  async function readText(t: string, name: string) {
    setRefusal(null);
    setReadError(null);
    if (t.length > LDM_MAX_TEXT) {
      setPlan(null);
      setReadError(MODEL_IMPORT_TEXTS.tooLarge);
      return;
    }
    setText(t);
    setFileName(name);
    setReading(true);
    try {
      const { planFile } = await import("./plan-file");
      setPlan(planFile(t, workspace));
    } catch {
      setPlan(null);
      setReadError(MODEL_IMPORT_TEXTS.failed);
    } finally {
      setReading(false);
    }
  }
  const clear = () => {
    setText("");
    setFileName("");
    setPlan(null);
    setReadError(null);
    setPasting(false);
  };

  function copyInstructions() {
    const done = () => setCopy("copied");
    const legacy = () => {
      if (!instructions) return false;
      try {
        const ta = document.createElement("textarea");
        ta.value = instructions;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        // inside the dialog: the modal keeps the focus in it
        (document.querySelector('[data-testid="dialog-model-import"]') ?? document.body).appendChild(ta);
        ta.select();
        const copied = document.execCommand("copy");
        ta.remove();
        return copied;
      } catch {
        return false;
      }
    };
    if (!instructions) return setCopy("refused");
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      void navigator.clipboard.writeText(instructions).then(done, () => (legacy() ? done() : setCopy("refused")));
    } catch {
      if (legacy()) done();
      else setCopy("refused");
    }
  }

  async function download(file: FileKind) {
    setFileError(null);
    try {
      const r = await fetch(filesUrl(workspaceId, file));
      if (!r.ok) throw new Error(String(r.status));
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = nameOf(r, `ldm.${file === "template" ? "yaml" : file === "instructions" ? "md" : "schema.json"}`);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch {
      setFileError(MODEL_IMPORT_TEXTS.fileFailed);
    }
  }

  async function importNow() {
    if (!ok || sending) return;
    setSending(true);
    setRefusal(null);
    let result: ActionResult<ModelImportOutcome>;
    try {
      const body = await gzipJson({ canvasId, fileName: fileName || "pasted text", text });
      if (body.byteLength > MAX_UPLOAD_BYTES) result = { ok: false, code: "invalid", message: MODEL_IMPORT_TEXTS.tooLarge };
      else
        result = await reportSave(
          fetch(`/w/${workspaceId}/model-import`, { method: "POST", headers: { "content-type": UPLOAD_TYPE }, body: body as BodyInit }).then((r) => r.json() as Promise<ActionResult<ModelImportOutcome>>),
          "change",
        );
    } catch {
      result = { ok: false, code: "unexpected", message: MODEL_IMPORT_TEXTS.failed };
    }
    setSending(false);
    // a refusal stays in the dialog, on the review (D-T14)
    if (!result.ok) return setRefusal(result.message);
    const outcome = result.value;
    const undo = ui.undo();
    onClose();
    toast(importModelToast(outcome), "info", undo ? { label: "Undo", run: undo.undo } : undefined);
    router.refresh();
    if (outcome.bounds) ui.showRect(outcome.bounds);
  }

  const foot = step === 2 ? MODEL_IMPORT_TEXTS.footReview : !plan ? MODEL_IMPORT_TEXTS.footNone : plan.errors.length ? MODEL_IMPORT_TEXTS.footErrors : `Read ${plural(plan.counts.concepts, "concept")}, ${plural(plan.counts.entities, "entity", "entities")} and ${plural(plan.counts.relationships, "relationship")} from ${fileName}.`;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="grid h-[min(760px,calc(100vh-32px))] w-[min(920px,calc(100vw-32px))] max-w-none grid-rows-[auto_1fr_auto] gap-0 border-im-line bg-im-surface p-0 text-[13px] text-im-ink sm:max-w-none"
        data-testid="dialog-model-import"
      >
        <div className="flex flex-wrap items-center gap-3 border-b border-im-line px-[18px] pb-3 pt-3.5 pr-12">
          {/* AC-7: the guide's "?" by the title (registered as "Import a model onto " and the canvas's name) */}
          <DialogTitle className="flex min-w-[200px] flex-1 items-center gap-1 text-[15px] font-semibold" data-testid="text-model-import-title">
            {`Import a model onto ${canvasName}`}
            <HelpTerm term="modelImport" label={`Import a model onto ${canvasName}`} />
          </DialogTitle>
          <DialogDescription className="sr-only">Two steps: the file, then the review. Nothing is written until you import.</DialogDescription>
          <ol className="flex gap-1">
            {(
              [
                [1, "File"],
                [2, "Review"],
              ] as const
            ).map(([n, label]) => {
              const current = step === n;
              return (
                <li key={n}>
                  <button
                    type="button"
                    aria-current={current ? "step" : undefined}
                    disabled={n === 2 && !ok}
                    onClick={() => setStep(n)}
                    className={cn(buttonVariants({ variant: "quiet", size: "sm" }), "inline-flex items-center gap-[7px] rounded-full pl-1.5 pr-2.5 text-body disabled:opacity-55", current ? "bg-im-logical-soft text-im-logical" : step > n ? "text-im-ink-2" : "text-im-ink-3")}
                    data-testid={`model-import-step-${n}`}
                  >
                    <span className={`inline-grid size-[18px] place-items-center rounded-full border text-[12px] ${step > n ? "border-im-ink-2 bg-im-ink-2 text-im-surface" : "border-current"}`}>{n}</span>
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="min-h-0 overflow-auto px-5 pb-6 pt-[18px]" data-testid="model-import-body">
          {step === 1 ? (
            <>
              <section className={sectionClass}>
                <h3 className={headClass}>1. Get the template</h3>
                <p className="mb-2.5 text-im-ink-2">Fill it in yourself, or give the instructions to an AI agent with a description of the business and import what it writes.</p>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2">
                  <button type="button" className={cn(buttonVariants(), "flex h-auto flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left")} onClick={() => void download("template")} data-testid="button-ldm-template">
                    <b>Download the template</b>
                    <small className="text-[12px] font-normal text-im-ink-3">a YAML file with a comment on every field and one example</small>
                  </button>
                  {/* enabled once the instructions are here, so the click writes the clipboard in its own gesture (§9) */}
                  <button
                    type="button"
                    className={cn(buttonVariants(), "flex h-auto flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left")}
                    disabled={instructions === null}
                    onClick={copyInstructions}
                    data-testid="button-ldm-copy"
                  >
                    <b>Copy the instructions for AI</b>
                    <small className="text-[12px] font-normal text-im-ink-3">{instructions === null ? "Preparing…" : "the rules, this workspace’s values, a check list and an example"}</small>
                  </button>
                </div>
                {copy === "copied" && (
                  <p className={cn(calloutClass, "mt-2.5 bg-im-map-soft")} role="status" data-testid="text-ldm-copy">
                    <b>Instructions copied.</b> {MODEL_IMPORT_TEXTS.copied.slice("Instructions copied. ".length)}
                  </p>
                )}
                {copy === "refused" && (
                  <div className={cn(calloutClass, "mt-2.5 bg-im-warn-soft")} role="status" data-testid="text-ldm-copy">
                    <b>The browser did not allow copying here.</b> {MODEL_IMPORT_TEXTS.copyRefused.slice("The browser did not allow copying here. ".length)}
                    <textarea ref={manualRef} readOnly rows={8} value={instructions ?? ""} aria-label="The instructions for AI" className={cn(codeClass, "mt-2")} data-testid="text-ldm-copy-manual" />
                  </div>
                )}
                {fileError && (
                  <p className={cn(calloutClass, "mt-2.5 bg-im-warn-soft")} role="alert" data-testid="text-ldm-file-error">
                    {fileError}
                  </p>
                )}
                <p className={hintClass}>
                  Made for this workspace: its stereotypes, types, documentation language, naming conventions and Data Vault 2.0 mode. Also:{" "}
                  <button type="button" className={linkClass} onClick={() => void download("instructions")} data-testid="button-ldm-instructions-file">
                    the instructions as a file
                  </button>{" "}
                  ·{" "}
                  <button type="button" className={linkClass} onClick={() => void download("schema")} data-testid="button-ldm-schema">
                    the JSON Schema
                  </button>
                </p>
              </section>

              <section className={sectionClass}>
                <h3 className={headClass}>2. Load the filled file</h3>
                {readError ? (
                  <p className={cn(calloutClass, "bg-im-warn-soft")} role="alert" data-testid="ldm-errors">
                    {readError}
                  </p>
                ) : plan && plan.errors.length ? (
                  <div className={cn(calloutClass, "bg-im-warn-soft")} data-testid="ldm-errors">
                    <b className="text-im-warn" role="alert">
                      The file can’t be imported.
                    </b>
                    <ul className="mt-1 list-disc pl-5">
                      {plan.errors.map((e, i) => (
                        <li key={i} data-testid="ldm-error">
                          {e.line ? `Line ${e.line}: ` : ""}
                          {e.message}
                        </li>
                      ))}
                    </ul>
                    {plan.warnings.length > 0 && (
                      <>
                        <p className="mt-2 text-xs text-im-ink-3">And {plural(plan.warnings.length, "warning")}, which do not stop the import:</p>
                        <Warnings plan={plan} />
                      </>
                    )}
                    <button type="button" className={cn(linkClass, "mt-1.5")} onClick={clear} data-testid="button-ldm-clear">
                      Choose another
                    </button>
                  </div>
                ) : plan ? (
                  <div className="flex flex-wrap items-center gap-2.5 rounded-lg bg-im-map-soft px-3 py-2.5" data-testid="ldm-loaded">
                    <span className="min-w-0 flex-1">
                      <b className="mr-2">{fileName}</b>
                      {plural(plan.counts.concepts, "concept")}, {plural(plan.counts.entities, "entity", "entities")}, {plural(plan.counts.attributes, "attribute")}, {plural(plan.counts.relationships, "relationship")}
                      {plan.warnings.length ? `, ${plural(plan.warnings.length, "warning")}` : ""}
                      {plan.counts.keyCopies ? `, ${plural(plan.counts.keyCopies, "key copy", "key copies")}` : ""}
                    </span>
                    <button type="button" className={buttonVariants({ size: "sm" })} onClick={clear} data-testid="button-ldm-clear">
                      Choose another
                    </button>
                  </div>
                ) : pasting ? (
                  <div className="overflow-hidden rounded-md border border-im-line">
                    <div className="flex items-center gap-2 border-b border-im-line bg-im-panel px-2.5 py-1.5 text-xs">
                      <span className="flex-1 text-im-ink-3">Paste the YAML or JSON</span>
                      <button type="button" className={buttonVariants({ size: "sm" })} disabled={reading} onClick={() => pasteRef.current?.value.trim() && void readText(pasteRef.current.value, "pasted text")} data-testid="button-ldm-read">
                        Read it
                      </button>
                    </div>
                    <div className="p-1.5">
                      <textarea ref={pasteRef} rows={10} wrap="off" spellCheck={false} placeholder={`infomapper: ${LDM_FORMAT}`} aria-label="The model as YAML or JSON" className={codeClass} data-testid="input-ldm-paste" autoFocus />
                    </div>
                  </div>
                ) : (
                  <>
                    <Drop accept=".yaml,.yml,.json,text/yaml,application/json" testId="ldm-file" onFile={(f) => void f.text().then((t) => readText(t, f.name))}>
                      <span>
                        Drop the filled file here, or <u>choose one</u>
                      </span>
                      <span className="text-[12px] text-im-ink-3">.yaml, .yml or .json in InfoMapper’s format {LDM_FORMAT}</span>
                    </Drop>
                    <p className={hintClass}>
                      <button type="button" className={linkClass} onClick={() => setPasting(true)} data-testid="button-ldm-paste">
                        Paste the text instead
                      </button>
                    </p>
                  </>
                )}
                {reading && (
                  <p className={hintClass} role="status">
                    Reading…
                  </p>
                )}
              </section>

              <details className="rounded-md border border-im-line px-3 py-2" data-testid="ldm-format">
                <summary className="cursor-pointer font-medium">What the file holds ({LDM_FORMAT})</summary>
                <table className="mt-2 w-full min-w-[520px] text-left text-xs">
                  <thead className="text-im-ink-3">
                    <tr>
                      <th className="py-1 pr-3">Part</th>
                      <th className="py-1 pr-3">Fields</th>
                      <th className="py-1">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-1 pr-3 font-mono">concepts</td>
                      <td className="py-1 pr-3 font-mono">name, definition</td>
                      <td className="py-1">At least one. Every entity belongs to one.</td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-3 font-mono">entities</td>
                      <td className="py-1 pr-3 font-mono">name, alias, concept, stereotype, definition, attributes</td>
                      <td className="py-1">The concept by its name in the file; the stereotype by its code.</td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-3 font-mono">attributes</td>
                      <td className="py-1 pr-3 font-mono">name, alias, type, length, precision, scale, primary_key, business_key, personal_data, nullable, definition</td>
                      <td className="py-1">Type one of string, integer, decimal, boolean, date, datetime, json, custom.</td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-3 font-mono">relationships</td>
                      <td className="py-1 pr-3 font-mono">from, to, label, from_cardinality, to_cardinality, from_role, to_role</td>
                      <td className="py-1">Ends by entity name; cardinality 1, 0..1, 0..n, 1..n.</td>
                    </tr>
                  </tbody>
                </table>
                <p className={hintClass}>
                  Not in this version: source tables, mappings, requirements, InfoCube’s facts and dimensions. Everything is created new; a name already in the workspace gets _IMP. Foreign key copies are added by the import. A whole model’s export (model/v1) imports too.
                </p>
              </details>
            </>
          ) : plan ? (
            <Review plan={plan} canvasName={canvasName} refusal={refusal} stereotypeName={(code) => workspace.stereotypes.find((x) => x.code === code)?.name ?? code} />
          ) : null}
        </div>

        <div className="flex items-center gap-2 border-t border-im-line bg-im-panel px-[18px] py-3">
          <span className="min-w-0 flex-1 text-xs text-im-ink-3" data-testid="ldm-note">
            {foot}
          </span>
          {step === 2 ? (
            <button type="button" className={buttonVariants()} onClick={() => setStep(1)} data-testid="button-ldm-back">
              Back
            </button>
          ) : (
            <button type="button" className={buttonVariants()} onClick={onClose} data-testid="button-ldm-cancel">
              Cancel
            </button>
          )}
          {step === 1 ? (
            <button type="button" className={buttonVariants({ variant: "primary" })} disabled={!ok} onClick={() => setStep(2)} data-testid="button-ldm-next">
              Next
            </button>
          ) : (
            <button type="button" className={buttonVariants({ variant: "primary" })} disabled={!ok || sending} onClick={() => void importNow()} data-testid="button-ldm-import">
              {sending ? "Importing…" : `Import onto ${canvasName}`}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Warnings({ plan }: { plan: LdmPlan }) {
  return (
    <ul className="mt-1 list-disc pl-5">
      {plan.warnings.map((w, i) => (
        <li key={i} data-testid="ldm-warning">
          {w.line ? `Line ${w.line}: ` : ""}
          {w.message}
        </li>
      ))}
    </ul>
  );
}

const cardinality = (min: 0 | 1, max: "1" | "n") => (max === "1" ? (min === 1 ? "1" : "0..1") : `${min}..n`);
/** D-T12: each concept a fold, open while the file has at most 50 entities; a shut fold draws no rows. */
const OPEN_UP_TO = 50;

/** `stereotypeName`: the workspace's name for a code (Łukasz, step 3: the review shows Object, Link, never the code). */
function Review({ plan, canvasName, refusal, stereotypeName }: { plan: LdmPlan; canvasName: string; refusal: string | null; stereotypeName: (code: string) => string }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(plan.entities.length <= OPEN_UP_TO ? plan.concepts.map((c) => c.key) : []));
  const entityName = new Map(plan.entities.map((e) => [e.key, e.name]));
  const attributeName = new Map(plan.entities.flatMap((e) => e.attributes.map((a) => [a.key, `${e.name}.${a.name}`] as const)));
  const added = plan.keyCopies.filter((k) => !k.existing);
  const converted = plan.keyCopies.filter((k) => k.converted);
  const counts: [string, number, string][] = [
    ["concepts", plan.counts.concepts, "concepts"],
    ["entities", plan.counts.entities, "entities"],
    ["attributes", plan.counts.attributes, "attributes"],
    ["relationships", plan.counts.relationships, "relationships"],
    ["keyCopies", plan.counts.keyCopies, "key copies"],
  ];
  return (
    <>
      {refusal && (
        <p className={cn(calloutClass, "bg-im-warn-soft")} role="alert" data-testid="ldm-refusal">
          <b className="text-im-warn">Not imported.</b> {refusal}
        </p>
      )}
      <div className="mb-3 flex flex-wrap gap-2" data-testid="ldm-counts">
        {counts.map(([k, n, label]) => (
          <span key={k} className="rounded-md bg-im-panel px-2.5 py-1" data-testid={`ldm-count-${k}`}>
            <b>{n}</b> {label}
          </span>
        ))}
      </div>
      {plan.renames.length > 0 && (
        <div className={cn(calloutClass, "bg-im-panel")} data-testid="ldm-renames">
          <b>{plural(plan.renames.length, "name")} changed to avoid a conflict</b> with the workspace or the file:{" "}
          {plan.renames.map((r, i) => (
            <span key={i} data-testid="ldm-rename">
              {i ? ", " : ""}
              {r.kind} {r.from} → <b>{r.to}</b>
            </span>
          ))}
          . Rename them after the import if you like.
        </div>
      )}
      {added.length > 0 && (
        <div className={cn(calloutClass, "bg-im-panel")} data-testid="ldm-copies">
          <b>{plural(added.length, "foreign key copy", "foreign key copies")} will be added</b>, the one side’s key on the many side:{" "}
          {added.map((k, i) => (
            <span key={i} data-testid="ldm-copy">
              {i ? ", " : ""}
              <b>
                {entityName.get(k.many)}.{k.name}
              </b>{" "}
              <span className="text-im-ink-3">(copy of {attributeName.get(k.original)})</span>
            </span>
          ))}
          .
        </div>
      )}
      {converted.length > 0 && (
        <div className={cn(calloutClass, "bg-im-panel")} data-testid="ldm-converted">
          <b>{plural(converted.length, "attribute")} of the file {converted.length === 1 ? "becomes a key copy" : "become key copies"}</b>:{" "}
          {converted.map((k, i) => (
            <span key={i} data-testid="ldm-converted-item">
              {i ? ", " : ""}
              <b>
                {entityName.get(k.many)}.{k.name}
              </b>{" "}
              <span className="text-im-ink-3">(copy of {attributeName.get(k.original)})</span>
            </span>
          ))}
          .
        </div>
      )}
      {plan.warnings.length > 0 && (
        <div className={cn(calloutClass, "bg-im-warn-soft")} data-testid="ldm-warnings">
          <b>{plural(plan.warnings.length, "warning")}.</b> The import goes ahead with them.
          <Warnings plan={plan} />
        </div>
      )}
      <p className="mb-2.5 text-im-ink-2">
        Everything below is created new on <b>{canvasName}</b>, to the right of what is there, one frame per concept, related concepts side by side.
      </p>
      {plan.order.map((key) => {
        const c = plan.concepts.find((x) => x.key === key)!;
        const entities = plan.entities.filter((e) => e.concept === key);
        const isOpen = open.has(key);
        return (
          <details
            key={key}
            open={isOpen}
            onToggle={(e) => {
              const now = (e.target as HTMLDetailsElement).open;
              if (now !== isOpen) setOpen((s) => (now ? new Set([...s, key]) : new Set([...s].filter((x) => x !== key))));
            }}
            className="mb-2 rounded-lg border border-im-line"
            data-testid="ldm-concept"
          >
            <summary className="flex cursor-pointer items-center gap-2 px-3 py-2">
              <span className="rounded bg-im-logical-soft px-1.5 text-[12px] text-im-logical">New</span>
              <b data-testid="ldm-concept-name">{c.name}</b>
              {c.renamedFrom && <span className="text-[12px] text-im-ink-3">was {c.renamedFrom}</span>}
              <span className="ml-auto text-[12px] text-im-ink-3">concept · {plural(entities.length, "entity", "entities")}</span>
            </summary>
            {isOpen && (
              <div className="border-t border-im-line px-3 py-2">
                {entities.map((e) => (
                  <div key={e.key} className="mb-2 last:mb-0" data-testid="ldm-entity">
                    <div>
                      <b>{e.name}</b>
                      {e.renamedFrom && <span className="ml-1 text-[12px] text-im-ink-3">was {e.renamedFrom} ·</span>} <span className="text-im-ink-3" data-testid="ldm-entity-meta">{stereotypeName(e.stereotype)}{e.alias ? ` · alias ${e.alias}` : ""} · {plural(e.attributes.length, "attribute")}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {e.attributes.map((a) => (
                        <span key={a.key} className="rounded bg-im-panel px-1.5 py-0.5 text-[12px]" data-testid="ldm-attribute">
                          <span className="font-mono">{a.name}</span> <span className="text-im-ink-3">{a.type.data_type}{a.type.type_length ? `(${a.type.type_length})` : a.type.type_precision ? `(${a.type.type_precision}${a.type.type_scale !== null ? `,${a.type.type_scale}` : ""})` : ""}</span>
                          {a.primaryKey && <b className="ml-1">PK</b>}
                          {a.foreignKey && <b className="ml-1">FK</b>}
                          {a.businessKey && <b className="ml-1">BK</b>}
                          {a.personalData && <b className="ml-1 text-im-warn">PII</b>}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </details>
        );
      })}
      {plan.relationships.length > 0 && (
        <>
          <h4 className="mb-1.5 mt-3 font-semibold">Relationships</h4>
          <ul className="list-disc pl-5" data-testid="ldm-relationships">
            {plan.relationships.map((r) => (
              <li key={r.key} data-testid="ldm-relationship">
                <b>{entityName.get(r.from)}</b> <span className="text-im-ink-3">{cardinality(r.fromMin, r.fromMax)}</span> {r.label || "—"} <span className="text-im-ink-3">{cardinality(r.toMin, r.toMax)}</span> <b>{entityName.get(r.to)}</b>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
