import type { InputHTMLAttributes, ReactNode } from "react";

/** The lines written on the pad. Blue ink is what the client can read. */
export function SheetHead({ title, whose }: { title: string; whose: string }) {
  return (
    <div className="sheet-head">
      <h2>{title}</h2>
      <span>{whose}</span>
    </div>
  );
}

export function SheetRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="row">
      <span>{label}</span>
      {children}
    </label>
  );
}

/** A line nobody types on: it was filled in for the reader. */
export function SheetLine({ label, note, plain, children }: { label: string; note?: string; plain?: boolean; children: ReactNode }) {
  return (
    <div className="row">
      <span>{label}</span>
      <div className={plain ? "written plain" : "written"}>
        <span>{children}</span>
        {note && <small>{note}</small>}
      </div>
    </div>
  );
}

export function PayTo({ code, note }: { code: string; note: string }) {
  return (
    <SheetLine label="Pay to" note={note}>
      {code}
    </SheetLine>
  );
}

/**
 * Takes a comma as the decimal point. Anything else stays as typed, so the form refuses it:
 * a corrected "-5" or "1,000" would bill a sum nobody meant.
 */
export const cleanAmount = (text: string): string => {
  const typed = text.trim();
  return /^[1-9]\d*,\d{3}$/.test(typed) ? typed : typed.replace(/^(\d*),(\d*)$/, "$1.$2");
};

const sizeOf = (text: string) => (text.length > 11 ? "sum tiny" : text.length > 7 ? "sum small" : "sum");

type AmountProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & { value: string; onChange: (value: string) => void };

export function AmountInput({ value, onChange, ...rest }: AmountProps) {
  return (
    <label className="amount">
      <span>Amount</span>
      <span className={sizeOf(value)}>
        <input {...rest} inputMode="decimal" aria-label="Amount in BNB" value={value} style={{ width: `calc(${Math.max(value.length, 3)}ch + 12px)` }} onChange={(e) => onChange(cleanAmount(e.target.value))} />
        <b>BNB</b>
      </span>
    </label>
  );
}

/** `own` is for a sum the client never sees, so it is not in blue. */
export function Amount({ value, own }: { value: string; own?: string }) {
  return (
    <div className={own ? "amount own" : "amount"}>
      <span>{own ?? "Amount"}</span>
      <span className={sizeOf(value)}>
        <strong>{value}</strong>
        <b>BNB</b>
      </span>
    </div>
  );
}
