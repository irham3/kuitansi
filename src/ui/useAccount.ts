import type { Note, PoolSession } from "@0xbow/privacy-pools-v2-sdk";
import { useEffect, useEffectEvent, useState } from "react";
import { isBnb } from "../pool/bnb";
import { useTask } from "./useTask";
import type { Connected } from "./wallet";

export type PaymentRecord = NonNullable<Awaited<ReturnType<PoolSession["exportAccount"]>>["paymentRequests"]>[number];

export interface Account {
  notes: Note[];
  requests: PaymentRecord[];
}

const held = new Set<string>(["ACTIVE", "PENDING", "REJECTED", "EXIT_PENDING"]);

async function read(session: PoolSession): Promise<Account> {
  const { notes, paymentRequests = [] } = await session.exportAccount();
  return {
    notes: notes.filter((note) => held.has(note.status) && isBnb(note.tokenId)),
    requests: [...paymentRequests].sort((a, b) => Number(BigInt(b.createdAt) - BigInt(a.createdAt))),
  };
}

/** What the wallet holds in the pool and which invoices it wrote. Read when it connects and again on request. */
export function useAccount(wallet: Connected | null) {
  const task = useTask();
  const [account, setAccount] = useState<Account | null>(null);
  const session = wallet?.registered ? wallet.session : null;

  const refresh = async () => {
    if (!session) return;
    await task.run("Reading your account", async () => {
      // What this browser already knows shows at once, before the chain answers.
      const known = await read(session);
      if (known.notes.length + known.requests.length > 0) setAccount(known);
      await session.discoverNotes();
      setAccount(await read(session));
    });
  };

  const readAgain = useEffectEvent(() => void refresh());
  useEffect(() => readAgain(), [session]);

  return { account: session ? account : null, task, refresh };
}
