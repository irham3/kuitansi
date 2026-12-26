import { PublicRecord } from "../desk/Card";
import { SheetHead, SheetLine } from "../desk/Sheet";
import { Workbench } from "../Workbench";

const lost = { text: "NOT FOUND" };

export default function NotFound() {
  return (
    <Workbench
      head={
        <>
          <h1>This page does not exist</h1>
          <p>The address is mistyped or the page is gone. Your funds and invoices are not affected.</p>
        </>
      }
      ink={lost}
      under=""
      sheet={
        <>
          <SheetHead title="No page here" whose="" />
          <SheetLine label="Address" plain>{location.hash}</SheetLine>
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
