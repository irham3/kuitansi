import { poseidon2 } from "poseidon-lite/poseidon2";
import { poseidon4 } from "poseidon-lite/poseidon4";
import { toHex } from "viem";
import { commitmentOf } from "../../core/receipt";
import { sampleReceipt } from "../../core/sample";

export interface InvoiceText {
  from: string;
  job: string;
  amount: string;
}

export const exampleInvoice: InvoiceText = { from: "Studio Ayu", job: "Logo and brand sheet", amount: "0.25" };

/** All 64 digits of a number, without the prefix. */
export const digits = (value: string | bigint): string => BigInt(value).toString(16).padStart(64, "0");
/** Both ends of a long number, enough to see that two differ. */
export const ends = (value: string | bigint): string => `0x${digits(value).slice(0, 4)}…${digits(value).slice(-4)}`;

/** A real one-time code, worked out from a made-up wallet and a made-up secret. */
export const exampleCode = ends(poseidon2([0x7a3f000000000000000000000000000000c21en, 0x5a2d91c07be4n]));

const hash = (inputs: `0x${string}`[]): string => {
  const [a = 0n, b = 0n, c = 0n, d = 0n] = inputs.map(BigInt);
  return toHex(inputs.length === 2 ? poseidon2([a, b]) : poseidon4([a, b, c, d]));
};

export const SAMPLE_THOUSANDTHS = 5;

/** The sample receipt with its amount rewritten, put through the real sum. */
export function checkSample(thousandths: number): { stored: string; given: string } {
  const { note } = sampleReceipt(false);
  return { stored: digits(note.commitment), given: digits(commitmentOf({ ...note, value: toHex(BigInt(thousandths) * 10n ** 15n) }, hash)) };
}
