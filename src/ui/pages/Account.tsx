import type { Note } from "@0xbow/privacy-pools-v2-sdk";
import { formatEther } from "viem";
import { isExpired } from "../../core/invoice";
import { RestoreBackup, SaveBackup } from "../Backup";
import { Connect } from "../Connect";
import { CopyLink } from "../CopyLink";
import { Deposit } from "../Deposit";
import { Card } from "../desk/Card";
import { Amount, SheetHead, SheetLine } from "../desk/Sheet";
import { bnb, clock, day, download, holding, short } from "../format";
import { Funds } from "../Funds";
import { findInvoice, payLink } from "../invoiceBook";
import { TaskStatus } from "../TaskStatus";
import { useAccount, type Account as AccountData, type PaymentRecord } from "../useAccount";
import { useTask } from "../useTask";
import { useWallet } from "../wallet";
import { Workbench } from "../Workbench";

const sum = (notes: Note[], status: string): bigint => notes.filter((note) => note.status === status).reduce((total, note) => total + BigInt(note.value), 0n);

function stateOf(request: PaymentRecord): string {
  if (request.status === "FULFILLED") return "Paid";
  if (!request.expiresAt) return "Not paid yet";
  return isExpired(request) ? `Not paid. The link ran out on ${day(request.expiresAt)}` : `Not paid yet. Payable until ${day(request.expiresAt)}`;
}

function Invoices({ address, requests, paidBy }: { address: string; requests: PaymentRecord[]; paidBy?: AccountData["paidBy"] }) {
  const task = useTask();
  const receipt = (note: Note, job: string) =>
    task.run("Writing the receipt", async () => {
      const { payeeReceipt } = await import("../../pool/receipt");
      download("kuitansi-income.json", payeeReceipt(note, job));
      return "Receipt downloaded. Anyone can check it on the Check a receipt page.";
    });

  return (
    <section className="panel">
      <h2>Your invoices</h2>
      {requests.length === 0 && <p className="empty">None yet on this browser. Invoices made elsewhere come back with a backup. For the receipt of an invoice you paid, open its link again.</p>}
      <ul className="rows">
        {requests.map((request) => {
          const invoice = findInvoice(address, request.paymentId);
          const open = request.status === "OPEN" && !isExpired(request);
          const payment = paidBy?.(request);
          return (
            <li key={request.paymentId}>
              <span className="figure">{bnb(request.amount)}</span>
              <span className="wrap">{invoice ? invoice.memo || invoice.from : "Restored from a backup"}</span>
              <span className="aside">{stateOf(request)}</span>
              {invoice && open && <CopyLink link={payLink(invoice.code)} quiet />}
              {payment && (
                <button type="button" className="quiet" disabled={!!task.busy} onClick={() => receipt(payment, invoice?.memo ?? "")}>
                  Download receipt
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {requests.some((request) => paidBy?.(request)) && <p className="aside">This receipt names your wallet, so give it to your accountant and not to a client. Your client has a receipt of the same payment that does not name it.</p>}
      <TaskStatus task={task} />
      <a className={requests.length === 0 ? "btn" : "quiet"} href="#/request">
        Write an invoice
      </a>
    </section>
  );
}

/** Everything one wallet has in Kuitansi: found again from the wallet and this browser on every visit. */
export default function Account() {
  const { wallet } = useWallet();
  const { account, task, refresh } = useAccount(wallet);
  const notes = account?.notes ?? [];
  const requests = account?.requests ?? [];
  const open = requests.filter((request) => request.status === "OPEN" && !isExpired(request)).length;

  return (
    <Workbench
      head={
        <>
          <h1>Your invoices and balance</h1>
          <p>{wallet ? `Connected as ${short(wallet.address)}. Only you can see this page.` : "Connect the same wallet to find everything again. There is no account or password."}</p>
        </>
      }
      ink={null}
      under=""
      sheet={
        <>
          <SheetHead title="Balance" whose="Only you see this" />
          <SheetLine label="Waiting" note="Deposits not approved yet" plain>{account ? bnb(holding(sum(notes, "PENDING"))) : "Not read yet"}</SheetLine>
          <SheetLine label="Invoices" plain>{account ? `${open} open` : "Not read yet"}</SheetLine>
          <Amount own="Ready to spend" value={account ? formatEther(holding(sum(notes, "ACTIVE"))) : "?"} />
        </>
      }
      card={() => <Card title="What the public can look up" rows={[["Your deposits", "Shown"], ["Your withdrawals", "Shown"], ["Your balance", "Not shown", "none"], ["Your invoices", "Not shown", "none"]]} />}
    >
      <Connect why="One signature opens your account. It is not a payment, and Kuitansi never asks for your secret phrase or private key.">
        {(connected) => (
          <>
            <section className="panel">
              <h2>In the pool</h2>
              {account && notes.length === 0 && <p className="empty">Nothing here yet. Paid invoices and your own deposits show up in this list.</p>}
              <Funds wallet={connected} notes={notes} tooSmall={account?.tooSmall ?? 0n} after={refresh} />
              <button type="button" className="quiet" onClick={refresh} disabled={!!task.busy}>
                Check again
              </button>
              {account?.readAt && <p className="aside">Read from BNB Chain at {clock(account.readAt)}. This page reads again every minute.</p>}
              <TaskStatus task={task} />
            </section>
            <Invoices address={connected.address} requests={requests} paidBy={account?.paidBy} />
            <Deposit wallet={connected} after={refresh} />
            <SaveBackup wallet={connected} />
            <RestoreBackup wallet={connected} after={refresh} />
          </>
        )}
      </Connect>
    </Workbench>
  );
}
