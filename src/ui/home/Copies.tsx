import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { chainLogo, copies, COPY, paintCopy } from "../desk/copies";
import { exampleCode, type InvoiceText } from "../desk/example";
import type { PileScene } from "../desk/PileScene";
import { useStill } from "../smooth";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const readers = [
  ["Your client", "Reads your name, the job and the amount. A one-time code replaces your wallet"],
  ["You", "See the payment arrive in the pool. The client's wallet is not on your copy"],
  ["Your accountant", "Gets a receipt for this one payment. Your balance and other clients are not in the file"],
  ["Everyone else", "Finds a transaction sent by a relayer. No client, no payee and no amount"],
] as const;

export function Copies({ invoice }: { invoice: InvoiceText }) {
  const part = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const pile = useRef<PileScene | null>(null);
  const place = useRef(0.35);
  const [turn, setTurn] = useState(0);
  const [live, setLive] = useState(false);
  const still = useStill();

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    let gone = false;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        if (new URLSearchParams(location.search).has("flat")) return;
        import("../desk/PileScene")
          .then(({ PileScene }) => {
            if (gone) return;
            pile.current = new PileScene(box);
            pile.current.at = place.current;
            setLive(true);
          })
          .catch((cause: unknown) => console.warn("The 3D copies did not start, so the flat ones stay.", cause));
      },
      { rootMargin: "900px" },
    );
    near.observe(box);
    return () => {
      gone = true;
      near.disconnect();
      pile.current?.dispose();
      pile.current = null;
    };
  }, []);

  useEffect(() => {
    if (live) return pile.current?.write(invoice, exampleCode);
    const canvas = flat.current;
    const copy = copies[turn];
    if (!canvas || !copy) return;
    let gone = false;
    void Promise.all([chainLogo(), document.fonts.load('700 20px "Schibsted Grotesk Variable"'), document.fonts.load('600 20px "Reddit Mono Variable"')]).then(([logo]) => {
      if (!gone) paintCopy(canvas, copy, invoice, exampleCode, logo);
    });
    return () => {
      gone = true;
    };
  }, [invoice, live, turn]);

  useGSAP(
    () => {
      const scroll = { at: 0.35 };
      const story = gsap.timeline({
        defaults: { ease: "power1.inOut" },
        onUpdate: () => {
          place.current = scroll.at;
          if (pile.current) pile.current.at = scroll.at;
          setTurn(gsap.utils.clamp(0, 3, Math.ceil(scroll.at - 0.4) - 1));
        },
        scrollTrigger: { trigger: part.current, pin: ".pin", start: "top top", end: "+=340%", scrub: still ? true : 0.5 },
      });
      for (const at of [1, 2, 3, 4]) story.to(scroll, { at, duration: 1 }).to({}, { duration: 0.8 });
    },
    { scope: part, dependencies: [still], revertOnUpdate: true },
  );

  return (
    <section id="copies" className={live ? "copies live" : "copies"} ref={part}>
      <div className="pin">
        <div className="pile" aria-hidden="true">
          <canvas ref={flat} className="flat" width={COPY.w} height={COPY.h} />
          <div ref={host} className="scene" />
        </div>
        <div className="steps-say">
          <h2>One payment, and each reader gets their own copy</h2>
          <div className="turns">
            {readers.map(([name, note], i) => (
              <motion.article key={name} initial={false} animate={{ opacity: i === turn ? 1 : 0, y: i === turn ? 0 : i < turn ? -14 : 14 }} transition={{ duration: 0.28, delay: i === turn ? 0.1 : 0 }}>
                <h3>{name}</h3>
                <p>{note}</p>
              </motion.article>
            ))}
          </div>
          <p className="key">
            <i />
            Blue ink is what your client can read
          </p>
        </div>
      </div>
    </section>
  );
}
