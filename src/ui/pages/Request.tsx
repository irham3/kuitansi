import { Plain } from "../../core/plain";
import { serializePaymentRequest } from "@0xbow/privacy-pools-v2-sdk";
import { useState } from "react";
import { parseEther, toHex } from "viem";
import { decodeDraft, encodeInvoice } from "../../core/invoice";
import { BNB } from "../../pool/bnb";
import { SaveBackup } from "../Backup";
import { Connect } from "../Connect";
import { CopyLink } from "../CopyLink";
import { DraftLink } from "../home/DraftLink";
import { PublicRecord } from "../desk/Card";
import { ends } from "../desk/example";
import { AmountInput, PayTo, SheetHead, SheetRow } from "../desk/Sheet";
import { day } from "../format";
import { keepInvoice, payLink } from "../invoiceBook";
import { forgetStarted, startedInvoice, startInvoice } from "../startedInvoice";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";
import { useWallet, type Connected } from "../wallet";
import { Workbench } from "../Workbench";

interface Made {
  /** The wallet that holds its secret. */
  owner: string;
  link: string;
  code: string;
  until?: string;
}

const blank = { from: "", job: "", amount: "" };
const FORM = "invoice";
const sent = { text: "READY" };

/** Continues a draft that was written without a wallet. */
function startFrom(code: string): typeof blank {
  if (!code) return { ...blank, ...startedInvoice() };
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
  const [made, setMade] = useState<Made | null>(null);

  const write = (change: Partial<typeof blank>) => {
    const next = { ...draft, ...change };
    setDraft(next);
    // A reload keeps what was typed.
    startInvoice(next);
    setMade(null);
  };

  const createInvoice = (wallet: Connected) =>
    task.run("Making the invoice", async () => {
      const amount = parseEther(draft.amount);
      if (amount === 0n) throw new Plain("The amount must be more than zero.");
      const request = await wallet.session.generatePaymentRequest({ amount: toHex(amount), tokenId: BNB.native });
      const code = encodeInvoice({ v: 1, from: draft.from, memo: draft.job, request: serializePaymentRequest(request) });
      // Asks the browser not to clear this site when space runs low. The secret of the invoice is only here.
      await navigator.storage?.persist?.().catch((cause: unknown) => console.warn(cause));
      keepInvoice(wallet.address, request.paymentId, code);
      forgetStarted();
      setMade({ owner: wallet.address, link: payLink(code), code: ends(request.noteAddressHashes[0] ?? "0x0"), until: request.expiresAt });
    });

  const written = draft.from.trim() !== "" && /[1-9]/.test(draft.amount);
  const next = made
    ? "Last step: send the link to your client. When they pay, the money shows up in Account."
    : !written
      ? "Step 1 of 4: fill in the paper with your name, the job and the amount. Your wallet address will not be on it."
      : wallet?.registered
        ? "Step 4 of 4: create the link your client pays with."
        : wallet
          ? "Step 3 of 4: register your wallet, once only. It costs a small network fee."
          : "Step 2 of 4: connect the wallet that gets the money.";

  return (
    <Workbench
      head={
        <>
          <h1>Write the invoice</h1>
          <p aria-live="polite">{next}</p>
        </>
      }
      onPaper={!made}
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
          {() => !made && <button className="btn" disabled={!!task.busy}>Create payment link</button>}
        </Connect>
        <TaskStatus task={task} />
      </form>

      {!wallet && (
        <section className="panel">
          <h2>No wallet at hand? Send a draft</h2>
          <DraftLink invoice={draft} />
        </section>
      )}
      {made && <PaymentLink made={made} />}
      {made && wallet?.address === made.owner && <SaveBackup wallet={wallet} />}
    </Workbench>
  );
}

function PaymentLink({ made }: { made: Made }) {
  return (
    <section className="panel">
      <h2>Send this link to the person paying you</h2>
      <code className="link">{made.link}</code>
      <CopyLink link={made.link} />
      {made.until && <p className="warn">They can pay until {day(made.until)}. After that, make a new link.</p>}
      <a href="#/account">See all your invoices and what was paid</a>
    </section>
  );
}
