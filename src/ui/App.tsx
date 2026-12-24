import { GithubLogo } from "@phosphor-icons/react/dist/csr/GithubLogo";
import { motion, MotionConfig } from "motion/react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Desk } from "./desk/Desk";
import { ErrorPage } from "./ErrorPage";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { toTop } from "./smooth";
import { WalletContext, type Connected } from "./wallet";

const Request = lazy(() => import("./pages/Request"));
const Pay = lazy(() => import("./pages/Pay"));
const Verify = lazy(() => import("./pages/Verify"));

const source = "https://github.com/irham3/kuitansi";
const home = "#/";

const subscribe = (change: () => void) => {
  addEventListener("hashchange", change);
  return () => removeEventListener("hashchange", change);
};

const nav = [
  ["#/request", "New invoice"],
  ["#/verify", "Check a receipt"],
] as const;

const titles: Record<string, string> = {
  [home]: "Kuitansi: private invoices and receipts on BNB Chain",
  "#/request": "Get paid | Kuitansi",
  "#/pay": "Pay an invoice | Kuitansi",
  "#/verify": "Check a receipt | Kuitansi",
};

function pageFor(path: string, params: URLSearchParams): ReactNode {
  const code = params.get("i") ?? "";
  const sample = params.get("sample");
  if (path === home) return <Home />;
  if (path === "#/request") return <Request />;
  if (path === "#/pay") return <Pay key={code} code={code} />;
  if (path === "#/verify") return <Verify key={sample} sample={sample} />;
  return <NotFound />;
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  const [wallet, setWallet] = useState<Connected | null>(null);
  const [address = "", query = ""] = hash.split("?");
  const path = address === "" || address === "#" ? home : address;

  const mounted = useRef(false);
  // After a route change, move focus to the new page so it is announced.
  const focusPage = useCallback((page: HTMLElement | null) => {
    if (mounted.current) page?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    mounted.current = true;
    toTop();
    document.title = titles[path] ?? "Page not found | Kuitansi";
  }, [path]);

  return (
    <WalletContext.Provider value={{ wallet, setWallet }}>
      <MotionConfig reducedMotion="user">
        <Desk />
        <header className="top">
          <a className="brand" href={home}>
            <img src="/mark.svg" alt="" width="32" height="32" />
            Kuitansi
          </a>
          <nav aria-label="Main">
            {nav.map(([to, label]) => (
              <a key={to} href={to} aria-current={path === to ? "page" : undefined}>
                {label}
              </a>
            ))}
            <a className="code" href={source} aria-label="Source code on GitHub">
              <GithubLogo weight="fill" />
            </a>
          </nav>
        </header>
        <motion.main key={path} className={path === home ? undefined : "sheet"} ref={focusPage} tabIndex={-1} initial={path === home ? false : { x: -40, rotate: -1.5 }} animate={{ x: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 210, damping: 26 }}>
          <ErrorPage>
            <Suspense fallback={<p className="status">Loading…</p>}>{pageFor(path, new URLSearchParams(query))}</Suspense>
          </ErrorPage>
        </motion.main>
        <footer>
          {path === home && (
            <div className="plate">
              <h2>Write your first invoice</h2>
              <a className="ticket" href="#/request">
                Create an invoice
              </a>
            </div>
          )}
          <div className="credits">
            <p className="built">
              <span>
                Built on
                <a href="https://www.bnbchain.org">
                  <img src="/brand/partners/bnb-chain-logo.svg" alt="BNB Chain" width="160" height="28" />
                </a>
              </span>
              <span>
                Uses
                <a href="https://docs.privacypools.com">
                  <img src="/brand/partners/privacypools-logo-dark.svg" alt="" width="34" height="34" />
                  Privacy Pools v2
                </a>
              </span>
            </p>
            <p>
              Runs on BNB Chain mainnet with real funds. Not audited. <a href={source}>Read the source</a>
            </p>
            <p>The logos belong to their owners, who do not endorse this project.</p>
          </div>
        </footer>
      </MotionConfig>
    </WalletContext.Provider>
  );
}
