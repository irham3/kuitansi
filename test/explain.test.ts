import { expect, it } from "vitest";
import { explain } from "../src/ui/explain";

it("finds the wallet's reason under a wrapped error and keeps the app's own sentences", () => {
  expect(explain(new Error("Transfer failed", { cause: new Error("User rejected the request.") }))).toBe("You declined it in your wallet. Nothing was sent.");
  expect(explain(new Error("insufficient funds for gas * price + value"))).toContain("enough BNB");
  expect(explain(new Error("This file is not a Kuitansi receipt."))).toBe("This file is not a Kuitansi receipt.");
});
