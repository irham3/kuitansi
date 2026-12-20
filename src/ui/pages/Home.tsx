import { useState } from "react";
import { Copies } from "../home/Copies";
import { Route } from "../home/Route";
import { Weave } from "../home/Weave";

const limits = [
  ["Your deposit", "Deposits are public, and approval by the pool's compliance provider can take up to 7 days.", "Deposit early, and more than one invoice."],
  ["A shared payer", "Receipts paid from one deposit carry the same tag.", "Use a fresh deposit. The app warns you before reusing one."],
  ["Amounts and timing", "The pool is young. With few people in it, a matching amount can hint at who paid.", "Avoid withdrawing the exact sum right after you are paid."],
] as const;

export default function Home() {
  const [reader, setReader] = useState<string>("client");
  return (
    <>
      <section className="hero">
        <Weave />
        <div>
          <h1>Get paid on BNB Chain without handing over your wallet</h1>
          <p className="lead">
            Send an invoice, get paid inside Privacy Pools v2, and hand your accountant a receipt for that one payment.
          </p>
          <p className="actions">
            <a className="button" href="#/request">
              Create an invoice
            </a>
            <a href="#/verify?sample=real">Check a sample receipt</a>
          </p>
        </div>
        <Copies reader={reader} onRead={setReader} />
      </section>
      <Route />
      <section className="limits">
        <h2>What it cannot hide</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">What shows</th>
              <th scope="col">Why</th>
              <th scope="col">What you can do</th>
            </tr>
          </thead>
          <tbody>
            {limits.map(([what, why, action]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <td>{why}</td>
                <td>{action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
