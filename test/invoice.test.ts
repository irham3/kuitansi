import { describe, expect, it } from "vitest";
import { decodeInvoice, encodeInvoice } from "../src/core/invoice";

describe("payment link", () => {
  const invoice = { v: 1 as const, from: "Studio Ayu", memo: "Logo — tahap 2 ✓", request: '{"a":"0x1"}' };

  it("round-trips through a link, non-ASCII included", () => {
    expect(decodeInvoice(`https://x.test/#/pay?i=${encodeInvoice(invoice)}`)).toEqual(invoice);
  });

  it("rejects a tampered or foreign link", () => {
    expect(() => decodeInvoice("bm90IGFuIGludm9pY2U")).toThrow();
    expect(() => decodeInvoice(btoa(JSON.stringify({ ...invoice, v: 2 })))).toThrow();
  });
});
