import { expect, it } from "vitest";
import { keepEveryRequest } from "../src/pool/storage";

it("keeps the secret of an invoice that another tab made", () => {
  const stored = { requests: [{ paymentId: "0x1", status: "OPEN" }, { paymentId: "0x2", status: "OPEN" }] };
  const next = { requests: [{ paymentId: "0x1", status: "FULFILLED" }] };
  expect(keepEveryRequest(stored, next)).toEqual({ requests: [next.requests[0], stored.requests[1]] });
  expect(keepEveryRequest(null, next)).toBe(next);
  expect(keepEveryRequest(stored, { notes: [] })).toEqual({ notes: [] });
});
