// asn1.js asks Node's `vm` only to give constructors a name, inside a try block.
// The browser polyfill for it calls eval, so this stand-in refuses instead.
export function runInThisContext(): never {
  throw new Error("vm is not available in the browser");
}
