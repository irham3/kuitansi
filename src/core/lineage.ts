/**
 * Every v2 note carries the `label` of the deposit that funded it, and the
 * recipient receives it. Two payees who compare labels learn they were paid from
 * the same deposit, so the payer tracks which labels have been paid from.
 *
 * A payment request has no lasting payee identity, and the name on it is free
 * text anyone can copy. Names are kept to tell the payer who is affected, never
 * to decide that a used label is safe.
 */
export type LineageBook = Record<string, string[]>;

export interface SpendableNote {
  commitment: `0x${string}`;
  value: `0x${string}`;
  label: `0x${string}`;
}

export interface Choice<N extends SpendableNote> {
  note: N;
  /** Names already paid from this note's label. Empty means nothing links. */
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
 * lineages together. Prefers an unused label, then the fewest other names, then
 * the smallest that covers it.
 */
export function chooseNote<N extends SpendableNote>(
  notes: readonly N[],
  payee: string,
  needed: bigint,
  book: LineageBook,
): Choice<N> | null {
  const others = (names: string[]) => names.filter((name) => name !== key(payee)).length;
  const ranked = notes
    .filter((note) => BigInt(note.value) >= needed)
    .map((note) => ({ note, linkedTo: seenBy(book, note.label) }))
    .sort(
      (a, b) =>
        Number(a.linkedTo.length > 0) - Number(b.linkedTo.length > 0) ||
        others(a.linkedTo) - others(b.linkedTo) ||
        (BigInt(a.note.value) < BigInt(b.note.value) ? -1 : BigInt(a.note.value) > BigInt(b.note.value) ? 1 : 0),
    );
  return ranked[0] ?? null;
}
