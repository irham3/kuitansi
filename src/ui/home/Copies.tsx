import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { copies } from "../desk/copies";
import { COPY, copyFrame, LAST, layOver, loadCopies, VIEW, type Kind } from "../desk/copyFilm";
import { exampleCode, type InvoiceText } from "../desk/example";
import { useStill } from "../smooth";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const readers = [
  ["Your client", "Reads your name, the job and the amount. A one-time code stands in for your wallet."],
  ["You", "See the payment arrive in the pool. The client's wallet is not on your copy."],
  ["Your accountant", "Gets a receipt for this one payment. Your balance and other clients are not in the file."],
  ["Everyone else", "Finds a transaction sent by a relayer, with no client, no payee and no amount."],
] as const;

/** At a whole number a copy is held up. Halfway between two, it lies on the pile. */
const stateAt = (at: number) => {
  const turn = gsap.utils.clamp(0, 3, Math.round(at) - 1);
  return { turn, raised: gsap.utils.clamp(0, 1, 1 - 2 * Math.abs(at - turn - 1)) };
};

export function Copies({ invoice }: { invoice: InvoiceText }) {
  const part = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const film = useRef<Partial<Record<Kind, HTMLImageElement[]>>>({});
  const place = useRef(0.55);
  const [turn, setTurn] = useState(0);
  const still = useStill();

  const show = useCallback(() => {
    const { turn: now, raised } = stateAt(place.current);
    const kind = copies[now]?.dark ? "dark" : "white";
    const n = Math.round(raised * LAST);
    const pen = picture.current?.getContext("2d");
    const image = film.current[kind]?.[n];
    const box = view.current;
    if (!pen || !box || !text.current || !image?.complete || !image.naturalWidth) return;
    pen.clearRect(0, 0, VIEW.w, VIEW.h);
    pen.drawImage(image, 0, 0, VIEW.w, VIEW.h);
    // The dark copy comes from under the pile, so its text waits until it is clear.
    const from = kind === "dark" ? 0.6 : 0.12;
    text.current.style.transform = layOver(kind, n, box.clientWidth, box.clientHeight);
    text.current.style.opacity = String(gsap.utils.clamp(0, 1, (raised - from) / 0.2));
    setTurn(now);
  }, []);

  const load = useCallback(
    (kind: Kind) => {
      if (film.current[kind]) return;
      film.current[kind] = loadCopies(kind);
      for (const image of film.current[kind]) image.addEventListener("load", show, { once: true });
    },
    [show],
  );

  // The dark copy comes last, so its pictures wait until the story has started.
  useEffect(() => {
    if (turn > 0) load("dark");
  }, [turn, load]);

  useEffect(() => {
    const box = view.current;
    if (!box) return;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        load("white");
      },
      { rootMargin: "900px" },
    );
    near.observe(box);
    const sizes = new ResizeObserver(show);
    sizes.observe(box);
    return () => {
      near.disconnect();
      sizes.disconnect();
    };
  }, [show, load]);

  useGSAP(
    () => {
      const scroll = { at: 0.55 };
      const story = gsap.timeline({
        defaults: { ease: "power1.inOut" },
        onUpdate: () => {
          place.current = scroll.at;
          show();
        },
        scrollTrigger: { trigger: part.current, pin: ".pin", start: "top top", end: "+=320%", scrub: still ? true : 0.4 },
      });
      story.to(scroll, { at: 1, duration: 0.4 }).to({}, { duration: 0.8 });
      for (const at of [2, 3, 4]) story.to(scroll, { at, duration: 1.1 }).to({}, { duration: 0.8 });
    },
    { scope: part, dependencies: [still, show], revertOnUpdate: true },
  );

  const copy = copies[turn];
  return (
    <section id="copies" className="copies" ref={part}>
      <div className="pin">
        <div className="pile" ref={view} aria-hidden="true">
          <img src={copyFrame("white", 0)} alt="" width={VIEW.w} height={VIEW.h} loading="lazy" />
          <canvas ref={picture} width={VIEW.w} height={VIEW.h} />
          <div ref={text} className={copy?.dark ? "copy dark" : "copy"} style={{ width: COPY.w, height: COPY.h }}>
            {copy?.dark ? <img src="/brand/partners/bnb-chain-logo.svg" alt="" width="165" height="29" /> : <span>{copy?.whose}</span>}
            <strong>{copy?.title}</strong>
            {copy?.rows(invoice, exampleCode).map(([label, value, ink]) => (
              <p key={label} className={ink}>
                <span>{label}</span>
                {value}
              </p>
            ))}
          </div>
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
