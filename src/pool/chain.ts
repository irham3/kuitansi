import type { TxReceipt } from "@0xbow/privacy-pools-v2-sdk";
import { createPublicClient, http, type Address, type Hex } from "viem";
import { bsc } from "viem/chains";
import { Plain } from "../core/plain";
import { BNB, COMMITMENTS_ABI } from "./bnb";
import { endpoints } from "./config";

export const chain = createPublicClient({ chain: bsc, transport: http(endpoints.rpcUrl) });

/** When the pool took in this commitment, in Unix seconds, or 0 when it does not hold it. */
export const enteredAt = (commitment: bigint): Promise<bigint> =>
  chain.readContract({ address: BNB.deployment.poolAddress, abi: COMMITMENTS_ABI, functionName: "commitments", args: [commitment] });

/** The SDK returns a transaction that BNB Chain refused as if it were any other. */
export function landed(receipt: Pick<TxReceipt, "status" | "txHash">): string {
  if (!receipt.status) throw new Plain("The transaction did not go through on BNB Chain. Your money did not move. Only the network fee was spent.");
  return receipt.txHash;
}

export type Outcome = "through" | "refused" | "waiting" | "never sent";

/** What became of a transaction. Without a hash, the wallet's own count tells whether one went out. */
export async function outcomeOf({ hash, nonce }: { hash: Hex | null; nonce: number }, address: Address): Promise<Outcome> {
  if (!hash) {
    const [mined, known] = await Promise.all([chain.getTransactionCount({ address }), chain.getTransactionCount({ address, blockTag: "pending" })]);
    if (mined > nonce) return "through";
    return known > nonce ? "waiting" : "never sent";
  }
  const receipt = await chain.getTransactionReceipt({ hash }).catch((cause: unknown) => {
    if (cause instanceof Error && cause.name === "TransactionReceiptNotFoundError") return null;
    throw cause;
  });
  if (!receipt) return "waiting";
  return receipt.status === "success" ? "through" : "refused";
}
