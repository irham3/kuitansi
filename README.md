# Kuitansi

Private invoices on BNB Chain: get paid without showing your wallet, and prove one payment without showing the rest. Built on [Privacy Pools v2](https://docs.privacypools.com).

"Kuitansi" is Indonesian for a receipt.

**Live:** https://kuitansi-theta.vercel.app (BNB Chain mainnet, real funds, not audited)

## The problem

Send someone your BNB address and they can read every coin you hold and everyone else who pays you. Freelancers and small studios do this every time they invoice.

## What it does

1. **Invoice.** The payee creates a link with an amount and a one-time code. No wallet address is in it.
2. **Pay.** The payer pays it from their Privacy Pools balance. On chain the transfer shows no amount and no parties, and a relayer can submit it so the payer's wallet does not appear either.
3. **Prove.** Either side hands a small JSON receipt to an accountant, who checks it in the browser with no wallet. A payer's receipt is matched to the invoice. A payee's receipt names the wallet that owns the money.

## Privacy Pools v2 features used

| Feature | Where |
| --- | --- |
| Keystore registration and shielded notes | `src/pool/session.ts` |
| Deposit with ASP approval | `src/ui/pages/Pay.tsx` |
| Payment requests and private transfer | `src/ui/pages/Request.tsx`, `Pay.tsx` |
| Relayed transfer and withdrawal | `Pay.tsx`, `Request.tsx` |
| Selective-disclosure receipts | `src/core/receipt.ts`, `src/pool/receipt.ts` |
| Encrypted account backup | `Request.tsx` |

## The part other tools leave out: deposit tags

Every v2 note carries the `label` of the deposit that funded it, and the recipient receives that label. Two people you paid from one deposit can compare receipts and learn they share a payer. Kuitansi keeps a local record of which labels you have paid from, prefers an unused one, and warns you whenever it has to reuse one (`src/core/lineage.ts`). The warning does not trust the name on the invoice, so a second invoice from the same payee also warns. The record stays in one browser. It never merges notes to cover an amount, because that would tie their histories together.

The deposit circuit keeps the label private at deposit time. The ASP publishes hashes of approved labels, so someone holding several receipts and the set history may be able to narrow down the funding deposit. We treat that as possible, not proven.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

The app talks to BNB Chain **mainnet** with real funds. Deposits start at 0.02 BNB and can wait up to 7 days for approval.

Optional settings: `VITE_RPC_URL` (must serve `eth_getLogs` for recent blocks) and `VITE_ASP_URL`.

```bash
npm test
npm run build
npm run lint
```

## Try the whole flow without money

`npm run e2e` forks BNB Chain locally and runs the real contracts: register two wallets, deposit, approve, pay an invoice privately, build and verify both receipts, reject a forged one, and exit the pool. It needs [Foundry](https://getfoundry.sh) (`anvil`) and takes about a minute. `FORK_URL` picks the upstream RPC, which must serve recent state.

`KEEP_DIR=/some/folder npm run e2e` leaves the fork running and writes `dev.env`, so you can click through the app against it.

## Real vs mock

| Piece | In the app | In `npm run e2e` |
| --- | --- | --- |
| Pool, keystore, ASP registry contracts | BNB mainnet | Same contracts on a local fork |
| ZK proofs (official circuits from IPFS) | Real | Real |
| ASP (approval) | 0xbow | **Mock**: serves the real snapshot, and the script publishes the root as the postman |
| Relayer | 0xbow | **Not exercised**: the fork self-submits |
| Wallet | Your browser wallet | Throwaway keys |

No mainnet transaction has been sent from this code yet. Relayed payment, relayed withdrawal and backup restore are untested. In the browser, invoice, deposit, payment and receipt checking were run against the fork.

## Limits

- Not audited.
- The pool is young and small. Matching amounts and timing can hint at who paid.
- Deposits and withdrawals are public. Only what happens between them is private.
- A receipt proves a note exists, its amount, and (with a secret or an invoice) who it was for. With the invoice link, the check also fails if the note is smaller than what was billed. It does not prove who sent it, or that the money is still unspent.
- The memo and the name on an invoice are typed by its author and are not verified.
- A payer who pays an invoice never learns the note secret, so their receipt alone does not show the recipient. Attach the invoice link when you check it.
- Invoice secrets are random and stored in the browser, unencrypted. Losing them strands payments made to those invoices, so download a sealed backup. Your spending keys are not stored: they come from a wallet signature each time.
- That signature is the same one the official Privacy Pools apps ask for. Sign it only on sites you trust.
- `npm audit` reports issues in packages pulled in by the SDK. The app does not use the affected server-side paths.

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
