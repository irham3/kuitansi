import { motion } from "motion/react";

/** The four readers of one payment, and which lines each of them can read. */
const readers = [
  { id: "client", tab: "Client", sheet: "original", sees: ["from", "for", "amount"], note: "Your client gets your name, the job and the amount. Your wallet is not on it." },
  { id: "you", tab: "You", sheet: "pink", sees: ["from", "for", "amount", "tag"], note: "You see the money and which deposit funded it, not your client's wallet." },
  { id: "accountant", tab: "Accountant", sheet: "yellow", sees: ["for", "amount", "tag", "to"], note: "Your receipt proves this payment and names your wallet. Nothing else comes with it." },
  { id: "chain", tab: "Public", sheet: "black", sees: [], note: "The chain records that a transfer happened inside the pool, with no amount and no names." },
] as const;

function Field({ label, value, shown }: { label: string; value: string; shown: boolean }) {
  return (
    <div className="field">
      <dt>{label}</dt>
      <dd>
        <span aria-hidden={!shown}>{shown ? value : "0000000000"}</span>
        <motion.span className="ink" initial={false} animate={{ scaleX: shown ? 0 : 1 }} transition={{ duration: 0.28, ease: "easeInOut" }} aria-hidden="true" />
        {!shown && <span className="visually-hidden">hidden</span>}
      </dd>
    </div>
  );
}

export function Copies({ reader, onRead }: { reader: string; onRead: (id: string) => void }) {
  const current = readers.find((r) => r.id === reader) ?? readers[0];
  const sees: readonly string[] = current.sees;
  const has = (id: string) => sees.includes(id);
  return (
    <figure className="copies">
      <div className="tabs" role="group" aria-label="Read the invoice as">
        {readers.map((r) => (
          <button key={r.id} type="button" aria-pressed={r.id === current.id} onClick={() => onRead(r.id)}>
            {r.tab}
            {r.id === current.id && <motion.span className="marker" layoutId="reader" />}
          </button>
        ))}
      </div>
      <div className={`receipt ${current.sheet}`}>
        <p className="receipt-head">
          <span>Invoice</span>
          <small>Example, no. 0007</small>
        </p>
        <dl className="parties">
          <Field label="Billed by" value="Studio Ayu" shown={has("from")} />
          <Field label="Paid to wallet" value="0x7a3f…c21e" shown={has("to")} />
          <Field label="Payer's wallet" value="0x91be…04a7" shown={has("payer")} />
        </dl>
        <dl className="items">
          <Field label="For" value="Logo and brand sheet" shown={has("for")} />
          <Field label="Amount" value="0.25 BNB" shown={has("amount")} />
        </dl>
        <dl className="foot">
          <Field label="Deposit tag" value="0x0c97…e31d" shown={has("tag")} />
        </dl>
        <p className="paid-mark" aria-hidden="true">
          Paid · lunas
        </p>
      </div>
      <p className="reader-note" aria-live="polite">
        {current.note}
      </p>
    </figure>
  );
}
