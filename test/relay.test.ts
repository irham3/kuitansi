import { describe, expect, it, vi } from "vitest";
import { freshOption, withdrawable, withinAgreed } from "../src/pool/relay";

const quote = (msLeft: number) => ({ selectedQuote: { quote: { feeCommitment: { expiration: Date.now() + msLeft, feeAmount: "120" } } } });

describe("relayer fees and quotes", () => {
  it("keeps the fee and a margin back, and refuses a note the fee would eat", () => {
    expect(withdrawable(5_000n, 100n)).toBe(4_880n);
    expect(() => withdrawable(100n, 100n)).toThrow("smaller than the relayer's fee");
  });

  it("rejects a fee above what was agreed or above a fifth of the note", () => {
    expect(withinAgreed(quote(60_000), 100n)).toBe(true);
    expect(withinAgreed(quote(60_000), 99n)).toBe(false);
    expect(() => withdrawable(1_000n, 201n)).toThrow("more than a fifth");
  });

  it("asks again when the first quote is nearly spent", async () => {
    const late = quote(5_000);
    const fresh = quote(60_000);
    const prepare = vi.fn().mockResolvedValueOnce(late).mockResolvedValueOnce(fresh);
    expect(await freshOption(prepare)).toBe(fresh);
    expect(await freshOption(() => Promise.resolve(fresh))).toBe(fresh);
    await expect(freshOption(() => Promise.resolve(undefined))).rejects.toThrow("No relayer");
  });
});
