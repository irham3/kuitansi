import { useState } from "react";

/** One slow action at a time: what it is doing, why it failed, or what it just did. */
export function useTask() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  async function run(label: string, task: () => Promise<string | void>) {
    setBusy(label);
    setError("");
    setDone("");
    try {
      setDone((await task()) ?? "");
    } catch (cause) {
      console.error(cause);
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message.split("\n")[0]!.slice(0, 220));
    } finally {
      setBusy("");
    }
  }
  return { busy, error, done, run };
}
