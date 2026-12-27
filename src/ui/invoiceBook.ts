import { z } from "zod";
import { decodeInvoice, type Invoice } from "../core/invoice";
import { keep, recall } from "./keep";
import type { Connected } from "./wallet";

/** The links made on this browser, by payment id. The pool only keeps the amount and the secret. */
const keyOf = (address: string) => `kuitansi-invoices-${address.toLowerCase()}`;

const codes = (address: string): Record<string, string> => recall(keyOf(address), z.record(z.string(), z.string())) ?? {};

export function keepInvoice(address: string, paymentId: string, code: string) {
  keep(keyOf(address), { ...codes(address), [paymentId]: code });
}

/** True when another tab made an invoice that this one has not loaded. */
export async function lacksInvoices({ address, session }: Connected): Promise<boolean> {
  const loaded = new Set<string>(((await session.exportAccount()).paymentRequests ?? []).map((one) => one.paymentId));
  return Object.keys(codes(address)).some((id) => !loaded.has(id));
}

/** Null for an invoice that came back from a backup: its name and job were never in the file. */
export function findInvoice(address: string, paymentId: string): (Invoice & { code: string }) | null {
  const code = codes(address)[paymentId];
  if (!code) return null;
  try {
    return { ...decodeInvoice(code), code };
  } catch {
    return null;
  }
}

export const payLink = (code: string): string => `${location.origin}${location.pathname}#/pay?i=${code}`;
