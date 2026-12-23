// Local stand-in for 0xbow's ASP, for a forked chain only. It serves the real
// mainnet snapshot up to the fork block and approves labels we choose.
import { MerkleService, PoseidonHashService } from "@0xbow/privacy-pools-v2-sdk";
import { createServer } from "node:http";
import { BNB } from "../src/pool/bnb";

type Hex = `0x${string}`;
const query = `entrypoint=${BNB.deployment.entrypointAddress}`;
const getJson = async (url: string): Promise<Record<string, unknown>> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} -> ${response.status}`);
  return (await response.json()) as Record<string, unknown>;
};

export async function startMockAsp(forkBlock: bigint, port: number) {
  // Set by a kept-alive run so a browser session can approve its own deposits.
  let onDevApprove: ((label: Hex, commitment: Hex) => Promise<void>) | undefined;
  const snapshot = await getJson(`${BNB.aspUrl}/56/public/event-snapshot/payload?${query}`);
  const { publicKey } = await getJson(`${BNB.aspUrl}/public-key`);
  const approved = await getJson(`${BNB.aspUrl}/association-set/leaves?chainId=56&${query}`);
  const noteEvents = (await getJson(`${BNB.aspUrl}/56/public/note-events?since=119614738&${query}`)) as { events: { blockNumber: Hex }[] } & Record<string, unknown>;

  for (const [key, value] of Object.entries(snapshot)) {
    if (Array.isArray(value)) {
      snapshot[key] = value.filter((row: { blockNumber?: string }) => BigInt(row.blockNumber ?? 0) <= forkBlock);
    }
  }
  snapshot["snapshotBlockNumber"] = forkBlock.toString();

  const hash = await PoseidonHashService.create();
  const merkle = new MerkleService({ hashService: hash });
  const leaves = (approved["leaves"] as string[]).map((l) => `0x${BigInt(l).toString(16)}` as Hex);
  const state = { root: 0n };

  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    if (request.method === "OPTIONS") {
      response.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-headers": "*" });
      return response.end();
    }
    const reply = (body: unknown) => {
      response.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
      response.end(JSON.stringify(body));
    };
    const params = new URL(request.url ?? "/", "http://localhost").searchParams;
    if (path === "/dev/approve" && onDevApprove) {
      return void onDevApprove(params.get("label") as Hex, params.get("commitment") as Hex).then(() => reply({ ok: true }));
    }
    if (path === "/public-key") return reply({ publicKey });
    if (path === "/association-set/root") return reply({ root: state.root.toString() });
    if (path === "/association-set/leaves") return reply({ leaves: leaves.map((l) => BigInt(l).toString()) });
    if (path === "/56/public/event-snapshot/payload") return reply(snapshot);
    if (path === "/56/public/note-events") {
      const events = noteEvents.events.filter((e) => BigInt(e.blockNumber) <= forkBlock);
      return reply({ ...noteEvents, events, lastSyncedBlock: `0x${forkBlock.toString(16)}` });
    }
    if (/^\/labels\/\d+\/status$/.test(path)) {
      const known = leaves.some((l) => BigInt(l).toString() === path.split("/")[2]);
      return reply({ status: known ? "approved" : "pending" });
    }
    response.writeHead(404).end();
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));

  return {
    url: `http://127.0.0.1:${port}`,
    close: () => server.close(),
    enableDevApprove(handler: (label: Hex, commitment: Hex) => Promise<void>) {
      onDevApprove = handler;
    },
    /** The mock indexes no local leaves. Call this before opening a new session, so it reads them from the fork. */
    rewindSnapshot() {
      snapshot["snapshotBlockNumber"] = forkBlock.toString();
    },
    /**
     * Indexes the deposit as 0xbow's ASP would before vetting it, adds its label and
     * returns the new root, ready to publish on chain.
     */
    async approve(label: Hex, commitment: Hex, blockNumber: bigint): Promise<bigint> {
      const deposits = snapshot["deposits"] as Record<string, unknown>[];
      deposits.push({ ...deposits.at(-1), outputCommitment: BigInt(commitment).toString(), blockNumber: blockNumber.toString() });
      snapshot["snapshotBlockNumber"] = blockNumber.toString();
      leaves.push(hash.hash([label]) as Hex);
      state.root = BigInt(await merkle.computeRoot(leaves));
      return state.root;
    },
  };
}
