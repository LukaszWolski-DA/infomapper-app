"use client";
// «Export model…» on the workspace home's Overview and its dialog (slice 61, AC-1, AC-2, E8, D-S5, D-S6): `Model state`
// (the live model or a live baseline, newest first, D-88's words), `Format` (YAML by default, JSON), the counts of what
// the file holds (read on the server from the same read and writer as the file, D-T6), «Download» and «JSON Schema
// (model/v1)». No preview, no Copy. The file is fetched from `GET /w/{ws}/model-export` and saved as a Blob under the
// server's file name (D-T5); a refusal is drawn inside the dialog (slice 63, AC-7). For every member, also in an archived workspace and in the example.

import { useCallback, useEffect, useState } from "react";
import { modelExportCountsAction } from "@/app/_actions/model-export";
import type { ModelExportCounts } from "@/compose/model-export";
import { Button } from "@/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { Field } from "@/ui/components/field";
import { Segmented } from "@/ui/components/segmented";
import { Select } from "@/ui/components/select";
import { HelpTerm } from "@/ui/help-term";
import { helpState, subscribeHelp } from "@/ui/help-store";
import { minuteText } from "@/ui/local-time";

export interface ExportBaseline {
  readonly id: string;
  readonly name: string;
  readonly created_at: string;
}

type Format = "yaml" | "json";

export const MODEL_EXPORT_TEXTS = {
  button: "Export model…",
  lead: "One file with the model's full state, for AI agents, git and dbt. Every object carries its id; every reference gives its target's name and id. For documents, use InfoDocumenter.",
  modelState: "Model state",
  live: "Live model (changes as people work)",
  baseline: (name: string, time: string) => `Baseline “${name}” (${time})`,
  format: "Format",
  holds: "The file holds",
  reading: "Counting…",
  download: "Download",
  downloading: "Preparing…",
  schema: "JSON Schema (model/v1)",
  cancel: "Cancel",
  failed: "The export did not work. Try again.",
  gone: "That baseline no longer exists. Choose another model state.",
} as const;

/** The counts in AC-2's order, InfoCube's while it is on. */
const COUNT_WORDS: readonly [keyof Omit<ModelExportCounts, "modules">, string, string][] = [
  ["concepts", "concept", "concepts"],
  ["entities", "entity", "entities"],
  ["attributes", "attribute", "attributes"],
  ["relationships", "relationship", "relationships"],
  ["systems", "system", "systems"],
  ["tables", "table", "tables"],
  ["columns", "column", "columns"],
  ["mappings", "mapping", "mappings"],
  ["requirements", "requirement", "requirements"],
];
const MODULE_WORDS: Readonly<Record<string, [string, string]>> = { facts: ["fact", "facts"], dimensions: ["dimension", "dimensions"] };

/** A day in the browser's zone, `yyyy-mm-dd` (the file name's). */
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The server's file name from `Content-Disposition`, or a fallback. */
const nameOf = (res: Response, fallback: string) => /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? fallback;

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function ModelExportButton({ workspaceId, workspaceName, baselines }: { workspaceId: string; workspaceName: string; baselines: readonly ExportBaseline[] }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" data-testid="button-export-model" onClick={() => setOpen(true)}>
        {MODEL_EXPORT_TEXTS.button}
      </Button>
      {open && <ModelExportDialog workspaceId={workspaceId} workspaceName={workspaceName} baselines={baselines} onClose={close} />}
    </>
  );
}

function ModelExportDialog({ workspaceId, workspaceName, baselines, onClose }: { workspaceId: string; workspaceName: string; baselines: readonly ExportBaseline[]; onClose: () => void }) {
  // slice 63 (AC-7, D-107's rule): a refusal is drawn inside the dialog, never only as a toast under the modal
  const [refusal, setRefusal] = useState<string | null>(null);
  const [state, setState] = useState("live");
  const [format, setFormat] = useState<Format>("yaml");
  const [counts, setCounts] = useState<{ state: string; counts: ModelExportCounts } | null>(null);
  const [busy, setBusy] = useState<"file" | "schema" | null>(null);

  // the help page lies over the app: a modal dialog would keep it from being clicked, so it closes when the help opens
  useEffect(() => subscribeHelp(() => helpState().topic !== null && onClose()), [onClose]);

  useEffect(() => {
    let current = true;
    void modelExportCountsAction({ workspaceId, state }).then(
      (r) => {
        if (!current) return;
        if (r.ok) setCounts({ state, counts: r.value });
        else setRefusal(r.code === "not_found" ? MODEL_EXPORT_TEXTS.gone : r.message);
      },
      () => current && setRefusal(MODEL_EXPORT_TEXTS.failed),
    );
    return () => {
      current = false;
    };
  }, [workspaceId, state]);

  const fetchFile = async (what: Format | "schema") => {
    setBusy(what === "schema" ? "schema" : "file");
    setRefusal(null);
    try {
      const chosen = baselines.find((b) => b.id === state);
      // D-S7: a baseline's file carries its own day, the live model's today's
      const day = localDay(chosen ? new Date(chosen.created_at) : new Date());
      const query = new URLSearchParams({ state, format: what, date: day });
      const res = await fetch(`/w/${workspaceId}/model-export?${query.toString()}`, { cache: "no-store" });
      if (!res.ok) return setRefusal(res.status === 404 && chosen ? MODEL_EXPORT_TEXTS.gone : MODEL_EXPORT_TEXTS.failed);
      save(await res.blob(), nameOf(res, what === "schema" ? "infomapper-model-v1.schema.json" : `model.${what}`));
    } catch {
      setRefusal(MODEL_EXPORT_TEXTS.failed);
    } finally {
      setBusy(null);
    }
  };

  const shown = counts?.state === state ? counts.counts : null;
  const options = [{ value: "live", label: MODEL_EXPORT_TEXTS.live }, ...baselines.map((b) => ({ value: b.id, label: MODEL_EXPORT_TEXTS.baseline(b.name, minuteText(b.created_at)) }))];
  const parts: [string, number, string][] = shown
    ? [
        ...COUNT_WORDS.map(([key, one, many]) => [key, shown[key], shown[key] === 1 ? one : many] as [string, number, string]),
        ...Object.entries(shown.modules).map(([key, n]) => [key, n, (MODULE_WORDS[key] ?? [key, key])[n === 1 ? 0 : 1]] as [string, number, string]),
      ]
    : [];

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] gap-0 border-im-line bg-im-surface text-[13px] text-im-ink sm:max-w-[520px]" data-testid="dialog-model-export">
        {/* D-S9: the guide's "?" by the title (registered as "Export the model of " and the workspace's name) */}
        <DialogTitle className="flex items-center gap-1 pr-8 text-base font-semibold" data-testid="text-model-export-title">
          {`Export the model of ${workspaceName}`}
          <HelpTerm term="modelExport" label={`Export the model of ${workspaceName}`} />
        </DialogTitle>
        <DialogDescription asChild>
          <p className="mt-2 text-[13px] text-im-ink-2">{MODEL_EXPORT_TEXTS.lead}</p>
        </DialogDescription>
        <Field label={MODEL_EXPORT_TEXTS.modelState} className="mt-4">
          {(ids) => (
            <Select
              id={ids.id}
              value={state}
              onValueChange={(v) => {
                setRefusal(null);
                setState(v);
              }}
              options={options}
              data-testid="select-model-state"
            />
          )}
        </Field>
        <Field label={MODEL_EXPORT_TEXTS.format} className="mt-3">
          {(ids) => (
            <Segmented<Format>
              value={format}
              onChange={setFormat}
              options={[
                ["yaml", "YAML"],
                ["json", "JSON"],
              ]}
              labelledBy={ids.labelId}
              testId="seg-model-format"
            />
          )}
        </Field>
        <div className="mt-3" data-testid="model-export-counts" data-state={shown ? state : ""}>
          <div className="mb-1 text-small font-medium text-im-ink-2">{MODEL_EXPORT_TEXTS.holds}</div>
          {shown ? (
            <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-im-ink-2">
              {parts.map(([key, n, word]) => (
                <li key={key} data-count={key} data-n={n}>
                  <b className="font-semibold text-im-ink">{n}</b> {word}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-im-ink-3">{MODEL_EXPORT_TEXTS.reading}</p>
          )}
        </div>
        {refusal && (
          <p role="alert" className="mt-3 rounded-md bg-im-warn-soft px-2.5 py-2 text-[13px]" data-testid="model-export-refusal">
            {refusal}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="quiet" data-testid="button-model-schema" disabled={busy !== null} onClick={() => void fetchFile("schema")}>
            {MODEL_EXPORT_TEXTS.schema}
          </Button>
          <span className="flex-1" />
          <Button size="sm" data-testid="button-model-cancel" onClick={onClose}>
            {MODEL_EXPORT_TEXTS.cancel}
          </Button>
          <Button size="sm" variant="primary" data-testid="button-model-download" disabled={busy !== null} onClick={() => void fetchFile(format)}>
            {busy === "file" ? MODEL_EXPORT_TEXTS.downloading : MODEL_EXPORT_TEXTS.download}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
