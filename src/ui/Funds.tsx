import { Plain } from "../core/plain";
import type { Note } from "@0xbow/privacy-pools-v2-sdk";
import { useState } from "react";
import { isAddress, toHex } from "viem";
import { BNB } from "../pool/bnb";
import { landed } from "../pool/chain";
import { estimateFee, freshOption, withdrawable, withinAgreed } from "../pool/relay";
import { bnb, cost, holding, short } from "./format";
import { settle } from "./sent";
import { TaskStatus } from "./TaskStatus";
import { TxLink } from "./TxLink";
import { useTask } from "./useTask";
import type { Connected } from "./wallet";

const states: Record<string, string> = {
  ACTIVE: "Ready to spend",
  PENDING: "Waiting for approval",
  REJECTED: "Refused by the pool's compliance check",
  EXIT_PENDING: "Sent back to your wallet",
};

interface Props {
  wallet: Connected;
  notes: Note[];
  tooSmall: bigint;
  after: () => Promise<void>;
}

/** Every sum the wallet holds in the pool, and what can be done with it. */
export function Funds({ wallet, notes, tooSmall, after }: Props) {
  const task = useTask();
  const [to, setTo] = useState("");

  const withdraw = (note: Note) =>
    task.run("Asking the relayer for its fee, then proving the withdrawal", async () => {
      const value = BigInt(note.value);
      const fee = await estimateFee("receive", value);
      const amount = withdrawable(value, fee);
      const spare = value - amount - fee;
      if (!confirm(`Send ${bnb(amount)} to ${to}? The relayer, which sends it for you, takes ${cost(fee)}. Another ${cost(spare)} stays in the pool in case the fee rises. This cannot be undone.`)) return "Nothing was sent.";
      const option = await freshOption(async () => {
        const { relayerOptions } = await wallet.session.prepareWithdraw({
          inputCommitments: [note.commitment],
          amount: toHex(amount),
          tokenId: BNB.native,
          recipientAddress: to as `0x${string}`,
        });
        return relayerOptions[0];
      });
      if (!withinAgreed(option, fee)) throw new Plain("The relayer raised its fee. Nothing was sent. Press Withdraw to see the new fee.");
      const receipt = await wallet.session.relayWithdraw(option).catch((cause: unknown) => {
        throw new Plain("We could not confirm the withdrawal. It may still arrive. Wait a minute and press Check again. If the sum is still listed, you can withdraw it again. The pool never pays the same sum twice.", { cause });
      });
      const txHash = landed(receipt);
      void after();
      return (
        <>
          {bnb(amount)} sent to {short(to)}. <TxLink hash={txHash} />
        </>
      );
    });

  const takeBack = (note: Note) =>
    task.run("Proving the deposit is yours, then waiting for your wallet", async () => {
      if (!confirm(`Take ${bnb(note.value)} back to ${wallet.address}? Anyone can see this, and you pay the network fee.`)) return "Nothing was sent.";
      const txHash = settle(wallet.address, await wallet.session.rageQuit({ commitment: note.commitment }));
      void after();
      return (
        <>
          {bnb(note.value)} went back to your wallet. <TxLink hash={txHash} />
        </>
      );
    });

  const canLeave = (note: Note) => note.status === "ACTIVE" && BigInt(note.value) > tooSmall;
  const ready = notes.some(canLeave);
  return (
    <>
      {ready && (
        <label>
          Withdraw to a wallet address you have never used
          <input value={to} onChange={(e) => setTo(e.target.value.trim())} spellCheck={false} aria-describedby="to-hint" />
        </label>
      )}
      {ready && (
        <p className={to && !isAddress(to) ? "bad" : "empty"} id="to-hint" aria-live="polite">
          {isAddress(to)
            ? "Withdrawals are public. You see the fee and confirm before anything is sent."
            : to
              ? "This is not a correct wallet address. Copy it again from the wallet that should get the money."
              : "Enter a wallet address, then press Withdraw."}
        </p>
      )}
      <ul className="rows">
        {notes.map((note) => (
          <li key={note.commitment}>
            <span className="figure">{bnb(holding(note.value))}</span>
            <span>{note.status === "ACTIVE" && !canLeave(note) ? "Small change left over from a fee. Moving it costs more than it holds, so you are done here." : states[note.status]}</span>
            {note.txHash && <TxLink hash={note.txHash} />}
            {canLeave(note) && (
              <button type="button" className="btn" disabled={!isAddress(to) || !!task.busy} onClick={() => withdraw(note)}>
                Withdraw
              </button>
            )}
            {(note.status === "PENDING" || note.status === "REJECTED") && (
              <button type="button" className="quiet" disabled={!!task.busy} onClick={() => takeBack(note)}>
                Take it back
              </button>
            )}
          </li>
        ))}
      </ul>
      <TaskStatus task={task} />
    </>
  );
}
