import { motion } from "motion/react";

const stops = ["Payer's wallet", "Privacy Pools v2", "Your accountant"] as const;

/** What the public chain records at each step, with example values. */
const records = [
  { what: "Deposit", from: "0x91be…04a7", amount: "0.5 BNB", hidden: false },
  { what: "Transfer in pool", from: "hidden", amount: "hidden", hidden: true },
  { what: "Receipt check", from: "nothing written", amount: "nothing written", hidden: true },
] as const;

const slip = [
  { at: "0%", text: "0.5 BNB" },
  { at: "50%", text: "0.25 BNB" },
  { at: "100%", text: "receipt" },
] as const;

export function Flow({ step }: { step: number }) {
  const record = records[step] ?? records[0];
  const token = slip[step] ?? slip[0];
  return (
    <figure className="flow" aria-label="Example: where the money is at this step and what the public sees">
      <div className="rail" aria-hidden="true">
        <div className="span">
          <motion.div className="carrier" initial={false} animate={{ x: token.at }} transition={{ type: "spring", visualDuration: 0.5, bounce: 0.15 }}>
            <span className={step === 1 ? "token dark" : "token"}>{step === 1 ? "▮▮▮▮" : token.text}</span>
          </motion.div>
        </div>
      </div>
      <ol className="stops">
        {stops.map((stop, index) => (
          <li key={stop} className={index === step ? "here" : ""}>
            {stop}
          </li>
        ))}
      </ol>
      <motion.dl key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <p className="flow-head">What the public chain shows</p>
        <div>
          <dt>Event</dt>
          <dd>{record.what}</dd>
        </div>
        <div>
          <dt>Wallet</dt>
          <dd className={record.hidden ? "muted" : "exposed"}>{record.from}</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd className={record.hidden ? "muted" : "exposed"}>{record.amount}</dd>
        </div>
      </motion.dl>
    </figure>
  );
}
