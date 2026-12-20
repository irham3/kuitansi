# <img src="public/logo.svg" alt="Kuitansi" height="56" />

Private invoices on BNB Chain: get paid without showing your wallet, and prove one payment without showing the rest.

**Live:** https://kuitansi-theta.vercel.app (BNB Chain mainnet, real funds, not audited). "Kuitansi" is Indonesian for a receipt.

## The problem

Send someone your BNB address and they can read every coin you hold and everyone else who pays you. Freelancers and small studios do this each time they invoice.

![The Kuitansi home page: a sample receipt with tabs for what the client, the payee, the accountant and the public can read](docs/home-desktop.jpg)

## Try it without a wallet

1. Open the [home page](https://kuitansi-theta.vercel.app) and switch between Client, You, Accountant and Public on the sample receipt.
2. [Check a sample receipt](https://kuitansi-theta.vercel.app/#/verify?sample=real). The maths passes. The last check fails, because the sample was made on a test fork and mainnet has never seen it.
3. [Try a forged one](https://kuitansi-theta.vercel.app/#/verify?sample=forged), with the amount raised a hundred times. The amount check fails.

Invoicing and paying need a BNB Chain wallet. Deposits start at 0.02 BNB and can wait up to 7 days for approval.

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

| Privacy Pools v2 feature | Where |
| --- | --- |
| Keystore registration and shielded notes | `src/pool/session.ts` |
| Deposit with ASP approval | `src/ui/pages/Pay.tsx` |
| Payment requests and private transfer | `src/ui/pages/Request.tsx`, `Pay.tsx` |
| Relayed transfer and withdrawal | `Pay.tsx`, `Request.tsx` |
| Selective-disclosure receipts | `src/core/receipt.ts`, `src/pool/receipt.ts` |
| Encrypted account backup | `Request.tsx` |

## Deposit tags

Every v2 note carries the `label` of the deposit that funded it, and the recipient receives that label. Two people you paid from one deposit can compare receipts and learn they share a payer. Kuitansi keeps a record in your browser of the labels you have paid from, prefers an unused one, and warns you whenever it has to reuse one (`src/core/lineage.ts`). It does not trust the name on an invoice, so a second invoice from the same payee also warns. It never merges notes to cover an amount, because that would tie their histories together.

The deposit circuit keeps the label private at deposit time. The ASP publishes hashes of approved labels, so someone holding several receipts and the set history may be able to narrow down the funding deposit. Treat that as possible, not proven.

## Privacy limits

- Deposits and withdrawals are public. Only what happens between them is private.
- The pool is young and small. Matching amounts and timing can hint at who paid.
- A receipt proves a note exists, its amount, and (with a secret or an invoice) who it was for. It does not prove who sent it, or that the money is still unspent.
- With the invoice link, the check also fails if the note is smaller than what was billed.
- A payer never learns the note secret, so their receipt alone does not show the recipient. Attach the invoice link when you check it.
- The memo and the name on an invoice are typed by its author and are not verified.
- Invoice secrets are random and stored in the browser, unencrypted. Losing them strands payments made to those invoices, so download a sealed backup. Spending keys are not stored: they come from a wallet signature each time.
- That signature is the same one the official Privacy Pools apps ask for. Sign it only on sites you trust.
- `npm audit` reports issues in packages pulled in by the SDK. The app does not use the affected server-side paths.

## Real and simulated

| Piece | In the app | In `npm run e2e` |
| --- | --- | --- |
| Pool, keystore, ASP registry contracts | BNB mainnet | Same contracts on a local fork |
| ZK proofs (official circuits from IPFS) | Real | Real |
| ASP (approval) | 0xbow | **Simulated**: serves the real snapshot, and the script publishes the root |
| Relayer | 0xbow | **Not exercised**: the fork self-submits |
| Wallet | Your browser wallet | Throwaway keys |
| Sample receipts on the verify page | **Made on a fork**, checked against mainnet | |

No mainnet transaction has been sent from this code yet. Relayed payment, relayed withdrawal and backup restore are untested.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

The app talks to BNB Chain mainnet with real funds. Optional settings: `VITE_RPC_URL` (must serve `eth_getLogs` for recent blocks) and `VITE_ASP_URL`.

```bash
npm test
npm run build
npm run lint
```

`npm run e2e` runs the whole flow on a local fork of BNB Chain with no money: register two wallets, deposit, approve, pay an invoice privately, verify both receipts, reject a forged one and exit the pool. It needs [Foundry](https://getfoundry.sh) (`anvil`) and takes about a minute. `FORK_URL` picks the upstream RPC. `KEEP_DIR=/some/folder npm run e2e` leaves the fork running and writes `dev.env`, so you can click through the app against it.

## Contracts

Kuitansi deploys none of its own. It uses Privacy Pools v2 on BNB Chain (chain 56):

| Contract | Address |
| --- | --- |
| PoolVault | `0x0Eb42804BF897662aF851370eaeAdcDBEC1b97ed` |
| Entrypoint | `0xca1e072236D231130059eeA6Bfceb7F4e9a1F0C3` |
| Keystore | `0x6E463391c79b7e1A88eF26E0B023f9A6C9938a71` |
| ASP registry | `0x259C0BEa1d783c202509BD3b2688d23b8AEf58B0` |

## Notes for SDK users (version 1.1.0, BNB)

Things we had to work around, in case they save you a day:

- The package only presets Sepolia. BNB needs `deployment` in the builder config.
- Rebuilding the Merkle trees from events is not possible on free BNB RPCs. Seed `stateLeafCacheSeed` and `keystoreLeafCacheSeed` from the ASP snapshot (`src/pool/snapshot.ts`).
- `DEFAULT_CIRCUIT_MANIFEST` digests lack the `0x` prefix its own schema requires.
- The default IPFS gateway (ipfs.io) answers 429. The artifacts are digest-checked, so any gateway will do.
- `POOL_VAULT_ABI` is typed but not exported at runtime.
- A self-submitted withdrawal needs `processorAddress` set to the sender.
- A verifier must reject numbers at or above the BN254 field size, or "amount + modulus" passes the hash checks.

## Credits

Privacy Pools v2 SDK and circuits by [0xbow](https://github.com/0xbow-io). The key-derivation payload is copied from their MIT sample app. Fonts: Atkinson Hyperlegible (OFL).

MIT licensed.
