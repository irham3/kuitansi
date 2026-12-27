import { formatEther } from "viem";

export const bnb = (wei: string | bigint): string => `${formatEther(BigInt(wei))} BNB`;
/** A balance, rounded down to eight decimals so it is never overstated. */
export const holding = (wei: string | bigint): bigint => (BigInt(wei) / 10_000_000_000n) * 10_000_000_000n;
/** A cost, rounded up to eight decimals so it is never understated. */
export const cost = (wei: bigint): string => bnb(((wei + 9_999_999_999n) / 10_000_000_000n) * 10_000_000_000n);
export const short = (hex: string): string => `${hex.slice(0, 8)}…${hex.slice(-6)}`;

/** The date of a hex timestamp in milliseconds. */
export const day = (time: string): string => new Date(Number(BigInt(time))).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const clock = (time: Date): string => time.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
