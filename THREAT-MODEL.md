# Threat model

## What needs protecting

| Asset | Where it lives |
| --- | --- |
| Pool spending keys | Memory only, derived from one wallet signature per session |
| Invoice secrets | Browser local storage, unencrypted |
| Record of deposit tags already used | Browser local storage |
| Saved payment receipts | Browser local storage |
| Invoice links you made, with names, jobs and amounts | Browser local storage |
| Account backup | A file sealed with your passphrase |

## Who can learn what

| Who | Can learn | How the design reduces it |
| --- | --- | --- |
| Anyone reading the chain | Deposits, withdrawals, deposits taken back, and that transfers happen | Payments move inside the pool through a relayer, with no amount or parties on chain |
| The person paying you | Your invoice name and amount | The invoice holds a one-time code and no wallet address |
| Two payees who compare receipts | That one deposit paid them both | The app prefers an unused deposit and warns before reusing one |
| A receipt reader | The one payment in the file | The file carries one note, with no balance or history |
| Someone using your browser | Every invoice you made there and, with your wallet, your balance | Not reduced by this app. Use your own browser profile |
| The ASP (0xbow) | Deposits it screens, and your IP address | Not reduced by this app |
| The relayer (0xbow) | The transaction it submits, and your IP address | Not reduced by this app |
| The RPC provider | Your IP address and what you read, including which note a receipt check looks up | Set `VITE_RPC_URL` to a node you trust |

## Attacks considered

| Attack | Defence |
| --- | --- |
| A receipt with a raised amount | The note hash is recomputed and must be on chain. Numbers at or above the field size are rejected |
| A receipt for a different token or pool | Only BNB payments in the known pool pass |
| A small payment passed off as a larger invoice | With the invoice link, the amount must cover what was billed |
| A payee name copied to hide a reused deposit | The warning does not trust names |
| Injected script reading local storage | A content security policy allows scripts from the app's own origin only |
| A tampered circuit from an IPFS gateway | The SDK checks each file against a fixed digest |

## Not defended

- Malware or a hostile browser extension on your device.
- A wallet signature given to another site that asks for the same message. Sign it only where you trust the site.
- Guessing by amounts and timing while the pool holds few users.
- Narrowing down a funding deposit from the published set of approved labels and several receipts. Possible in principle, not proven.
- Dependencies of the SDK: `npm audit` reports issues in packages it pulls in. The app does not use the affected server-side paths.
- There has been no external audit.
