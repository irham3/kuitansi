import { formatEther } from "viem";

export const bnb = (wei: string | bigint): string => `${formatEther(BigInt(wei))} BNB`;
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
