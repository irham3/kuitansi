import type { Note, PrepareTransferResult } from "@0xbow/privacy-pools-v2-sdk";
import { receiptSchema, type Receipt } from "../core/receipt";
import { BNB } from "./bnb";

type NoteFields = Pick<Note, "commitment" | "value" | "tokenId" | "label" | "noteAddressHash">;

function build(note: NoteFields, txHash: string, memo: string, owner?: Pick<Note, "ownerAddress" | "noteSecret">): Receipt {
  return receiptSchema.parse({
    type: "privacy-pools-v2-payment-receipt",
    version: "1",
    pool: { chainId: BNB.chainId, poolAddress: BNB.deployment.poolAddress, tokenId: note.tokenId },
    payment: { txHash, memo },
    note: {
      commitment: note.commitment,
      value: note.value,
      tokenId: note.tokenId,
      label: note.label,
      noteAddressHash: note.noteAddressHash,
      ownerAddress: owner?.ownerAddress,
      noteSecret: owner?.noteSecret,
    },
  });
}

/** For the sender of an invoice payment. Call with the prepared transfer. */
export function payerReceipt(prepared: PrepareTransferResult, txHash: string, memo: string): Receipt {
  const note = prepared.executeOptions.recipientPendingNotes[0];
  if (!note) throw new Error("Transfer has no recipient note");
  return build(note, txHash, memo);
}

/** For the owner of a received note, from their own account export. */
export function payeeReceipt(note: Note, memo: string): Receipt {
  if (!note.txHash) throw new Error("Note has no transaction yet");
  return build(note, note.txHash, memo, note);
}
