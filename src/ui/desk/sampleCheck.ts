import { poseidon2 } from "poseidon-lite/poseidon2";
import { poseidon4 } from "poseidon-lite/poseidon4";
import { toHex } from "viem";
import { commitmentOf } from "../../core/receipt";
import { sampleReceipt } from "../../core/sample";
import type { CheckText } from "./state";

/** Both ends of a long number, enough to see that two differ. */
export const ends = (value: string): string => {
  const digits = BigInt(value).toString(16).padStart(64, "0");
  return `0x${digits.slice(0, 6)}…${digits.slice(-6)}`;
};

const hash = (inputs: `0x${string}`[]): string => {
  const [a = 0n, b = 0n, c = 0n, d = 0n] = inputs.map(BigInt);
  return toHex(inputs.length === 2 ? poseidon2([a, b]) : poseidon4([a, b, c, d]));
};

/** The sample receipt with its amount rewritten, put through the real check. */
export function checkSample(thousandths: number): CheckText {
  const { note } = sampleReceipt(false);
  const sum = commitmentOf({ ...note, value: toHex(BigInt(thousandths) * 10n ** 15n) }, hash);
  const ok = BigInt(sum) === BigInt(note.commitment);
  return {
    example: true,
    job: "Logo design",
    amount: (thousandths / 1000).toFixed(3),
    claimed: ends(note.commitment),
    sum: ends(sum),
    ok,
    stamp: ok ? "MATCH" : "FORGED",
    reason: ok ? "THE NUMBERS AGREE" : "THE NUMBERS DIFFER",
  };
}
