import { z } from "zod";

/**
 * One-payment receipt, after the documented Privacy Pools v2 receipt
 * (https://docs.privacypools.com/operations/generate-receipt).
 *
 * The note secret is known only to whoever owns the note. A payee's receipt
 * carries it and names their wallet. A payer who paid an invoice never learns
 * it: their receipt is checked against the invoice's one-time codes instead.
 */
// BN254 scalar field. Poseidon reduces its inputs by it, so without this bound
// "amount + modulus" would hash to the same commitment and verify.
const FIELD = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;

const hex = z.custom<`0x${string}`>((v) => typeof v === "string" && /^0x[0-9a-fA-F]{1,64}$/.test(v), "expected 0x hex");
/** A number that goes into a hash. Addresses and transaction hashes do not. */
const field = hex.refine((v) => BigInt(v) < FIELD, "expected a number below the field size");

export const receiptSchema = z.object({
  type: z.literal("privacy-pools-v2-payment-receipt"),
  version: z.literal("1"),
  pool: z.object({ chainId: z.number().int(), poolAddress: hex, tokenId: hex }),
  payment: z.object({ txHash: hex, memo: z.string().max(200) }),
  note: z.object({
    commitment: field,
    value: field,
    tokenId: field,
    label: field,
    ownerAddress: field.optional(),
    noteSecret: field.optional(),
    noteAddressHash: field,
  }),
});

export type Receipt = z.infer<typeof receiptSchema>;

export interface ReceiptContext {
  /** The one pool this verifier trusts. A receipt naming another pool is rejected. */
  chainId: number;
  poolAddress: string;
  /** The asset the reader will be told the amount is in. */
  tokenId: string;
  hash: (inputs: `0x${string}`[]) => string;
  commitmentTimestamp: (commitment: bigint) => Promise<bigint>;
}

export interface Check {
  name: string;
  ok: boolean;
}

/** Who the file shows was paid. */
export type Recipient = "wallet" | "invoice" | "unproven";

export interface Verdict {
  ok: boolean;
  recipient: Recipient;
  checks: Check[];
  /** Unix seconds the note entered the pool, when it did. */
  paidAt: bigint | null;
}

const same = (a: string, b: string): boolean => BigInt(a) === BigInt(b);

/** The number the pool stores for a note. Change any input and it comes out different. */
export function commitmentOf(note: Pick<Receipt["note"], "noteAddressHash" | "tokenId" | "value" | "label">, hash: ReceiptContext["hash"]): string {
  const precommitment = hash([note.noteAddressHash, note.tokenId, note.value, "0x0"]) as `0x${string}`;
  return hash([precommitment, note.label]);
}

/** The invoice the reader holds: its one-time codes and what it asked for. */
export interface Billed {
  noteAddressHashes: string[];
  amount: string;
  tokenId: string;
}

export async function verifyReceipt(receipt: Receipt, ctx: ReceiptContext, billed?: Billed): Promise<Verdict> {
  const { note, pool } = receipt;
  const knownPool = pool.chainId === ctx.chainId && same(pool.poolAddress, ctx.poolAddress) && same(pool.tokenId, note.tokenId) && same(note.tokenId, ctx.tokenId);
  const commitment = same(commitmentOf(note, ctx.hash), note.commitment);
  const timestamp = knownPool && commitment ? await ctx.commitmentTimestamp(BigInt(note.commitment)) : 0n;
  const checks: Check[] = [
    { name: "A BNB payment in the Privacy Pools v2 pool on BNB Chain", ok: knownPool },
    { name: "The amount and coin match the number in the file", ok: commitment },
    { name: "The pool on BNB Chain holds this payment", ok: timestamp > 0n },
  ];
  let recipient: Recipient = "unproven";
  if (note.ownerAddress && note.noteSecret) {
    const ok = same(ctx.hash([note.ownerAddress, note.noteSecret]), note.noteAddressHash);
    checks.push({ name: "The payment belongs to the named wallet", ok });
    if (ok) recipient = "wallet";
  }
  if (billed) {
    const ok = billed.noteAddressHashes.some((code) => same(code, note.noteAddressHash));
    checks.push({ name: "The payment went to the one-time code on this invoice", ok });
    const inFull = same(billed.tokenId, note.tokenId) && BigInt(note.value) >= BigInt(billed.amount);
    checks.push({ name: "The payment covers the invoiced amount", ok: inFull });
    if (ok && recipient === "unproven") recipient = "invoice";
  }
  const ok = checks.every((c) => c.ok);
  return { ok, recipient: ok ? recipient : "unproven", checks, paidAt: ok ? timestamp : null };
}
