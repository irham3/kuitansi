// Everything printed or written on paper. Drawn on 2D canvases, so the 3D desk and
// its flat stand-in show the same sheets.
import type { CheckText, InvoiceText, Mark, ReaderId } from "./state";

export const SHEET = { w: 1840, h: 1160 } as const;
/** The public record: one line under an invoice, two beside the pool. */
export const RECORD = { w: 1840, short: 530, tall: 700 } as const;
/** Where the BNB Chain logo sits on the public record. */
export const RECORD_LOGO = { x: 80, y: 174, w: 640, h: (640 * 56) / 319 } as const;

interface Reader {
  id: ReaderId;
  tab: string;
  title: string;
  /** What each line says to this reader. A missing line is blocked out, an empty deposit is left off. */
  lines: Partial<Record<"from" | "job" | "to" | "payer" | "deposit", string>>;
  blocked: string;
  note: string;
  paper: string;
  ink: string;
}

const you = "0x7a3f…c21e";
const deposit = "deposit 0x0c97…e31d";

export const readers: Reader[] = [
  { id: "client", tab: "Your client", title: "Your client's copy", lines: { from: "", job: "", payer: "your client's own wallet", deposit: "" }, blocked: "hidden from your client", note: "Your client sees the job and the amount. Your wallet is blocked out", paper: "#fbf9f2", ink: "#1c4796" },
  { id: "you", tab: "You", title: "Your copy", lines: { from: "", job: "", to: you, deposit }, blocked: "hidden from you", note: "You see the money and which deposit paid you. Your client's wallet is blocked out", paper: "#f6bccb", ink: "#7d1f42" },
  { id: "accountant", tab: "Your accountant", title: "Your accountant's copy", lines: { job: "", to: you, deposit }, blocked: "not in the receipt", note: "Your accountant can check this one payment, and gets nothing about the others", paper: "#f7d766", ink: "#604204" },
];

const rows = [
  ["from", "Billed by"],
  ["job", "For"],
  ["payer", "Paid from"],
  ["to", "Paid to"],
  ["deposit", "Funded by"],
] as const;

const PEN = "#1d3f94";
const ALARM = "#b3200f";
const MUTED = "#a9b6e4";

export function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
export function context(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const g = c.getContext("2d");
  if (!g) throw new Error("This browser cannot draw on a canvas.");
  return g;
}
/** Repeatable noise, so a sheet looks the same each time it is redrawn. */
export function noise(seed: number): () => number {
  let n = seed;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}

const body = (px: number, weight = 500) => `${weight} ${px}px "Atkinson Hyperlegible Next Variable"`;
const display = (px: number) => `800 ${px}px "Besley Variable"`;
const hand = (px: number) => `400 ${px}px "Kalam"`;
export const paperFonts = [display(40), body(40, 500), body(40, 700), body(40, 800), hand(40)];

/** Writes text in the largest size up to `px` that fits. */
function fit(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, px: number, font: (px: number) => string) {
  let size = px;
  g.font = font(size);
  while (size > 24 && g.measureText(text).width > width) g.font = font((size -= 2));
  g.fillText(text, x, y);
}

function stock(g: CanvasRenderingContext2D, w: number, h: number, paper: string, speck: string) {
  const random = noise(77);
  g.globalAlpha = 1;
  g.fillStyle = paper;
  g.fillRect(0, 0, w, h);
  g.fillStyle = speck;
  for (let i = 0; i < 2400; i++) {
    g.globalAlpha = random() * 0.05;
    g.fillRect(random() * w, random() * h, 1 + random() * 5, 1 + random());
  }
  g.globalAlpha = 1;
}

/** Fine engraved waves, as on printed receipt books. */
function engraving(g: CanvasRenderingContext2D, w: number, ink: string) {
  g.save();
  g.beginPath();
  g.rect(0, 0, w, 190);
  g.clip();
  g.strokeStyle = ink;
  g.globalAlpha = 0.34;
  g.lineWidth = 2.4;
  for (let k = 0; k < 16; k++) {
    g.beginPath();
    for (let x = 0; x <= w; x += 6) g.lineTo(x, 95 + Math.sin(x / 58 + k * 0.4) * 87 * Math.sin(k * 0.62 + x / 420));
    g.stroke();
  }
  g.restore();
}

function heading(g: CanvasRenderingContext2D, title: string, side: string, paper: string, ink: string) {
  engraving(g, SHEET.w, ink);
  g.font = display(112);
  const width = g.measureText(title).width;
  g.fillStyle = paper;
  g.fillRect(70, 34, width + 44, 136);
  g.fillStyle = ink;
  g.fillText(title, 90, 140);
  g.font = body(60, 800);
  const sideWidth = g.measureText(side).width;
  g.fillStyle = paper;
  g.fillRect(SHEET.w - sideWidth - 122, 46, sideWidth + 60, 100);
  g.fillStyle = ink;
  g.textAlign = "right";
  g.fillText(side, SHEET.w - 90, 116);
  g.textAlign = "left";
}

function line(g: CanvasRenderingContext2D, label: string, y: number, ink: string) {
  g.fillStyle = ink;
  fit(g, label, 90, y, 370, 60, (px) => body(px, 700));
  g.globalAlpha = 0.5;
  for (let x = 480; x < SHEET.w - 90; x += 14) g.fillRect(x, y + 16, 6, 3);
  g.globalAlpha = 1;
}

/** A line this reader does not get: solid ink that says so. */
function blocked(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number, ink: string, paper: string) {
  g.fillStyle = ink;
  g.fillRect(x, y, w, h);
  g.fillStyle = paper;
  g.textAlign = "center";
  fit(g, text, x + w / 2, y + h * 0.71, w - 40, h * 0.68, (px) => body(px, 700));
  g.textAlign = "left";
}

function stamp(g: CanvasRenderingContext2D, cx: number, cy: number, top: string, under: string, ink: string, turn: number) {
  const w = 660;
  const h = 280;
  const plate = canvas(w, h);
  const t = context(plate);
  t.strokeStyle = t.fillStyle = ink;
  t.lineWidth = 14;
  t.strokeRect(12, 12, w - 24, h - 24);
  t.textAlign = "center";
  fit(t, top, w / 2, 152, w - 90, 138, display);
  fit(t, under, w / 2, 224, w - 80, 46, (px) => body(px, 800));
  const random = noise(4021);
  t.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1500; i++) {
    t.globalAlpha = random() * 0.6;
    t.beginPath();
    t.arc(random() * w, random() * h, random() * 2.4, 0, 7);
    t.fill();
  }
  g.save();
  g.translate(cx, cy);
  g.rotate(turn);
  g.drawImage(plate, -w / 2, -h / 2);
  g.restore();
}

function perforate(g: CanvasRenderingContext2D) {
  g.globalCompositeOperation = "destination-out";
  for (let y = 0; y < SHEET.h; y += 29) {
    g.beginPath();
    g.arc(0, y + 14, 10, 0, 7);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
}

export function drawInvoice(c: HTMLCanvasElement, id: ReaderId, text: InvoiceText, mark: Mark, example: boolean): void {
  const g = context(c);
  const reader = readers.find((r) => r.id === id) ?? readers[0]!;
  const { paper, ink } = reader;
  g.clearRect(0, 0, SHEET.w, SHEET.h);
  stock(g, SHEET.w, SHEET.h, paper, "#5a461e");
  heading(g, "Invoice", reader.title, paper, ink);
  rows.forEach(([key, label], index) => {
    if (key === "deposit" && reader.lines.deposit === "") return;
    const y = 290 + index * 112;
    line(g, label, y, ink);
    const known = reader.lines[key];
    if (known === undefined) return blocked(g, reader.blocked, 480, y - 62, 860, 84, ink, paper);
    g.fillStyle = PEN;
    fit(g, key === "from" ? text.from : key === "job" ? text.job : known, 496, y + 4, SHEET.w - 600, 86, hand);
  });
  const y = 850;
  g.strokeStyle = g.fillStyle = ink;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(140, y);
  g.lineTo(1020, y);
  g.lineTo(970, y + 210);
  g.lineTo(90, y + 210);
  g.closePath();
  g.stroke();
  g.font = body(58, 700);
  g.fillText("Amount", 156, y + 124);
  g.fillStyle = PEN;
  fit(g, `${text.amount || "0"} BNB`, 410, y + 150, 560, 132, hand);
  if (mark === "paid") stamp(g, 1420, y + 92, "PAID", "INSIDE THE POOL", "#1b3fa8", -0.12);
  if (mark === "sent") stamp(g, 1420, y + 92, "SENT", "WAITING FOR PAYMENT", "#1b3fa8", -0.12);
  if (example) {
    g.font = body(44, 700);
    g.fillStyle = ink;
    g.fillText("Example, not a real payment", 90, SHEET.h - 30);
  }
  perforate(g);
}

export interface RecordLine {
  event: string;
  wallet: string;
  amount: string;
}
const HIDDEN: RecordLine = { event: "Payment in the pool", wallet: "", amount: "" };
const DEPOSIT: RecordLine = { event: "Client's deposit", wallet: "0x91be…04a7", amount: "0.5 BNB" };
/** What anyone reading BNB Chain gets, for the invoice and for the pool. */
export const recordFor = (step: 0 | 1 | 2, withDeposit: boolean): RecordLine[] => [...(withDeposit && step > 0 ? [DEPOSIT] : []), ...(step === 2 ? [HIDDEN] : [])];

export function drawRecord(c: HTMLCanvasElement, lines: RecordLine[]): void {
  const g = context(c);
  const paper = "#1b2140";
  stock(g, RECORD.w, c.height, paper, "#a0b4ff");
  g.fillStyle = "#fff";
  g.font = display(108);
  g.fillText("What everyone else sees", 80, 126);
  g.fillStyle = MUTED;
  g.font = body(56, 700);
  if (lines.length === 0) {
    g.fillText("Public record", 860, 246);
    g.fillStyle = "#fff";
    g.font = body(100, 700);
    g.fillText("Nothing yet", 80, 436);
    return;
  }
  g.fillText("Wallet", 860, 246);
  g.fillText("Amount", 1400, 246);
  lines.forEach((entry, index) => {
    const y = 438 + index * 186;
    g.fillStyle = MUTED;
    g.globalAlpha = 0.4;
    g.fillRect(80, y - 120, RECORD.w - 160, 4);
    g.globalAlpha = 1;
    g.fillStyle = "#fff";
    fit(g, entry.event, 80, y, 740, 76, (px) => body(px, 700));
    for (const [value, x, w] of [[entry.wallet, 860, 480], [entry.amount, 1400, 360]] as const) {
      if (!value) blocked(g, "hidden", x, y - 74, w, 104, "#fbf9f2", paper);
      else {
        g.fillStyle = "#ff9d8c";
        fit(g, value, x, y, w, 76, (px) => body(px, 700));
      }
    }
  });
}

export function drawCheck(c: HTMLCanvasElement, check: CheckText | null): void {
  const g = context(c);
  const paper = "#fbf9f2";
  const ink = "#1c4796";
  g.clearRect(0, 0, SHEET.w, SHEET.h);
  stock(g, SHEET.w, SHEET.h, paper, "#5a461e");
  heading(g, "Receipt", "One payment", paper, ink);
  const write = (label: string, value: string, y: number, px: number, color = PEN) => {
    line(g, label, y, ink);
    g.fillStyle = color;
    fit(g, value, 496, y + 4, SHEET.w - 600, px, hand);
  };
  if (!check) {
    g.fillStyle = ink;
    g.font = body(86, 700);
    g.fillText("Waiting for a receipt file", 90, 440);
    perforate(g);
    return;
  }
  write(check.example ? "For" : "Memo, unproven", check.job, 300, 86);
  write("Amount", `${check.amount} BNB`, 430, 108);
  write("Pool number", check.claimed, 570, 86);
  write("Sum gives", check.sum, 700, 86, check.claimed === check.sum ? PEN : ALARM);
  stamp(g, 1360, 940, check.stamp, check.reason, check.ok ? "#1b3fa8" : "#c1220f", check.ok ? -0.08 : 0.07);
  perforate(g);
}

/** The end of both numbers, large, as the magnifier shows them. */
export function drawLens(c: HTMLCanvasElement, check: CheckText | null): void {
  const g = context(c);
  g.fillStyle = "#fffdf6";
  g.fillRect(0, 0, 512, 512);
  if (!check) return;
  g.textAlign = "center";
  g.fillStyle = "#4a505c";
  g.font = body(46, 700);
  g.fillText("In the pool", 256, 118);
  g.fillText("Sum gives", 256, 430);
  const want = check.claimed.slice(-6);
  const got = check.sum.slice(-6);
  g.font = body(104, 800);
  for (let i = 0; i < 6; i++) {
    const x = 86 + i * 68;
    g.fillStyle = "#1c4796";
    g.fillText(want[i] ?? "", x, 224);
    g.fillStyle = got[i] === want[i] ? "#1c4796" : ALARM;
    g.fillText(got[i] ?? "", x, 346);
  }
  g.textAlign = "left";
}

export function drawLabel(c: HTMLCanvasElement, text: string, paper: string, ink: string, left = 0): void {
  const g = context(c);
  g.fillStyle = paper;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = ink;
  g.textAlign = "center";
  fit(g, text, (c.width + left) / 2, c.height * 0.68, c.width - left - 50, c.height * 0.52, display);
}
