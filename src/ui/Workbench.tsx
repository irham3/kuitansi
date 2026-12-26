import type { ComponentProps, ReactNode } from "react";
import { Desk } from "./desk/Desk";

type Props = Omit<ComponentProps<typeof Desk>, "className" | "children" | "onReady"> & { head: ReactNode; children: ReactNode };

/** An app page: what to do on the left, the paper it is about on the desk at the right. */
export function Workbench({ head, children, ...desk }: Props) {
  return (
    <div className="workbench">
      <div className="work-head">{head}</div>
      <Desk className="work-desk" {...desk} />
      <div className="work">{children}</div>
    </div>
  );
}
