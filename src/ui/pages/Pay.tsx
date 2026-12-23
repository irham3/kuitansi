import { parsePaymentRequest, type Note, type PaymentRequest, type PrepareTransferResult } from "@0xbow/privacy-pools-v2-sdk";
import { useEffect, useMemo, useState } from "react";
import { formatEther, parseEther, toHex } from "viem";
import { decodeInvoice, type Invoice } from "../../core/invoice";
import { chooseNote, recordPayment, type Choice, type LineageBook } from "../../core/lineage";
import { receiptSchema, type Receipt } from "../../core/receipt";
import { BNB, isBnb } from "../../pool/bnb";
import { payerReceipt } from "../../pool/receipt";
import { estimateFee, freshOption, isFresh, withMargin } from "../../pool/relay";
import { Connect } from "../Connect";
import { exampleOnDesk, useOnDesk } from "../desk/state";
import { bnb, download, short } from "../format";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";
import type { Connected } from "../wallet";

export default function Pay({ code }: { code: string }) {
  const invoice = useMemo(() => {
    try {
      const decoded = decodeInvoice(code);
      const payment = parsePaymentRequest(decoded.request) as PaymentRequest;
      // The page prints the amount as BNB, so nothing else may be asked for.
      if (!isBnb(payment.tokenId)) return null;
      return { ...decoded, payment };
    } catch {
      return null;
    }
  }, [code]);

  return invoice ? <Bill invoice={invoice} /> : <Damaged />;
}

function Damaged() {
  useOnDesk(exampleOnDesk);
  return (
      <>
        <h1>Pay an invoice</h1>
        <p>Open the payment link you were sent. This one is missing or damaged, so there is nothing to pay.</p>
        <p>
          <a href="#/request">Create an invoice of your own</a>
        </p>
      </>
  );
}

type OpenInvoice = Invoice & { payment: PaymentRequest };

function Bill({ invoice }: { invoice: OpenInvoice }) {
  const [paid, setPaid] = useState(false);
  useOnDesk({
    view: "invoice",
    reader: "client",
    mark: paid ? "paid" : "none",
    invoice: { from: invoice.from, job: invoice.memo, amount: formatEther(BigInt(invoice.payment.amount)) },
  });
  return (
    <>
      <h1>
        Pay {invoice.from} <span className="figure">{bnb(invoice.payment.amount)}</span>
      </h1>
      {invoice.memo && <p>{invoice.memo}</p>}
      <Connect why="Connect the wallet you pay from. The person you pay will not learn its address.">
        {(wallet) => <Counter wallet={wallet} invoice={invoice} onPaid={setPaid} />}
      </Connect>
    </>
  );
}

function feeOf(prepared: PrepareTransferResult): bigint | undefined {
  const fee = prepared.relayOptions[0]?.selectedQuote.quote.feeCommitment.feeAmount;
  return fee === undefined ? undefined : BigInt(fee);
}

interface Props {
  wallet: Connected;
  invoice: OpenInvoice;
  onPaid: (paid: boolean) => void;
}

function Counter({ wallet, invoice, onPaid }: Props) {
  const task = useTask();
  const bookKey = `kuitansi-lineage-${wallet.address.toLowerCase()}`;
  const [choice, setChoice] = useState<Choice<Note> | null>(null);
  const [pending, setPending] = useState<Note[]>([]);
  const [looked, setLooked] = useState(false);
  const [prepared, setPrepared] = useState<PrepareTransferResult | null>(null);
  // Kept in this browser, so a reload does not lose the receipt or offer to pay again.
  const receiptKey = `kuitansi-paid-${wallet.address.toLowerCase()}-${invoice.request}`;
  const [receipt, setReceipt] = useState<Receipt | null>(() => {
    const saved = localStorage.getItem(receiptKey);
    return saved ? (receiptSchema.safeParse(JSON.parse(saved)).data ?? null) : null;
  });
  useEffect(() => onPaid(receipt !== null), [receipt, onPaid]);
  const book = (): LineageBook => JSON.parse(localStorage.getItem(bookKey) ?? "{}") as LineageBook;
  const amount = BigInt(invoice.payment.amount);

  const look = () =>
    task.run("Reading your notes", async () => {
      await wallet.session.discoverNotes();
      const notes = (await wallet.session.exportAccount()).notes.filter((n) => isBnb(n.tokenId));
      setPending(notes.filter((n) => n.status === "PENDING"));
      // The relayer's fee comes on top of the invoice. Without a quote, only the wallet can send.
      const fee = await estimateFee("transfer", amount).catch(() => 0n);
      setChoice(chooseNote(notes.filter((n) => n.status === "ACTIVE"), invoice.from, amount + withMargin(fee), book()));
      setPrepared(null);
      setLooked(true);
    });

  const prepare = () =>
    wallet.session.prepareFulfillPaymentRequest({
      paymentRequest: invoice.payment,
      inputCommitments: [choice!.note.commitment],
    });

  const prove = () => task.run("Proving the payment on your device", async () => setPrepared(await prepare()));

  const send = (viaRelayer: boolean) =>
    task.run("Sending", async () => {
      let ready = prepared!;
      if (viaRelayer) {
        const agreed = feeOf(ready);
        await freshOption(async () => {
          const option = ready.relayOptions[0];
          if (option && isFresh(option)) return option;
          ready = await prepare();
          return ready.relayOptions[0];
        });
        const now = feeOf(ready);
        if (agreed !== undefined && now !== undefined && now > withMargin(agreed)) {
          setPrepared(ready);
          return "The relayer's fee went up while you waited. Check the new fee, then press Pay privately again.";
        }
      }
      // Recorded before sending: a failed confirmation must not lose the warning.
      localStorage.setItem(bookKey, JSON.stringify(recordPayment(book(), choice!.note.label, invoice.from)));
      const result = viaRelayer
        ? await wallet.session.relayTransfer(ready.relayOptions[0]!)
        : await wallet.session.executeTransfer(ready.executeOptions);
      const paid = payerReceipt(ready, result.txReceipt.txHash, invoice.memo);
      localStorage.setItem(receiptKey, JSON.stringify(paid));
      setReceipt(paid);
    });

  const fee = prepared ? feeOf(prepared) : undefined;

  if (receipt) {
    return (
      <section className="panel">
        <h2>Paid</h2>
        <p>Keep the receipt. It proves this one payment and nothing else you have done.</p>
        <button onClick={() => download("kuitansi-receipt.json", receipt)}>Download receipt</button>
        <a href={`${BNB.explorer}/tx/${receipt.payment.txHash}`} target="_blank" rel="noreferrer">
          See the transaction
        </a>
      </section>
    );
  }

  return (
    <>
      <section className="panel">
        <button onClick={look} disabled={!!task.busy}>
          {looked ? "Check again" : "Find my funds in the pool"}
        </button>
        {pending.length > 0 && (
          <p className="warn">
            {pending.length} {pending.length === 1 ? "deposit is" : "deposits are"} waiting for approval. The pool's compliance check usually takes under an hour and can take up
            to 7 days.
          </p>
        )}
        {looked && !choice && <p className="warn">No approved deposit covers this amount yet. Add funds below.</p>}
        {looked && choice && (
          <>
            <p>
              Paying from note <code>{short(choice.note.commitment)}</code> holding {bnb(choice.note.value)}.
            </p>
            {choice.linkedTo.length > 0 ? (
              <p className="warn">
                Privacy warning: this deposit already paid {choice.linkedTo.join(", ")}. Whoever got that payment can compare
                receipts with this one and learn you paid both, even if the names match. A fresh deposit avoids this.
              </p>
            ) : (
              <p>Nothing has been paid from this deposit on this browser.</p>
            )}
            {!prepared && (
              <button onClick={prove} disabled={!!task.busy}>
                Prepare payment
              </button>
            )}
          </>
        )}
        {prepared && (
          <>
            <p>
              {fee === undefined
                ? "No relayer quoted a fee."
                : `Relayer fee: ${formatEther(fee)} BNB. The relayer submits, so your wallet does not appear on chain.`}
            </p>
            <button onClick={() => send(true)} disabled={!!task.busy || fee === undefined}>
              Pay privately
            </button>
            <button className="quiet" onClick={() => send(false)} disabled={!!task.busy}>
              Send from my wallet instead (shows that you used the pool)
            </button>
          </>
        )}
      </section>

      {looked && (
        <form
          className="panel"
          action={(form) =>
            void task.run("Depositing", async () => {
              await wallet.session.deposit({ tokenId: BNB.native, value: toHex(parseEther(String(form.get("value")))) });
              await look();
            })
          }
        >
          <h2>Add funds to the pool</h2>
          <p>
            Deposits are public and checked before they can be spent. Minimum {bnb(BNB.minDeposit)}. Deposit more than one invoice,
            and before you need it.
          </p>
          <label>
            Amount in BNB
            <input name="value" required inputMode="decimal" pattern="\d+(\.\d{1,18})?" />
          </label>
          <button className="quiet" disabled={!!task.busy}>
            Deposit
          </button>
        </form>
      )}
      <TaskStatus task={task} />
    </>
  );
}
