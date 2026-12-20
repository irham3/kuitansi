// The SDK rebuilds the pool's Merkle trees from every event since deployment,
// which no free BNB RPC can serve. The ASP already publishes the leaves, so we
// seed the SDK's leaf cache with them and only read newer events from the RPC.
// The leaves are not trusted: a wrong one yields a root the contract rejects.
import type { Hash } from "@0xbow/privacy-pools-v2-sdk";
import { z } from "zod";

const rows = z.array(z.object({ leaf: z.string().regex(/^\d+$/), leafIndex: z.string().regex(/^\d+$/) }));

const snapshotSchema = z.object({
  snapshotBlockNumber: z.string().regex(/^\d+$/),
  leaves: rows,
  keystoreLeaves: rows,
});

export interface LeafSeed {
  toBlock: bigint;
  leaves: Hash[];
}

function ordered(entries: z.infer<typeof rows>): Hash[] {
  const leaves = new Array<Hash>(entries.length);
  for (const { leaf, leafIndex } of entries) leaves[Number(leafIndex)] = `0x${BigInt(leaf).toString(16)}` as Hash;
  if (leaves.length !== entries.length || leaves.includes(undefined as unknown as Hash)) {
    throw new Error("ASP snapshot has gaps or duplicate leaf indexes");
  }
  return leaves;
}

export function parseSeeds(snapshot: unknown): { state: LeafSeed; keystore: LeafSeed } {
  const parsed = snapshotSchema.parse(snapshot);
  const toBlock = BigInt(parsed.snapshotBlockNumber);
  return {
    state: { toBlock, leaves: ordered(parsed.leaves) },
    keystore: { toBlock, leaves: ordered(parsed.keystoreLeaves) },
  };
}
