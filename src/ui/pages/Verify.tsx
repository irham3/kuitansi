import type { PaymentRequest } from "@0xbow/privacy-pools-v2-sdk";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";
import { createPublicClient, http } from "viem";
import { bsc } from "viem/chains";
import { decodeInvoice } from "../../core/invoice";
import { receiptSchema, verifyReceipt, type Receipt, type Verdict } from "../../core/receipt";
import { BNB, COMMITMENTS_ABI } from "../../pool/bnb";
import { endpoints } from "../../pool/config";
import { Slip } from "../Slip";
import { TaskStatus } from "../TaskStatus";
import { useTask } from "../useTask";

gsap.registerPlugin(useGSAP);

async function check(receiptText: string, invoiceLink: string) {
  const { parsePaymentRequest, PoseidonHashService } = await import("@0xbow/privacy-pools-v2-sdk");
  const receipt = receiptSchema.parse(JSON.parse(receiptText));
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
        client.readContract({ address: BNB.deployment.poolAddress, abi: COMMITMENTS_ABI, functionName: "commitments", args: [commitment] }),
    },
    billed,
  );
  return { receipt, verdict };
}

export default function Verify() {
  const task = useTask();
  const [result, setResult] = useState<{ receipt: Receipt; verdict: Verdict } | null>(null);
  const stamp = useRef<HTMLParagraphElement>(null);

  useGSAP(
    () => {
      if (!stamp.current) return;
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(stamp.current, { scale: 1.8, opacity: 0, rotate: -18, duration: 0.45, ease: "power4.in" });
      });
    },
    { dependencies: [result] },
  );

  return (
    <>
      <h1>Check a receipt</h1>
      <p>No wallet and no account. The maths runs on your device and one value is read from BNB Chain.</p>
      <form
        className="panel"
        action={(form) =>
          void task.run("Checking against BNB Chain", async () => {
            setResult(null);
            setResult(await check(await (form.get("receipt") as File).text(), String(form.get("invoice"))));
          })
        }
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
      <TaskStatus task={task} />
      {result && (
        <>
          <p ref={stamp} className={result.verdict.ok ? "stamp" : "stamp bad"} role="status">
            {result.verdict.ok ? "Paid · lunas" : "Not proven"}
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
