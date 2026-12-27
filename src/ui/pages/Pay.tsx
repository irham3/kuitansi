import { parsePaymentRequest, type Note, type PaymentRequest, type PrepareTransferResult } from "@0xbow/privacy-pools-v2-sdk";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { formatEther } from "viem";
import { z } from "zod";
import { Plain } from "../../core/plain";
import { decodeDraft, decodeInvoice, isExpired, type Invoice } from "../../core/invoice";
import { chooseNote, recordPayment, type Choice, type LineageBook } from "../../core/lineage";
import { receiptSchema, type Receipt } from "../../core/receipt";
import { BNB, isBnb } from "../../pool/bnb";
import { enteredAt, landed } from "../../pool/chain";
import { payerReceipt } from "../../pool/receipt";
import { estimateFee, freshOption, isFresh, withinAgreed, withMargin } from "../../pool/relay";
import { Connect } from "../Connect";
import { Deposit } from "../Deposit";
import { Card, PublicRecord, type CardRow } from "../desk/Card";
import { ends } from "../desk/example";
import { Amount, PayTo, SheetHead, SheetLine } from "../desk/Sheet";
import { bnb, cost, day, download, holding } from "../format";
import { neverLeft } from "../explain";
import { keep, recall } from "../keep";
import { forgetSent, lastSent } from "../sent";
import { TaskStatus } from "../TaskStatus";
import { TxLink } from "../TxLink";
import { useLive } from "../useLive";
import { useTask } from "../useTask";
import type { Connected } from "../wallet";
import { Workbench } from "../Workbench";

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

  return invoice ? <Bill invoice={invoice} /> : <OpenLink broken={code !== ""} />;
}

/** The page of a pasted link, or null when it holds no invoice. */
function pageOf(link: string): string | null {
  const code = link.trim().split("i=").pop() ?? "";
  const kinds = [
    ["pay", decodeInvoice],
    ["draft", decodeDraft],
  ] as const;
  for (const [page, read] of kinds) {
    try {
      read(code);
      return `#/${page}?i=${code}`;
    } catch {
      // Not this kind of link.
    }
  }
  return null;
}

/** Where a payer starts without a link in the address, or with one that lost its end. */
function OpenLink({ broken }: { broken: boolean }) {
  const [link, setLink] = useState("");
  const [refused, setRefused] = useState(false);
  return (
    <Workbench
      head={
        <>
          <h1>Pay an invoice</h1>
          <p>{broken ? "This link is damaged, or part of it is missing. Copy the whole link again and paste it here." : "Paste the link you were sent. You see the invoice before you connect anything."}</p>
        </>
      }
      ink={null}
      under=""
      sheet={
        <>
          <SheetHead title="Invoice" whose="No link opened" />
          <SheetLine label="Billed by" plain>Read from the link</SheetLine>
          <SheetLine label="For" plain>Read from the link</SheetLine>
          <SheetLine label="Pay to" plain>Read from the link</SheetLine>
        </>
      }
      card={() => <PublicRecord paid={false} />}
    >
      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault();
          const page = pageOf(link);
          setRefused(!page);
          if (page) location.hash = page;
        }}
      >
        <label>
          Invoice link
          <input required spellCheck={false} autoComplete="off" value={link} onChange={(e) => setLink(e.target.value)} />
        </label>
        <button className="btn">Open the invoice</button>
        {refused && <p className="bad" role="alert">This is not a whole Kuitansi invoice link. Copy it again from the message you got.</p>}
      </form>
      <p className="samples">
        No invoice yet? <a href="#/account">Put funds in the pool first</a>, so they are approved when it comes.
      </p>
    </Workbench>
  );
}

type OpenInvoice = Invoice & { payment: PaymentRequest };

/** Who put the payment on chain. Not known for a payment made before this page was opened. */
type Route = "relayer" | "wallet" | "unknown";

const senders = { relayer: "0xbow's relayer", wallet: "Your wallet" };

function paidRows(route: Route): CardRow[] {
  const hidden: CardRow[] = [["Paid to", "Not shown", "none"], ["Amount", "Not shown", "none"]];
  if (route === "unknown") return hidden;
  const sender: CardRow = ["Sent by", senders[route]];
  return route === "relayer" ? [sender, ["You", "Not shown", "none"], ...hidden] : [sender, ...hidden];
}

const paidInk = { text: "PAID" };

const receiptKeyOf = (address: string, invoice: OpenInvoice) => `kuitansi-paid-${address.toLowerCase()}-${invoice.request}`;
const triesKeyOf = (address: string, invoice: OpenInvoice) => `kuitansi-paying-${address.toLowerCase()}-${invoice.request}`;
const routeSchema = z.enum(["relayer", "wallet", "unknown"]);
const routeKeyOf = (receiptKey: string) => receiptKey.replace("kuitansi-paid-", "kuitansi-route-");
const routeOf = (receiptKey: string): Route => recall(routeKeyOf(receiptKey), routeSchema) ?? "unknown";
/** How a wallet on this browser paid the invoice, or null when none did. */
function paidHere(invoice: OpenInvoice): Route | null {
  const receiptKey = Object.keys(localStorage).find((key) => key.startsWith("kuitansi-paid-") && key.endsWith(`-${invoice.request}`));
  return receiptKey ? routeOf(receiptKey) : null;
}

/** Whether another wallet on this browser paid the invoice, or tried to and nobody saw the outcome. */
function byOther(invoice: OpenInvoice, address: string): "paid" | "tried" | null {
  const mine = [receiptKeyOf(address, invoice), triesKeyOf(address, invoice)];
  const others = Object.keys(localStorage).filter((key) => key.endsWith(`-${invoice.request}`) && !mine.includes(key));
  if (others.some((key) => key.startsWith("kuitansi-paid-"))) return "paid";
  return others.some((key) => key.startsWith("kuitansi-paying-") && localStorage.getItem(key) !== "[]") ? "tried" : null;
}

/** A sum to deposit: the pool's smallest, or the need rounded up to four decimals. */
function sumToAdd(needed: bigint): bigint {
  const unit = 10n ** 14n;
  const rounded = ((needed + unit - 1n) / unit) * unit;
  return rounded > BNB.minDeposit ? rounded : BNB.minDeposit;
}

function Bill({ invoice }: { invoice: OpenInvoice }) {
  const [route, setRoute] = useState<Route | null>(() => paidHere(invoice));
  const expired = isExpired(invoice.payment);
  return (
    <Workbench
      head={
        <>
          <h1>
            Pay {invoice.from} <span className="figure">{bnb(invoice.payment.amount)}</span>
          </h1>
          {invoice.memo && <p>{invoice.memo}</p>}
          {invoice.payment.expiresAt && !expired && <p>Payable until {day(invoice.payment.expiresAt)}.</p>}
        </>
      }
      ink={route && paidInk}
      under="inside the private pool"
      sheet={
        <>
          <SheetHead title="Invoice" whose="Your copy" />
          <SheetLine label="Billed by">{invoice.from}</SheetLine>
          <SheetLine label="For">{invoice.memo || "Not stated"}</SheetLine>
          <PayTo code={ends(invoice.payment.noteAddressHashes[0] ?? "0x0")} note="One-time code, not a wallet" />
          <Amount value={formatEther(BigInt(invoice.payment.amount))} />
        </>
      }
      card={(landed) => (landed && route ? <Card title="What the public can look up" rows={paidRows(route)} /> : <PublicRecord paid={false} />)}
    >
      {expired && !route && (
        <p className="warn">
          This link ran out{invoice.payment.expiresAt && ` on ${day(invoice.payment.expiresAt)}`}. Ask {invoice.from} for a new one. Funds you already put in the pool are still yours and can pay it.
        </p>
      )}
      <Connect why={route ? "This invoice was paid from this browser. Connect the same wallet to get the receipt." : "Step 1 of 4: connect the wallet you pay from. The person you pay will not learn its address. Kuitansi never asks for its secret phrase or private key. If you started before, connect the same wallet to carry on. If you already paid on another device, do not pay again: this page knows only the payments made in this browser."}>
        {(wallet) => <Counter wallet={wallet} invoice={invoice} onPaid={setRoute} />}
      </Connect>
    </Workbench>
  );
}

const triesSchema = z.array(z.object({ at: z.number(), route: z.enum(["relayer", "wallet"]), from: z.string(), receipt: receiptSchema }));
type Tries = z.infer<typeof triesSchema>;
/** Stands in a receipt until the transaction is known. */
const NO_HASH = "0x0";
/** A relayer's quote lasts about a minute. A payment that is not there after this long will not come. */
const LAPSE_MS = 180_000;

function feeOf(prepared: PrepareTransferResult): bigint | undefined {
  const fee = prepared.relayOptions[0]?.selectedQuote.quote.feeCommitment.feeAmount;
  return fee === undefined ? undefined : BigInt(fee);
}

interface Props {
  wallet: Connected;
  invoice: OpenInvoice;
  onPaid: (route: Route) => void;
}

function Counter({ wallet, invoice, onPaid }: Props) {
  const task = useTask();
  const bookKey = `kuitansi-lineage-${wallet.address.toLowerCase()}`;
  const [choice, setChoice] = useState<Choice<Note> | null>(null);
  const [pending, setPending] = useState<Note[]>([]);
  const [looked, setLooked] = useState(false);
  const [needed, setNeeded] = useState(0n);
  const [prepared, setPrepared] = useState<PrepareTransferResult | null>(null);
  // Kept in this browser, so a reload does not lose the receipt or offer to pay again.
  const receiptKey = receiptKeyOf(wallet.address, invoice);
  const [receipt, setReceipt] = useState<Receipt | null>(() => recall(receiptKey, receiptSchema));
  // Every payment that was sent and whose outcome this browser never saw.
  const triesKey = triesKeyOf(wallet.address, invoice);
  const tries = () => recall(triesKey, triesSchema) ?? [];
  const [waiting, setWaiting] = useState(() => receipt === null && tries().length > 0);
  const [lapsed, setLapsed] = useState(false);
  const [route, setRoute] = useState<Route>(() => routeOf(receiptKey));
  useEffect(() => {
    if (receipt) onPaid(route);
  }, [receipt, route, onPaid]);
  const book = (): LineageBook => recall(bookKey, z.record(z.string(), z.array(z.string()))) ?? {};
  const amount = BigInt(invoice.payment.amount);

  const finish = (paid: Receipt, by: Route) => {
    try {
      keep(receiptKey, paid);
      keep(routeKeyOf(receiptKey), by);
      localStorage.removeItem(triesKey);
    } catch (cause) {
      // The payment is made. The receipt can still be downloaded from this page.
      console.error(cause);
    }
    setWaiting(false);
    setRoute(by);
    setReceipt(paid);
  };

  const paidInOtherTab = (): boolean => {
    const paid = recall(receiptKey, receiptSchema);
    if (paid) finish(paid, routeOf(receiptKey));
    return paid !== null;
  };

  /** Looks for a payment sent before a reload or a lost connection. True when there is nothing left to pay now. */
  const settleTries = async (notes: Note[]): Promise<boolean> => {
    if (paidInOtherTab()) return true;
    if (localStorage.getItem(triesKey) !== null && recall(triesKey, triesSchema) === null) {
      throw new Plain(`This browser's record of your last payment is damaged, so we cannot tell whether it arrived. Ask ${invoice.from} before you pay again, on a new invoice link.`);
    }
    const made = tries();
    for (const { receipt: paid, route } of made) {
      const at = await enteredAt(BigInt(paid.note.commitment));
      if (at === 0n) continue;
      // The change of the same transaction entered the pool in the same second.
      const change = notes.find((n) => n.txHash && BigInt(n.label) === BigInt(paid.note.label) && n.createdAtBlock !== null && BigInt(n.createdAtBlock) === at);
      finish({ ...paid, payment: { ...paid.payment, txHash: change?.txHash ?? paid.payment.txHash } }, route);
      return true;
    }
    const recent = made.some((one) => Date.now() - one.at < LAPSE_MS);
    setWaiting(recent);
    setLapsed(made.length > 0 && !recent);
    return recent;
  };

  const readNotes = async () => {
    await wallet.session.discoverNotes();
    const notes = (await wallet.session.exportAccount()).notes.filter((n) => isBnb(n.tokenId));
    if (await settleTries(notes)) return;
    setPending(notes.filter((n) => n.status === "PENDING"));
    // The relayer's fee comes on top of the invoice. Without a quote, only the wallet can send.
    const fee = await estimateFee("transfer", amount).catch(() => 0n);
    const total = amount + withMargin(fee);
    setNeeded(total);
    const spendable = notes.filter((n) => n.status === "ACTIVE");
    // A late payment can still arrive. The pool spends a deposit only once, so a retry from the same one can never pay twice.
    const tried = new Set(tries().map((one) => one.from));
    const held = spendable.filter((n) => tried.has(n.commitment));
    const found = chooseNote(held.length > 0 ? held : spendable, invoice.from, total, book());
    if (held.length > 0 && !found) throw new Plain("Your last payment did not arrive. It must be tried again from the same deposit, and the relayer's fee is too high for that now. Try again later.");
    setChoice(found);
    setPrepared(null);
    setLooked(true);
  };
  const look = () => task.run("Looking for your funds in the pool", readNotes);
  const other = receipt ? null : byOther(invoice, wallet.address);
  const closed = receipt !== null || other !== null || isExpired(invoice.payment);
  const first = useEffectEvent(() => {
    if (!closed || waiting) void look();
  });
  useEffect(() => first(), []);
  // A waiting deposit turns spendable without a click.
  useLive(readNotes, !closed && !waiting && pending.length > 0 && !choice);
  useLive(readNotes, receipt === null && waiting, 4_000);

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
        const option = await freshOption(async () => {
          const option = ready.relayOptions[0];
          if (option && isFresh(option)) return option;
          ready = await prepare();
          return ready.relayOptions[0];
        });
        if (agreed !== undefined && !withinAgreed(option, agreed)) {
          setPrepared(ready);
          return "The relayer's fee went up while you waited. Check the new fee, then press Pay privately again.";
        }
      }
      const by = viaRelayer ? "relayer" : "wallet";
      // Another tab or another wallet may have paid since this page looked. Nothing may wait between here and the record below.
      if (paidInOtherTab()) return;
      if (byOther(invoice, wallet.address)) throw new Plain("Another wallet on this browser has paid this invoice, or tried to. Nothing was sent now.");
      const before = tries();
      const from = choice!.note.commitment;
      if (before.some((one) => Date.now() - one.at < LAPSE_MS) || (before.length > 0 && !before.some((one) => one.from === from))) {
        setWaiting(true);
        return;
      }
      // Recorded before sending: a closed tab must not lose the warning, or offer to pay twice.
      keep(bookKey, recordPayment(book(), choice!.note.label, invoice.from));
      keep(triesKey, [...before, { at: Date.now(), route: by, from, receipt: payerReceipt(ready, NO_HASH, invoice.memo) }] satisfies Tries);
      const forget = () => keep(triesKey, before);
      const result = await (viaRelayer ? wallet.session.relayTransfer(ready.relayOptions[0]!) : wallet.session.executeTransfer(ready.executeOptions)).catch((cause: unknown) => {
        if (!viaRelayer && neverLeft(cause) && !lastSent(wallet.address)) {
          forget();
          throw cause;
        }
        setWaiting(true);
        throw new Plain("We could not confirm the payment yet.", { cause });
      });
      if (!viaRelayer) forgetSent(wallet.address);
      let hash: string;
      try {
        hash = landed(result.txReceipt);
      } catch (cause) {
        forget();
        throw cause;
      }
      finish(payerReceipt(ready, hash, invoice.memo), by);
    });

  const fee = prepared ? feeOf(prepared) : undefined;

  // A retry is recorded under this name already, which is no reason to warn.
  const linkedTo = (choice?.linkedTo ?? []).filter((name) => !lapsed || name !== invoice.from.toLowerCase());
  const onTheWay = pending.some((note) => BigInt(note.value) >= needed);

  if (receipt) {
    return (
      <section className="panel">
        <h2>Paid</h2>
        <p>Keep the receipt. It proves this one payment and nothing else you have done.</p>
        <button type="button" className="btn" onClick={() => download("kuitansi-receipt.json", receipt)}>Download receipt</button>
        {receipt.payment.txHash !== NO_HASH && <TxLink hash={receipt.payment.txHash} />}
        <a href="#/account">See what is left in the pool</a>
      </section>
    );
  }
  if (waiting) {
    return (
      <section className="panel">
        <h2>Payment not confirmed yet</h2>
        <p>Do not pay again. It may already be on its way. This page looks for it by itself and shows the receipt when it arrives. If it has not arrived after 3 minutes, you can pay again.</p>
      </section>
    );
  }
  if (other) {
    return (
      <section className="panel">
        <h2>{other === "paid" ? "Already paid" : "Another wallet tried to pay this"}</h2>
        <p>
          {other === "paid"
            ? "Another wallet on this browser paid this invoice. Switch to that wallet to get the receipt."
            : `Another wallet on this browser tried to pay this invoice, and we did not see it arrive. Switch to that wallet to check, so you do not pay twice. If you no longer have it, ask ${invoice.from} for a new link.`}
        </p>
      </section>
    );
  }
  if (isExpired(invoice.payment)) return <a href="#/account">See your funds in the pool</a>;

  return (
    <>
      <section className="panel">
        {looked && <h2>{choice ? "Step 4 of 4: pay" : onTheWay ? "Step 3 of 4: wait for approval" : "Step 2 of 4: put BNB in the pool"}</h2>}
        {lapsed && <p className="warn">Your last payment did not arrive, and its money is still yours. You can pay again.</p>}
        {pending.length > 0 && (
          <p className="warn">
            {pending.length} {pending.length === 1 ? "deposit is" : "deposits are"} waiting for approval. The pool's compliance check usually takes under an hour and can take up
            to 7 days. You can close this page and come back with the same wallet. While it is open, it looks again every minute.
          </p>
        )}
        {pending.map((note) => note.txHash && <TxLink key={note.commitment} hash={note.txHash} />)}
        {looked && !choice && !onTheWay && <p className="warn">You have no approved deposit that covers this yet. Add {bnb(sumToAdd(needed))} or more below{sumToAdd(needed) === BNB.minDeposit && ", the smallest deposit the pool takes"}. It pays the invoice and the fee for sending it, and the rest stays yours.</p>}
        {!choice && (
          <button type="button" className={looked ? "quiet" : "btn"} onClick={look} disabled={!!task.busy}>
            {looked ? "Check again" : "Find my funds in the pool"}
          </button>
        )}
        {looked && choice && (
          <>
            <p>
              Paying from the {bnb(holding(choice.note.value))} you have ready in the pool. What is left stays yours.
            </p>
            {linkedTo.length > 0 ? (
              <p className="warn">
                Privacy warning: this deposit already paid {linkedTo.join(", ")}. Whoever got that payment can compare
                receipts with this one and learn you paid both, even if the names match. A fresh deposit avoids this.
              </p>
            ) : (
              <p>You have not paid anyone else from it on this browser.</p>
            )}
            {!prepared && <p>First your device prepares the payment. Then you see the full cost and decide.</p>}
            {!prepared && (
              <button type="button" className="btn" onClick={prove} disabled={!!task.busy}>
                Prepare payment
              </button>
            )}
          </>
        )}
        {prepared && (
          <>
            <p>
              {fee === undefined
                ? "No relayer can send this right now. Try again in a few minutes, or send it from your wallet, which shows that you used the pool."
                : `Total: ${cost(amount + fee)}. That is the invoice plus ${cost(fee)} for the relayer, a service that sends the payment so your wallet does not appear on chain. Once sent, it cannot be undone.`}
            </p>
            <button type="button" className="btn" onClick={() => send(true)} disabled={!!task.busy || fee === undefined}>
              Pay privately
            </button>
            <button type="button" className="quiet" onClick={() => send(false)} disabled={!!task.busy}>
              Send from my wallet instead (shows that you used the pool)
            </button>
          </>
        )}
      </section>

      {looked && (choice ? linkedTo.length > 0 : !onTheWay) && <Deposit wallet={wallet} main={!choice} after={look} />}
      <TaskStatus task={task} />
    </>
  );
}
