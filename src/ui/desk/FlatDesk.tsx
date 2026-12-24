import { useEffect, useRef } from "react";
import { loadLogo, logos } from "./logos";
import { canvas, context, drawCheck, drawInvoice, drawRecord, RECORD, RECORD_LOGO, recordFor, SHEET, type RecordLine } from "./paper";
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

function drawPublicRecord(c: HTMLCanvasElement, lines: RecordLine[]): void {
  drawRecord(c, lines);
  const { x, y, w, h } = RECORD_LOGO;
  void loadLogo(logos.bnbChain).then(
    (image) => context(c).drawImage(image, x, y, w, h),
    () => context(c).fillText("On BNB Chain", x, 246),
  );
}

/** The same sheets without WebGL: nothing moves, everything stays readable. */
export function FlatDesk({ state }: { state: DeskState }) {
  const { view, station, check } = state;
  if (view === "check" || (view === "home" && station === 2)) {
    return <div className="flat"><Paper size={SHEET} draw={(c) => drawCheck(c, check)} /></div>;
  }
  if (view === "home" && station === 1) {
    return (
      <div className="flat">
        <Paper size={{ w: RECORD.w, h: RECORD.tall }} draw={(c) => drawPublicRecord(c, recordFor(state.pool, true))} />
      </div>
    );
  }
  return (
    <div className="flat">
      <Paper size={SHEET} draw={(c) => drawInvoice(c, state.reader, state.invoice, state.mark, isExample(state.invoice))} />
      <Paper size={{ w: RECORD.w, h: RECORD.short }} draw={(c) => drawPublicRecord(c, recordFor(state.mark === "paid" ? 2 : 0, false))} />
    </div>
  );
}
