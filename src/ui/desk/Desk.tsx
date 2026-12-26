import { motion } from "motion/react";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { isStill, useStill } from "../smooth";
import { paintImprint } from "./imprint";
import type { PadScene } from "./PadScene";

/** What the stamp says. A new object means a new press. */
export interface Ink {
  text: string;
}

interface Props {
  className: string;
  ink: Ink | null;
  /** Small line under the stamped word. */
  under: string;
  /** What is written on the pad, and what lies under the stamp's mark. */
  sheet: ReactNode;
  foot?: (busy: boolean) => ReactNode;
  /** The dark card beside the pad. `landed` turns true when the stamp touches the paper. */
  card: (landed: boolean) => ReactNode;
  children?: ReactNode;
  /** Called once the 3D desk is up, or has failed and the still picture stays. */
  onReady?: () => void;
}

/**
 * A pad and a card on a desk. The text is ordinary page text. Behind it lies a
 * still picture, which the 3D scene replaces once it has loaded.
 */
export function Desk({ className, ink, under, sheet, foot, card, children, onReady }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const slip = useRef<HTMLElement>(null);
  const mark = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PadScene | null>(null);
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pressed, setPressed] = useState<Ink | null>(null);
  const still = useStill();
  const landed = ink !== null && pressed === ink;
  const ready = useEffectEvent(() => onReady?.());

  useEffect(() => {
    let gone = false;
    const start = async () => {
      if (new URLSearchParams(location.search).has("flat")) return;
      const { PadScene } = await import("./PadScene");
      if (gone || !host.current || !pad.current || !slip.current || !mark.current) return;
      scene.current = new PadScene(host.current, { sheet: pad.current, card: slip.current, imprint: mark.current });
      setLive(true);
    };
    void start()
      .catch((cause: unknown) => console.warn("The 3D desk did not start, so the still picture stays.", cause))
      .then(() => {
        if (!gone) ready();
      });
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ink) return;
    let gone = false;
    const land = () => {
      if (!gone) setPressed(ink);
    };
    const press = () => {
      if (gone) return;
      if (!scene.current || isStill()) return land();
      setBusy(true);
      scene.current.press(land, () => setBusy(false));
    };
    const frame = requestAnimationFrame(press);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
  }, [ink]);

  const word = ink?.text ?? "PAID";
  useEffect(() => {
    const canvas = mark.current;
    if (!canvas) return;
    const draw = () => paintImprint(canvas, word, under);
    void document.fonts.load('800 20px "Schibsted Grotesk Variable"').then(draw, draw);
    const sizes = new ResizeObserver(draw);
    sizes.observe(canvas);
    return () => sizes.disconnect();
  }, [word, under]);

  return (
    <section className={live ? `${className} desk live` : `${className} desk`}>
      <div className="wood" aria-hidden="true">
        <img src="/desk/desk.webp" alt="" width="1600" height="1000" fetchPriority="high" />
        <div ref={host} className="scene" />
      </div>
      {children}
      <div ref={pad} className="sheet">
        {sheet}
        <motion.canvas
          ref={mark}
          className="imprint"
          width="720"
          height="300"
          aria-hidden="true"
          initial={false}
          animate={{ opacity: landed ? 0.92 : 0 }}
          transition={{ duration: still || landed ? 0 : 0.25 }}
        />
        {foot?.(busy)}
      </div>
      <div className="beside">
        <aside ref={slip} className="card">
          {card(landed)}
        </aside>
        <img className="stamp" src="/desk/stamp.webp" alt="" width="520" height="440" />
      </div>
    </section>
  );
}
