import { motion } from "motion/react";

/** The four readers of one payment, and which lines each of them can read. */
const readers = [
  { id: "client", tab: "Client", sheet: "original", sees: ["from", "for", "amount"], note: "Your client gets your name, the job and the amount. Your wallet is not on it." },
  { id: "you", tab: "You", sheet: "pink", sees: ["from", "for", "amount", "tag"], note: "You see the money and which deposit funded it, not your client's wallet." },
  { id: "accountant", tab: "Accountant", sheet: "yellow", sees: ["for", "amount", "tag", "to"], note: "Your receipt proves this payment and names your wallet. Nothing else comes with it." },
  { id: "chain", tab: "Public", sheet: "black", sees: [], note: "The chain records that a transfer happened inside the pool, with no amount and no names." },
] as const;

const lines = [
  { id: "from", label: "Billed by", value: "Studio Ayu" },
  { id: "for", label: "For", value: "Logo and brand sheet" },
  { id: "amount", label: "Amount", value: "0.25 BNB" },
  { id: "to", label: "Paid to wallet", value: "0x7a3f…c21e" },
  { id: "tag", label: "Deposit tag", value: "0x0c97…e31d" },
  { id: "payer", label: "Payer's wallet", value: "0x91be…04a7" },
] as const;

export function Copies({ reader, onRead }: { reader: string; onRead: (id: string) => void }) {
  const current = readers.find((r) => r.id === reader) ?? readers[0];
  const sees: readonly string[] = current.sees;
  return (
    <figure className="copies">
      <div className="tabs" role="group" aria-label="Read the receipt as">
        {readers.map((r) => (
          <button key={r.id} type="button" aria-pressed={r.id === current.id} onClick={() => onRead(r.id)}>
            {r.tab}
            {r.id === current.id && <motion.span className="marker" layoutId="reader" />}
          </button>
        ))}
      </div>
      <div className={`receipt ${current.sheet}`}>
        <p className="receipt-head">
          <span>Kuitansi</span>
          <span>Example</span>
        </p>
        <dl>
          {lines.map((line) => {
            const shown = sees.includes(line.id);
            return (
              <div key={line.id}>
                <dt>{line.label}</dt>
                <dd>
                  <span aria-hidden={!shown}>{shown ? line.value : "0000000000"}</span>
                  <motion.span className="ink" initial={false} animate={{ scaleX: shown ? 0 : 1 }} transition={{ duration: 0.28, ease: "easeInOut" }} aria-hidden="true" />
                  {!shown && <span className="visually-hidden">hidden</span>}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
      <p className="reader-note" aria-live="polite">
        {current.note}
      </p>
    </figure>
  );
}
