import { useEffect, useRef, useState } from "react";
import { encodeDraft } from "../../core/invoice";
import { PlainRecord, PublicRecord } from "../desk/Card";
import { Desk, type Ink } from "../desk/Desk";
import { exampleCode, exampleInvoice, type InvoiceText } from "../desk/example";
import { AmountInput, PayTo, SheetHead, SheetRow } from "../desk/Sheet";
import { Say } from "../Say";
import { Choice } from "../Choice";
import { useStill } from "../smooth";

type Way = "kuitansi" | "plain";

export function Hero({ invoice, write }: { invoice: InvoiceText; write: (change: Partial<InvoiceText>) => void }) {
  const [way, setWay] = useState<Way>("kuitansi");
  const [ink, setInk] = useState<Ink | null>(null);
  const timer = useRef(0);
  const still = useStill();
  const plain = way === "plain";
  const amount = invoice.amount || "0";
  const own = invoice !== exampleInvoice && encodeDraft({ from: invoice.from, memo: invoice.job, amount: invoice.amount });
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
          <small>An example. Type over it and your words go with you.</small>
        </div>
      )}
      card={(landed) => (landed && plain ? <PlainRecord amount={amount} /> : <PublicRecord paid={landed} />)}
    >
      <div className="say">
        <h1>Get paid in BNB without showing your wallet</h1>
        <p className="lead">
          Send your client an invoice link. They pay through Privacy Pools v2 and never get your address, and you still get a receipt you can prove.
        </p>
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
          <p>
            {plain
              ? "The address on the invoice shows them your balance and who else pays you."
              : `Your client reads your name, the job and ${amount} BNB. The public record of the payment has none of it.`}
          </p>
        </div>
        <div className="make">
          <a className="btn" href={own ? `#/request?i=${own}` : "#/request"}>
            {own ? "Continue with this invoice" : "Write your invoice"}
          </a>
          <p>
            Were you sent one? <a href="#/pay">Pay an invoice</a> or <a href="#/verify">check a receipt</a>.
          </p>
        </div>
      </div>
    </Desk>
  );
}
