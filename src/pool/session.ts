import {
  type CircuitManifest,
  DEFAULT_CIRCUIT_MANIFEST,
  InMemoryStorageService,
  PoolSessionBuilder,
  relayerInfoFromDetails,
  type PoolSession,
  type RelayerInfo,
} from "@0xbow/privacy-pools-v2-sdk";
import type { Account, Address, Chain, Transport, WalletClient } from "viem";
import { Plain } from "../core/plain";
import { BNB } from "./bnb";
import { derivationPayload, deriveKeys } from "./keys";
import { parseSeeds } from "./snapshot";
import { browserStorage } from "./storage";

/** How long a service may stay silent. */
const PATIENCE_MS = 20_000;
const DEPLOY_BLOCK = "0x71debe0"; // 119401440, Keystore deployment

export interface Endpoints {
  rpcUrl: string;
  aspUrl: string;
}

export async function fetchRelayer(): Promise<RelayerInfo> {
  const response = await fetch(`${BNB.relayerUrl}/v1/details/evm/${BNB.chainId}`, { signal: AbortSignal.timeout(PATIENCE_MS) });
  if (!response.ok) throw new Error(`Relayer answered HTTP ${response.status}`);
  return relayerInfoFromDetails({ url: BNB.relayerUrl, name: "0xbow relayer" }, await response.json());
}

/** The SDK opens no session without a relayer, but a wallet can deposit, read its balance and take funds back while it is away. */
export const absentRelayer: RelayerInfo = { url: BNB.relayerUrl, name: "0xbow relayer", chainId: BNB.chainId, chainType: "evm", status: "active", ...BNB.relayer };

// The SDK's only default, ipfs.io, now answers 429. Artifacts are checked
// against the manifest digests, so the gateway does not need to be trusted.
const CIRCUIT_GATEWAYS = ["https://ipfs.filebase.io/ipfs", "https://gateway.pinata.cloud/ipfs"];

// SDK 1.1.0 ships digests without the 0x prefix that its own config schema demands.
function hexDigests(manifest: CircuitManifest): CircuitManifest {
  const fix = ([key, value]: [string, string]) => [key, key.endsWith("Sha256") && !value.startsWith("0x") ? `0x${value}` : value];
  return Object.fromEntries(
    Object.entries(manifest).map(([circuit, files]) => [circuit, Object.fromEntries(Object.entries(files as Record<string, string>).map(fix))]),
  ) as CircuitManifest;
}

/** One wallet signature derives the pool keys. They live only in this session. */
export async function openSession(
  walletClient: WalletClient<Transport, Chain, Account>,
  owner: Address,
  endpoints: Endpoints,
  options: { relayers: RelayerInfo[]; circuitArtifactsDir?: string },
): Promise<PoolSession> {
  const signature = await walletClient.signTypedData({ account: walletClient.account, ...derivationPayload(owner) });
  const circuits = options.circuitArtifactsDir
    ? { circuitArtifactsDir: options.circuitArtifactsDir }
    : { circuitGatewayUrls: CIRCUIT_GATEWAYS, circuitManifest: hexDigests(DEFAULT_CIRCUIT_MANIFEST) };
  const response = await fetch(
    `${endpoints.aspUrl}/${BNB.chainId}/public/event-snapshot/payload?entrypoint=${BNB.deployment.entrypointAddress}`,
    { signal: AbortSignal.timeout(PATIENCE_MS) },
  );
  if (!response.ok) throw new Plain("0xbow's approval service did not answer, so your account cannot open now. Nothing was sent. Try again in a few minutes.");
  const seeds = parseSeeds(await response.json());
  return PoolSessionBuilder.fromConfig({
    chainId: BNB.chainId,
    rpcUrl: endpoints.rpcUrl,
    ownerAddress: owner,
    deployment: BNB.deployment,
    deploymentBlock: DEPLOY_BLOCK,
    stateLeafCacheSeed: seeds.state,
    keystoreLeafCacheSeed: seeds.keystore,
    protocolKeys: deriveKeys(signature, owner),
    aspUrl: endpoints.aspUrl,
    relayers: options.relayers,
    walletInteractor: { type: "viem", walletClient },
    ...circuits,
  })
    .withStorageService(typeof window === "undefined" ? new InMemoryStorageService() : browserStorage(owner))
    .create();
}
