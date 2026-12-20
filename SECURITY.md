# Security

Kuitansi is a hackathon project. It has not been audited, and it talks to BNB Chain mainnet with real funds. Use small amounts.

## Reporting a problem

Open an issue that only asks for a private contact, with no details of the problem. Please do not publish anything that could cost a user money or privacy until it is fixed.

Say what you did, what happened and what you expected. Test on a local fork (`npm run e2e`) where you can, never against other people's funds or data.

## Scope

In scope: the code in this repository, including receipt checking, invoice links and what the browser stores. Problems in the Privacy Pools v2 contracts, circuits or SDK belong to [0xbow](https://github.com/0xbow-io).

See [THREAT-MODEL.md](THREAT-MODEL.md) for what the app does and does not protect.
