/** Repeatable noise, so paper looks the same on every load. */
export const noise = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
