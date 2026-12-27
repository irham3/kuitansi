import { decodeInvoice, type Invoice } from "../core/invoice";

/** The links made on this browser, by payment id. The pool only keeps the amount and the secret. */
const keyOf = (address: string) => `kuitansi-invoices-${address.toLowerCase()}`;

function codes(address: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(keyOf(address)) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function keepInvoice(address: string, paymentId: string, code: string) {
  localStorage.setItem(keyOf(address), JSON.stringify({ ...codes(address), [paymentId]: code }));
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
