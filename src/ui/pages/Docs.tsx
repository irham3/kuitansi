import type { ReactNode } from "react";
import { BNB } from "../../pool/bnb";
import { source } from "../links";

const contracts = [
  ["PoolVault", BNB.deployment.poolAddress],
  ["Entrypoint", BNB.deployment.entrypointAddress],
  ["Keystore", BNB.deployment.keystoreAddress],
  ["ASP registry", BNB.deployment.aspRegistryAddress],
] as const;

const learns = [
  ["Your client", "Your name, the job and the amount", "Your address, balance and history"],
  ["The public", "That a relayer sent a transaction to the pool", "Payer, payee and amount"],
  ["Your accountant", "The one payment in the receipt", "The whole wallet"],
  ["0xbow", "Deposits it screens, transactions it relays, and your IP address", "Nothing"],
] as const;

const parts: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "paid",
    title: "Get paid",
    body: (
      <>
        <ol>
          <li>
            <a href="#/request">Write the invoice</a>: your name, the job and an amount in BNB.
          </li>
          <li>Connect the wallet that gets the money. The first time, register it with the pool. Your wallet asks for two approvals and you pay the network fee.</li>
          <li>Press Create payment link and send the link to your client. They can pay it for 7 days. After that, make a new one.</li>
          <li>Download a sealed backup. The secret that collects the payment is only in your browser.</li>
          <li>
            Open <a href="#/account">Account</a> at any time and connect the same wallet. It lists your invoices, what was paid and your balance. From there you can save the receipt of a paid invoice, also after you withdraw. It names your wallet, so it suits an accountant. The receipt your client downloads proves the same payment without naming your wallet, when it is checked with the invoice link.
          </li>
        </ol>
        <p>Without a wallet you can still make a draft link. Your client can read a draft, but cannot pay it.</p>
      </>
    ),
  },
  {
    id: "pay",
    title: "Pay an invoice",
    body: (
      <>
        <ol>
          <li>Open the link, or paste it on <a href="#/pay">Pay an invoice</a>, and connect the wallet you pay from.</li>
          <li>Kuitansi looks for your funds in the pool. If there is no approved deposit, add one of at least 0.02 BNB.</li>
          <li>Wait for 0xbow to approve the deposit. This usually takes under an hour and can take 7 days. You can close the page and come back with the same wallet. An open page checks every minute.</li>
          <li>Prepare the payment. Your device makes the proof, then you see the total with the relayer's fee.</li>
          <li>Press Pay privately and download the receipt.</li>
        </ol>
        <p>
          If the page closes or the connection drops while something is being sent, open it again in the same browser and connect the same wallet. Kuitansi looks on BNB Chain for what was sent and holds back the send button until it knows.
        </p>
        <p>Deposit more than the invoice, and before you need it. The deposit is public, so a matching sum is a hint. You can also deposit from <a href="#/account">Account</a> before you have an invoice.</p>
        <p>
          An invoice link runs out 7 days after it was made. The deposit does not. If approval took longer, ask for a new link and pay it from the same deposit. If a deposit is refused or
          you change your mind while it waits, press Take it back on the account page. That sends it to your own wallet in public.
        </p>
      </>
    ),
  },
  {
    id: "receipt",
    title: "Check a receipt",
    body: (
      <>
        <p>
          <a href="#/verify">Drop the file</a> in any browser. It needs no wallet and no account. Add the invoice link to check that the payment answers that invoice in full.
        </p>
        <p>
          A receipt proves that the pool took in a note with this amount, and who it was for if the file or the invoice shows it. It does not prove who sent the money or that it
          is still unspent. The name and memo are typed by the issuer.
        </p>
        <p>
          Try <a href="#/verify?sample=real">our sample</a> or <a href="#/verify?sample=forged">a forged one</a>. The sample comes from a test copy of BNB Chain, so its last check
          fails on mainnet.
        </p>
      </>
    ),
  },
  {
    id: "learns",
    title: "Who learns what",
    body: (
      <>
        <table>
          <thead>
            <tr>
              <th scope="col">Reader</th>
              <th scope="col">With Kuitansi</th>
              <th scope="col">With a plain transfer</th>
            </tr>
          </thead>
          <tbody>
            {learns.map(([who, ours, plain]) => (
              <tr key={who}>
                <th scope="row">{who}</th>
                <td>{ours}</td>
                <td>{plain}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>Deposits into the pool and withdrawals from it are public. Your RPC provider sees your IP address and what you look up.</p>
      </>
    ),
  },
  {
    id: "fees",
    title: "Fees",
    body: (
      <p>
        Kuitansi takes no fee. You pay the network fee for registering and depositing. 0xbow's relayer quotes its own fee before each private payment or withdrawal, and the app asks
        again if the quote rises by more than 20%.
      </p>
    ),
  },
  {
    id: "backup",
    title: "Backups",
    body: (
      <p>
        Invoice secrets sit unencrypted in this browser. If you clear site data without a backup, payments to those invoices are stranded. The backup file is sealed with a
        passphrase of 12 characters or more. Restore it on another device from <a href="#/account">Account</a>. The names and jobs you typed are not in the file, only the amounts and the secrets. Your own deposits need no
        backup: the same wallet finds them again.
      </p>
    ),
  },
  {
    id: "limits",
    title: "Known limits",
    body: (
      <ul>
        <li>No mainnet payment has been made with Kuitansi yet, and 0xbow's relayer has not sent one of ours.</li>
        <li>The code is not audited. Use small amounts.</li>
        <li>The pool is young. Matching amounts and timing can point to who paid.</li>
        <li>Two payees paid from one deposit can compare receipts and learn that they share a client. The app warns the client first.</li>
        <li>An invoice link can be paid for 7 days. This limit comes from the pool's SDK.</li>
        <li>BNB is the only token.</li>
      </ul>
    ),
  },
  {
    id: "developers",
    title: "For developers",
    body: (
      <>
        <p>Kuitansi is a static site with no server of its own and no contract of its own. You can check a receipt in your own code with these two hashes and one read:</p>
        <pre>
          {`precommitment = poseidon(noteAddressHash, tokenId, value, 0)
commitment    = poseidon(precommitment, label)

PoolVault.commitments(commitment) > 0`}
        </pre>
        <p>Reject any number at or above the BN254 field size. Otherwise a raised amount can pass the hash check.</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Privacy Pools v2 contract</th>
              <th scope="col">Address on BNB Chain</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map(([name, address]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>
                  <a href={`${BNB.explorer}/address/${address}`}>
                    <code>{address}</code>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          The <a href={source}>source</a> includes the threat model, the test run and notes on SDK 1.1.0.
        </p>
      </>
    ),
  },
];

export default function Docs() {
  return (
    <div className="docs">
      <nav aria-label="On this page">
        {parts.map(({ id, title }) => (
          <a key={id} href={`#/docs?to=${id}`}>
            {title}
          </a>
        ))}
      </nav>
      <div className="docs-body">
        <h1>How to use Kuitansi</h1>
        {parts.map(({ id, title, body }) => (
          <section key={id} id={id}>
            <h2>{title}</h2>
            {body}
          </section>
        ))}
      </div>
    </div>
  );
}
