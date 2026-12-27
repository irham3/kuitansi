import { decodeDraft, type Draft as DraftInvoice } from "../../core/invoice";
import { PublicRecord } from "../desk/Card";
import { Amount, SheetHead, SheetLine } from "../desk/Sheet";
import { Workbench } from "../Workbench";

const mark = { text: "DRAFT" };

function read(code: string): DraftInvoice | null {
  try {
    return decodeDraft(code);
  } catch {
    return null;
  }
}

/** What a client sees when an invoice was written without a wallet. */
export default function Draft({ code }: { code: string }) {
  const draft = read(code);
  if (!draft)
    return (
      <section className="broken">
        <h1>This link is damaged</h1>
        <p>Ask for the invoice again. The end of the link may be missing.</p>
        <a className="btn" href="#/request">
          Write an invoice
        </a>
      </section>
    );
  return (
    <Workbench
      head={
        <>
          <h1>A draft invoice from {draft.from}</h1>
          <p>You can read it but not pay it yet. {draft.from} still has to connect a wallet and send you the final link.</p>
        </>
      }
      ink={mark}
      under="not payable yet"
      sheet={
        <>
          <SheetHead title="Invoice" whose="Your copy" />
          <SheetLine label="Billed by">{draft.from}</SheetLine>
          <SheetLine label="For">{draft.memo || "No description"}</SheetLine>
          <SheetLine label="Pay to" plain>
            Added with the final link
          </SheetLine>
          <Amount value={draft.amount} />
        </>
      }
      card={() => <PublicRecord paid={false} />}
    >
      <div className="go">
        <a className="btn" href="#/docs?to=pay">
          See how paying works
        </a>
        <a href={`#/request?i=${code}`}>This is mine, finish it</a>
      </div>
    </Workbench>
  );
}
