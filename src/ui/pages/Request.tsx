import { serializePaymentRequest, type Note } from "@0xbow/privacy-pools-v2-sdk";
import { useState } from "react";
import { parseEther, toHex, isAddress } from "viem";
import { decodeDraft, encodeInvoice } from "../../core/invoice";
import { BNB, isBnb } from "../../pool/bnb";
import { estimateFee, freshOption, withdrawable, withinAgreed } from "../../pool/relay";
import { Connect } from "../Connect";
import { DraftLink } from "../home/DraftLink";
import { PublicRecord } from "../desk/Card";
import { ends } from "../desk/example";
import { AmountInput, PayTo, SheetHead, SheetRow } from "../desk/Sheet";
import { bnb, download, short } from "../format";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";
import { useWallet, type Connected } from "../wallet";
import { Workbench } from "../Workbench";

async function readBackup(file: File) {
  try {
    return JSON.parse(await file.text()) as Parameters<Connected["session"]["importAccountSealed"]>[0];
  } catch {
    throw new Error("This file is not a Kuitansi backup.");
  }
}

const blank = { from: "", job: "", amount: "" };
const FORM = "invoice";
const sent = { text: "READY" };

/** Continues a draft that was written without a wallet. */
function startFrom(code: string): typeof blank {
  if (!code) return blank;
  try {
    const { from, memo, amount } = decodeDraft(code);
    return { from, job: memo, amount };
  } catch {
    return blank;
  }
}

export default function Request({ code }: { code: string }) {
  const { wallet } = useWallet();
  const task = useTask();
  const [draft, setDraft] = useState(() => startFrom(code));
  const [made, setMade] = useState<{ link: string; code: string } | null>(null);

  const write = (change: Partial<typeof blank>) => {
    setDraft({ ...draft, ...change });
    setMade(null);
  };

  const createInvoice = (wallet: Connected) =>
    task.run("Making the invoice", async () => {
      const amount = parseEther(draft.amount);
      if (amount === 0n) throw new Error("The amount must be more than zero.");
      const request = await wallet.session.generatePaymentRequest({ amount: toHex(amount), tokenId: BNB.native });
      const code = encodeInvoice({ v: 1, from: draft.from, memo: draft.job, request: serializePaymentRequest(request) });
      setMade({ link: `${location.origin}${location.pathname}#/pay?i=${code}`, code: ends(request.noteAddressHashes[0] ?? "0x0") });
    });

  return (
    <Workbench
      head={
        <>
          <h1>Write the invoice</h1>
          <p>Fill in the paper, then make a link. Your wallet address is on neither.</p>
        </>
      }
      ink={made && sent}
      under="to send to your client"
      sheet={
        <>
          <SheetHead title="Invoice" whose="Your client's copy" />
          <SheetRow label="Billed by">
            <input form={FORM} required maxLength={60} autoComplete="organization" placeholder="Your name" value={draft.from} onChange={(e) => write({ from: e.target.value })} />
          </SheetRow>
          <SheetRow label="For">
            <input form={FORM} maxLength={200} placeholder="The job" value={draft.job} onChange={(e) => write({ job: e.target.value })} />
          </SheetRow>
          <PayTo code={made?.code ?? "One-time code"} note={made ? "One-time code, not a wallet" : "Made with the link"} />
          <AmountInput form={FORM} required pattern="\d+(\.\d{1,18})?" title="A number such as 0.25" placeholder="0.00" value={draft.amount} onChange={(amount) => write({ amount })} />
        </>
      }
      card={() => <PublicRecord paid={false} />}
    >
      <form
        id={FORM}
        className="panel"
        onSubmit={(event) => {
          event.preventDefault();
          if (wallet?.registered) void createInvoice(wallet);
        }}
      >
        <Connect why="Connect the wallet that gets the money. Kuitansi never asks for its secret phrase or private key.">
          {() => <button className="btn" disabled={!!task.busy}>Create payment link</button>}
        </Connect>
        <TaskStatus task={task} />
      </form>

      {!wallet && (
        <section className="panel">
          <h2>Or send a draft first</h2>
          <DraftLink invoice={draft} aside />
        </section>
      )}
      {made && <PaymentLink link={made.link} />}
      {wallet?.registered && <Funds wallet={wallet} />}
    </Workbench>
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
        className="btn"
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
      await wallet.session.relayWithdraw(option);
      await wallet.session.discoverNotes();
      await loadNotes();
      return `${bnb(amount)} sent to ${short(to)}.`;
    });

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
        <button type="button" className="btn" onClick={refresh} disabled={!!task.busy}>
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
                onClick={() => withdraw(note)}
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
