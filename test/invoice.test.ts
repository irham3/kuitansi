import { describe, expect, it } from "vitest";
import { decodeDraft, decodeInvoice, encodeDraft, encodeInvoice, isExpired } from "../src/core/invoice";

describe("payment link", () => {
  const invoice = { v: 1 as const, from: "Studio Ayu", memo: "Logo — tahap 2 ✓", request: '{"a":"0x1"}' };

  it("round-trips through a link, non-ASCII included", () => {
    expect(decodeInvoice(`https://x.test/#/pay?i=${encodeInvoice(invoice)}`)).toEqual(invoice);
  });

  it("rejects a tampered or foreign link", () => {
    expect(() => decodeInvoice("bm90IGFuIGludm9pY2U")).toThrow();
    expect(() => decodeInvoice(btoa(JSON.stringify({ ...invoice, v: 2 })))).toThrow();
  });

  it("runs out at its own deadline, and never without one", () => {
    expect(isExpired({ expiresAt: "0x64" }, 99)).toBe(false);
    expect(isExpired({ expiresAt: "0x64" }, 100)).toBe(true);
    expect(isExpired({})).toBe(false);
  });

  it("keeps a draft apart from an invoice that can be paid", () => {
    const code = encodeDraft({ from: "Studio Ayu", memo: "Logo ✓", amount: "0.25" }) ?? "";
    expect(decodeDraft(code)).toEqual({ v: "draft", from: "Studio Ayu", memo: "Logo ✓", amount: "0.25" });
    expect(() => decodeInvoice(code)).toThrow();
    expect(encodeDraft({ from: "Studio Ayu", memo: "", amount: "0.0" })).toBeNull();
  });
});
