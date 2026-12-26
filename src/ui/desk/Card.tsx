import { AnimatePresence, motion } from "motion/react";

export type CardRow = [label: string, value: string, look?: "none" | "mono"];

/** The dark card: what the public chain knows. */
export function Card({ title, rows }: { title: string; rows: CardRow[] }) {
  return (
    <>
      <img src="/brand/partners/bnb-chain-logo.svg" alt="BNB Chain" width="148" height="26" />
      <h2>{title}</h2>
      <dl>
        <AnimatePresence mode="popLayout" initial={false}>
          {rows.map(([label, value, look], i) => (
            <motion.div key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.3, delay: i * 0.05 }}>
              <dt>{label}</dt>
              <dd className={look}>{value}</dd>
            </motion.div>
          ))}
        </AnimatePresence>
      </dl>
    </>
  );
}

const publicTitle = "What the public can look up";

/** The public record of a payment that went through the relayer. */
export function PublicRecord({ paid }: { paid: boolean }) {
  return (
    <Card
      title={publicTitle}
      rows={paid ? [["Sent by", "0xbow's relayer"], ["Client", "Not shown", "none"], ["You", "Not shown", "none"], ["Amount", "Not shown", "none"]] : [["This invoice", "Nothing yet", "none"]]}
    />
  );
}

/** The public record of a plain transfer from wallet to wallet. */
export function PlainRecord({ amount }: { amount: string }) {
  return (
    <Card
      title={publicTitle}
      rows={[["From your client", "0x91be…04a7", "mono"], ["To your wallet", "0x7a3f…c21e", "mono"], ["Paid", `${amount} BNB`], ["Also in your wallet", "12.4 BNB and 3 other clients"]]}
    />
  );
}
