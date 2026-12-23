import { useEffect, useRef } from "react";
import { canvas, drawCheck, drawInvoice, drawRecord, RECORD, recordFor, SHEET } from "./paper";
import { isExample, type DeskState } from "./state";

type Draw = (target: HTMLCanvasElement) => void;

function Paper({ draw, size }: { draw: Draw; size: { w: number; h: number } }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sheet = canvas(size.w, size.h);
    draw(sheet);
    host.current?.replaceChildren(sheet);
  });
  return <div ref={host} />;
}

/** The same sheets without WebGL: nothing moves, everything stays readable. */
export function FlatDesk({ state }: { state: DeskState }) {
  const { view, station, check } = state;
  if (view === "check" || (view === "home" && station === 2)) {
    return <div className="flat">{check && <Paper size={SHEET} draw={(c) => drawCheck(c, check)} />}</div>;
  }
  if (view === "home" && station === 1) {
    return (
      <div className="flat">
        <Paper size={{ w: RECORD.w, h: RECORD.tall }} draw={(c) => drawRecord(c, recordFor(state.pool, true))} />
      </div>
    );
  }
  return (
    <div className="flat">
      <Paper size={SHEET} draw={(c) => drawInvoice(c, state.reader, state.invoice, state.mark, isExample(state.invoice))} />
      <Paper size={{ w: RECORD.w, h: RECORD.short }} draw={(c) => drawRecord(c, recordFor(state.mark === "paid" ? 2 : 0, false))} />
    </div>
  );
}
