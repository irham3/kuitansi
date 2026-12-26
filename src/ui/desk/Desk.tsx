import { motion } from "motion/react";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { isStill, useStill } from "../smooth";
import { paintImprint } from "./imprint";
import { loadFilm, press, stampFrame } from "./stampFilm";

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
  /** Called once the stamp can move, or its pictures have failed. */
  onReady?: () => void;
}

/**
 * A pad, a card and a stamp on a desk. The objects are rendered pictures and the
 * text on them is ordinary page text.
 */
export function Desk({ className, ink, under, sheet, foot, card, children, onReady }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const moving = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLCanvasElement>(null);
  const film = useRef<HTMLImageElement[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [pressed, setPressed] = useState<Ink | null>(null);
  const still = useStill();
  const landed = ink !== null && pressed === ink;
  const ready = useEffectEvent(() => onReady?.());

  useEffect(() => {
    let gone = false;
    void loadFilm()
      .then((pictures) => {
        film.current = pictures;
      })
      .catch((cause: unknown) => console.warn("The stamp pictures did not load, so the mark appears without them.", cause))
      .then(() => {
        if (!gone) ready();
      });
    return () => {
      gone = true;
    };
  }, []);

  useEffect(() => {
    if (!ink) return;
    let run: gsap.core.Timeline | undefined;
    const frame = requestAnimationFrame(() => {
      const land = () => setPressed(ink);
      if (!film.current || isStill() || !box.current || !moving.current || !mark.current) return land();
      setBusy(true);
      run = press(box.current, moving.current, film.current, mark.current, land, () => setBusy(false));
    });
    return () => {
      cancelAnimationFrame(frame);
      // Stopping halfway puts the stamp back through onInterrupt.
      run?.kill();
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
    <section className={`${className} desk`}>
      <img className="wood" src="/desk/desk.webp" alt="" width="1600" height="999" fetchPriority="high" />
      {children}
      <div className="sheet">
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
        <aside className="card">
          {card(landed)}
        </aside>
        <div ref={box} className="stamp" aria-hidden="true">
          <img src={stampFrame(0)} alt="" width="1334" height="1334" fetchPriority="high" onError={(e) => (e.currentTarget.hidden = true)} />
          <canvas ref={moving} width="900" height="900" />
        </div>
      </div>
    </section>
  );
}
