export function Start() {
  return (
    <section className="run">
      <h2>Send your first invoice</h2>
      <div>
        <p>Start small. Nobody has paid on mainnet with Kuitansi yet, and the code is not audited.</p>
        <div className="go">
          <a className="btn light" href="#/request">
            Write your invoice
          </a>
          <a href="#/docs?to=limits">Read the limits</a>
        </div>
      </div>
    </section>
  );
}
