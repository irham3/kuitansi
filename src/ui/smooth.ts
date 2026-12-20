import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis: Lenis | undefined;

/** One scroll loop: Lenis runs on GSAP's ticker so ScrollTrigger sees the same frame. */
export function startSmoothScroll(): void {
  if (reducedMotion()) return;
  lenis = new Lenis({ autoRaf: false });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((seconds) => lenis?.raf(seconds * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function toTop(): void {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else scrollTo(0, 0);
}
