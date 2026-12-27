import { BNB } from "../pool/bnb";

export function TxLink({ hash }: { hash: string }) {
  return (
    <a href={`${BNB.explorer}/tx/${hash}`} target="_blank" rel="noreferrer">
      See the transaction
    </a>
  );
}
