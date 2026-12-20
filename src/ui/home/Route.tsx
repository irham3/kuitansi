import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, useState } from "react";
import { Flow } from "./Flow";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const steps = [
  {
    title: "Deposits are public",
    body: "The payer deposits BNB into the pool. Anyone can see which wallet deposited and how much. The pool's compliance provider approves it.",
  },
  {
    title: "The payment happens inside",
    body: "The payer pays your invoice from that deposit. A relayer submits it, and the chain shows no amount, no payer and no payee.",
  },
  {
    title: "You prove only what you choose",
    body: "Either side saves a receipt file. A reader checks it against the chain in their browser and learns about that payment alone.",
  },
] as const;

export function Route() {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>(".steps li").forEach((item, index) => {
        ScrollTrigger.create({
          trigger: item,
          start: "top 65%",
          end: "bottom 65%",
          onToggle: (self) => {
            if (self.isActive) setStep(index);
          },
        });
      });
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".thread", { scaleY: 0, ease: "none", scrollTrigger: { trigger: ".steps", start: "top 65%", end: "bottom 65%", scrub: true } });
      });
    },
    { scope: root },
  );

  return (
    <section className="route" ref={root}>
      <h2>Where your money goes, and who can see it</h2>
      <div className="story">
        <Flow step={step} />
        <div className="track">
          <span className="thread" aria-hidden="true" />
          <ol className="steps">
            {steps.map((item, index) => (
              <li key={item.title} aria-current={index === step ? "step" : undefined}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
