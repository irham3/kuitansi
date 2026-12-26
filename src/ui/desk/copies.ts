import type { InvoiceText } from "./example";

export const COPY = { w: 940, h: 1200 } as const;
const BLUE = "#1b3aa8";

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

/** The official file, never redrawn. See public/brand/partners/SOURCES.md. */
export async function chainLogo(): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = "/brand/partners/bnb-chain-logo.svg";
  return image.decode().then(
    () => image,
    () => null,
  );
}

export function paintCopy(canvas: HTMLCanvasElement, copy: Copy, invoice: InvoiceText, code: string, logo: HTMLImageElement | null): void {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const { w, h } = COPY;
  const dark = !!copy.dark;
  const inks = { blue: BLUE, none: dark ? "#d5dade" : "#4d555e", plain: dark ? "#fff" : "#16191d", label: dark ? "#b7bec6" : "#4d555e" };
  const write = (text: string, y: number, size: number, weight: number, ink: string) => {
    const family = text.includes("0x") && !text.includes("relayer") ? "Reddit Mono Variable" : "Schibsted Grotesk Variable";
    do pen.font = `${weight} ${size--}px "${family}"`;
    while (pen.measureText(text).width > w - 148 && size > 16);
    pen.fillStyle = ink;
    pen.fillText(text, 74, y, w - 148);
  };
  pen.fillStyle = dark ? "#1d2125" : "#f8f9f9";
  pen.fillRect(0, 0, w, h);
  pen.letterSpacing = "-2px";
  write(copy.title, 190, 76, 700, inks.plain);
  pen.letterSpacing = "0px";
  if (dark && logo) pen.drawImage(logo, 74, 48, 330, 58);
  else write(copy.whose || "BNB Chain", 104, 33, 500, inks.label);
  copy.rows(invoice, code).forEach(([label, value, ink], i) => {
    const y = 330 + i * 150;
    pen.fillStyle = dark ? "#59616a" : "#b9bfc5";
    pen.fillRect(74, y - 82, w - 148, 2.5);
    write(label, y - 32, 32, 500, inks.label);
    write(value, y + 32, 50, ink === "none" ? 400 : 650, inks[ink ?? "plain"]);
  });
}
