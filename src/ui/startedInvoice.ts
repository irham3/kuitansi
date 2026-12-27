import type { InvoiceText } from "./desk/example";

/** What someone typed on the front page, on its way to the invoice form. */
const KEY = "kuitansi-started";

export const startInvoice = (typed: Partial<InvoiceText>) => sessionStorage.setItem(KEY, JSON.stringify(typed));
export const forgetStarted = () => sessionStorage.removeItem(KEY);

export function startedInvoice(): Partial<InvoiceText> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Partial<InvoiceText>;
  } catch {
    return {};
  }
}
