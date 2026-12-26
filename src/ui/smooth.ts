import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useSyncExternalStore } from "react";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;

let still = false;
let lenis: Lenis | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const isStill = (): boolean => still;
/** True when the visitor asked for no motion, in their system or with the pause button. */
export const useStill = (): boolean => useSyncExternalStore(subscribe, isStill, () => false);

/** One scroll loop: Lenis runs on GSAP's ticker so ScrollTrigger sees the same frame. */
export function setStill(next: boolean): void {
  still = next;
  if (still) {
    lenis?.destroy();
    lenis = undefined;
  } else if (!lenis) {
    lenis = new Lenis({ autoRaf: false });
    lenis.on("scroll", ScrollTrigger.update);
  }
  listeners.forEach((listener) => listener());
}

export function startSmoothScroll(): void {
  gsap.ticker.add((seconds) => lenis?.raf(seconds * 1000));
  gsap.ticker.lagSmoothing(0);
  setStill(reducedMotion());
}

/** Goes to a section of the page, or to the top. */
export function scrollToPart(id: string): void {
  const target = id ? document.getElementById(id) : null;
  const top = target ? target.getBoundingClientRect().top + scrollY - (id === "copies" ? 0 : 56) : 0;
  if (!lenis) return scrollTo(0, top);
  // A page that just mounted has a new height, and Lenis measures late.
  lenis.resize();
  lenis.scrollTo(top, { immediate: !target });
}
