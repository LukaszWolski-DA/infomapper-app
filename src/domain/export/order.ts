// The export's own order (slice 61, F3, D-T4): the same bytes on every server. Names are compared after NFC
// normalisation by their code points, never with `localeCompare` or `Intl.Collator`, whose results follow ICU's data and
// the runtime's locale. Ties go by `id`. Pure.

/** Code-point order of two strings after NFC (case kept: `Customer` before `customer`). */
export function compareText(a: string, b: string): number {
  const x = a.normalize("NFC");
  const y = b.normalize("NFC");
  if (x === y) return 0;
  // a for…of walks code points, so a character outside the BMP compares as one
  const xs = [...x];
  const ys = [...y];
  const n = Math.min(xs.length, ys.length);
  for (let i = 0; i < n; i++) {
    const d = xs[i]!.codePointAt(0)! - ys[i]!.codePointAt(0)!;
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return xs.length < ys.length ? -1 : xs.length > ys.length ? 1 : 0;
}

/** Natural order for keys such as `REQ-9` and `REQ-10`: runs of digits compared as numbers, the rest as `compareText`. */
export function compareNatural(a: string, b: string): number {
  const parts = (s: string) => s.normalize("NFC").match(/\d+|\D+/g) ?? [];
  const xs = parts(a);
  const ys = parts(b);
  const n = Math.min(xs.length, ys.length);
  for (let i = 0; i < n; i++) {
    const x = xs[i]!;
    const y = ys[i]!;
    const digits = /^\d/.test(x) && /^\d/.test(y);
    if (digits) {
      const d = BigInt(x) - BigInt(y);
      if (d !== 0n) return d < 0n ? -1 : 1;
      // `07` and `7`: the shorter text first, so the order stays total
      if (x.length !== y.length) return x.length < y.length ? -1 : 1;
    } else {
      const d = compareText(x, y);
      if (d !== 0) return d;
    }
  }
  return xs.length - ys.length < 0 ? -1 : xs.length > ys.length ? 1 : compareText(a, b);
}

/** Sorts a copy by one or more sort keys, then by `id`. */
export function sortBy<T extends { id: string }>(rows: readonly T[], ...keys: ((row: T) => string)[]): T[] {
  return [...rows].sort((a, b) => {
    for (const key of keys) {
      const d = compareText(key(a), key(b));
      if (d !== 0) return d;
    }
    return compareText(a.id, b.id);
  });
}
