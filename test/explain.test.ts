import { expect, it } from "vitest";
import { Plain } from "../src/core/plain";
import { explain } from "../src/ui/explain";

it("finds the wallet's reason under a wrapped error and keeps the app's own sentences", () => {
  expect(explain(new Error("Transfer failed", { cause: new Error("User rejected the request.") }))).toBe("You declined it in your wallet. Nothing was sent.");
  expect(explain(new Error("insufficient funds for gas * price + value"))).toContain("enough BNB");
  expect(explain(new Error("At-rest decryption failed: invalid tag"))).toContain("passphrase");
  expect(explain(new Error("The current chain of the wallet (id: 1) does not match the target chain for the transaction (id: 56)"))).toContain("BNB Chain only");
  expect(explain(new Error("wrapped", { cause: new Plain("This file is not a Kuitansi receipt.") }))).toBe("This file is not a Kuitansi receipt.");
  expect(explain(new Error("0x5a2d is not iterable"))).toMatch(/^That did not work/);
});
