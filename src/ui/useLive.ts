import { useEffect, useEffectEvent } from "react";
import { isWorking } from "./useTask";

const EVERY_MS = 60_000;

/** Reads again every minute and when the visitor comes back to the tab, but never while they are doing something. */
export function useLive(read: () => Promise<void>, on: boolean) {
  const again = useEffectEvent(() => {
    if (!document.hidden && !isWorking()) void read().catch(() => {});
  });
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => again(), EVERY_MS);
    const back = () => again();
    document.addEventListener("visibilitychange", back);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [on]);
}
