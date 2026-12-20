import { BNB } from "./bnb";

const env = import.meta.env;

/**
 * Public endpoints by default. The RPC must serve `eth_getLogs` for recent
 * blocks; most free BNB endpoints refuse it.
 */
export const endpoints = {
  rpcUrl: env.VITE_RPC_URL ?? "https://bsc-rpc.publicnode.com",
  aspUrl: env.VITE_ASP_URL ?? BNB.aspUrl,
};
