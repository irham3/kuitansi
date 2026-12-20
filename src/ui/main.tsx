import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/atkinson-hyperlegible-mono/wght.css";
import "lenis/dist/lenis.css";
import "./theme.css";
import Lenis from "lenis";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) new Lenis({ autoRaf: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
