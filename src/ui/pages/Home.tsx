import { useState } from "react";
import { Copies } from "../home/Copies";
import { Route } from "../home/Route";
import { Weave } from "../home/Weave";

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
        <ul>
          <li>Deposits are public, and the pool's compliance provider can take up to 7 days to approve one.</li>
          <li>Receipts paid from one deposit share a tag, so two people you paid can link you. The app warns you first.</li>
          <li>The pool is young. With few people in it, matching amounts and timing can hint at who paid.</li>
        </ul>
      </section>
    </>
  );
}
