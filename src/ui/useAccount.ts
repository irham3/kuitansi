import type { Note, PoolSession } from "@0xbow/privacy-pools-v2-sdk";
import { useEffect, useEffectEvent, useState } from "react";
import { parseEther } from "viem";
import { isBnb } from "../pool/bnb";
import { estimateFee, withMargin } from "../pool/relay";
import { useLive } from "./useLive";
import { useTask } from "./useTask";
import type { Connected } from "./wallet";

export type PaymentRecord = NonNullable<Awaited<ReturnType<PoolSession["exportAccount"]>>["paymentRequests"]>[number];

export interface Account {
  notes: Note[];
  /** The payment behind each paid invoice, kept after the money is withdrawn. */
  paidBy: (request: PaymentRecord) => Note | undefined;
  requests: PaymentRecord[];
  /** A sum up to this size costs more to withdraw than it holds. */
  tooSmall: bigint;
  /** When BNB Chain was last asked. Null while only this browser's own record is shown. */
  readAt: Date | null;
}

/** Only sums under this can be smaller than a relayer's fee, so only they need a quote. */
const CHANGE = parseEther("0.001");

async function smallestWorthMoving(notes: Note[]): Promise<bigint> {
  const change = notes.find((note) => note.status === "ACTIVE" && BigInt(note.value) < CHANGE);
  if (!change) return 0n;
  return estimateFee("receive", BigInt(change.value)).then(withMargin, (cause: unknown) => {
    console.warn("No fee quote, so small sums keep their button", cause);
    return 0n;
  });
}

const held = new Set<string>(["ACTIVE", "PENDING", "REJECTED", "EXIT_PENDING"]);

async function open(session: PoolSession, readAt: Date | null): Promise<Account> {
  const { notes, paymentRequests = [] } = await session.exportAccount();
  const mine = notes.filter((note) => held.has(note.status) && isBnb(note.tokenId));
  return {
    tooSmall: readAt ? await smallestWorthMoving(mine) : 0n,
    paidBy: ({ noteAddressHashes }) =>
      notes
        .filter((note) => noteAddressHashes.includes(note.noteAddressHash) && note.txHash && BigInt(note.value) > 0n)
        .reduce<Note | undefined>((most, note) => (most && BigInt(most.value) >= BigInt(note.value) ? most : note), undefined),
    notes: mine,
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
