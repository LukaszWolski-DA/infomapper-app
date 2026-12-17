// The rules between a file's objects that JSON Schema cannot say (slice 61, AC-4, S61-03; slice 62's reader too): every
// object's id once, every reference's `_id` an object of the file, every stereotype and classification named in the
// file defined in its dictionaries, every closed list's code in `dictionaries.values`. Pure; answers the problems found.

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** The keys that point outside the file on purpose: the workspace's and a baseline's own ids. */
const OUTSIDE = new Set(["$.state.id", "$.workspace.id"]);

export function checkModelFile(file: unknown): string[] {
  const problems: string[] = [];
  if (!isObject(file)) return ["The file is not an object."];
  const ids = new Map<string, string>();
  const refs: { at: string; id: string }[] = [];

  const walk = (v: unknown, at: string) => {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${at}[${i}]`));
    if (!isObject(v)) return;
    for (const [key, x] of Object.entries(v)) {
      const here = `${at}.${key}`;
      if (key === "id" && typeof x === "string" && !OUTSIDE.has(here)) {
        // a canvas may lie in several projects: the one object written more than once
        if (ids.has(x) && !here.includes(".canvases[")) problems.push(`${here}: the id ${x} is also ${ids.get(x)}`);
        if (!ids.has(x)) ids.set(x, here);
      } else if (key.endsWith("_id") && typeof x === "string") {
        // a copy's deleted original and a lookup's deleted relationship are named on purpose (copy_of_deleted, relationship_deleted)
        if (key === "copy_of_id" && v.copy_of_deleted === true) continue;
        if (key === "relationship_id" && v.relationship_deleted === true) continue;
        refs.push({ at: here, id: x });
      } else walk(x, here);
    }
  };
  walk(file, "$");
  for (const r of refs) if (!ids.has(r.id)) problems.push(`${r.at}: ${r.id} is no object of the file`);

  const dictionaries = isObject(file.dictionaries) ? file.dictionaries : {};
  const stereotypes = new Set((Array.isArray(dictionaries.stereotypes) ? dictionaries.stereotypes : []).filter(isObject).map((s) => s.code));
  const classes = { column: new Set<unknown>(), table: new Set<unknown>() };
  for (const c of Array.isArray(dictionaries.classifications) ? dictionaries.classifications.filter(isObject) : []) {
    const scope = c.scope === "table" ? classes.table : classes.column;
    scope.add(c.code ?? c.name);
  }
  for (const [i, e] of (Array.isArray(file.entities) ? file.entities : []).entries()) {
    if (isObject(e) && !stereotypes.has(e.stereotype)) problems.push(`$.entities[${i}].stereotype: ${String(e.stereotype)} is not in dictionaries.stereotypes`);
  }
  const systems = isObject(file.sources) && Array.isArray(file.sources.systems) ? file.sources.systems.filter(isObject) : [];
  for (const s of systems) {
    for (const t of Array.isArray(s.tables) ? s.tables.filter(isObject) : []) {
      for (const c of Array.isArray(t.classifications) ? t.classifications : []) if (!classes.table.has(c)) problems.push(`${String(t.name)}: the table classification ${String(c)} is not defined`);
      for (const col of Array.isArray(t.columns) ? t.columns.filter(isObject) : []) {
        for (const c of Array.isArray(col.classifications) ? col.classifications : [])
          if (!classes.column.has(c)) problems.push(`${String(t.name)}.${String(col.name)}: the column classification ${String(c)} is not defined`);
      }
    }
  }
  return problems;
}

/** Every code a file uses of a closed list, checked against `dictionaries.values` (the lists and their fields). */
export function checkValues(file: unknown, fields: Readonly<Record<string, string>>): string[] {
  if (!isObject(file) || !isObject(file.dictionaries) || !isObject(file.dictionaries.values)) return ["No dictionaries.values."];
  const values = file.dictionaries.values as Record<string, Record<string, unknown>>;
  const problems: string[] = [];
  const walk = (v: unknown, at: string) => {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${at}[${i}]`));
    if (!isObject(v)) return;
    for (const [key, x] of Object.entries(v)) {
      if (at === "$.dictionaries" && key === "values") continue;
      const list = fields[key];
      if (list && typeof x === "string") {
        if (!values[list] || !(x in values[list]!)) problems.push(`${at}.${key}: ${x} is not in dictionaries.values.${list}`);
      } else walk(x, `${at}.${key}`);
    }
  };
  walk(file, "$");
  return problems;
}
