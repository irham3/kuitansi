import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { checkSample } from "../desk/sampleCheck";
import { exampleInvoice, getDesk, showOnDesk, travel, useOnDesk } from "../desk/state";
import { CheckStation } from "../home/CheckStation";
import { Hero } from "../home/Hero";
import { Limits } from "../home/Limits";
import { PoolStation } from "../home/PoolStation";
import { reducedMotion } from "../smooth";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const start = { view: "home", station: 0, invoice: exampleInvoice, mark: "none", reader: "client", pool: 0, check: checkSample(5) } as const;

export default function Home() {
  const page = useRef<HTMLDivElement>(null);
  useOnDesk(start);

  useGSAP(
    () => {
      const still = reducedMotion();
      const go = (at: number) => {
        travel.at = still ? Math.round(at) : at;
        const station = Math.round(at) as 0 | 1 | 2;
        if (getDesk().view === "home" && getDesk().station !== station) showOnDesk({ station });
      };
      ScrollTrigger.create({ trigger: "#how", start: "top 88%", end: "top top", onUpdate: (self) => go(self.progress) });
      ScrollTrigger.create({ trigger: "#check", start: "top 88%", end: "top top", onUpdate: (self) => (self.progress > 0 || travel.at > 1) && go(1 + self.progress) });
      ScrollTrigger.create({ trigger: "#limits", start: "top top", end: "max", onToggle: (self) => (travel.covered = self.isActive) });
      if (!still) gsap.from(".ledger", { rotate: -2.4, y: 120, ease: "none", scrollTrigger: { trigger: "#limits", start: "top bottom", end: "top 25%", scrub: 0.6 } });
      return () => Object.assign(travel, { at: 0, covered: false });
    },
    { scope: page },
  );

  return (
    <div ref={page} className="home">
      <Hero />
      <PoolStation />
      <CheckStation />
      <Limits />
    </div>
  );
}
