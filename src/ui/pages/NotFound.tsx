import { PublicRecord } from "../desk/Card";
import { SheetHead, SheetLine } from "../desk/Sheet";
import { Workbench } from "../Workbench";

export default function NotFound() {
  return (
    <Workbench
      head={
        <>
          <h1>This page does not exist</h1>
          <p>The address is mistyped or the page is gone. Your funds and invoices are not affected</p>
        </>
      }
      ink={lost}
      under=""
      sheet={
        <>
          <SheetHead title="Invoice" whose="No such page" />
          <SheetLine label="Billed by" plain>Nobody</SheetLine>
          <SheetLine label="For" plain>Nothing</SheetLine>
          <SheetLine label="Pay to" plain>Nowhere</SheetLine>
        </>
      }
      card={() => <PublicRecord paid={false} />}
    >
      <div className="go">
        <a className="btn" href="#/">
          Go to the front page
        </a>
        <a href="#/request">Write an invoice</a>
      </div>
    </Workbench>
  );
}

const lost = { text: "NOT FOUND" };
