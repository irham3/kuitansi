import { useState } from "react";
import { exampleInvoice, type InvoiceText } from "../desk/example";
import { Copies } from "../home/Copies";
import { Hero } from "../home/Hero";
import { PayFlow } from "../home/PayFlow";
import { ReceiptCheck } from "../home/ReceiptCheck";
import { Start } from "../home/Start";
import { startedInvoice, startInvoice } from "../startedInvoice";

export default function Home() {
  // Only what the visitor typed goes with them. The rest is an example.
  const [typed, setTyped] = useState<Partial<InvoiceText>>(startedInvoice);
  const invoice = { ...exampleInvoice, ...typed };
  const write = (change: Partial<InvoiceText>) => {
    const next = { ...typed, ...change };
    setTyped(next);
    startInvoice(next);
  };
  return (
    <>
      <Hero invoice={invoice} typed={Object.keys(typed).length > 0} write={write} />
      <PayFlow invoice={invoice} />
      <Copies invoice={invoice} />
      <ReceiptCheck />
      <Start />
    </>
  );
}
