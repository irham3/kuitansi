import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const steps = [
  {
    title: "Money goes in, in the open",
    body: "The payer deposits BNB into the pool. Anyone can see who deposited and how much. The pool's compliance provider approves it.",
    chain: ["Wallet", "shown"],
  },
  {
    title: "The payment happens inside",
    body: "The payer pays your invoice. A relayer submits it, and the chain shows no amount, no payer and no payee.",
    chain: ["Amount", "hidden"],
  },
  {
    title: "You prove only what you choose",
    body: "Either side saves a receipt file. A reader checks it against the chain in their browser and learns about that payment alone.",
    chain: ["Receipt", "one payment"],
  },
] as const;

export function Route() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".thread", { scaleY: 0, ease: "none", scrollTrigger: { trigger: ".steps", start: "top 75%", end: "bottom 65%", scrub: true } });
        for (const step of gsap.utils.toArray<HTMLElement>(".steps li")) {
          gsap.from(step.querySelector(".seal"), {
            scale: 1.6,
            rotate: -20,
            opacity: 0,
            duration: 0.4,
            ease: "power3.in",
            scrollTrigger: { trigger: step, start: "top 70%" },
          });
        }
      });
    },
    { scope: root },
  );

  return (
    <section className="route" ref={root}>
      <h2>Where your money goes, and who can see it</h2>
      <div className="track">
        <span className="thread" aria-hidden="true" />
        <ol className="steps">
          {steps.map((step) => (
            <li key={step.title}>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
              <p className={step.chain[1] === "shown" ? "seal open" : "seal"}>
                {step.chain[0]}: {step.chain[1]}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
