import { useState } from "react";
import { Say } from "../Say";

const deposits = [
  {
    amount: "0.5 BNB",
    note: "Never used",
    seen: "Public deposit",
    risk: "Hard to connect to your invoice",
    why: "The deposit is larger than the invoice and has paid nobody else, so neither the sum nor the tag gives a match.",
    act: "Nothing to change. Withdraw a different sum later, not straight away.",
  },
  {
    amount: "0.25 BNB",
    note: "Same as the invoice",
    seen: "Public deposit",
    risk: "The matching sum is a hint",
    why: "Anyone can see 0.25 BNB go in. If 0.25 BNB comes out soon after, the two are easy to pair.",
    act: "Ask your client to deposit more than the invoice.",
  },
  {
    amount: "1 BNB",
    note: "Already paid someone else",
    seen: "Tag 0x0c97…e31d",
    risk: "Two payees could find each other",
    why: "Receipts paid from one deposit carry the same tag. Two people who compare receipts learn they share a client.",
    act: "Kuitansi warns your client before they pay. A fresh deposit avoids it.",
  },
] as const;

export function Limits() {
  const [picked, setPicked] = useState(0);
  const { risk, why, act } = deposits[picked] ?? deposits[0];
  return (
    <section id="limits" className="limits">
      <div className="intro">
        <h2>What can still give you away</h2>
        <p>Deposits are public, so it matters which one your client pays from. Pick one.</p>
      </div>
      <div className="choose">
        <fieldset className="ledger">
          <legend className="visually-hidden">Your client's deposits for a 0.25 BNB invoice</legend>
          {deposits.map(({ amount, note, seen }, i) => (
            <label key={amount}>
              <input type="radio" name="deposit" checked={i === picked} onChange={() => setPicked(i)} />
              <span>
                <b>{amount}</b>
                <small>{note}</small>
              </span>
              <em>{seen}</em>
            </label>
          ))}
        </fieldset>
        <div className="advice" aria-live="polite">
          <strong>
            <Say text={risk} />
          </strong>
          <p>
            <Say text={why} />
          </p>
          <p>
            <Say text={act} />
          </p>
        </div>
      </div>
    </section>
  );
}
