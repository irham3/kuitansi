import { Plain } from "../../core/plain";
import type { PaymentRequest } from "@0xbow/privacy-pools-v2-sdk";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { formatEther } from "viem";
import { decodeInvoice } from "../../core/invoice";
import { commitmentOf, receiptSchema, verifyReceipt, type Receipt, type Verdict } from "../../core/receipt";
import { sampleReceipt } from "../../core/sample";
import { BNB } from "../../pool/bnb";
import { enteredAt } from "../../pool/chain";
import { Card, type CardRow } from "../desk/Card";
import { ends } from "../desk/example";
import { Amount, SheetHead, SheetLine } from "../desk/Sheet";
import { payeeOf, Slip } from "../Slip";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";
import { Workbench } from "../Workbench";

async function check(receiptText: string, invoiceLink: string) {
  const { parsePaymentRequest, PoseidonHashService } = await import("@0xbow/privacy-pools-v2-sdk");
  let receipt: Receipt;
  try {
    receipt = receiptSchema.parse(JSON.parse(receiptText));
  } catch {
    throw new Plain("This file is not a Kuitansi receipt.");
  }
  const hasher = await PoseidonHashService.create();
  const invoice = invoiceLink ? decodeInvoice(invoiceLink) : undefined;
  const billed = invoice && (parsePaymentRequest(invoice.request) as PaymentRequest);
  const verdict = await verifyReceipt(
    receipt,
    {
      chainId: BNB.chainId,
      poolAddress: BNB.deployment.poolAddress,
      tokenId: BNB.native,
      hash: (inputs) => hasher.hash(inputs),
      commitmentTimestamp: (commitment) =>
        enteredAt(commitment).catch((cause: unknown) => {
          throw new Plain("BNB Chain did not answer, so nothing was proven. Check your connection and try again.", { cause });
        }),
    },
    billed,
  );
  const sum = commitmentOf(receipt.note, (inputs) => hasher.hash(inputs));
  return { receipt, verdict, sum, from: invoice?.from };
}

type Result = Awaited<ReturnType<typeof check>>;

const failures: Record<string, string> = {
  "A BNB payment in the Privacy Pools v2 pool on BNB Chain": "it names another pool",
  "The amount and coin match the number in the file": "the numbers differ",
  "The pool on BNB Chain holds this payment": "not in the pool",
};

/** The stamp that lands on the checked receipt, and the reason in small print. */
function stampFor({ verdict }: Result) {
  if (!verdict.ok) {
    const failed = verdict.checks.find((item) => !item.ok);
    return { text: "NOT PROVEN", under: (failed && failures[failed.name]) ?? "a check failed" };
  }
  return verdict.recipient === "unproven" ? { text: "IN POOL", under: "recipient not shown" } : { text: "PAID", under: "inside the private pool" };
}

/** The two numbers the check compares, and whether the pool holds the first one. */
function chainRows({ receipt, verdict, sum }: Result): CardRow[] {
  const held = verdict.checks.find((item) => item.name === "The pool on BNB Chain holds this payment")?.ok;
  return [
    ["Number in the file", ends(receipt.note.commitment), "mono"],
    ["Number this amount gives", ends(sum), "mono"],
    ["In the pool", held ? "Yes" : "Not confirmed", held ? undefined : "none"],
  ];
}

function stampText(verdict: Verdict) {
  if (!verdict.ok) return "Not proven";
  return verdict.recipient === "unproven" ? "In pool, recipient not shown" : "Paid";
}

const samples = {
  real: "Sample made on a test copy of BNB Chain. The maths is real, but mainnet has never seen this payment, so the last check should fail.",
  forged: "The same sample with the amount raised a hundred times. The maths should catch it.",
};

function Unchecked() {
  return (
    <>
      <SheetHead title="Receipt" whose="Waiting for a file" />
      <SheetLine label="For" plain>Read from the file</SheetLine>
      <SheetLine label="Paid to" plain>Read from the file</SheetLine>
      <SheetLine label="Amount" plain>Read from the file</SheetLine>
    </>
  );
}

function Checked({ result: { receipt, verdict, from } }: { result: Result }) {
  const wallet = payeeOf(receipt, verdict);
  return (
    <>
      <SheetHead title="Receipt" whose={verdict.ok ? "Checked on BNB Chain" : "Not proven"} />
      <SheetLine label="For" note="Typed by the issuer">{receipt.payment.memo || "Not stated"}</SheetLine>
      {from && <SheetLine label="Billed by" note="Typed on the invoice">{from}</SheetLine>}
      <SheetLine label="Paid to" plain={!wallet} note={wallet && "Wallet named in the file"}>{wallet ? ends(wallet) : verdict.recipient === "invoice" ? "Whoever wrote the invoice" : "Not shown"}</SheetLine>
      <Amount value={formatEther(BigInt(receipt.note.value))} />
    </>
  );
}

export default function Verify({ sample }: { sample: string | null }) {
  const which = sample === "real" || sample === "forged" ? sample : null;
  const task = useTask();
  const [result, setResult] = useState<Result | null>(null);
  const ink = useMemo(() => result && stampFor(result), [result]);

  const verify = (text: string, invoice: string) =>
    task.run("Checking against BNB Chain", async () => {
      setResult(null);
      setResult(await check(text, invoice));
    });

  // Runs once per sample: the page is keyed by it.
  const runSample = useEffectEvent(() => {
    if (which) void verify(JSON.stringify(sampleReceipt(which === "forged")), "");
  });
  useEffect(() => runSample(), []);

  return (
    <Workbench
      head={
        <>
          <h1>Check a receipt</h1>
          <p>No wallet and no account. The maths runs on your device and one value is read from BNB Chain.</p>
        </>
      }
      ink={ink}
      under={ink?.under ?? ""}
      sheet={result ? <Checked result={result} /> : <Unchecked />}
      card={() => <Card title="What we compare" rows={result ? chainRows(result) : [["Receipts", "None opened yet", "none"]]} />}
    >
      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void (form.get("receipt") as File).text().then((text) => verify(text, String(form.get("invoice"))));
        }}
      >
        <label>
          Receipt file
          <input name="receipt" type="file" accept="application/json" required />
        </label>
        <label>
          Invoice link (optional)
          <input name="invoice" spellCheck={false} autoComplete="off" aria-describedby="invoice-hint" />
        </label>
        <p className="empty" id="invoice-hint">Add it to see who sent the bill, and whether this payment covers it.</p>
        <button className="btn" disabled={!!task.busy}>Check receipt</button>
      </form>
      <p className="samples">
        No receipt at hand? <a href="#/verify?sample=real">Check a sample</a> or{" "}
        <a href="#/verify?sample=forged">try a forged one</a>.
      </p>
      {which && <p className="note">{samples[which]}</p>}
      <TaskStatus task={task} />
      <p className="visually-hidden" role="status">
        {result ? `Result: ${stampText(result.verdict)}` : ""}
      </p>
      {result && (
        <>
          <section className="panel">
          <h2>{stampText(result.verdict)}</h2>
          <ul className="checks">
            {result.verdict.checks.map((item) => (
              <li key={item.name} className={item.ok ? "" : "bad"}>
                <strong>{item.ok ? "Pass" : "Fail"}</strong> {item.name}
              </li>
            ))}
          </ul>
          </section>
          <Slip receipt={result.receipt} verdict={result.verdict} />
        </>
      )}
    </Workbench>
  );
}
