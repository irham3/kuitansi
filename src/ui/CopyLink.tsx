import { useState } from "react";

/** Copies a link, and shows it for copying by hand when the browser refuses. */
export function CopyLink({ link, quiet }: { link: string; quiet?: boolean }) {
  const [state, setState] = useState<"" | "copied" | "refused">("");
  const copy = () => navigator.clipboard.writeText(link).then(() => setState("copied"), () => setState("refused"));
  return (
    <>
      <button type="button" className={quiet ? "quiet" : "btn"} onClick={() => void copy()}>
        {state === "copied" ? "Copied" : "Copy link"}
      </button>
      {state === "refused" && quiet && <code className="link">{link}</code>}
    </>
  );
}
