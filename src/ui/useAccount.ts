import type { Note, PoolSession } from "@0xbow/privacy-pools-v2-sdk";
import { useEffect, useEffectEvent, useState } from "react";
import { isBnb } from "../pool/bnb";
import { useLive } from "./useLive";
import { useTask } from "./useTask";
import type { Connected } from "./wallet";

export type PaymentRecord = NonNullable<Awaited<ReturnType<PoolSession["exportAccount"]>>["paymentRequests"]>[number];

export interface Account {
  notes: Note[];
  /** The payment behind each paid invoice, kept after the money is withdrawn. */
  paidBy: (request: PaymentRecord) => Note | undefined;
  requests: PaymentRecord[];
  /** When BNB Chain was last asked. Null while only this browser's own record is shown. */
  readAt: Date | null;
}

const held = new Set<string>(["ACTIVE", "PENDING", "REJECTED", "EXIT_PENDING"]);

async function open(session: PoolSession, readAt: Date | null): Promise<Account> {
  const { notes, paymentRequests = [] } = await session.exportAccount();
  return {
    paidBy: ({ noteAddressHashes }) =>
      notes
        .filter((note) => noteAddressHashes.includes(note.noteAddressHash) && note.txHash && BigInt(note.value) > 0n)
        .reduce<Note | undefined>((most, note) => (most && BigInt(most.value) >= BigInt(note.value) ? most : note), undefined),
    notes: notes.filter((note) => held.has(note.status) && isBnb(note.tokenId)),
    requests: [...paymentRequests].sort((a, b) => Number(BigInt(b.createdAt) - BigInt(a.createdAt))),
    readAt,
  };
}

/** What the wallet holds in the pool and which invoices it wrote, kept up to date while the page is open. */
export function useAccount(wallet: Connected | null) {
  const task = useTask();
  // The session is kept with its data, so one wallet's numbers never show under another.
  const [read, setRead] = useState<{ session: PoolSession; account: Account } | null>(null);
  const session = wallet?.registered ? wallet.session : null;

  const readChain = async () => {
    if (!session) return;
    await session.discoverNotes();
    setRead({ session, account: await open(session, new Date()) });
  };

  const refresh = async () => {
    if (!session) return;
    await task.run("Reading your account", async () => {
      // What this browser already knows shows at once, before the chain answers.
      const account = await open(session, null);
      if (account.notes.length + account.requests.length > 0) setRead((now) => (now?.session === session ? now : { session, account }));
      await readChain();
    });
  };

  const first = useEffectEvent(() => void refresh());
  useEffect(() => first(), [session]);
  useLive(readChain, session !== null);

  return { account: read && read.session === session ? read.account : null, task, refresh };
}
