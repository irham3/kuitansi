// Local stand-in for 0xbow's relayer, for a forked chain only. Quotes come from the
// real relayer, whose address then submits on the fork. Proofs never leave this machine.
import type { RelayerInfo } from "@0xbow/privacy-pools-v2-sdk";
import { createServer, type IncomingMessage } from "node:http";
import { type Address, createTestClient, createWalletClient, type Hex, http, parseAbi, parseEther } from "viem";
import { bsc } from "viem/chains";
import { BNB } from "../src/pool/bnb";

// The SDK declares its own copy in its types but does not export it at runtime.
const ABI = parseAbi([
  "struct Proof { uint256[2] pA; uint256[2][2] pB; uint256[2] pC; uint256[][] pubSignals; }",
  "struct TransactParams { address processor; bytes data; }",
  "struct NoteData { bytes32 hint; bytes data; }",
  "function transact(Proof proof, TransactParams params, NoteData[] notes)",
  "function relay(Proof proof, TransactParams params, NoteData[] notes) payable",
]);

type Pair = [string, string, ...string[]];
interface RelayBody {
  proof: { pi_a: Pair; pi_b: [Pair, Pair, ...Pair[]]; pi_c: Pair; publicSignals: string[] };
  noteData: { hint: Hex; data: Hex }[];
  signedFeeCommitment: { data: Hex };
  inputNullifierNumber: number;
  outputCommitmentNumber: number;
}

const pair = ([a, b]: Pair): [bigint, bigint] => [BigInt(a), BigInt(b)];
const swapped = ([a, b]: Pair): [bigint, bigint] => [BigInt(b), BigInt(a)];

/** The contracts take nullifiers and commitments as two lists, then one list per remaining signal. */
function onChainProof({ proof, inputNullifierNumber, outputCommitmentNumber }: RelayBody) {
  const signals = proof.publicSignals.map(BigInt);
  const notes = inputNullifierNumber + outputCommitmentNumber;
  return {
    pA: pair(proof.pi_a),
    pB: [swapped(proof.pi_b[0]), swapped(proof.pi_b[1])] as [[bigint, bigint], [bigint, bigint]],
    pC: pair(proof.pi_c),
    pubSignals: [signals.slice(0, inputNullifierNumber), signals.slice(inputNullifierNumber, notes), ...signals.slice(notes).map((s) => [s])],
  };
}

async function readBody(request: IncomingMessage): Promise<string> {
  let body = "";
  for await (const chunk of request) body += String(chunk);
  return body;
}

export async function startMockRelayer(real: RelayerInfo, rpcUrl: string, port: number) {
  const transport = http(rpcUrl, { timeout: 120_000 });
  const account = real.address as Address;
  const anvil = createTestClient({ chain: bsc, transport, mode: "anvil" });
  await anvil.impersonateAccount({ address: account });
  await anvil.setBalance({ address: account, value: parseEther("1") });
  const wallet = createWalletClient({ account, chain: bsc, transport });

  async function answer(request: IncomingMessage): Promise<unknown> {
    const path = request.url ?? "/";
    const body = await readBody(request);
    if (path.startsWith("/v1/quote/")) {
      const quote = await fetch(`${BNB.relayerUrl}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body });
      if (!quote.ok) throw new Error(`Quote refused (HTTP ${quote.status})`);
      return quote.json();
    }
    const relay = JSON.parse(body) as RelayBody;
    const { data } = relay.signedFeeCommitment;
    if (path === `/v1/relay/evm/${BNB.chainId}/transfer`) {
      const args = [onChainProof(relay), { processor: account, data }, relay.noteData] as const;
      return { txHash: await wallet.writeContract({ address: BNB.deployment.poolAddress, abi: ABI, functionName: "transact", args }) };
    }
    if (path === `/v1/relay/evm/${BNB.chainId}/withdrawal`) {
      const processor = real.processorAddress as Address;
      return { txHash: await wallet.writeContract({ address: processor, abi: ABI, functionName: "relay", args: [onChainProof(relay), { processor, data }, relay.noteData] }) };
    }
    throw new Error(`Unexpected relayer call ${path}`);
  }

  const server = createServer((request, response) => {
    const reply = (status: number, body: unknown) => response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    answer(request).then((body) => reply(200, body), (error: unknown) => reply(500, { message: String(error) }));
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  return { info: { ...real, url: `http://127.0.0.1:${port}` }, close: () => server.close() };
}
