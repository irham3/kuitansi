import { serializePaymentRequest, type Note } from "@0xbow/privacy-pools-v2-sdk";
import { useState } from "react";
import { parseEther, toHex, isAddress } from "viem";
import { encodeInvoice } from "../../core/invoice";
import { BNB, isBnb } from "../../pool/bnb";
import { estimateFee, freshOption, withdrawable } from "../../pool/relay";
import { Connect } from "../Connect";
import { useOnDesk } from "../desk/state";
import { bnb, download, short } from "../format";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";
import { useWallet, type Connected } from "../wallet";

async function readBackup(file: File) {
  try {
    return JSON.parse(await file.text()) as Parameters<Connected["session"]["importAccountSealed"]>[0];
  } catch {
    throw new Error("This file is not a Kuitansi backup.");
  }
}

const blank = { from: "", job: "", amount: "" };

export default function Request() {
  const { wallet } = useWallet();
  const task = useTask();
  const [draft, setDraft] = useState(blank);
  const [link, setLink] = useState("");
  useOnDesk({ view: "invoice", reader: "client", mark: link ? "sent" : "none", invoice: draft });

  const write = (change: Partial<typeof blank>) => {
    setDraft({ ...draft, ...change });
    setLink("");
  };

  const createInvoice = (wallet: Connected) =>
    task.run("Making the invoice", async () => {
      const amount = parseEther(draft.amount);
      if (amount === 0n) throw new Error("The amount must be more than zero.");
      const request = await wallet.session.generatePaymentRequest({ amount: toHex(amount), tokenId: BNB.native });
      const code = encodeInvoice({ v: 1, from: draft.from, memo: draft.job, request: serializePaymentRequest(request) });
      setLink(`${location.origin}${location.pathname}#/pay?i=${code}`);
    });

  return (
    <>
      <h1>Write the invoice</h1>
      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault();
          if (wallet?.registered) void createInvoice(wallet);
        }}
      >
        <label>
          Your name on the invoice
          <input required maxLength={60} autoComplete="organization" value={draft.from} onChange={(e) => write({ from: e.target.value })} />
        </label>
        <label>
          What it is for
          <input maxLength={200} value={draft.job} onChange={(e) => write({ job: e.target.value })} />
        </label>
        <label>
          Amount in BNB
          <input required inputMode="decimal" pattern="\d+(\.\d{1,18})?" title="A number such as 0.25" value={draft.amount} onChange={(e) => write({ amount: e.target.value.trim() })} />
        </label>
        <Connect why="Connect the wallet that gets the money. Its address goes on neither the invoice nor the payment.">
          {() => <button disabled={!!task.busy}>Create payment link</button>}
        </Connect>
        <TaskStatus task={task} />
      </form>

      {link && <PaymentLink link={link} />}
      {wallet?.registered && <Funds wallet={wallet} />}
    </>
  );
}

function PaymentLink({ link }: { link: string }) {
  const task = useTask();
  return (
    <section className="panel">
      <h2>Send this link to the person paying you</h2>
      <code className="link">{link}</code>
      <button
        type="button"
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
      <p className="warn">Back up your invoices below. Only this browser holds the secret that lets you collect the payment.</p>
      <TaskStatus task={task} />
    </section>
  );
}

function Funds({ wallet }: { wallet: Connected }) {
  const task = useTask();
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

  return (
    <>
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
                  if (!confirm(`Withdraw ${bnb(note.value)}, less the relayer's fee, to ${to}? This cannot be undone.`)) return;
                  void task.run("Proving the withdrawal, then relaying it", async () => {
                    const value = BigInt(note.value);
                    const amount = withdrawable(value, await estimateFee("receive", value));
                    const prepare = async () => {
                      const { relayerOptions } = await wallet.session.prepareWithdraw({
                        inputCommitments: [note.commitment],
                        amount: toHex(amount),
                        tokenId: BNB.native,
                        recipientAddress: to as `0x${string}`,
                      });
                      return relayerOptions[0];
                    };
                    await wallet.session.relayWithdraw(await freshOption(prepare));
                    await wallet.session.discoverNotes();
                    await loadNotes();
                    return `${bnb(amount)} sent to ${short(to)}. The rest paid the relayer.`;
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
