import corners from "./corners.json";

/** The size the text of a copy is laid out at, in the shape of the rendered sheet. */
export const COPY = { w: 470, h: 600 } as const;
/** The rendered picture, in its own pixels. */
export const VIEW = { w: 1000, h: 1150 } as const;

export type Kind = keyof typeof corners;
export const LAST = corners.white.length - 1;

export const copyFrame = (kind: Kind, n: number): string => `/desk/copies/${kind[0]}${String(n).padStart(2, "0")}.webp`;

/** Each picture is asked for once and kept. */
export function loadCopies(): Record<Kind, HTMLImageElement[]> {
  const film = (kind: Kind) => Array.from({ length: LAST + 1 }, (_, n) => Object.assign(new Image(), { src: copyFrame(kind, n) }));
  return { white: film("white"), dark: film("dark") };
}

/**
 * The CSS matrix that lays a flat COPY box over the four corners the sheet has
 * in one picture. Corners run clockwise from the top left, in percent.
 */
export function layOver(kind: Kind, n: number, width: number, height: number): string {
  const [[x0 = 0, y0 = 0] = [], [x1 = 0, y1 = 0] = [], [x2 = 0, y2 = 0] = [], [x3 = 0, y3 = 0] = []] = (corners[kind][n] ?? []).map(([x = 0, y = 0]) => [(x * width) / 100, (y * height) / 100]);
  const [dx1, dx2, dx3] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3];
  const [dy1, dy2, dy3] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const size = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / size;
  const h = (dx1 * dy3 - dx3 * dy1) / size;
  const across = [x1 - x0 + g * x1, y1 - y0 + g * y1, 0, g].map((v) => v / COPY.w);
  const down = [x3 - x0 + h * x3, y3 - y0 + h * y3, 0, h].map((v) => v / COPY.h);
  return `matrix3d(${[...across, ...down, 0, 0, 1, 0, x0, y0, 0, 1].join(",")})`;
}
