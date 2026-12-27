import { Plain } from "../core/plain";

export const WRONG_NETWORK = "Kuitansi works on BNB Chain only. Switch the network in your wallet, then connect again.";

const DECLINED = "You declined it in your wallet. Nothing was sent.";
const TOO_LITTLE = "This wallet does not hold enough BNB for the amount and the network fee. Add BNB, then try again.";
const ANSWER_FIRST = "Your wallet has a request open. Answer it there first.";

const known: [RegExp, string][] = [
  [new RegExp(WRONG_NETWORK), WRONG_NETWORK],
  [/user (rejected|denied)|request rejected|rejected the request/i, DECLINED],
  [/insufficient funds|exceeds the balance/i, TOO_LITTLE],
  [/does not match the target chain|chain mismatch/i, WRONG_NETWORK],
  [/at-rest decryption failed/i, "The passphrase does not open this backup. Check it and try again."],
  [/request already pending|already processing/i, ANSWER_FIRST],
  [/transaction reverted/i, "The transaction did not go through on BNB Chain. Your money did not move. Only the network fee was spent."],
  [/tim(ed|e) ?out|aborted/i, "The answer took too long. Check your connection and try again."],
  [/failed to fetch|http request failed|network ?error|load failed/i, "The network did not answer. Check your connection and try again."],
];

/** Turns a wallet or network failure into one sentence that says what to do. */
export function explain(cause: unknown): string {
  const seen: string[] = [];
  for (let at: unknown = cause; at instanceof Error && seen.length < 6; at = at.cause) {
    if (at instanceof Plain) return at.message;
    seen.push(at.message);
  }
  const all = seen.join("\n") || String(cause);
  return known.find(([sign]) => sign.test(all))?.[1] ?? "That did not work, and we do not know why. Load the page again and look at your account before you try once more.";
}

export const wasDeclined = (cause: unknown): boolean => explain(cause) === DECLINED;

/** True when the wallet surely sent nothing. */
export const neverLeft = (cause: unknown): boolean => [DECLINED, WRONG_NETWORK, TOO_LITTLE, ANSWER_FIRST].includes(explain(cause));

/** The page already tells the whole story, so the console stays quiet. */
export const isExpected = (cause: unknown): boolean => (cause instanceof Plain && cause.cause === undefined) || wasDeclined(cause);
