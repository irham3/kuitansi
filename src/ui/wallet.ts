import { Plain } from "../core/plain";
import type { PoolSession } from "@0xbow/privacy-pools-v2-sdk";
import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import { createWalletClient, custom, http, UserRejectedRequestError, type Account, type Chain, type EIP1193Provider, type Transport, type WalletClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bsc } from "viem/chains";
import { chain, outcomeOf } from "../pool/chain";
import { endpoints } from "../pool/config";
import { wasDeclined, WRONG_NETWORK } from "./explain";
import { forgetSent, rememberAsked, rememberHash } from "./sent";

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
  }
}

export interface Connected {
  address: `0x${string}`;
  session: PoolSession;
  registered: boolean;
  /** BNB outside the pool. Null when the chain did not say. */
  gas: bigint | null;
  /** False when the relayer did not answer on connecting. */
  relayer: boolean;
}

/** Moves the wallet to BNB Chain, and adds the network first if the wallet does not know it. */
async function moveToBnbChain(provider: WalletClient): Promise<void> {
  try {
    await provider.switchChain({ id: bsc.id }).catch((cause: unknown) => {
      if (cause instanceof UserRejectedRequestError) throw cause;
      return provider.addChain({ chain: bsc });
    });
  } catch (cause) {
    throw new Plain(WRONG_NETWORK, { cause });
  }
  // Some wallets add a network without moving to it.
  if ((await provider.getChainId()) !== bsc.id) throw new Plain(WRONG_NETWORK);
}

export async function walletClient(): Promise<WalletClient<Transport, Chain, Account>> {
  // Local development against a forked chain only; dropped from production builds.
  if (import.meta.env.DEV && import.meta.env.VITE_DEV_KEY) {
    const account = privateKeyToAccount(import.meta.env.VITE_DEV_KEY as `0x${string}`);
    return createWalletClient({ account, chain: bsc, transport: http(endpoints.rpcUrl) });
  }
  if (!window.ethereum) throw new Plain("No wallet found. Install a browser wallet that supports BNB Chain.");
  const provider = createWalletClient({ chain: bsc, transport: custom(window.ethereum) });
  const [address] = await provider.requestAddresses();
  if (!address) throw new Plain("The wallet shared no account.");
  if ((await provider.getChainId()) !== bsc.id) await moveToBnbChain(provider);
  const client = createWalletClient({ account: address, chain: bsc, transport: custom(window.ethereum) });
  const sendTransaction = async (transaction: Parameters<typeof client.sendTransaction>[0]) => {
    const nonce = await chain.getTransactionCount({ address, blockTag: "pending" });
    rememberAsked(address, nonce);
    try {
      const hash = await client.sendTransaction(transaction);
      rememberHash(address, hash);
      return hash;
    } catch (cause) {
      // A wallet can fail after it has sent. Only the chain can say that nothing went out.
      if (wasDeclined(cause) || (await outcomeOf({ hash: null, nonce }, address).catch(() => "waiting")) === "never sent") forgetSent(address);
      throw cause;
    }
  };
  return { ...client, sendTransaction } as unknown as WalletClient<Transport, Chain, Account>;
}

export async function connect(): Promise<Connected> {
  const client = await walletClient();
  const address = client.account.address;
  // The SDK and its proving code are large; they load when a wallet connects.
  const { absentRelayer, fetchRelayer, openSession } = await import("../pool/session");
  const relayer = await fetchRelayer().catch(() => null);
  const session = await openSession(client, address, endpoints, { relayers: [relayer ?? absentRelayer] });
  const [registered, gas] = await Promise.all([session.isKeystoreRegistered(), chain.getBalance({ address }).catch(() => null)]);
  // The visitor may have picked another account while this one was opening.
  if (!import.meta.env.DEV && !(await isCurrent(address))) throw new Plain("The account in your wallet changed. Connect again.");
  return { address, session, registered, gas, relayer: relayer !== null };
}

async function isCurrent(address: string): Promise<boolean> {
  const [now] = (await window.ethereum?.request({ method: "eth_accounts" })) ?? [];
  return now?.toLowerCase() === address.toLowerCase();
}

/** The pool keys belong to one address, so another account in the wallet needs a new session. */
export function onOtherAccount(address: string, leave: () => void): () => void {
  const changed = (accounts: readonly string[]) => {
    if (accounts[0]?.toLowerCase() !== address.toLowerCase()) leave();
  };
  window.ethereum?.on("accountsChanged", changed);
  // The account may have changed before anyone listened.
  window.ethereum?.request({ method: "eth_accounts" }).then(changed, (cause: unknown) => console.warn("The wallet did not name its account", cause));
  return () => window.ethereum?.removeListener("accountsChanged", changed);
}

export const WalletContext = createContext<{ wallet: Connected | null; setWallet: Dispatch<SetStateAction<Connected | null>> }>({
  wallet: null,
  setWallet: () => {},
});

export const useWallet = () => useContext(WalletContext);
