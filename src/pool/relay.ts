import { Plain } from "../core/plain";
import type { Address } from "viem";
import { BNB } from "./bnb";

type Operation = "transfer" | "receive";
// A fee estimate needs a recipient, and the relayer has no reason to learn ours early.
const NOBODY = "0x000000000000000000000000000000000000dEaD";

/** What the relayer would charge now, without committing to anything. */
export async function estimateFee(operation: Operation, amount: bigint): Promise<bigint> {
  const response = await fetch(`${BNB.relayerUrl}/v1/quote/evm/${BNB.chainId}/${operation}`, {
    signal: AbortSignal.timeout(20_000),
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ asset: BNB.native satisfies Address, commit: false, inputs: 1, ...(operation === "receive" && { recipient: NOBODY, extraGas: false, amount: amount.toString() }) }),
  });
  if (!response.ok) throw new Plain("The relayer did not name a fee. Nothing was sent. Try again in a minute.");
  const { feeAmount } = (await response.json()) as { feeAmount: string };
  return BigInt(feeAmount);
}

/** The fee with a fifth on top, so a gas price change between two quotes does not break the payment. */
export const withMargin = (fee: bigint): bigint => (fee * 6n) / 5n;

/** The relayer takes its fee on top of the amount, so a whole note can never leave. */
export function withdrawable(value: bigint, fee: bigint): bigint {
  if (fee < value && fee * 5n > value) throw new Plain("The relayer asks for more than a fifth of this sum. Nothing was sent. Try again later.");
  const amount = value - withMargin(fee);
  if (amount <= 0n) throw new Plain("This sum is smaller than the relayer's fee, so it cannot leave on its own.");
  return amount;
}

interface Quoted {
  selectedQuote: { quote: { feeCommitment: { expiration: number; feeAmount: string } } };
}

/** The person agreed to a fee. A later quote may move by the margin and no further. */
export const withinAgreed = (option: Quoted, agreed: bigint): boolean => BigInt(option.selectedQuote.quote.feeCommitment.feeAmount) <= withMargin(agreed);

/** The proof is made again when sending, so a quote needs this long left. */
const NEEDED_MS = 40_000;
export const isFresh = (option: Quoted, now = Date.now()): boolean => option.selectedQuote.quote.feeCommitment.expiration - now > NEEDED_MS;

/**
 * Quotes last about a minute. The first call can spend that long downloading
 * circuits, so ask once more when little time is left.
 */
export async function freshOption<T extends Quoted>(prepare: () => Promise<T | undefined>): Promise<T> {
  let option = await prepare();
  if (option && !isFresh(option)) option = await prepare();
  if (!option) throw new Plain("No relayer can take this right now. Nothing was sent. Try again in a minute.");
  return option;
}
