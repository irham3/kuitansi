import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/reddit-mono/wght.css";
import "lenis/dist/lenis.css";
import "./theme.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { startSmoothScroll } from "./smooth";

startSmoothScroll();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
