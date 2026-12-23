import { renderToString } from "react-dom/server";
import App from "./App";

/** Runs at build time only. */
export const frontPage = (): string => renderToString(<App />);
