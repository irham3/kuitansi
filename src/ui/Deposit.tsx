import { Plain } from "../core/plain";
import { useState } from "react";
import { parseEther, toHex } from "viem";
import { BNB } from "../pool/bnb";
import { chain } from "../pool/chain";
import { cleanAmount } from "./desk/Sheet";
import { bnb } from "./format";
import { settle } from "./sent";
import { TaskStatus } from "./TaskStatus";
import { TxLink } from "./TxLink";
import { useTask } from "./useTask";
import type { Connected } from "./wallet";

/** Puts BNB in the pool. `after` reads the account again and reports its own trouble. */
export function Deposit({ wallet, main, after }: { wallet: Connected; /** True when this is the next thing to do on the page. */ main?: boolean; after: () => Promise<void> }) {
  const task = useTask();
  const [amount, setAmount] = useState("");

  const deposit = (form: HTMLFormElement) =>
    task.run("Waiting for your wallet, then for BNB Chain", async () => {
      const value = parseEther(amount);
      if (value < BNB.minDeposit) throw new Plain(`The pool takes ${bnb(BNB.minDeposit)} or more at a time.`);
      const holds = await chain.getBalance({ address: wallet.address });
      if (holds <= value) throw new Plain(`This wallet holds ${bnb(holds)}. It needs ${bnb(value)} and a little more for the network fee. Nothing was sent.`);
      const txHash = settle(wallet.address, await wallet.session.deposit({ tokenId: BNB.native, value: toHex(value) }));
      setAmount("");
      // Clears the mark that says a required field is empty.
      form.reset();
      void after();
      return (
        <>
          {bnb(value)} is in the pool, waiting for approval. <TxLink hash={txHash} />
        </>
      );
    });

  return (
    <form
      className="panel"
      onSubmit={(event) => {
        event.preventDefault();
        void deposit(event.currentTarget);
      }}
    >
      <h2>Add funds to the pool</h2>
      <p>
        Your deposit is public, and 0xbow checks it before you can spend it. That usually takes under an hour and can take 7 days. Put in more than one invoice needs, so the two sums do not match. The rest stays yours.
      </p>
      <p>
        This is real BNB on BNB Chain, so start with a small sum. Your wallet shows the network fee before you agree. While the deposit waits for approval you can still take it back on the Account page.
      </p>
      <label>
        Amount in BNB, {bnb(BNB.minDeposit)} or more
        <input name="value" required inputMode="decimal" pattern="\d+(\.\d{1,18})?" title="A number such as 0.02" value={amount} onChange={(e) => setAmount(cleanAmount(e.target.value))} />
      </label>
      <button className={main ? "btn" : "quiet"} disabled={!!task.busy}>
        Deposit
      </button>
      <TaskStatus task={task} />
    </form>
  );
}
