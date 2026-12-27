import { useState } from "react";
import { parseEther, toHex } from "viem";
import { BNB } from "../pool/bnb";
import { cleanAmount } from "./desk/Sheet";
import { bnb } from "./format";
import { TaskStatus } from "./TaskStatus";
import { TxLink } from "./TxLink";
import { useTask } from "./useTask";
import type { Connected } from "./wallet";

/** Puts BNB in the pool. `after` reads the account again and reports its own trouble. */
export function Deposit({ wallet, after }: { wallet: Connected; after: () => Promise<void> }) {
  const task = useTask();
  const [amount, setAmount] = useState("");

  const deposit = (form: HTMLFormElement) =>
    task.run("Waiting for your wallet, then for BNB Chain", async () => {
      const value = parseEther(amount);
      if (value < BNB.minDeposit) throw new Error(`The pool takes ${bnb(BNB.minDeposit)} or more at a time.`);
      const { txHash } = await wallet.session.deposit({ tokenId: BNB.native, value: toHex(value) });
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
        Deposits are public and checked before they can be spent. That usually takes under an hour and can take 7 days. Deposit more than one invoice, and before you need it.
      </p>
      <label>
        Amount in BNB, {bnb(BNB.minDeposit)} or more
        <input name="value" required inputMode="decimal" pattern="\d+(\.\d{1,18})?" title="A number such as 0.02" value={amount} onChange={(e) => setAmount(cleanAmount(e.target.value))} />
      </label>
      <button className="quiet" disabled={!!task.busy}>
        Deposit
      </button>
      <TaskStatus task={task} />
      {task.error && <p className="aside">Not sure it failed? Look at your wallet's activity before you deposit again.</p>}
    </form>
  );
}
