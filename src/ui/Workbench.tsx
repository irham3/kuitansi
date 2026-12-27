import type { ComponentProps, ReactNode } from "react";
import { Desk } from "./desk/Desk";

type Props = Omit<ComponentProps<typeof Desk>, "className" | "children" | "onReady"> & { head: ReactNode; /** True while the visitor writes on the paper itself. Otherwise a phone shows the next step before the paper. */ onPaper?: boolean; children: ReactNode };

/** An app page: what to do on the left, the paper it is about on the desk at the right. */
export function Workbench({ head, onPaper, children, ...desk }: Props) {
  return (
    <div className={onPaper ? "workbench" : "workbench act"}>
      <div className="work-head">{head}</div>
      <Desk className="work-desk" {...desk} />
      <div className="work">{children}</div>
    </div>
  );
}
