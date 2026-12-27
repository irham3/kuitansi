import { Plain } from "./plain";
import { z } from "zod";

const words = { from: z.string().trim().min(1).max(60), memo: z.string().max(200) };

/** What a payment link carries. `request` is the SDK's serialized payment request: no secrets. */
const invoiceSchema = z.object({ v: z.literal(1), ...words, request: z.string().max(4000) });

/** An invoice written without a wallet. It can be read but not paid: it has no one-time code. */
const draftSchema = z.object({
  v: z.literal("draft"),
  ...words,
  amount: z.string().max(24).regex(/^\d+(\.\d{1,18})?$/).refine((amount) => /[1-9]/.test(amount)),
});

export type Invoice = z.infer<typeof invoiceSchema>;
export type Draft = z.infer<typeof draftSchema>;

/** The pool software stops looking for a payment soon after this moment, so a late one could be lost. */
export const isExpired = ({ expiresAt }: { expiresAt?: string }, now = Date.now()): boolean => expiresAt !== undefined && BigInt(expiresAt) <= BigInt(now);

function pack(content: Invoice | Draft): string {
  const bytes = new TextEncoder().encode(JSON.stringify(content));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function unpack<T>(schema: z.ZodType<T>, text: string): T {
  const code = text.trim().split("i=").pop() ?? "";
  try {
    const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    return schema.parse(JSON.parse(json));
  } catch {
    throw new Plain("This invoice link is damaged or incomplete.");
  }
}

export const encodeInvoice = (invoice: Invoice): string => pack(invoiceSchema.parse(invoice));
/** Accepts the bare code or a whole payment link. */
export const decodeInvoice = (text: string): Invoice => unpack(invoiceSchema, text);

/** Null while the draft is missing a name or an amount. */
export function encodeDraft(draft: Omit<Draft, "v">): string | null {
  const checked = draftSchema.safeParse({ v: "draft", ...draft });
  return checked.success ? pack(checked.data) : null;
}
export const decodeDraft = (text: string): Draft => unpack(draftSchema, text);
