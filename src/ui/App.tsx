import { GithubLogo } from "@phosphor-icons/react/dist/csr/GithubLogo";
import { motion, MotionConfig } from "motion/react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ErrorPage } from "./ErrorPage";
import Docs from "./pages/Docs";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { source } from "./links";
import { scrollToPart, useStill } from "./smooth";
import { onOtherAccount, WalletContext, type Connected } from "./wallet";

const Account = lazy(() => import("./pages/Account"));
const Request = lazy(() => import("./pages/Request"));
const Draft = lazy(() => import("./pages/Draft"));
const Pay = lazy(() => import("./pages/Pay"));
const Verify = lazy(() => import("./pages/Verify"));

const home = "#/";

const subscribe = (change: () => void) => {
  addEventListener("hashchange", change);
  return () => removeEventListener("hashchange", change);
};

const nav = [
  ["#/pay", "Pay an invoice"],
  ["#/verify", "Check a receipt"],
  ["#/docs", "Docs"],
] as const;

const titles: Record<string, string> = {
  [home]: "Kuitansi: private invoices and receipts on BNB Chain",
  "#/account": "Your invoices and balance | Kuitansi",
  "#/request": "Get paid | Kuitansi",
  "#/draft": "A draft invoice | Kuitansi",
  "#/pay": "Pay an invoice | Kuitansi",
  "#/docs": "Docs | Kuitansi",
  "#/verify": "Check a receipt | Kuitansi",
};

function pageFor(path: string, params: URLSearchParams): ReactNode {
  const code = params.get("i") ?? "";
  const sample = params.get("sample");
  if (path === home) return <Home />;
  if (path === "#/request") return <Request key={code} code={code} />;
  if (path === "#/account") return <Account />;
  if (path === "#/draft") return <Draft key={code} code={code} />;
  if (path === "#/pay") return <Pay key={code} code={code} />;
  if (path === "#/verify") return <Verify key={sample} sample={sample} />;
  if (path === "#/docs") return <Docs />;
  return <NotFound />;
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  const [wallet, setWallet] = useState<Connected | null>(null);
  const [address = "", query = ""] = hash.split("?");
  // "#/..." is a page. Any other "#..." is a part of the front page.
  const path = address.startsWith("#/") ? address : home;
  const params = new URLSearchParams(query);
  const part = address.startsWith("#/") ? (params.get("to") ?? "") : address.slice(1);
  const still = useStill();

  const connected = wallet?.address;
  useEffect(() => (connected ? onOtherAccount(connected, () => setWallet(null)) : undefined), [connected]);

  const mounted = useRef(false);
  // After a route change, move focus to the new page so it is announced.
  const focusPage = useCallback((page: HTMLElement | null) => {
    if (mounted.current) page?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    mounted.current = true;
    document.title = titles[path] ?? "Page not found | Kuitansi";
  }, [path]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => scrollToPart(part));
    return () => cancelAnimationFrame(frame);
  }, [path, part]);

  return (
    <WalletContext.Provider value={{ wallet, setWallet }}>
      <MotionConfig reducedMotion={still ? "always" : "user"}>
        <button type="button" className="btn skip" onClick={() => document.querySelector("main")?.focus()}>
          Skip to the page
        </button>
        <header className="top">
          <a className="brand" href={home}>
            <img src="/mark.svg" alt="" width="26" height="26" />
            Kuitansi
          </a>
          <nav aria-label="Main">
            {nav.map(([to, label]) => (
              <a key={to} href={to} aria-current={path === to ? "page" : undefined}>
                {label}
              </a>
            ))}
          </nav>
          <a className="mine-link" href="#/account" aria-current={path === "#/account" ? "page" : undefined}>
            Account
          </a>
          <a className="code" href={source} aria-label="Source code on GitHub">
            <GithubLogo weight="fill" />
          </a>
          <a className="btn" href="#/request" aria-current={path === "#/request" ? "page" : undefined}>
            New invoice
          </a>
        </header>
        <motion.main key={path} ref={focusPage} tabIndex={-1} initial={path === home ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
          <ErrorPage>
            <Suspense fallback={<p className="status loading">Loading…</p>}>{pageFor(path, params)}</Suspense>
          </ErrorPage>
        </motion.main>
        <footer>
          <p>
            Built on
            <a href="https://www.bnbchain.org">
              <img src="/brand/partners/bnb-chain-logo.svg" alt="BNB Chain" width="140" height="25" />
            </a>
          </p>
          <p>
            Uses
            <a href="https://docs.privacypools.com/deployments/bnb">
              <img src="/brand/partners/privacypools-logo-dark.svg" alt="" width="30" height="30" />
              Privacy Pools v2
            </a>
          </p>
          <p>
            <a href="#/pay">Pay an invoice</a>
            <a href="#/verify">Check a receipt</a>
            <a href="#/docs?to=limits">Limits</a>
            <a href="#/docs">Docs</a>
            <a href={`${source}/blob/main/SECURITY.md`}>Security</a>
            <a href={source}>Read the source</a>
          </p>
          <p className="legal">Runs on BNB Chain mainnet with real funds. Logos belong to their owners, who do not endorse this project.</p>
        </footer>
      </MotionConfig>
    </WalletContext.Provider>
  );
}
