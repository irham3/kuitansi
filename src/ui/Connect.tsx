import type { ReactNode } from "react";
import { useTask } from "./useTask";
import { connect, useWallet, type Connected } from "./wallet";
import { TaskStatus } from "./TaskStatus";

/** Shows its children once a wallet is connected and registered with the pool. */
export function Connect({ why, children }: { why: string; children: (wallet: Connected) => ReactNode }) {
  const { wallet, setWallet } = useWallet();
  const task = useTask();

  if (wallet?.registered) return children(wallet);

  return (
    <div className="connect">
      <p>{why}</p>
      {!window.ethereum && !import.meta.env.DEV ? (
        <p className="warn">
          No wallet found in this browser. Open this page in a browser with a BNB Chain wallet, or{" "}
          <a href="#/verify?sample=real">check a sample receipt</a>, which needs none.
        </p>
      ) : !wallet ? (
        <button type="button" className="btn" onClick={() => task.run("Waiting for your wallet", async () => setWallet(await connect()))} disabled={!!task.busy}>
          Connect wallet
        </button>
      ) : (
        <>
          <p>First time in the pool: register this wallet once so others can pay it privately. Costs gas only.</p>
          <button
            type="button"
            className="btn"
            disabled={!!task.busy}
            onClick={() =>
              task.run("Registering on BNB Chain", async () => {
                await wallet.session.registerKeystore();
                setWallet({ ...wallet, registered: true });
              })
            }
          >
            Register wallet
          </button>
        </>
      )}
      <TaskStatus task={task} />
    </div>
  );
}
