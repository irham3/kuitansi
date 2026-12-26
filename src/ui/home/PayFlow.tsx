import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Clock } from "@phosphor-icons/react/dist/csr/Clock";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useState } from "react";
import { formatEther, parseEther } from "viem";
import { Choice } from "../Choice";
import type { InvoiceText } from "../desk/example";
import { Say } from "../Say";

/** 0xbow's quote on 23 December 2026, plus the 20% margin the app keeps. */
const FEE = 79_200_000_000_000n;

function received(amount: string): string {
  const value = parseEther(amount || "0") - FEE;
  return formatEther(value > 0n ? value : 0n);
}

function stepsFor(funded: boolean, paid: boolean) {
  return [
    ["Connect a wallet", "Your client's own wallet", true],
    ["Put BNB in the pool", funded ? "Done earlier. This deposit is public" : "The deposit is public, so make it larger than the invoice", funded],
    ["Wait for approval", funded ? "Approved by 0xbow" : "Usually under an hour, up to 7 days", funded],
    ["Pay privately", paid ? "Sent through the relayer" : funded ? "The proof is made on your client's device" : "Opens after approval", paid],
  ] as const;
}

export function PayFlow({ invoice }: { invoice: InvoiceText }) {
  const [funded, setFunded] = useState(true);
  const [paid, setPaid] = useState(false);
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
            <code>/#/pay?i=…</code>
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
              onChange={(answer) => {
                setFunded(answer === "yes");
                setPaid(false);
              }}
              options={[
                ["yes", "Yes"],
                ["no", "Not yet"],
              ]}
            />
            <ol className="steps">
              {stepsFor(funded, paid).map(([name, note, done]) => (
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
            <button type="button" className="btn" disabled={!funded} onClick={() => setPaid(!paid)}>
              {paid ? "Start over" : funded ? "Pay privately" : "Waiting for approval"}
            </button>
          </div>
        </div>
        <div className="win mine">
          <div className="bar">
            <b>Your screen</b>
            <span>Invoices</span>
          </div>
          <div className="win-body">
            <div className="inv" aria-live="polite">
              <div>
                <b>{invoice.job}</b>
                <small>
                  <Say text={paid ? "Paid in full, client's wallet not shown" : "Waiting for payment"} />
                </small>
              </div>
              <strong>{amount} BNB</strong>
            </div>
            <div className={paid ? "fold open" : "fold"} onTransitionEnd={(e) => e.propertyName === "grid-template-rows" && ScrollTrigger.refresh()}>
              <div>
                <p>Send it to any address you like. The relayer pays the network fee and takes it from the payment.</p>
                <dl className="fee">
                  <div>
                    <dt>In the pool</dt>
                    <dd>{amount} BNB</dd>
                  </div>
                  <div>
                    <dt>Relayer fee, with margin</dt>
                    <dd>{formatEther(FEE)} BNB</dd>
                  </div>
                  <div>
                    <dt>You receive</dt>
                    <dd>{received(amount)} BNB</dd>
                  </div>
                </dl>
                <small>Fee quoted by 0xbow's relayer on 23 December 2026. Withdrawals are public.</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
