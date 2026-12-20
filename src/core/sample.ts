import type { Receipt } from "./receipt";

/**
 * A receipt produced by `npm run e2e` on a local fork, so visitors can run the
 * checks without a wallet. Its note does not exist on mainnet. The forged copy
 * claims a hundred times the amount.
 */
export function sampleReceipt(forged: boolean): Receipt {
  return {
    type: "privacy-pools-v2-payment-receipt",
    version: "1",
    pool: {
      chainId: 56,
      poolAddress: "0x0Eb42804BF897662aF851370eaeAdcDBEC1b97ed",
      tokenId: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    },
    payment: { txHash: "0x8421d7ff049c0612a3f0f0f4a1a9f13381056b20f21ea72412ab1f307b8f7429", memo: "Sample: logo design" },
    note: {
      commitment: "0x0d7d7f464e6da6642bdc2801c191e91b3202321219496ecf9ef3bad78c2010b8",
      value: forged ? "0x6f05b59d3b20000" : "0x11c37937e08000",
      tokenId: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
      label: "0x0c97a5dc10cb7c9d651e82a16a4dfcebc4eb3139d7da32320888499c4e21e31d",
      noteAddressHash: "0x2bef8ac2a7507196435b0ea7a71388ccc377d5fcc1081f86427e0b53cf1e3a89",
    },
  };
}
