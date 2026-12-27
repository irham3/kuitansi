import { useState, type ReactNode } from "react";
import type { Outcome } from "../pool/chain";
import { Confirming } from "./Confirming";
import { settle, useUnsettled } from "./sent";
import { TaskStatus } from "./TaskStatus";
import { useTask } from "./useTask";
import { connect, useWallet, type Connected } from "./wallet";

/** Shows its children once a wallet is connected and registered with the pool. */
export function Connect({ why, children }: { why: string; children: (wallet: Connected) => ReactNode }) {
  const { wallet, setWallet } = useWallet();
  const task = useTask();
  const waiting = useUnsettled(wallet?.address);
  const [refused, setRefused] = useState(false);

  if (wallet && waiting) {
    const carryOn = async (outcome: Outcome) => {
      setRefused(outcome === "refused");
      const registered = await wallet.session.isKeystoreRegistered();
      setWallet((now) => (now?.session === wallet.session ? { ...now, registered } : now));
    };
    return <Confirming key={waiting} address={wallet.address} after={carryOn} />;
  }
  const failed = refused && <p className="warn">Your last transaction did not go through on BNB Chain. Your money did not move, apart from the network fee. You can try again.</p>;

  if (wallet?.registered)
    return (
      <>
        {failed}
        {!wallet.relayer && <p className="warn">0xbow's relayer did not answer. You can deposit and read your balance now. Paying and withdrawing privately need the relayer, so try those later.</p>}
        {children(wallet)}
      </>
    );

  const open = () => task.run("Waiting for your wallet", async () => setWallet(await connect()));
  const register = (wallet: Connected) =>
    task.run("Registering on BNB Chain", async () => {
      for (const receipt of await wallet.session.registerKeystore()) settle(wallet.address, receipt);
      setWallet((now) => (now?.session === wallet.session ? { ...now, registered: true } : now));
    });

  return (
    <div className="connect">
      {failed}
      {!window.ethereum && !import.meta.env.DEV ? (
        <NoWallet />
      ) : !wallet ? (
        <>
          <p>{why}</p>
          <button type="button" className="btn" onClick={open} disabled={!!task.busy}>
            Connect wallet
          </button>
          <p className="aside">If BNB Chain is missing from your wallet, it is added for you. You approve it there.</p>
        </>
      ) : wallet.gas === 0n ? (
        <>
          <h2>This wallet needs a little BNB</h2>
          <p>Registering is a normal transaction, so it has a network fee. Send some BNB on BNB Chain to this address, then check again.</p>
          <code className="link">{wallet.address}</code>
          <button type="button" className="btn" onClick={open} disabled={!!task.busy}>
            Check again
          </button>
        </>
      ) : (
        <>
          <h2>Register this wallet once</h2>
          <p>The pool needs this once, for paying as well as for getting paid. Your wallet asks for two approvals. You pay only the network fee.</p>
          <button type="button" className="btn" onClick={() => register(wallet)} disabled={!!task.busy}>
            Register wallet
          </button>
        </>
      )}
      <TaskStatus task={task} />
    </div>
  );
}

function NoWallet() {
  return (
    <>
      <h2>This browser has no wallet yet</h2>
      <p>Install one that supports BNB Chain, then reload this page. On a phone, open this page in your wallet app's own browser.</p>
      <a className="btn" href="https://metamask.io/download" target="_blank" rel="noreferrer">
        Get a wallet
      </a>
    </>
  );
}
