import { ArrowCounterClockwise } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { Stamp } from "@phosphor-icons/react/dist/csr/Stamp";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { motion } from "motion/react";
import { readers } from "../desk/paper";
import { showOnDesk, useDesk, type ReaderId } from "../desk/state";
import { Swap } from "../Swap";

export function Hero() {
  const { mark, reader } = useDesk();
  const paid = mark === "paid";
  const note = readers.find((r) => r.id === reader)?.note ?? "";
  const next = paid ? "Everyone else sees a payment with no wallets and no amount" : "Pay it to see what everyone else can read";
  return (
    <section id="top" className="hero">
      <div className="say">
        <h1>
          <span>Send an invoice. </span>
          <span>Get paid in BNB. </span>
          <span>Keep your wallet private</span>
        </h1>
        <p>
          For freelancers and small studios paid in crypto. Your client never learns your address<span className="more">, and the payment shows no names or amounts in public</span>
        </p>
        <a className="ticket" href="#/request">
          Create an invoice
          <ArrowRight weight="bold" />
        </a>
      </div>
      <noscript>
        <img className="still" src="/invoice.jpg" width="1200" height="1138" alt="An invoice for 0.25 BNB with the wallet blocked out, above the public record of the payment, which hides the wallets and the amount" />
      </noscript>
      <div className="tray">
        <Swap text={`${note}. ${next}`} />
        <div className="controls">
          <button className="press" type="button" onClick={() => showOnDesk({ mark: paid ? "none" : "paid" })}>
            {paid ? <ArrowCounterClockwise weight="bold" /> : <Stamp weight="fill" />}
            {paid ? "Start over" : "Pay the example"}
          </button>
          <ToggleGroup.Root
            className="stubs"
            type="single"
            value={reader}
            onValueChange={(id) => id && showOnDesk({ reader: id as ReaderId })}
            aria-label="Read the invoice as"
          >
            {readers.map((r) => (
              <ToggleGroup.Item key={r.id} value={r.id} asChild>
                <motion.button className={`stub ${r.id}`} whileHover={{ y: -5 }} whileTap={{ y: 3 }} initial={false} animate={{ y: reader === r.id ? -9 : 0 }}>
                  {r.tab}
                </motion.button>
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>
        </div>
      </div>
    </section>
  );
}
