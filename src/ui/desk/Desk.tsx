import { useEffect, useRef, useState, type PointerEvent } from "react";
import { reducedMotion } from "../smooth";
import { FlatDesk } from "./FlatDesk";
import { paperFonts } from "./paper";
import type { Scene } from "./Scene";
import { getDesk, onDesk, showOnDesk, useDesk } from "./state";

/** The desk behind every page. The 3D scene loads after the page is readable. */
export function Desk() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const [mode, setMode] = useState<"waiting" | "scene" | "flat">("waiting");
  const state = useDesk();

  useEffect(() => {
    let gone = false;
    const start = async () => {
      await Promise.all(paperFonts.map((font) => document.fonts.load(font)));
      if (new URLSearchParams(location.search).has("flat")) throw new Error("The flat desk was asked for.");
      const { Scene } = await import("./Scene");
      if (gone || !host.current) return;
      scene.current = new Scene(host.current, getDesk(), reducedMotion());
      setMode("scene");
    };
    start().catch(() => {
      if (!gone) setMode("flat");
    });
    const stop = onDesk(() => scene.current?.apply(getDesk()));
    const resize = () => scene.current?.resize();
    addEventListener("resize", resize);
    return () => {
      gone = true;
      stop();
      removeEventListener("resize", resize);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  const under = (event: PointerEvent): string =>
    scene.current?.pick((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2) ?? "";
  const canStamp = state.view === "home" && state.station === 0 && state.mark === "none";

  return (
    <div
      className="desk"
      aria-hidden="true"
      onPointerMove={(event) => {
        event.currentTarget.style.cursor = under(event) === "stamp" && canStamp ? "pointer" : "";
      }}
      onPointerUp={(event) => {
        if (canStamp && under(event) === "stamp") showOnDesk({ mark: "paid" });
      }}
    >
      <div ref={host} className="scene" />
      {mode === "flat" && <FlatDesk state={state} />}
    </div>
  );
}
