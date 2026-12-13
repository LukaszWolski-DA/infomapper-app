// Which of many needles occur in one long text, in one pass over the text (chore/help-labels-test-speed): an Aho–Corasick
// automaton over UTF-16 code units, so the answer is exactly `text.includes(needle)` for every needle, overlapping and
// nested needles included. `tests/help-labels-in-topics.test.ts` asked `includes` once per label over the whole of `src`
// (5 MB, about 650 times), which grew with every help topic and passed Vitest's 5 s limit on a busy CI runner. Pure.

/** ASCII code units get a dense transition table; any other unit goes through its node's own map and the failure links. */
const ASCII = 128;

/** The needles (non-empty) that occur somewhere in `text`. */
export function presentIn(text: string, needles: Iterable<string>): Set<string> {
  const list = [...new Set(needles)].filter((n) => n.length > 0);
  // the trie: children per node, the needles that end at it
  const ascii: number[][] = [[]];
  const other: Map<number, number>[] = [new Map()];
  const ends: number[][] = [[]];
  for (let i = 0; i < list.length; i++) {
    let node = 0;
    const needle = list[i]!;
    for (let k = 0; k < needle.length; k++) {
      const c = needle.charCodeAt(k);
      let next = c < ASCII ? ascii[node]![c] : other[node]!.get(c);
      if (next === undefined) {
        next = ascii.length;
        ascii.push([]);
        other.push(new Map());
        ends.push([]);
        if (c < ASCII) ascii[node]![c] = next;
        else other[node]!.set(c, next);
      }
      node = next;
    }
    ends[node]!.push(i);
  }
  const count = ascii.length;
  // failure links breadth first; the ASCII table made total (a DFA), each node's output its own ends plus its link's
  const fail = new Int32Array(count);
  const table = new Int32Array(count * ASCII);
  const out: number[][] = ends.map((e) => [...e]);
  const queue: number[] = [];
  for (let c = 0; c < ASCII; c++) {
    const child = ascii[0]![c];
    if (child !== undefined) {
      table[c] = child;
      queue.push(child);
    }
  }
  for (const child of other[0]!.values()) queue.push(child);
  for (let q = 0; q < queue.length; q++) {
    const node = queue[q]!;
    out[node] = [...out[node]!, ...out[fail[node]!]!];
    for (let c = 0; c < ASCII; c++) {
      const child = ascii[node]![c];
      if (child !== undefined) {
        fail[child] = table[fail[node]! * ASCII + c]!;
        table[node * ASCII + c] = child;
        queue.push(child);
      } else table[node * ASCII + c] = table[fail[node]! * ASCII + c]!;
    }
    for (const [c, child] of other[node]!) {
      fail[child] = step(fail[node]!, c);
      queue.push(child);
    }
  }
  function step(node: number, c: number): number {
    if (c < ASCII) return table[node * ASCII + c]!;
    for (let s = node; ; s = fail[s]!) {
      const next = other[s]!.get(c);
      if (next !== undefined) return next;
      if (s === 0) return 0;
    }
  }
  const found = new Set<string>();
  const seen = new Uint8Array(count);
  let node = 0;
  for (let k = 0; k < text.length && found.size < list.length; k++) {
    node = step(node, text.charCodeAt(k));
    if (out[node]!.length && !seen[node]) {
      seen[node] = 1;
      for (const i of out[node]!) found.add(list[i]!);
    }
  }
  return found;
}
