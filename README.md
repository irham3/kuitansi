<p align="center">
  <img src="public/share.jpg" alt="Kuitansi: get paid on BNB Chain without showing your wallet, and prove one payment without showing the rest" width="720" />
</p>

<p align="center">
  <a href="https://github.com/irham3/kuitansi/actions/workflows/ci.yml"><img src="https://github.com/irham3/kuitansi/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
</p>

# Kuitansi

Private invoices on BNB Chain: get paid without showing your wallet, and prove one payment without showing the rest.

## Use it

**https://kuitansi-app.pages.dev** runs in the browser. There is nothing to install and no account.

1. **Write a draft, no wallet needed.** Press "Write your invoice", fill in your name, the job and an amount, then press "Make a draft link". Your client can open and read this draft, but cannot pay it yet.
2. **[Check a sample receipt](https://kuitansi-app.pages.dev/#/verify?sample=real), no wallet needed.** The maths passes. The last check fails, because the sample was made on a test fork and mainnet has never seen it. [The forged one](https://kuitansi-app.pages.dev/#/verify?sample=forged) has its amount raised a hundred times and fails the maths.
3. **[Get paid for real](https://kuitansi-app.pages.dev/#/request).** Connect a BNB Chain wallet and register it once. The app adds the network if your wallet lacks it, and tells you if you need BNB for the fee. Then send the final link.

Paying needs a deposit of at least 0.02 BNB in the pool, and approval can take up to 7 days. The [docs](https://kuitansi-app.pages.dev/#/docs) cover each step, fees and backups. An invoice link can be paid for 7 days, then you make a new one.

To find your invoices and balance again, open [Account](https://kuitansi-app.pages.dev/#/account) and connect the same wallet. A deposit that is still waiting can be taken back there.

> The site runs on BNB Chain mainnet with real funds, through 0xbow's [published contracts](#contracts). Every payment step is run against those contracts on a fork of mainnet, and the first mainnet payment is still to come. See [Security](SECURITY.md).

![The receipt page after a forged sample: the amount gives another number than the one in the file, so the stamp says Not proven](docs/check.jpg)

## The problem

Send someone your BNB address and they can read every coin you hold and everyone else who pays you. Freelancers and small studios do this each time they invoice. When an accountant or a lender asks for proof of one payment, the usual answer is to hand over the whole wallet.

## How it works

```mermaid
sequenceDiagram
    participant Payee
    participant Payer
    participant Pool as Privacy Pools v2
    participant Reader as Accountant
    Payer->>Pool: deposit (public, approved by the ASP)
    Payee->>Payer: payment link (amount and one-time code, no address)
    Payer->>Pool: private transfer through the relayer
    Payer->>Reader: receipt file
    Payee->>Reader: receipt file
    Reader->>Pool: read one value and check the maths
```

Everything runs in the browser. Kuitansi has no server and deploys no contract.

```mermaid
flowchart LR
    subgraph Browser
        UI[Pages in src/ui] --> Core[Invoice, deposit tags, receipt checks in src/core]
        UI --> SDK[Privacy Pools v2 SDK and ZK proofs]
        Store[(Invoice secrets and receipts in local storage)]
        UI --- Store
    end
    SDK --> RPC[BNB Chain RPC]
    SDK --> ASP[0xbow ASP]
    SDK --> Relayer[0xbow relayer]
    SDK --> IPFS[IPFS gateways: proving circuits]
    Core --> RPC
    RPC --> Contracts[Privacy Pools v2 contracts]
```

![The payer's screen and the payee's screen: the client pays privately from the pool, and the payee sees the invoice paid in full without the client's wallet](docs/pool.jpg)

## What someone watching learns

| Watching | Paid to your address | Paid through Kuitansi |
| --- | --- | --- |
| Your client | Your address, balance and history | Your name, the job and the amount |
| The public chain | Payer, payee and amount | That a transfer happened inside the pool. Deposits and withdrawals stay public |
| Another payer | Every payment you ever received | Nothing about other payments |
| Your accountant | The whole wallet | The one payment in the receipt, and your wallet if you attach your secret |
| Two payees paid from one deposit | Each other's payments | That they share a payer, if they compare receipts |

The last row is a real limit of the protocol. The app warns before it happens. See [THREAT-MODEL.md](THREAT-MODEL.md).

## Privacy limits

- Deposits and withdrawals are public. Only what happens between them is private.
- The pool is young and small. Matching amounts and timing can hint at who paid.
- A receipt proves a note exists, its amount, and (with a secret or an invoice) who it was for. It does not prove who sent it, or that the money is still unspent.
- The memo and the name on an invoice are typed by its author and are not verified.
- Invoice secrets are stored in the browser, unencrypted. Losing them strands payments made to those invoices, so download a sealed backup.

## Deposit tags

Every v2 note carries the `label` of the deposit that funded it, and the recipient receives that label. Two people you paid from one deposit can compare receipts and learn they share a payer. Kuitansi keeps a record in your browser of the labels you have paid from, prefers an unused one, and warns you whenever it has to reuse one. It does not trust the name on an invoice, so a second invoice from the same payee also warns. It never merges notes to cover an amount, because that would tie their histories together.

## Real and simulated

| Piece | In the app | In `npm run e2e` |
| --- | --- | --- |
| Pool, keystore, ASP registry contracts | BNB mainnet | Same contracts on a local fork |
| ZK proofs (official circuits from IPFS) | Real | Real |
| ASP (approval) | 0xbow | **Simulated**: serves the real snapshot, and the script publishes the root |
| Relayer | 0xbow | **Partly simulated**: 0xbow's real quotes. A local stand-in then submits from the relayer's address on the fork |
| Wallet | Your browser wallet | Throwaway keys |
| Sample receipts on the verify page | **Made on a fork**, checked against mainnet | |

No mainnet transaction has been sent from this code yet, so there are no transaction hashes to list. 0xbow's relayer has never been asked to accept and submit one of our proofs.

## Known issues

- **A withdrawal is a little smaller than the note.** The relayer adds its fee on top of the amount, so the app withdraws the note minus the quoted fee and a 20% margin. The unused part of the margin stays in the pool as a small note.
- **An invoice link runs out after 7 days.** The SDK sets this limit and the app shows the date. A deposit does not run out, so a new link can be paid from it.
- **Relayer quotes last 60 seconds.** When a quote is close to expiry the app makes a new one, and it asks again if the fee went up by more than 20%.

## Hackathon requirements

| Requirement or judging line | Where it is met | State |
| --- | --- | --- |
| Use the v2 TypeScript SDK for a core operation | Deposit in [`Deposit.tsx`](src/ui/Deposit.tsx), transfer in [`Pay.tsx`](src/ui/pages/Pay.tsx), withdrawal and refund in [`Funds.tsx`](src/ui/Funds.tsx), session in [`session.ts`](src/pool/session.ts) | Met |
| Demonstrate the private flow on BNB Chain | [`e2e/fork.ts`](e2e/fork.ts) runs it on a fork of BNB mainnet | **Not yet on mainnet** |
| Public repo with setup and working demo | This repo, [Use it](#use-it), [Contributing](#contributing) | Met |
| Contract addresses | [Contracts](#contracts). We deploy none | Met |
| Video up to 3 minutes | Recorded (1:28) | **Not uploaded yet** |
| Write-up: user problem, SDK features, what stays private | [docs/submission.md](docs/submission.md) | Met |
| Real-world usefulness (30%) | [The problem](#the-problem): invoices for freelancers and small studios | |
| Use of v2 features (25%) | Keystore, shielded notes, payment requests, private and relayed transfer, withdrawal, taking back an unapproved deposit, selective-disclosure receipts, sealed account backup | All run on the fork. Fee limits are in [known issues](#known-issues) |
| User experience (20%) | Payment link, one button per step, receipt check without a wallet | |
| Privacy design (15%) | [What someone watching learns](#what-someone-watching-learns), [THREAT-MODEL.md](THREAT-MODEL.md), the reuse warning in [`lineage.ts`](src/core/lineage.ts) | |
| Technical execution (10%) | Unit tests in [`test/`](test), the end-to-end fork run, CI | |

## Contracts

Privacy Pools v2 on BNB Chain (chain 56):

| Contract | Address |
| --- | --- |
| PoolVault | [`0x0Eb42804BF897662aF851370eaeAdcDBEC1b97ed`](https://bscscan.com/address/0x0Eb42804BF897662aF851370eaeAdcDBEC1b97ed) |
| Entrypoint | [`0xca1e072236D231130059eeA6Bfceb7F4e9a1F0C3`](https://bscscan.com/address/0xca1e072236D231130059eeA6Bfceb7F4e9a1F0C3) |
| Keystore | [`0x6E463391c79b7e1A88eF26E0B023f9A6C9938a71`](https://bscscan.com/address/0x6E463391c79b7e1A88eF26E0B023f9A6C9938a71) |
| ASP registry | [`0x259C0BEa1d783c202509BD3b2688d23b8AEf58B0`](https://bscscan.com/address/0x259C0BEa1d783c202509BD3b2688d23b8AEf58B0) |

## Notes for SDK users (version 1.1.0, BNB)

Things we had to work around, in case they save you a day:

- The package only presets Sepolia. BNB needs `deployment` in the builder config.
- Rebuilding the Merkle trees from events is not possible on free BNB RPCs. Seed `stateLeafCacheSeed` and `keystoreLeafCacheSeed` from the ASP snapshot (`src/pool/snapshot.ts`).
- `DEFAULT_CIRCUIT_MANIFEST` digests lack the `0x` prefix its own schema requires.
- The default IPFS gateway (ipfs.io) answers 429. The artifacts are digest-checked, so any gateway will do.
- `POOL_VAULT_ABI` is typed but not exported at runtime.
- A self-submitted withdrawal needs `processorAddress` set to the sender.
- A verifier must reject numbers at or above the BN254 field size, or "amount + modulus" passes the hash checks.

## Contributing

You only need this to change the code. It takes Node 22 or newer.

```bash
git clone https://github.com/irham3/kuitansi.git && cd kuitansi && npm install && npm run dev
```

The local app also talks to BNB Chain mainnet with real funds. Optional settings are in [`.env.example`](.env.example). Before a pull request:

```bash
npm run lint && npm test && npm run build
```

`npm run e2e` runs the whole flow on a local fork of BNB Chain with no money: register two wallets, deposit, approve, pay one invoice from the wallet and one through the relayer, verify the receipts, reject a forged one, restore a sealed backup on a new device, take back a deposit that was never approved and withdraw through the relayer. It needs [Foundry](https://getfoundry.sh) (`anvil`) and takes about two minutes. `FORK_URL` picks the upstream RPC. `KEEP_DIR=/some/folder npm run e2e` leaves the fork running and writes `dev.env`, so you can click through the app against it.

## Built with

<table>
  <tr>
    <td>Built on</td>
    <td><a href="https://www.bnbchain.org"><picture><source media="(prefers-color-scheme: dark)" srcset="public/brand/partners/bnb-chain-logo.svg" /><img src="public/brand/partners/bnb-chain-logo-black.svg" alt="BNB Chain" width="160" /></picture></a></td>
    <td>Uses</td>
    <td><a href="https://docs.privacypools.com"><picture><source media="(prefers-color-scheme: dark)" srcset="public/brand/partners/privacypools-logo-dark.svg" /><img src="public/brand/partners/privacypools-logo.svg" alt="" width="32" align="middle" /></picture> Privacy Pools v2</a></td>
  </tr>
</table>

"Kuitansi" is Indonesian for a receipt. Made for the BNB Privacy Hackathon. The logos belong to their owners, who do not endorse this project.

## Credits and license

Privacy Pools v2 SDK and circuits by [0xbow](https://github.com/0xbow-io). The key-derivation payload is copied from their MIT sample app. The desk pictures are our own renders ([CREDITS.md](CREDITS.md)). Fonts: Schibsted Grotesk and Reddit Mono (OFL).

[MIT](LICENSE). Security reports: [SECURITY.md](SECURITY.md).
