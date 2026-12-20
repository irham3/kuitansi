import type { Receipt, Verdict } from "../core/receipt";
import { bnb, short } from "./format";

const recipientText = {
  wallet: "Wallet named in the receipt",
  invoice: "Holder of the invoice. Wallet not shown",
  unproven: "Not shown by this file alone",
};

/** The receipt as a paper slip: what it shows in ink, what it keeps back in carbon. */
export function Slip({ receipt, verdict }: { receipt: Receipt; verdict: Verdict }) {
  const { note, payment } = receipt;
  const wallet = verdict.recipient === "wallet" && note.ownerAddress ? `0x${BigInt(note.ownerAddress).toString(16).padStart(40, "0")}` : "";
  return (
    <article className="slip" aria-label="What this receipt reveals">
      <h2>What this receipt reveals</h2>
      <dl>
        <dt>Amount</dt>
        <dd className="figure">{bnb(note.value)}</dd>
        {payment.memo && (
          <>
            <dt>Memo (written by the issuer, not proven)</dt>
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
        <dt>Funding history tag</dt>
        <dd>
          <code>{short(note.label)}</code>
          <small>Two receipts with the same tag were paid from the same deposit.</small>
        </dd>
        <dt>Payer's wallet</dt>
        <dd className="carbon">not in the file</dd>
        <dt>Payer's balance and other payments</dt>
        <dd className="carbon">not in the file</dd>
      </dl>
    </article>
  );
}
