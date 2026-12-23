import type { PoolSession } from "@0xbow/privacy-pools-v2-sdk";
import { createContext, useContext } from "react";
import { createWalletClient, custom, http, type Account, type Chain, type EIP1193Provider, type Transport, type WalletClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bsc } from "viem/chains";
import { endpoints } from "../pool/config";

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
  }
}

export interface Connected {
  address: `0x${string}`;
  session: PoolSession;
  registered: boolean;
}

export async function walletClient(): Promise<WalletClient<Transport, Chain, Account>> {
  // Local development against a forked chain only; dropped from production builds.
  if (import.meta.env.DEV && import.meta.env.VITE_DEV_KEY) {
    const account = privateKeyToAccount(import.meta.env.VITE_DEV_KEY as `0x${string}`);
    return createWalletClient({ account, chain: bsc, transport: http(endpoints.rpcUrl) });
  }
  if (!window.ethereum) throw new Error("No wallet found. Install a browser wallet that supports BNB Chain.");
  const provider = createWalletClient({ chain: bsc, transport: custom(window.ethereum) });
  const [address] = await provider.requestAddresses();
  if (!address) throw new Error("The wallet shared no account.");
  if ((await provider.getChainId()) !== bsc.id) {
    await provider.switchChain({ id: bsc.id }).catch((cause: unknown) => {
      throw new Error("Kuitansi works on BNB Chain only. Switch the network in your wallet, then connect again.", { cause });
    });
  }
  return createWalletClient({ account: address, chain: bsc, transport: custom(window.ethereum) }) as unknown as WalletClient<
    Transport,
    Chain,
    Account
  >;
}

export async function connect(): Promise<Connected> {
  const client = await walletClient();
  const address = client.account.address;
  // The SDK and its proving code are large; they load when a wallet connects.
  const { fetchRelayer, openSession } = await import("../pool/session");
  const session = await openSession(client, address, endpoints, { relayers: [await fetchRelayer()] });
  return { address, session, registered: await session.isKeystoreRegistered() };
}

export const WalletContext = createContext<{ wallet: Connected | null; setWallet: (wallet: Connected) => void }>({
  wallet: null,
  setWallet: () => {},
});

export const useWallet = () => useContext(WalletContext);
