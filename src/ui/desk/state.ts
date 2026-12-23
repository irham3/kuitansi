import { useEffect, useSyncExternalStore } from "react";

/** What the desk shows. Pages set it, the 3D scene and its flat stand-in draw it. */
export type View = "home" | "invoice" | "check";
export type ReaderId = "client" | "you" | "accountant";
export type Mark = "none" | "sent" | "paid";
export interface InvoiceText {
  from: string;
  job: string;
  amount: string;
}
export interface CheckText {
  /** Our own sample. In a visitor's file the memo is only what the issuer wrote. */
  example: boolean;
  job: string;
  amount: string;
  claimed: string;
  sum: string;
  ok: boolean;
  stamp: string;
  reason: string;
}
export interface DeskState {
  view: View;
  /** Section of the home page in front: invoice, pool, check. */
  station: 0 | 1 | 2;
  invoice: InvoiceText;
  mark: Mark;
  reader: ReaderId;
  /** 0 before the deposit, 1 deposited, 2 paid. */
  pool: 0 | 1 | 2;
  check: CheckText | null;
}

export const exampleInvoice: InvoiceText = { from: "Studio Ayu", job: "Logo and brand sheet", amount: "0.25" };

export const isExample = (invoice: InvoiceText): boolean => JSON.stringify(invoice) === JSON.stringify(exampleInvoice);

let state: DeskState = { view: "home", station: 0, invoice: exampleInvoice, mark: "none", reader: "client", pool: 0, check: null };
const listeners = new Set<() => void>();
/** Scroll position between stations, and whether a page hides the desk. Read every frame, so outside the store. */
export const travel = { at: 0, covered: false };

export const getDesk = (): DeskState => state;
export function showOnDesk(change: Partial<DeskState>): void {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}
export function onDesk(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const useDesk = (): DeskState => useSyncExternalStore(onDesk, getDesk, getDesk);

/** The untouched example invoice, for pages with nothing of their own to show. */
export const exampleOnDesk = { view: "invoice", invoice: exampleInvoice, mark: "none", reader: "client" } as const;

/** Puts a page's own invoice or receipt on the desk while the page is open. */
export function useOnDesk(change: Partial<DeskState>): void {
  const key = JSON.stringify(change);
  useEffect(() => showOnDesk(JSON.parse(key) as Partial<DeskState>), [key]);
}
