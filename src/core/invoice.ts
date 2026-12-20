import { z } from "zod";

/** What a payment link carries. `request` is the SDK's serialized payment request: no secrets. */
const invoiceSchema = z.object({
  v: z.literal(1),
  from: z.string().trim().min(1).max(60),
  memo: z.string().max(200),
  request: z.string().max(4000),
});

export type Invoice = z.infer<typeof invoiceSchema>;

export function encodeInvoice(invoice: Invoice): string {
  const bytes = new TextEncoder().encode(JSON.stringify(invoiceSchema.parse(invoice)));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

/** Accepts the bare code or a whole payment link. */
export function decodeInvoice(text: string): Invoice {
  const code = text.trim().split("i=").pop() ?? "";
  try {
    const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    return invoiceSchema.parse(JSON.parse(json));
  } catch {
    throw new Error("This invoice link is damaged or incomplete.");
  }
}
