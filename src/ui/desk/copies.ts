import type { InvoiceText } from "./example";

/** Blue is what the client can read. "none" is what this copy leaves out. */
type Row = [label: string, value: string, ink?: "blue" | "none"];
interface Copy {
  title: string;
  whose: string;
  dark?: true;
  rows: (invoice: InvoiceText, code: string) => Row[];
}

const wallet = "0x7a3f…c21e";

export const copies: Copy[] = [
  {
    title: "Invoice",
    whose: "Your client's copy",
    rows: (f, code) => [["Billed by", f.from, "blue"], ["For", f.job, "blue"], ["Amount", `${f.amount} BNB`, "blue"], ["Pay to", `One-time code ${code}`, "blue"], ["Your wallet", "Not on this copy", "none"]],
  },
  {
    title: "Payment received",
    whose: "Your copy",
    rows: (f) => [["For", f.job, "blue"], ["Amount", `${f.amount} BNB`, "blue"], ["Paid to", `Your wallet ${wallet}`], ["Deposit tag", "0x0c97…e31d"], ["Client's wallet", "Not on this copy", "none"]],
  },
  {
    title: "Receipt",
    whose: "Your accountant's copy",
    rows: (f) => [["For", f.job, "blue"], ["Amount", `${f.amount} BNB`, "blue"], ["Paid to", wallet], ["Your balance", "Not on this copy", "none"], ["Your other clients", "Not on this copy", "none"]],
  },
  {
    title: "Public record",
    whose: "",
    dark: true,
    rows: () => [["Sent by", "0xbow's relayer"], ["Client", "Not shown", "none"], ["Payee", "Not shown", "none"], ["Amount", "Not shown", "none"], ["Job", "Not shown", "none"]],
  },
];
