import type { Receipt, Verdict } from "../core/receipt";
import { bnb, short } from "./format";

const recipientText = {
  wallet: "",
  invoice: "Whoever wrote the invoice. Wallet not shown",
  unproven: "Not shown by this file alone",
};

/** The wallet a receipt names and proves, or an empty text. */
export const payeeOf = ({ note }: Receipt, verdict: Verdict): string =>
  verdict.recipient === "wallet" && note.ownerAddress ? `0x${BigInt(note.ownerAddress).toString(16).padStart(40, "0")}` : "";

/** What the receipt shows, and what it keeps back. */
export function Slip({ receipt, verdict }: { receipt: Receipt; verdict: Verdict }) {
  const { note, payment } = receipt;
  const wallet = payeeOf(receipt, verdict);
  return (
    <article className="slip panel" aria-label="What this receipt reveals">
      <h2>What this receipt reveals</h2>
      <dl>
        <dt>Amount</dt>
        <dd className="figure">{bnb(note.value)}</dd>
        {payment.memo && (
          <>
            <dt>For (typed by a person, not proven)</dt>
            <dd>{payment.memo}</dd>
          </>
        )}
        <dt>Paid to</dt>
        <dd>{wallet ? <code className="wrap">{wallet}</code> : recipientText[verdict.recipient]}</dd>
        {verdict.paidAt !== null && (
          <>
            <dt>Entered the pool</dt>
            <dd>{new Date(Number(verdict.paidAt) * 1000).toLocaleString()}</dd>
          </>
        )}
        <dt>Deposit tag</dt>
        <dd>
          <code>{short(note.label)}</code>
          <small>Two receipts with the same tag were paid from the same deposit.</small>
        </dd>
        <dt>Payer's wallet</dt>
        <dd className="kept">not in the file</dd>
        <dt>Payer's balance and other payments</dt>
        <dd className="kept">not in the file</dd>
      </dl>
    </article>
  );
}
