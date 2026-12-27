import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Clock } from "@phosphor-icons/react/dist/csr/Clock";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useState } from "react";
import { Choice } from "../Choice";
import type { InvoiceText } from "../desk/example";
import { Say } from "../Say";

function stepsFor(funded: boolean) {
  return [
    ["Connect a wallet", "Your client's own wallet", true],
    ["Put BNB in the pool", funded ? "Done earlier. This deposit is public" : "The deposit is public, so make it larger than the invoice", funded],
    ["Wait for approval", funded ? "Approved by 0xbow" : "Usually under an hour, up to 7 days", funded],
    ["Pay privately", funded ? "Proved on your client's device, sent by the relayer" : "Opens after approval", funded],
  ] as const;
}

export function PayFlow({ invoice }: { invoice: InvoiceText }) {
  const [funded, setFunded] = useState(true);
  const amount = invoice.amount || "0";
  return (
    <section id="how" className="how">
      <div className="intro">
        <h2>Your client opens a link and pays from a shared pool</h2>
        <p>
          The pool is <img src="/brand/partners/privacypools-logo.svg" alt="" width="22" height="22" /> Privacy Pools v2 by 0xbow. Kuitansi writes the invoice, prepares the payment and finds it on your side.
        </p>
      </div>
      <div className="stage">
        <div className="win client">
          <div className="bar">
            <b>Your client's screen</b>
            <span>Example</span>
          </div>
          <div className="win-body">
            <div className="bill">
              <span>{invoice.from}</span>
              <strong>{amount} BNB</strong>
              <span>{invoice.job}</span>
            </div>
            <Choice
              legend="Does your client already have money in the pool?"
              value={funded ? "yes" : "no"}
              onChange={(answer) => setFunded(answer === "yes")}
              options={[
                ["yes", "Yes"],
                ["no", "Not yet"],
              ]}
            />
            <ol className="steps">
              {stepsFor(funded).map(([name, note, done]) => (
                <li key={name} className={done ? "" : "wait"}>
                  <i>{done ? <Check weight="bold" /> : <Clock weight="bold" />}</i>
                  <div>
                    <b>{name}</b>
                    <small>
                      <Say text={note} />
                    </small>
                  </div>
                </li>
              ))}
            </ol>
            <a className="btn" href="#/pay">
              Open an invoice you were sent
            </a>
          </div>
        </div>
        <div className="win mine">
          <div className="bar">
            <b>Your screen</b>
            <span>Example</span>
          </div>
          <div className="win-body">
            <div className="inv" aria-live="polite">
              <div>
                <b>{invoice.job}</b>
                <small>
                  <Say text={funded ? "Paid in full, client's wallet not shown" : "Waiting for payment"} />
                </small>
              </div>
              <strong>{amount} BNB</strong>
            </div>
            <div className={funded ? "fold open" : "fold"} onTransitionEnd={(e) => e.propertyName === "grid-template-rows" && ScrollTrigger.refresh()}>
              <div>
                <p>Withdraw it to any address you like. The relayer pays the network fee and takes it from the payment. You see its fee before anything is sent. Withdrawals are public.</p>
              </div>
            </div>
            <a className="btn soft" href="#/account">
              Open your account
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
