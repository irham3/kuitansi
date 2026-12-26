import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { encodeDraft } from "../../core/invoice";
import type { InvoiceText } from "../desk/example";

const swap = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.18 } };

/** Turns the invoice on the pad into a link that anyone can read. */
export function DraftLink({ invoice, aside }: { invoice: InvoiceText; /** Set where another action comes first. */ aside?: true }) {
  const look = aside ? "btn soft" : "btn";
  const wanted = encodeDraft({ from: invoice.from, memo: invoice.job, amount: invoice.amount });
  const [made, setMade] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  // An edited invoice needs a new link.
  const code = made === wanted ? made : null;
  const link = code ? `${location.origin}${location.pathname}#/draft?i=${code}` : "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(link);
    } catch {
      // The browser refused. The link is selected, ready for the copy key.
      field.current?.select();
    }
  };

  return (
    <div className="make" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        {link ? (
          <motion.div key="link" {...swap}>
            <div className="made">
              <input ref={field} readOnly aria-label="Your invoice link" value={link} onFocus={(e) => e.target.select()} />
              <button type="button" className={look} onClick={() => void copy()}>
                {copied === link ? "Copied" : "Copy link"}
              </button>
            </div>
            <p>
              This is a draft. Your client can <a href={`#/draft?i=${code}`}>read it</a> but not pay it until you {aside ? "connect a wallet" : <a href={`#/request?i=${code}`}>connect a wallet</a>}.
            </p>
          </motion.div>
        ) : (
          <motion.div key="make" {...swap}>
            <button
              type="button"
              className={look}
              onClick={() => {
                setMade(wanted);
                setFailed(!wanted);
              }}
            >
              {aside ? "Make a draft link" : "Make this invoice link"}
            </button>
            <p>{failed && !wanted ? "Add your name and an amount above zero." : aside ? "Your client can read it now. You can connect a wallet later." : "Write your own details on the invoice first. No wallet needed."}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
