import { useEffect, useRef, useState } from "react";
import { PlainRecord, PublicRecord } from "../desk/Card";
import { Desk, type Ink } from "../desk/Desk";
import { exampleCode, type InvoiceText } from "../desk/example";
import { AmountInput, PayTo, SheetHead, SheetRow } from "../desk/Sheet";
import { Say } from "../Say";
import { Choice } from "../Choice";
import { useStill } from "../smooth";

type Way = "kuitansi" | "plain";

export function Hero({ invoice, typed, write }: { invoice: InvoiceText; /** True once the visitor wrote on the pad. */ typed: boolean; write: (change: Partial<InvoiceText>) => void }) {
  const [way, setWay] = useState<Way>("kuitansi");
  const [ink, setInk] = useState<Ink | null>(null);
  const timer = useRef(0);
  const still = useStill();
  const plain = way === "plain";
  const amount = invoice.amount || "0";
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Desk
      className="hero"
      ink={ink}
      under={plain ? "straight to your wallet" : "inside the private pool"}
      onReady={() => {
        // The first view ends in a result without a click.
        timer.current = window.setTimeout(() => setInk({ text: "PAID" }), still ? 0 : 700);
      }}
      sheet={
        <>
          <SheetHead title="Invoice" whose="Your client's copy" />
          <SheetRow label="Billed by">
            <input value={invoice.from} maxLength={22} onChange={(e) => write({ from: e.target.value })} />
          </SheetRow>
          <SheetRow label="For">
            <input value={invoice.job} maxLength={24} onChange={(e) => write({ job: e.target.value })} />
          </SheetRow>
          <PayTo code={plain ? "0x7a3f…c21e" : exampleCode} note={plain ? "Your wallet, 12.4 BNB inside" : "One-time code, not a wallet"} />
          <AmountInput value={invoice.amount} maxLength={6} onChange={(amount) => write({ amount })} />
        </>
      }
      foot={() => (
        <div className="sheet-foot">
          <small>An example. Type yours over it.</small>
        </div>
      )}
      card={(landed) => (landed && plain ? <PlainRecord amount={amount} /> : <PublicRecord paid={landed} />)}
    >
      <div className="say">
        <h1>Get paid in BNB without showing your wallet</h1>
        <p className="lead">
          Send an invoice link. Your client pays through a private pool, and you get a receipt that proves it.
        </p>
        <div className="start">
          <a className="btn" href="#/request">
            {typed ? "Continue your invoice" : "Write your invoice"}
          </a>
          <a className="btn soft" href="#/pay">
            Pay an invoice
          </a>
        </div>
        <Choice<Way>
          legend="How does your client pay?"
          value={way}
          onChange={setWay}
          options={[
            ["kuitansi", "With Kuitansi"],
            ["plain", "Plain transfer"],
          ]}
        />
        <div className="result" aria-live="polite">
          <strong>
            <Say text={plain ? "Your client can look up your wallet" : "Your wallet stays private"} />
          </strong>
        </div>
      </div>
    </Desk>
  );
}
