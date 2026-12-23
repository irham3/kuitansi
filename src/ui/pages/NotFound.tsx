import { exampleOnDesk, useOnDesk } from "../desk/state";

export default function NotFound() {
  useOnDesk(exampleOnDesk);
  return (
    <>
      <h1>This page is not in the book</h1>
      <p>The address is mistyped or the page is gone. Your funds and invoices are not affected.</p>
      <p>
        <a href="#/">Go to the front page</a> or <a href="#/request">create an invoice</a>
      </p>
    </>
  );
}
