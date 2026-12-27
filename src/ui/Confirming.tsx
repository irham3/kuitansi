import { useEffect, useEffectEvent, useState } from "react";
import type { Address } from "viem";
import { outcomeOf, type Outcome } from "../pool/chain";
import { forgetSent, lastSent } from "./sent";
import { TxLink } from "./TxLink";

const EVERY_MS = 3_000;
/** A wallet that was asked this long ago, and still has sent nothing, was closed with the page. */
const ASKED_MS = 45_000;
/** After this long a wallet has usually dropped or replaced it. */
const LOST_MS = 180_000;

/** Stands in for the page's actions until a transaction from before a reload has an outcome. */
export function Confirming({ address, after }: { address: Address; after: (outcome: Outcome) => Promise<void> }) {
  const [sent] = useState(() => lastSent(address));
  const [lost, setLost] = useState(false);
  const look = useEffectEvent(async () => {
    if (!sent) return forgetSent(address);
    const outcome = await outcomeOf(sent, address);
    const age = Date.now() - sent.at;
    if (outcome === "waiting" || (outcome === "never sent" && age < ASKED_MS)) return setLost(age > LOST_MS);
    await after(outcome);
    forgetSent(address);
  });
  useEffect(() => {
    let timer = 0;
    let gone = false;
    const next = async () => {
      await look().catch((cause: unknown) => console.warn("BNB Chain did not answer. Asking again.", cause));
      if (!gone) timer = window.setTimeout(() => void next(), EVERY_MS);
    };
    void next();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <section className="panel">
      <h2>{sent?.hash ? "Sent, not confirmed yet" : "Checking your last transaction"}</h2>
      <p>
        {sent?.hash ? "BNB Chain has not confirmed the transaction your wallet sent." : "The page closed while your wallet was sending. We are checking whether it went out, which takes up to a minute."} Do not
        send it again. This page carries on by itself.
      </p>
      {sent?.hash && <TxLink hash={sent.hash} />}
      {lost && (
        <>
          <p className="aside">This takes longer than usual. If you cancelled or replaced it in your wallet, carry on.</p>
          <button type="button" className="quiet" onClick={() => forgetSent(address)}>
            I cancelled it in my wallet
          </button>
        </>
      )}
    </section>
  );
}
