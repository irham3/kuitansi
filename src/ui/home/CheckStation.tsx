import NumberFlow from "@number-flow/react";
import { ArrowCounterClockwise } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { PencilSimple } from "@phosphor-icons/react/dist/csr/PencilSimple";
import * as Slider from "@radix-ui/react-slider";
import { useState } from "react";
import { checkSample } from "../desk/sampleCheck";
import { showOnDesk } from "../desk/state";
import { Swap } from "../Swap";

const HONEST = 5;

export function CheckStation() {
  const [amount, setAmount] = useState(HONEST);
  const honest = amount === HONEST;
  const change = (next: number) => {
    setAmount(next);
    showOnDesk({ check: checkSample(next) });
  };
  return (
    <section id="check" className="station">
      <div className="say">
        <h2>Change the amount and the receipt fails</h2>
        <p className="amount">
          <NumberFlow value={amount / 1000} format={{ minimumFractionDigits: 3 }} />
          <span>BNB</span>
        </p>
        <Slider.Root className="rule" min={1} max={20} step={1} value={[amount]} onValueChange={([next]) => next !== undefined && change(next)}>
          <Slider.Track className="ruler">
            <i />
          </Slider.Track>
          <Slider.Thumb className="nib" aria-label="Amount on the receipt, in thousandths of a BNB" />
        </Slider.Root>
        <Swap text={honest ? "The sum gives the number the pool stored" : "The sum gives another number, so your accountant sees it was edited"} />
        <button className="press" type="button" onClick={() => change(honest ? 20 : HONEST)}>
          {honest ? "Edit the amount" : "Put it back"}
          {honest ? <PencilSimple weight="fill" /> : <ArrowCounterClockwise weight="bold" />}
        </button>
        <small>
          Sample from our test copy of BNB Chain. <a href="#/verify">Check your own receipt</a>
        </small>
      </div>
    </section>
  );
}
