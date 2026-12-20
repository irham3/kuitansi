import { describe, expect, it } from "vitest";
import { chooseNote, recordPayment, type LineageBook } from "../src/core/lineage";
import { receiptSchema, verifyReceipt, type Receipt, type ReceiptContext } from "../src/core/receipt";

const note = (commitment: string, value: bigint, label: string) => ({
  commitment: commitment as `0x${string}`,
  value: `0x${value.toString(16)}` as const,
  label: label as `0x${string}`,
});

describe("note choice", () => {
  const notes = [note("0x1", 100n, "0xaa"), note("0x2", 500n, "0xbb")];
  const book: LineageBook = recordPayment({}, "0xAA", "0xAlice");

  it("avoids a lineage another payee has seen", () => {
    expect(chooseNote(notes, "0xBob", 50n, book)).toMatchObject({ note: { commitment: "0x2" }, linkedTo: [] });
  });

  it("does not trust a matching name, which anyone can type", () => {
    expect(chooseNote(notes, "0xalice", 50n, book)).toMatchObject({ note: { commitment: "0x2" }, linkedTo: [] });
    expect(chooseNote(notes.slice(0, 1), "0xalice", 50n, book)?.linkedTo).toEqual(["0xalice"]);
  });

  it("reports who gets linked when nothing clean is large enough", () => {
    const all = recordPayment(book, "0xbb", "0xcarol");
    expect(chooseNote(notes, "0xbob", 200n, all)?.linkedTo).toEqual(["0xcarol"]);
    expect(chooseNote(notes, "0xbob", 600n, all)).toBeNull();
  });
});

describe("receipt verification", () => {
  // A stand-in hash keeps this test about the four checks; e2e uses Poseidon.
  const hash = (xs: `0x${string}`[]) => `0x${xs.reduce((h, x) => (h * 31n + BigInt(x)) % 1_000_003n, 7n).toString(16)}`;
  const owner = "0x1234" as const;
  const secret = "0x5" as const;
  const nah = hash([owner, secret]) as `0x${string}`;
  const commitment = hash([hash([nah, "0xee", "0x64", "0x0"]) as `0x${string}`, "0x9"]) as `0x${string}`;
  const receipt: Receipt = {
    type: "privacy-pools-v2-payment-receipt",
    version: "1",
    pool: { chainId: 56, poolAddress: "0xf00", tokenId: "0xee" },
    payment: { txHash: "0x1", memo: "" },
    note: { commitment, value: "0x64", tokenId: "0xee", label: "0x9", ownerAddress: owner, noteSecret: secret, noteAddressHash: nah },
  };
  const ctx: ReceiptContext = { chainId: 56, poolAddress: "0xF00", tokenId: "0xee", hash, commitmentTimestamp: async () => 1_700_000_000n };

  it("accepts a genuine receipt", async () => {
    expect(await verifyReceipt(receipt, ctx)).toMatchObject({ ok: true, recipient: "wallet", paidAt: 1_700_000_000n });
  });

  it("ties a payer's receipt, which has no secret, to the invoice it paid", async () => {
    const { ownerAddress: _owner, noteSecret: _secret, ...note } = receipt.note;
    const fromPayer = { ...receipt, note };
    const billed = { noteAddressHashes: [nah], amount: "0x64", tokenId: "0xee" };
    expect(await verifyReceipt(fromPayer, ctx)).toMatchObject({ ok: true, recipient: "unproven" });
    expect(await verifyReceipt(fromPayer, ctx, billed)).toMatchObject({ ok: true, recipient: "invoice" });
    expect((await verifyReceipt(fromPayer, ctx, { ...billed, noteAddressHashes: ["0x77"] })).ok).toBe(false);
    // The right code with too little money does not settle the invoice.
    expect((await verifyReceipt(fromPayer, ctx, { ...billed, amount: "0x65" })).ok).toBe(false);
  });

  it("refuses an amount that only matches modulo the field, and another token", async () => {
    const field = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;
    const wrapped = { ...receipt, note: { ...receipt.note, value: `0x${(0x64n + field).toString(16)}` } };
    expect(receiptSchema.safeParse(wrapped).success).toBe(false);
    // A transaction hash is any 32 bytes, including ones above the field size.
    expect(receiptSchema.safeParse({ ...receipt, payment: { ...receipt.payment, txHash: `0x${"f".repeat(64)}` } }).success).toBe(true);
    expect((await verifyReceipt(receipt, { ...ctx, tokenId: "0xdd" })).ok).toBe(false);
  });

  it("rejects a raised amount, a fake pool and a note that never landed", async () => {
    const raised = { ...receipt, note: { ...receipt.note, value: "0x65" as const } };
    const fakePool = { ...receipt, pool: { ...receipt.pool, poolAddress: "0xbad" as const } };
    expect((await verifyReceipt(raised, ctx)).ok).toBe(false);
    expect((await verifyReceipt(fakePool, ctx)).ok).toBe(false);
    expect((await verifyReceipt(receipt, { ...ctx, commitmentTimestamp: async () => 0n })).ok).toBe(false);
  });
});
