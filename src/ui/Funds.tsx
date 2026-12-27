import type { Note } from "@0xbow/privacy-pools-v2-sdk";
import { useState } from "react";
import { isAddress, toHex } from "viem";
import { BNB } from "../pool/bnb";
import { estimateFee, freshOption, withdrawable, withinAgreed } from "../pool/relay";
import { bnb, download, short } from "./format";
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
  /** The job on the invoice that a note paid, when this browser wrote it. */
  jobOf: (note: Note) => string;
  after: () => Promise<void>;
}

/** Every sum the wallet holds in the pool, and what can be done with it. */
export function Funds({ wallet, notes, jobOf, after }: Props) {
  const task = useTask();
  const [to, setTo] = useState("");

  const withdraw = (note: Note) =>
    task.run("Asking the relayer for its fee, then proving the withdrawal", async () => {
      const value = BigInt(note.value);
      const fee = await estimateFee("receive", value);
      const amount = withdrawable(value, fee);
      if (!confirm(`Send ${bnb(amount)} to ${to}? The relayer's fee is ${bnb(fee)}. This cannot be undone.`)) return "Nothing was sent.";
      const option = await freshOption(async () => {
        const { relayerOptions } = await wallet.session.prepareWithdraw({
          inputCommitments: [note.commitment],
          amount: toHex(amount),
          tokenId: BNB.native,
          recipientAddress: to as `0x${string}`,
        });
        return relayerOptions[0];
      });
      if (!withinAgreed(option, fee)) throw new Error("The relayer raised its fee. Nothing was sent. Press Withdraw to see the new fee.");
      const { txHash } = await wallet.session.relayWithdraw(option);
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
      const { txHash } = await wallet.session.rageQuit({ commitment: note.commitment });
      void after();
      return (
        <>
          {bnb(note.value)} went back to your wallet. <TxLink hash={txHash} />
        </>
      );
    });

  const receipt = (note: Note) =>
    task.run("Writing the receipt", async () => {
      const { payeeReceipt } = await import("../pool/receipt");
      download("kuitansi-income.json", payeeReceipt(note, jobOf(note)));
      return "Receipt downloaded.";
    });

  const ready = notes.some((note) => note.status === "ACTIVE");
  return (
    <>
      {ready && (
        <label>
          Withdraw to this address (use one you have never used)
          <input value={to} onChange={(e) => setTo(e.target.value.trim())} spellCheck={false} aria-describedby="to-hint" />
        </label>
      )}
      {ready && (
        <p className="empty" id="to-hint">
          {isAddress(to) ? "Withdrawals are public." : "Enter a wallet address to enable Withdraw."}
        </p>
      )}
      <ul className="rows">
        {notes.map((note) => (
          <li key={note.commitment}>
            <span className="figure">{bnb(note.value)}</span>
            <span>{states[note.status]}</span>
            {note.txHash && <TxLink hash={note.txHash} />}
            {note.status === "ACTIVE" && (
              <>
                <button type="button" className="quiet" disabled={!!task.busy} onClick={() => receipt(note)}>
                  Receipt for this note
                </button>
                <button type="button" className="quiet" disabled={!isAddress(to) || !!task.busy} onClick={() => withdraw(note)}>
                  Withdraw
                </button>
              </>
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
