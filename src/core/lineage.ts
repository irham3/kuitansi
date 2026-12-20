/**
 * Every v2 note carries the `label` of the deposit that funded it, and the
 * recipient receives it. Two payees who compare labels learn they were paid from
 * the same deposit, so the payer tracks which payee has seen which label.
 */
export type LineageBook = Record<string, string[]>;

export interface SpendableNote {
  commitment: `0x${string}`;
  value: `0x${string}`;
  label: `0x${string}`;
}

export interface Choice<N extends SpendableNote> {
  note: N;
  /** Other payees who already saw this note's label. Empty means nothing new links. */
  linkedTo: string[];
}

const key = (hex: string): string => hex.toLowerCase();

export function seenBy(book: LineageBook, label: string): string[] {
  return book[key(label)] ?? [];
}

export function recordPayment(book: LineageBook, label: string, payee: string): LineageBook {
  const seen = seenBy(book, label);
  return seen.includes(key(payee)) ? book : { ...book, [key(label)]: [...seen, key(payee)] };
}

/**
 * The single note to pay with. One note only: merging notes would tie their
 * lineages together. Prefers a label that links nothing new, then one this payee
 * already knows (keeping unused labels free), then the smallest that covers it.
 */
export function chooseNote<N extends SpendableNote>(
  notes: readonly N[],
  payee: string,
  needed: bigint,
  book: LineageBook,
): Choice<N> | null {
  const ranked = notes
    .filter((note) => BigInt(note.value) >= needed)
    .map((note) => {
      const seen = seenBy(book, note.label);
      return { note, linkedTo: seen.filter((p) => p !== key(payee)), known: seen.includes(key(payee)) };
    })
    .sort(
      (a, b) =>
        a.linkedTo.length - b.linkedTo.length ||
        Number(b.known) - Number(a.known) ||
        (BigInt(a.note.value) < BigInt(b.note.value) ? -1 : BigInt(a.note.value) > BigInt(b.note.value) ? 1 : 0),
    );
  const best = ranked[0];
  return best ? { note: best.note, linkedTo: best.linkedTo } : null;
}
