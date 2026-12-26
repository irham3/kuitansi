/** Lines printed by `npm run e2e` on 24 December 2026. */
const run = [
  ["15.8", "both wallets registered"],
  ["34.7", "deposit is pending until the ASP approves it"],
  ["37.4", "approved deposit is spendable"],
  ["37.4", "note chosen with no prior counterparty"],
  ["51.6", "payee discovered exactly 0.005 BNB"],
  ["51.9", "payer's receipt verifies against the invoice and the chain"],
  ["51.9", "forged amount is rejected"],
  ["51.9", "payee's receipt verifies and names their wallet"],
  ["52.7", "change from the same deposit is flagged as linking the two payees"],
  ["64.9", "relayer sent the payment, not the payer"],
  ["64.9", "neither wallet appears in the relayed payment"],
  ["68.1", "sealed backup brings both payments back"],
  ["89.1", "relayer sent the withdrawal, not the payee"],
] as const;

const honest = [
  ["No mainnet payment yet", "0xbow's own relayer has not sent one of ours"],
  ["Approval is simulated in the test", "On mainnet it usually takes under an hour, and can take 7 days"],
  ["Not audited", "Use small amounts"],
] as const;

export function TestRun({ source }: { source: string }) {
  return (
    <section className="run">
      <div className="run-say">
        <h2>The whole flow passes on a copy of BNB Chain</h2>
        <p>Real pool contracts, real proofs and real fee quotes, on a local copy of mainnet. These lines come from our test run</p>
        <dl>
          {honest.map(([what, note]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd>{note}</dd>
            </div>
          ))}
        </dl>
        <div className="go">
          <a className="btn light" href="#/request">
            Write an invoice
          </a>
          <a href={source}>Read the source</a>
        </div>
      </div>
      <div className="log">
        <div className="bar">
          <b>npm run e2e</b>
          <span>24 December 2026</span>
        </div>
        <ol>
          {run.map(([seconds, line]) => (
            <li key={line}>
              <span>{seconds}s</span>
              {line}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
