import { useState } from "react";
import { checkSample, SAMPLE_THOUSANDTHS } from "../desk/example";
import { Say } from "../Say";

function Digits({ title, value, against }: { title: string; value: string; against: string }) {
  return (
    <figure>
      <figcaption>{title}</figcaption>
      <div className="digits" aria-hidden="true">
        {[...value].map((digit, i) => (
          <span key={i} className={digit === against[i] ? "" : "off"} style={{ transitionDelay: `${(i % 16) * 12}ms` }}>
            {digit}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function ReceiptCheck() {
  const [thousandths, setThousandths] = useState(SAMPLE_THOUSANDTHS);
  const { stored, given } = checkSample(thousandths);
  const honest = stored === given;
  const differing = [...given].filter((digit, i) => digit !== stored[i]).length;
  const value = (thousandths / 1000).toFixed(3);
  return (
    <section id="check" className="check">
      <div className="intro">
        <h2>Change the amount and the receipt fails</h2>
        <p>Your accountant drops the file in a browser. No wallet and no account needed. Try editing this one</p>
      </div>
      <div className="bench">
        <div className="win file">
          <div className="bar">
            <b>receipt.json</b>
            <span>Sample from our test run</span>
          </div>
          <pre>
            {'{\n  "memo": "Sample: logo design",\n  "chainId": 56,\n  "value": '}
            <span className="edit">
              <button type="button" aria-label="Lower the amount" disabled={thousandths <= 1} onClick={() => setThousandths(thousandths - 1)}>
                −
              </button>
              <output>{value} BNB</output>
              <button type="button" aria-label="Raise the amount" disabled={thousandths >= 999} onClick={() => setThousandths(thousandths + 1)}>
                +
              </button>
            </span>
            {'\n  "label": "0x0c97a5…21e31d",\n  "commitment": "0x0d7d7f…2010b8"\n}'}
          </pre>
          <div className="verdict" aria-live="polite">
            <strong>
              <Say text={honest ? "The amount is genuine" : "This receipt was edited"} />
            </strong>
            <p>{honest ? "The file gives the same number the pool stored" : `${differing} of 64 digits differ from the number the pool stored`}</p>
            <button type="button" className="link" disabled={honest} onClick={() => setThousandths(SAMPLE_THOUSANDTHS)}>
              Put 0.005 back
            </button>
          </div>
        </div>
        <div className="numbers">
          <Digits title="The number stored for this payment" value={stored} against={stored} />
          <Digits title="The number this file gives" value={given} against={stored} />
          <p>
            Both are worked out in this page with the pool's own hash. The app then asks BNB Chain whether the pool holds that number. This sample comes from a test copy, so mainnet
            has never seen it
          </p>
          <a className="btn" href="#/verify">
            Check a receipt of your own
          </a>
        </div>
      </div>
    </section>
  );
}
