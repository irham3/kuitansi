import { useState } from "react";

/** One slow action at a time: what it is doing, and why it failed. */
export function useTask() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function run(label: string, task: () => Promise<void>) {
    setBusy(label);
    setError("");
    try {
      await task();
    } catch (cause) {
      console.error(cause);
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message.split("\n")[0]!.slice(0, 220));
    } finally {
      setBusy("");
    }
  }
  return { busy, error, run };
}
