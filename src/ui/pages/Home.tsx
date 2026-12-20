export default function Home() {
  return (
    <>
      <h1>Get paid on BNB Chain without handing over your wallet</h1>
      <p className="lead">
        A normal transfer shows your client every coin you hold and everyone who else pays you. Kuitansi invoices are paid inside
        Privacy Pools v2, and either side can still prove that one payment.
      </p>
      <p className="actions">
        <a className="button" href="#/request">
          Create an invoice
        </a>
        <a href="#/verify">Check a receipt</a>
      </p>
      <article className="slip" aria-label="Example of who sees what">
        <h2>Who sees what</h2>
        <dl>
          <dt>Your client</dt>
          <dd>Your name, the amount, a one-time code. Not your wallet.</dd>
          <dt>You</dt>
          <dd>That you were paid, and a tag naming the deposit it came from. Not your client's wallet.</dd>
          <dt>Your accountant</dt>
          <dd>One receipt they can check themselves. Nothing else.</dd>
          <dt>The public chain</dt>
          <dd>Deposits and withdrawals are visible. The payment between them shows no amount and no parties.</dd>
        </dl>
      </article>
      <h2>Honest limits</h2>
      <ul>
        <li>Deposits are public, and the pool's compliance provider can take up to 7 days to approve one.</li>
        <li>Receipts from the same deposit share a tag, so two people you paid can link you. The app warns before that happens.</li>
        <li>With few people in the pool, matching amounts and timing can still hint at who paid. The pool is young.</li>
      </ul>
    </>
  );
}
