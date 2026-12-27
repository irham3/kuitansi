import { LocalStorageService, type IStorageService } from "@0xbow/privacy-pools-v2-sdk";

interface Requests {
  requests: { paymentId: string }[];
}

const holdsRequests = (value: unknown): value is Requests =>
  typeof value === "object" && value !== null && "requests" in value && Array.isArray(value.requests);

/**
 * Every tab writes the whole list of invoices it knows. An invoice from another tab is added back,
 * because its secret exists nowhere else and without it the payment cannot be collected.
 */
export function keepEveryRequest(stored: unknown, next: unknown): unknown {
  if (!holdsRequests(stored) || !holdsRequests(next)) return next;
  const known = new Set(next.requests.map((one) => one.paymentId));
  return { ...next, requests: [...next.requests, ...stored.requests.filter((one) => !known.has(one.paymentId))] };
}

/** The SDK's own browser storage, safe with several tabs open. */
export function browserStorage(owner: string): IStorageService {
  const inner = new LocalStorageService({ prefix: `kuitansi-${owner.toLowerCase()}` });
  return {
    get: (key) => inner.get(key),
    set: async (key, value) => inner.set(key, keepEveryRequest(await inner.get(key), value)),
    delete: (key) => inner.delete(key),
    clear: () => inner.clear(),
  };
}
