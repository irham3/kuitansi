import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from "react";
import Home from "./pages/Home";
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

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const [wallet, setWallet] = useState<Connected | null>(null);
  const [path = "", query = ""] = hash.split("?");
  const code = new URLSearchParams(query).get("i") ?? "";

  useEffect(() => {
    scrollTo(0, 0);
  }, [path]);

  return (
    <WalletContext.Provider value={{ wallet, setWallet }}>
      <MotionConfig reducedMotion="user">
        <header>
          <a className="wordmark" href="#/">
            Kuitansi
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
          <motion.main key={path} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            <Suspense fallback={<p className="status">Loading…</p>}>
              {path === "#/request" ? <Request /> : path === "#/pay" ? <Pay key={code} code={code} /> : path === "#/verify" ? <Verify /> : <Home />}
            </Suspense>
          </motion.main>
        </AnimatePresence>
        <footer>
          <p>Built on Privacy Pools v2 by 0xbow. Runs on BNB Chain mainnet with real funds. Not audited.</p>
        </footer>
      </MotionConfig>
    </WalletContext.Provider>
  );
}
