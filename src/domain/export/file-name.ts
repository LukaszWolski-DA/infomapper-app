// The model export's file name (slice 61, Q6, D-S7): `{workspace}-model-live-{yyyy-mm-dd}.yaml` for the live model, with
// the browser's day, and `{workspace}-model-{baseline}-{yyyy-mm-dd}.json` for a baseline, with the baseline's day, so one
// baseline always gives one name. Lower case, Polish and German letters as plain ones, every other run of characters a
// hyphen: the rule every export's name follows (`exportFileName`). Pure.

import { exportFileName } from "../markdown/markdown";

export const modelExportName = (workspace: string, baseline: string | null, day: string, ext: "yaml" | "json"): string =>
  exportFileName(`${workspace} model ${baseline ?? "live"} ${day}`, ext, "model");
