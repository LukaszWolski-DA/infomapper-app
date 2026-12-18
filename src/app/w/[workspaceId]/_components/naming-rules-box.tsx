"use client";

// The Metadata conventions tab's «Naming rules» box (slice 63, N3, N4, N7, AC-3; prototype 20's `NR.box`): under the
// naming conventions' text. One row per kind of name (InfoCube's facts and dimensions while it is on, D-S7 a): its style
// with an example, for attributes the primary key and business key suffixes, an optional maximum length. Each change is
// one undo step on the kind's row (made by its first change); «Use a preset: Data warehouse» and «Clear the rules» are one
// step each. Owners, admins and modelers in a workspace that is not archived edit it; everyone else reads it. The count of
// names breaking the rules is the server's, over the whole model. Nothing here reads layout.

import { applyNamingPresetAction, clearNamingRulesAction, setNamingRuleAction } from "@/app/_actions/naming";
import { useAction } from "@/app/_components/use-action";
import { fieldKey, TextField, useChoice } from "@/app/_panels/fields";
import { NAMING_PRESET_SET, NAMING_RULE_SAVED, NAMING_RULES_CLEARED, type SetNamingRuleInput } from "@/domain/commands/naming";
import { KIND_LABELS, PRESET_SENTENCE, ruleSaysSomething, STYLE_EXAMPLES, STYLE_LABELS } from "@/domain/model/naming";
import { NAMING_STYLES, type NamingRule, type NamingRuleKind, type NamingStyle } from "@/domain/types";
import { buttonVariants } from "@/ui/components/button";
import { Select } from "@/ui/components/select";
import { HelpTerm } from "@/ui/help-term";

export const NAMING_RULES_TITLE = "Naming rules";
export const NAMING_RULES_HINT =
  "Rules the app checks. A name that breaks one shows in Model checks, with a proposed name and “Rename to …”. Nothing is renamed by itself and nothing is refused. Source tables and columns keep their source's names.";
export const NAMING_PRESET_BUTTON = "Use a preset: Data warehouse";
export const NAMING_CLEAR_BUTTON = "Clear the rules";
export const brokenText = (n: number) => (n ? `${n} name${n === 1 ? " breaks" : "s break"} these rules now, listed in Model checks on each project's home.` : "Every name follows these rules.");

const boxClass = "mt-3.5 rounded-lg bg-im-surface px-4 py-3.5 shadow-[0_0_0_1px_var(--im-line)]";
const hintClass = "m-0 mb-1.5 max-w-[90ch] text-[12.5px] text-im-ink-3";
const STYLE_OPTIONS = NAMING_STYLES.map((s) => ({ value: s, label: STYLE_LABELS[s] }));

export interface NamingRulesBoxProps {
  workspaceId: string;
  editable: boolean;
  /** The workspace's live rules. */
  rules: readonly NamingRule[];
  /** The kinds shown, in order (`namingKinds`). */
  kinds: readonly NamingRuleKind[];
  /** Names breaking the rules over the whole model (the server's model checks). */
  broken: number;
}

export function NamingRulesBox(p: NamingRulesBoxProps) {
  const { run } = useAction();
  const any = p.rules.some(ruleSaysSomething);
  const preset = () => void run(() => applyNamingPresetAction(p.workspaceId), NAMING_PRESET_SET, { undoable: true });
  const clear = () => void run(() => clearNamingRulesAction(p.workspaceId), NAMING_RULES_CLEARED, { undoable: true });
  return (
    <section className={boxClass} data-testid="box-naming-rules">
      <h3 className="m-0 mb-1 flex items-center gap-1 text-[15px] font-semibold">
        Naming rules
        <HelpTerm term="namingRules" label="Naming rules" />
      </h3>
      <p className={hintClass}>{NAMING_RULES_HINT}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px]" data-testid="table-naming-rules">
          <thead>
            <tr className="text-left text-xs text-im-ink-3">
              <th className="py-1 pr-3 font-medium">Names of</th>
              <th className="py-1 pr-3 font-medium">Style</th>
              <th className="py-1 pr-3 font-medium">Keys</th>
              <th className="py-1 font-medium">Max. length</th>
            </tr>
          </thead>
          <tbody>
            {p.kinds.map((kind) => (
              <RuleRow key={kind} kind={kind} rule={p.rules.find((r) => r.kind === kind) ?? null} workspaceId={p.workspaceId} editable={p.editable} />
            ))}
          </tbody>
        </table>
      </div>
      {p.editable && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button type="button" className={buttonVariants({ size: "sm" })} onClick={preset} data-testid="button-naming-preset">
            {NAMING_PRESET_BUTTON}
          </button>
          {any && (
            <button type="button" className={buttonVariants({ size: "sm" })} onClick={clear} data-testid="button-naming-clear">
              {NAMING_CLEAR_BUTTON}
            </button>
          )}
          <span className="text-[12.5px] text-im-ink-3">{PRESET_SENTENCE}</span>
        </div>
      )}
      {any && (
        <p className={`${hintClass} mt-2.5`} data-testid="text-naming-broken">
          {brokenText(p.broken)}
        </p>
      )}
    </section>
  );
}

function RuleRow({ kind, rule, workspaceId, editable }: { kind: NamingRuleKind; rule: NamingRule | null; workspaceId: string; editable: boolean }) {
  const { run, saveRow } = useAction();
  const label = KIND_LABELS[kind];
  /** One change of the kind's rule: on its row's save chain, or made by its first change (version null). */
  const save = (patch: Omit<SetNamingRuleInput, "kind" | "expectedVersion">) =>
    rule
      ? saveRow(rule, (v) => setNamingRuleAction(workspaceId, { kind, expectedVersion: v, ...patch }), () => NAMING_RULE_SAVED(kind), { undoable: true })
      : run(() => setNamingRuleAction(workspaceId, { kind, expectedVersion: null, ...patch }), () => NAMING_RULE_SAVED(kind), { undoable: true, afterPage: true });
  const style = useChoice<NamingStyle>(rule?.style ?? "any", (s) => save({ style: s }), rule?.version ?? null);
  const id = (field: string) => `nr-${kind}-${field}`;
  return (
    <tr className="border-t border-im-line align-middle" data-testid="row-naming-rule" data-kind={kind}>
      <td className="py-1.5 pr-3">{label}</td>
      <td className="whitespace-nowrap py-1.5 pr-3">
        <Select
          value={style.value}
          onValueChange={(v) => style.choose(v as NamingStyle)}
          options={STYLE_OPTIONS}
          disabled={!editable}
          aria-label={`${label}: style`}
          className="w-[170px]"
          data-testid="select-naming-style"
        />
        {style.value !== "any" && <span className="ml-2 font-mono text-xs text-im-ink-3">{STYLE_EXAMPLES[style.value]}</span>}
      </td>
      <td className="py-1.5 pr-3">
        {kind === "attribute" && (
          <div className="flex flex-col gap-1">
            <label className="flex items-center gap-1.5 whitespace-nowrap text-xs" htmlFor={id("pk")}>
              Primary key ends with
              <span className="w-[130px]">
                <TextField
                  key={fieldKey(`${workspaceId}:naming:${kind}`, "pk_suffix")}
                  id={id("pk")}
                  value={rule?.pk_suffix ?? ""}
                  version={rule?.version ?? null}
                  readOnly={!editable}
                  mono
                  placeholder="_id"
                  testId="input-naming-pk"
                  onSave={(t) => save({ pkSuffix: t.trim() || null })}
                />
              </span>
            </label>
            <label className="flex items-center gap-1.5 whitespace-nowrap text-xs" htmlFor={id("bk")}>
              Business key ends with
              <span className="w-[130px]">
                <TextField
                  key={fieldKey(`${workspaceId}:naming:${kind}`, "bk_suffixes")}
                  id={id("bk")}
                  value={rule?.bk_suffixes ?? ""}
                  version={rule?.version ?? null}
                  readOnly={!editable}
                  mono
                  placeholder="_number, _code"
                  testId="input-naming-bk"
                  onSave={(t) => save({ bkSuffixes: t.trim() || null })}
                />
              </span>
            </label>
          </div>
        )}
      </td>
      <td className="py-1.5">
        <label className="sr-only" htmlFor={id("max")}>{`${label}: maximum length`}</label>
        <span className="block w-[72px]">
          <TextField
            key={fieldKey(`${workspaceId}:naming:${kind}`, "max_length")}
            id={id("max")}
            value={rule?.max_length === null || rule?.max_length === undefined ? "" : String(rule.max_length)}
            version={rule?.version ?? null}
            readOnly={!editable}
            placeholder="—"
            testId="input-naming-max"
            onSave={(t) => save({ maxLength: t.trim() ? Number(t.trim()) : null })}
          />
        </span>
      </td>
    </tr>
  );
}
