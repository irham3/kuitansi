import type { z } from "zod";

/** Reads one saved value. Anything damaged counts as missing. */
export function recall<T>(key: string, shape: z.ZodType<T>): T | null {
  const text = localStorage.getItem(key);
  if (text === null) return null;
  try {
    return shape.parse(JSON.parse(text));
  } catch (cause) {
    console.warn(`Saved value ${key} is damaged and was left out`, cause);
    return null;
  }
}

export const keep = (key: string, value: unknown): void => localStorage.setItem(key, JSON.stringify(value));
