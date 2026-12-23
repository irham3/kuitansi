import { ArrowCounterClockwise } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { showOnDesk, useDesk } from "../desk/state";
import { Swap } from "../Swap";

const steps = [
  { say: "Your client holds two coins. The public record is still empty", act: "Deposit 0.5 BNB" },
  { say: "The deposit is public: anyone can read the wallet and the amount", act: "Pay the 0.25 invoice" },
  { say: "The coin is yours now. The public record hides both wallets and the amount", act: "Start again" },
] as const;

export function PoolStation() {
  const { pool } = useDesk();
  const step = steps[pool];
  return (
    <section id="how" className="station">
      <div className="say">
        <h2>Money goes in public and changes hands in private</h2>
        <p className="more">Many people keep coins in one pool, so nobody outside can tell which coin paid which invoice</p>
        <Swap text={step.say} />
        <button className="press" type="button" onClick={() => showOnDesk({ pool: pool === 2 ? 0 : pool === 1 ? 2 : 1 })}>
          {step.act}
          {pool === 2 ? <ArrowCounterClockwise weight="bold" /> : <ArrowRight weight="bold" />}
        </button>
        <small>Example amounts. You can withdraw to any wallet, and withdrawals are public</small>
      </div>
    </section>
  );
}
