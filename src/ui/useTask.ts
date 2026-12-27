import { useState, type ReactNode } from "react";
import { explain, isExpected } from "./explain";
import { releaseSent } from "./sent";

let working = 0;
/** True while any action on the page runs. */
export const isWorking = (): boolean => working > 0;

/** One slow action at a time: what it is doing, why it failed, or what it just did. */
export function useTask() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<ReactNode>("");
  async function run(label: string, task: () => Promise<ReactNode | void>) {
    working++;
    setBusy(label);
    setError("");
    setDone("");
    try {
      setDone((await task()) ?? "");
    } catch (cause) {
      if (!isExpected(cause)) console.error(cause);
      setError(explain(cause));
    } finally {
      // Another action may still have the wallet open.
      if (--working === 0) releaseSent();
      setBusy("");
    }
  }
  return { busy, error, done, run };
}
