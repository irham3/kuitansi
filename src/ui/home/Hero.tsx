import { Pause } from "@phosphor-icons/react/dist/csr/Pause";
import { Play } from "@phosphor-icons/react/dist/csr/Play";
import { useEffect, useRef, useState } from "react";
import { PlainRecord, PublicRecord } from "../desk/Card";
import { Desk, type Ink } from "../desk/Desk";
import { exampleCode, type InvoiceText } from "../desk/example";
import { AmountInput, PayTo, SheetHead, SheetRow } from "../desk/Sheet";
import { Say } from "../Say";
import { Choice } from "../Choice";
import { setStill, useStill } from "../smooth";

type Way = "kuitansi" | "plain";

export function Hero({ invoice, write }: { invoice: InvoiceText; write: (change: Partial<InvoiceText>) => void }) {
  const [way, setWay] = useState<Way>("kuitansi");
  const [ink, setInk] = useState<Ink | null>(null);
  const timer = useRef(0);
  const still = useStill();
  const plain = way === "plain";
  const amount = invoice.amount || "0";
  const pay = () => {
    clearTimeout(timer.current);
    setInk(ink ? null : { text: "PAID" });
  };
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
      foot={(busy) => (
        <div className="sheet-foot">
          <button type="button" className="btn" onClick={pay} disabled={busy}>
            {ink && !busy ? "Start over" : "Pay this invoice"}
          </button>
          <small>An example. Edit any line, nothing is sent</small>
        </div>
      )}
      card={(landed) => (landed && plain ? <PlainRecord amount={amount} /> : <PublicRecord paid={landed} />)}
    >
      <div className="say">
        <h1>Get paid in BNB without showing your wallet</h1>
        <p className="lead">
          Kuitansi turns an invoice into a link your client pays through Privacy Pools v2. They never get your address, and you still get a receipt you can prove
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
              ? "The address on the invoice shows them your balance and who else pays you"
              : `Your client reads your name, the job and ${amount} BNB. The public record of the payment has none of it`}
          </p>
        </div>
      </div>
      <div className="foot">
        <p className="uses">
          Uses <img src="/brand/partners/privacypools-logo.svg" alt="" width="26" height="26" /> Privacy Pools v2 by 0xbow
        </p>
        <button className="quiet pause" type="button" aria-label={still ? "Play motion" : "Pause motion"} onClick={() => setStill(!still)}>
          {still ? <Play weight="fill" /> : <Pause weight="fill" />}
          <span>{still ? "Play motion" : "Pause motion"}</span>
        </button>
      </div>
    </Desk>
  );
}
