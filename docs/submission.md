# Submission: Privacy Pools v2 track

Private invoices on BNB Chain: get paid without showing your wallet, and prove one payment without showing the rest.

## The user problem

A freelancer who invoices in crypto has to give the client an address. That address shows the client the freelancer's balance and every other client who pays them. When an accountant asks for proof of one payment, the usual answer exposes the whole wallet.

Kuitansi is for freelancers and small studios who are paid in BNB. The payee sends a link with an amount and a one-time code. The client pays it from their Privacy Pools v2 balance. Either side can save a receipt file that proves that one payment, and anyone can check it in a browser without a wallet.

## SDK features used

<a href="https://docs.privacypools.com"><picture><source media="(prefers-color-scheme: dark)" srcset="../public/brand/partners/privacypools-logo-dark.svg" /><img src="../public/brand/partners/privacypools-logo.svg" alt="" width="32" align="middle" /></picture> Privacy Pools v2</a> on <a href="https://www.bnbchain.org"><picture><source media="(prefers-color-scheme: dark)" srcset="../public/brand/partners/bnb-chain-logo.svg" /><img src="../public/brand/partners/bnb-chain-logo-black.svg" alt="BNB Chain" width="140" align="middle" /></picture></a>

| Feature | Where | What it does here |
| --- | --- | --- |
| Keystore registration | [`Connect.tsx`](../src/ui/Connect.tsx) | Lets a wallet receive notes |
| Deposit | [`Deposit.tsx`](../src/ui/Deposit.tsx) | The client funds the pool in public |
| Payment request | [`Request.tsx`](../src/ui/pages/Request.tsx) | The invoice: an amount and a one-time code, no address |
| Private transfer | [`Pay.tsx`](../src/ui/pages/Pay.tsx) | Fulfils the payment request, through the relayer or from the wallet |
| Withdrawal | [`Funds.tsx`](../src/ui/Funds.tsx) | Relayed, to an address the payee picks |
| Taking back a deposit | [`Funds.tsx`](../src/ui/Funds.tsx) | Returns a waiting or refused deposit to the wallet that made it, in public |
| Receipts | [`receipt.ts`](../src/core/receipt.ts) | Follows the documented v2 receipt, with a payer's version for payment requests |
| Sealed account backup | [`Backup.tsx`](../src/ui/Backup.tsx) | Moves invoice secrets to another device |

The app also reads the `label` that v2 notes carry, and warns a payer before two payees could link them ([`lineage.ts`](../src/core/lineage.ts)).

## What stays private

- The client never gets the payee's wallet address.
- The public record of a relayed payment has no payer, payee or invoice amount.
- A receipt shows one payment. Balances and other payments are not in the file.

Deposits and withdrawals are public. Matching amounts and timing can hint at who paid, and two receipts from one deposit carry the same tag. See [THREAT-MODEL.md](../THREAT-MODEL.md).

## Requirements

| Requirement | Where | State |
| --- | --- | --- |
| v2 TypeScript SDK for at least one core operation | The table above | Met: deposit, transfer and withdrawal |
| Private flow shown on BNB mainnet or testnet | [`e2e/fork.ts`](../e2e/fork.ts) | **Not met yet.** The full flow passes on a local fork of BNB mainnet, which is not a public network. No mainnet transaction has been sent |
| Public repository with setup steps and a working demo | [README](../README.md#use-it) and https://kuitansi-app.pages.dev | Met |
| Addresses of deployed contracts | [README](../README.md#contracts) | Met. We use the Privacy Pools v2 contracts and deploy none |
| Video of 3 minutes or less showing the private flow | Recorded (1:28) | **Not uploaded yet** |
| Short write-up | This page | Met |

## What is real and what is simulated

The deployed app talks to BNB mainnet, 0xbow's approval service and 0xbow's relayer. In the fork run the contracts, circuits, proofs and fee quotes are real. Approval is simulated from the real snapshot, and a local stand-in submits relayed transactions, so 0xbow's relayer has not yet submitted one of ours. The sample receipts on the check page come from that fork, so their last check fails against mainnet and the page says so.

Known limits are in [SECURITY.md](../SECURITY.md) and [THREAT-MODEL.md](../THREAT-MODEL.md).
