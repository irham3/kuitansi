import type { PaymentRequest } from "@0xbow/privacy-pools-v2-sdk";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { createPublicClient, formatEther, http } from "viem";
import { bsc } from "viem/chains";
import { decodeInvoice } from "../../core/invoice";
import { commitmentOf, receiptSchema, verifyReceipt, type Receipt, type Verdict } from "../../core/receipt";
import { sampleReceipt } from "../../core/sample";
import { BNB, COMMITMENTS_ABI } from "../../pool/bnb";
import { endpoints } from "../../pool/config";
import { Card, type CardRow } from "../desk/Card";
import { ends } from "../desk/example";
import { Amount, SheetHead, SheetLine } from "../desk/Sheet";
import { Slip } from "../Slip";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";
import { Workbench } from "../Workbench";

async function check(receiptText: string, invoiceLink: string) {
  const { parsePaymentRequest, PoseidonHashService } = await import("@0xbow/privacy-pools-v2-sdk");
  let receipt: Receipt;
  try {
    receipt = receiptSchema.parse(JSON.parse(receiptText));
  } catch {
    throw new Error("This file is not a Kuitansi receipt.");
  }
  const hasher = await PoseidonHashService.create();
  const client = createPublicClient({ chain: bsc, transport: http(endpoints.rpcUrl) });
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
        client.readContract({ address: BNB.deployment.poolAddress, abi: COMMITMENTS_ABI, functionName: "commitments", args: [commitment] }).catch((cause: unknown) => {
          throw new Error("BNB Chain did not answer, so nothing was proven. Check your connection and try again.", { cause });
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
  "Amount and token match the note": "the numbers differ",
  "The pool holds this note on chain": "not in the pool",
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
  const held = verdict.checks.find((item) => item.name === "The pool holds this note on chain")?.ok;
  return [
    ["Number in the file", ends(receipt.note.commitment), "mono"],
    ["Number worked out", ends(sum), "mono"],
    ["In the pool", held ? "Yes" : "Not confirmed", held ? undefined : "none"],
  ];
}

function stampText(verdict: Verdict) {
  if (!verdict.ok) return "Not proven";
  return verdict.recipient === "unproven" ? "In pool, recipient not shown" : "Paid";
}

const samples = {
  real: "Sample made on a test copy of BNB Chain. The maths is real, but mainnet has never seen this note, so the last check should fail.",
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

const paidTo = { wallet: "Wallet named in the file", invoice: "Holder of the invoice", unproven: "Not shown" };

function Checked({ result: { receipt, verdict, from } }: { result: Result }) {
  return (
    <>
      <SheetHead title="Receipt" whose="As the file says" />
      <SheetLine label="For" note="Typed by the issuer">{receipt.payment.memo || "Not stated"}</SheetLine>
      {from && <SheetLine label="Billed by" note="Typed on the invoice">{from}</SheetLine>}
      <SheetLine label="Paid to" plain={verdict.recipient === "unproven"}>{paidTo[verdict.recipient]}</SheetLine>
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
          Invoice link it should answer (optional)
          <input name="invoice" spellCheck={false} />
        </label>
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
