import { useState, type ReactNode } from "react";
import { explain } from "./explain";

/** One slow action at a time: what it is doing, why it failed, or what it just did. */
export function useTask() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<ReactNode>("");
  async function run(label: string, task: () => Promise<ReactNode | void>) {
    setBusy(label);
    setError("");
    setDone("");
    try {
      setDone((await task()) ?? "");
    } catch (cause) {
      console.error(cause);
      setError(explain(cause));
    } finally {
      setBusy("");
    }
  }
  return { busy, error, done, run };
}
