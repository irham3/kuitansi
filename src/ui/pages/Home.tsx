import { useState } from "react";
import { exampleInvoice, type InvoiceText } from "../desk/example";
import { Copies } from "../home/Copies";
import { Hero } from "../home/Hero";
import { Limits } from "../home/Limits";
import { PayFlow } from "../home/PayFlow";
import { ReceiptCheck } from "../home/ReceiptCheck";
import { TestRun } from "../home/TestRun";
import { source } from "../links";

export default function Home() {
  const [invoice, setInvoice] = useState<InvoiceText>(exampleInvoice);
  return (
    <>
      <Hero invoice={invoice} write={(change) => setInvoice({ ...invoice, ...change })} />
      <PayFlow invoice={invoice} />
      <Copies invoice={invoice} />
      <ReceiptCheck />
      <Limits />
      <TestRun source={source} />
    </>
  );
}
