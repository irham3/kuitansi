const limits = [
  ["Your client's deposit", "Deposits are public, and approval can take up to 7 days", "Ask for the deposit early, larger than the invoice"],
  ["A shared payer", "Receipts paid from one deposit carry the same tag", "Use a fresh deposit. The app warns the payer first"],
  ["Amounts and timing", "The pool is young, so a matching sum can hint at who paid", "Do not withdraw the exact sum right away"],
] as const;

export function Limits() {
  return (
    <section id="limits">
      <div className="ledger">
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
                <td className="hand">{action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
