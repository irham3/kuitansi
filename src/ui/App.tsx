import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Home from "./pages/Home";
import { toTop } from "./smooth";
import { WalletContext, type Connected } from "./wallet";

const Request = lazy(() => import("./pages/Request"));
const Pay = lazy(() => import("./pages/Pay"));
const Verify = lazy(() => import("./pages/Verify"));

const subscribe = (change: () => void) => {
  addEventListener("hashchange", change);
  return () => removeEventListener("hashchange", change);
};

const nav = [
  ["#/request", "Get paid"],
  ["#/verify", "Check a receipt"],
] as const;

const titles: Record<string, string> = {
  "#/request": "Get paid",
  "#/pay": "Pay an invoice",
  "#/verify": "Check a receipt",
};

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const [wallet, setWallet] = useState<Connected | null>(null);
  const [path = "", query = ""] = hash.split("?");
  const params = new URLSearchParams(query);
  const code = params.get("i") ?? "";
  const sample = params.get("sample");

  const mounted = useRef(false);
  // After a route change, move focus to the new page so it is announced.
  const focusPage = useCallback((page: HTMLElement | null) => {
    if (mounted.current) page?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    mounted.current = true;
    toTop();
    const title = titles[path];
    document.title = title ? `${title} | Kuitansi` : "Kuitansi: private invoices and provable receipts on BNB Chain";
  }, [path]);

  return (
    <WalletContext.Provider value={{ wallet, setWallet }}>
      <MotionConfig reducedMotion="user">
        <header>
          <a className="wordmark" href="#/">
            <img src="/logo.svg" alt="Kuitansi" width="147" height="32" />
          </a>
          <nav>
            {nav.map(([to, label]) => (
              <a key={to} href={to} aria-current={path === to ? "page" : undefined}>
                {label}
              </a>
            ))}
          </nav>
        </header>
        <AnimatePresence mode="wait" initial={false}>
          <motion.main className={path === "" || path === "#/" ? "wide" : undefined} key={path} ref={focusPage} tabIndex={-1} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            <Suspense fallback={<p className="status">Loading…</p>}>
              {path === "#/request" ? <Request /> : path === "#/pay" ? <Pay key={code} code={code} /> : path === "#/verify" ? <Verify key={sample} sample={sample} /> : <Home />}
            </Suspense>
          </motion.main>
        </AnimatePresence>
        <footer>
          <p>
            Built on Privacy Pools v2 by 0xbow. Runs on BNB Chain mainnet with real funds. Not audited.{" "}
            <a href="https://github.com/irham3/kuitansi">Source code</a>
          </p>
        </footer>
      </MotionConfig>
    </WalletContext.Provider>
  );
}
