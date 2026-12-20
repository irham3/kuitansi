# Submission text (Privacy Pools v2 track)

**Name:** Kuitansi

**One line:** Private invoices on BNB Chain: get paid without showing your wallet, and prove one payment without showing the rest.

**User problem:** Invoicing in crypto means handing the client your address, and with it your whole balance and client list.

**How it uses Privacy Pools v2:** keystore registration, deposits with ASP approval, payment requests, private transfers through the relayer, selective-disclosure receipts for payer and payee, encrypted account backup.

**What stays private:** the payee's wallet from the payer, the amount and parties of the payment from the public, everything else either side has done from whoever reads a receipt.

**What does not:** deposits and withdrawals are public, and receipts paid from one deposit share a tag. The app warns about the second.

**Links to fill in:** codebase, app site, X post, video pitch.

**Deployed contracts:** none of our own. Kuitansi uses the Privacy Pools v2 contracts on BNB Chain (chain 56): PoolVault `0x0Eb42804BF897662aF851370eaeAdcDBEC1b97ed`, Entrypoint `0xca1e072236D231130059eeA6Bfceb7F4e9a1F0C3`, Keystore `0x6E463391c79b7e1A88eF26E0B023f9A6C9938a71`, ASP registry `0x259C0BEa1d783c202509BD3b2688d23b8AEf58B0`.
