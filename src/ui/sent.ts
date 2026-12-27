import { useSyncExternalStore } from "react";
import type { Hex } from "viem";
import { z } from "zod";
import { landed } from "../pool/chain";
import { keep, recall } from "./keep";

/**
 * The last transaction a wallet was asked to send, kept until its outcome is known, so nobody sends it twice.
 * The hash is missing when the page closed before the wallet answered. The nonce still tells whether it went out.
 */
const sentSchema = z.object({
  hash: z.custom<Hex>((v) => typeof v === "string" && /^0x[0-9a-f]{64}$/i.test(v)).nullable(),
  nonce: z.number().int(),
  at: z.number(),
});
export type Sent = z.infer<typeof sentSchema>;

const keyOf = (address: string) => `kuitansi-sent-${address.toLowerCase()}`;
/** When the running action on this page asked. It reports the outcome itself. */
let live: number | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

export const lastSent = (address: string): Sent | null => recall(keyOf(address), sentSchema);

/** Call before the wallet is asked. Throws when the browser cannot save, while nothing is sent. */
export function rememberAsked(address: string, nonce: number): void {
  live = Date.now();
  keep(keyOf(address), { hash: null, nonce, at: live } satisfies Sent);
}

export function rememberHash(address: string, hash: Hex): void {
  const asked = lastSent(address);
  if (asked) keep(keyOf(address), { ...asked, hash } satisfies Sent);
}

export function forgetSent(address: string): void {
  localStorage.removeItem(keyOf(address));
  tell();
}

/** The action ended. What it did not settle is now shown as waiting. */
export function releaseSent(): void {
  live = null;
  tell();
}

/** The hash of a finished transaction. Throws when the chain refused it. */
export function settle(address: string, receipt: Parameters<typeof landed>[0]): string {
  forgetSent(address);
  return landed(receipt);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab may have sent it.
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}

/** Identifies the transaction whose outcome nobody on this page is waiting for, or null. */
export function useUnsettled(address: string | undefined): number | null {
  return useSyncExternalStore(subscribe, () => {
    const at = address ? (lastSent(address)?.at ?? null) : null;
    return at === live ? null : at;
  });
}
