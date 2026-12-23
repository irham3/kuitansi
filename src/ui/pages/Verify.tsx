import type { PaymentRequest } from "@0xbow/privacy-pools-v2-sdk";
import { useEffect, useEffectEvent, useState } from "react";
import { createPublicClient, formatEther, http } from "viem";
import { bsc } from "viem/chains";
import { decodeInvoice } from "../../core/invoice";
import { commitmentOf, receiptSchema, verifyReceipt, type Receipt, type Verdict } from "../../core/receipt";
import { sampleReceipt } from "../../core/sample";
import { BNB, COMMITMENTS_ABI } from "../../pool/bnb";
import { endpoints } from "../../pool/config";
import { ends } from "../desk/sampleCheck";
import { useOnDesk, type CheckText } from "../desk/state";
import { Slip } from "../Slip";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";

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
  const billed = invoiceLink ? (parsePaymentRequest(decodeInvoice(invoiceLink).request) as PaymentRequest) : undefined;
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
  return { receipt, verdict, sum };
}

type Result = Awaited<ReturnType<typeof check>>;

const failures: Record<string, string> = {
  "A BNB payment in the Privacy Pools v2 pool on BNB Chain": "ANOTHER POOL",
  "Amount and token match the note": "THE NUMBERS DIFFER",
  "The pool holds this note on chain": "NOT ON BNB CHAIN",
};

/** The checked file as the desk shows it. */
function onDesk({ receipt, verdict, sum }: Result): CheckText {
  const failed = verdict.checks.find((item) => !item.ok);
  const unnamed = verdict.recipient === "unproven";
  return {
    example: false,
    job: receipt.payment.memo || "Not stated",
    amount: formatEther(BigInt(receipt.note.value)),
    claimed: ends(receipt.note.commitment),
    sum: ends(sum),
    ok: verdict.ok,
    stamp: !verdict.ok ? "NOT PROVEN" : unnamed ? "IN POOL" : "PAID",
    reason: failed ? (failures[failed.name] ?? "A CHECK FAILED") : unnamed ? "RECIPIENT NOT SHOWN" : "INSIDE THE POOL",
  };
}

function stampText(verdict: Verdict) {
  if (!verdict.ok) return "Not proven";
  return verdict.recipient === "unproven" ? "In pool, recipient not shown" : "Paid";
}

const samples = {
  real: "Sample made on a test copy of BNB Chain. The maths is real, but mainnet has never seen this note, so the last check should fail.",
  forged: "The same sample with the amount raised a hundred times. The maths should catch it.",
};

export default function Verify({ sample }: { sample: string | null }) {
  const which = sample === "real" || sample === "forged" ? sample : null;
  const task = useTask();
  const [result, setResult] = useState<Result | null>(null);
  useOnDesk({ view: "check", check: result ? onDesk(result) : null });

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
    <>
      <h1>Check a receipt</h1>
      <p>No wallet and no account. The maths runs on your device and one value is read from BNB Chain.</p>
      <form
        className="panel"
        action={async (form) => verify(await (form.get("receipt") as File).text(), String(form.get("invoice")))}
      >
        <label>
          Receipt file
          <input name="receipt" type="file" accept="application/json" required />
        </label>
        <label>
          Invoice link it should answer (optional)
          <input name="invoice" spellCheck={false} />
        </label>
        <button disabled={!!task.busy}>Check receipt</button>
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
          <p className={result.verdict.ok ? "stamp" : "stamp bad"}>
            {stampText(result.verdict)}
          </p>
          <ul className="checks">
            {result.verdict.checks.map((item) => (
              <li key={item.name} className={item.ok ? "" : "bad"}>
                <strong>{item.ok ? "Pass" : "Fail"}</strong> {item.name}
              </li>
            ))}
          </ul>
          <Slip receipt={result.receipt} verdict={result.verdict} />
        </>
      )}
    </>
  );
}
