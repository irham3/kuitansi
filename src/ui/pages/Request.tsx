import { serializePaymentRequest, type Note } from "@0xbow/privacy-pools-v2-sdk";
import { useState } from "react";
import { parseEther, toHex, isAddress } from "viem";
import { encodeInvoice } from "../../core/invoice";
import { BNB, isBnb } from "../../pool/bnb";
import { Connect } from "../Connect";
import { bnb, download, short } from "../format";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";
import type { Connected } from "../wallet";

async function readBackup(file: File) {
  try {
    return JSON.parse(await file.text()) as Parameters<Connected["session"]["importAccountSealed"]>[0];
  } catch {
    throw new Error("This file is not a Kuitansi backup.");
  }
}

export default function Request() {
  return (
    <>
      <h1>Get paid</h1>
      <Connect why="Your wallet address never appears on the invoice or on the payment.">
        {(wallet) => <Desk wallet={wallet} />}
      </Connect>
    </>
  );
}

function Desk({ wallet }: { wallet: Connected }) {
  const task = useTask();
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [to, setTo] = useState("");
  const [looked, setLooked] = useState(false);

  const loadNotes = async () => {
    const { notes } = await wallet.session.exportAccount();
    setNotes(notes.filter((n) => n.status === "ACTIVE" && isBnb(n.tokenId)));
  };

  const refresh = () =>
    task.run("Reading your notes", async () => {
      await wallet.session.discoverNotes();
      await loadNotes();
      setLooked(true);
    });

  function createInvoice(form: FormData) {
    void task.run("Making the invoice", async () => {
      const request = await wallet.session.generatePaymentRequest({
        amount: toHex(parseEther(String(form.get("amount")))),
        tokenId: BNB.native,
      });
      const code = encodeInvoice({
        v: 1,
        from: String(form.get("from")),
        memo: String(form.get("memo")),
        request: serializePaymentRequest(request),
      });
      setLink(`${location.origin}${location.pathname}#/pay?i=${code}`);
    });
  }

  return (
    <>
      <form className="panel" action={createInvoice}>
        <label>
          Your name on the invoice
          <input name="from" required maxLength={60} autoComplete="organization" />
        </label>
        <label>
          What it is for
          <input name="memo" maxLength={200} />
        </label>
        <label>
          Amount in BNB
          <input name="amount" required inputMode="decimal" pattern="\d+(\.\d{1,18})?" />
        </label>
        <button disabled={!!task.busy}>Create payment link</button>
      </form>

      {link && (
        <section className="panel">
          <p>Send this link to the person paying you.</p>
          <code className="wrap">{link}</code>
          <button
            disabled={!!task.busy}
            onClick={() =>
              task.run("Copying", async () => {
                await navigator.clipboard.writeText(link);
                return "Link copied.";
              })
            }
          >
            Copy link
          </button>
        </section>
      )}

      <section className="panel">
        <h2>Your funds in the pool</h2>
        <button onClick={refresh} disabled={!!task.busy}>
          Check for funds
        </button>
        {notes.length === 0 && (
          <p className="empty">
            {looked
              ? "Nothing found yet. A payment appears here once it is on chain."
              : "Payments to your invoices and your own deposits show up here, each with a receipt and a withdrawal."}
          </p>
        )}
        {notes.length > 0 && (
          <>
          <label>
            Withdraw to this address (use one you have never used)
            <input value={to} onChange={(e) => setTo(e.target.value.trim())} spellCheck={false} aria-describedby="to-hint" />
          </label>
          <p className="empty" id="to-hint">
            {isAddress(to) ? "Withdrawals are public." : "Enter a wallet address to enable Withdraw."}
          </p>
          </>
        )}
        <ul className="rows">
          {notes.map((note) => (
            <li key={note.commitment}>
              <span className="figure">{bnb(note.value)}</span>
              <code>{short(note.commitment)}</code>
              <button
                className="quiet"
                disabled={!!task.busy}
                onClick={() =>
                  task.run("Writing the proof", async () => {
                    const { payeeReceipt } = await import("../../pool/receipt");
                    download("kuitansi-income.json", payeeReceipt(note, ""));
                  })
                }
              >
                Receipt for this note
              </button>
              <button
                className="quiet"
                disabled={!isAddress(to) || !!task.busy}
                onClick={() => {
                  if (!confirm(`Withdraw ${bnb(note.value)} to ${to}? This cannot be undone.`)) return;
                  void task.run("Proving the withdrawal, then relaying it", async () => {
                    const prepared = await wallet.session.prepareWithdraw({
                      inputCommitments: [note.commitment],
                      amount: note.value,
                      tokenId: BNB.native,
                      recipientAddress: to as `0x${string}`,
                    });
                    const option = prepared.relayerOptions[0];
                    if (!option) throw new Error("No relayer can take this withdrawal right now.");
                    await wallet.session.relayWithdraw(option);
                    await wallet.session.discoverNotes();
                    await loadNotes();
                  });
                }}
              >
                Withdraw
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>Back up your invoices</h2>
        <p>Invoice secrets are kept in this browser only. Without a backup, clearing site data strands payments made to them.</p>
        <form
          action={(form) =>
            void task.run("Sealing the backup", async () => {
              download("kuitansi-backup.json", await wallet.session.exportAccountSealed(String(form.get("passphrase"))));
            })
          }
        >
          <label>
            Passphrase
            <input name="passphrase" type="password" required minLength={12} autoComplete="new-password" />
          </label>
          <button className="quiet" disabled={!!task.busy}>
            Download sealed backup
          </button>
        </form>
        <form
          action={(form) =>
            void task.run("Restoring", async () => {
              const file = form.get("file") as File;
              await wallet.session.importAccountSealed(await readBackup(file), String(form.get("passphrase")));
              return "Backup restored. Check for funds to see them.";
            })
          }
        >
          <label>
            Backup file
            <input name="file" type="file" accept="application/json" required />
          </label>
          <label>
            Its passphrase
            <input name="passphrase" type="password" required autoComplete="current-password" />
          </label>
          <button className="quiet" disabled={!!task.busy}>
            Restore
          </button>
        </form>
      </section>
      <TaskStatus task={task} />
    </>
  );
}
