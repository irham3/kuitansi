import { parseAbi } from "viem";
// Production Privacy Pools v2 deployment on BNB Chain.
// Source: https://docs.privacypools.com/deployments/bnb
export const BNB = {
  chainId: 56,
  deployment: {
    poolAddress: "0x0Eb42804BF897662aF851370eaeAdcDBEC1b97ed",
    entrypointAddress: "0xca1e072236D231130059eeA6Bfceb7F4e9a1F0C3",
    keystoreAddress: "0x6E463391c79b7e1A88eF26E0B023f9A6C9938a71",
    aspRegistryAddress: "0x259C0BEa1d783c202509BD3b2688d23b8AEf58B0",
    relaySwapsAddress: "0xd0395c08DD8eA7671a7A65bDca8E473e8E8260a8",
  },
  aspUrl: "https://api-v2.0xbow.io",
  relayerUrl: "https://relayer-v2-prod-149184580131.us-east1.run.app",
  // From the relayer's own /v1/details/evm/56 on 27 December 2026. Used only while it does not answer.
  relayer: { address: "0x9e2f1B234953F46c6091636290E9035618EA3C07", processorAddress: "0x01a8Fa4dbb60187aD8d3c3d08E7Fb8C14198A461" },
  explorer: "https://bscscan.com",
  native: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
  minDeposit: 20_000_000_000_000_000n, // 0.02 BNB
} as const;

// The SDK declares POOL_VAULT_ABI in its types but does not export it at runtime.
export const COMMITMENTS_ABI = parseAbi(["function commitments(uint256) view returns (uint256)"]);

export const isBnb = (tokenId: string): boolean => tokenId.toLowerCase() === BNB.native.toLowerCase();
