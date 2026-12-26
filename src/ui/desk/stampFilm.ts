import gsap from "gsap";

const LAST = 12;
/** The picture is 18 cm wide and the rubber face 5.9 cm, both as modelled. */
const FACE = 5.9 / 18;

export const stampFrame = (n: number): string => `/desk/press/f${String(n).padStart(2, "0")}.webp`;

let film: Promise<HTMLImageElement[]> | undefined;

/** Loads the pictures of the stamp standing up and pressing, in order. Asked for once, at the first press. */
export function loadFilm(): Promise<HTMLImageElement[]> {
  film ??= Promise.all(
    Array.from({ length: LAST + 1 }, async (_, n) => {
      const image = new Image();
      image.src = stampFrame(n);
      await image.decode();
      return image;
    }),
  );
  return film;
}

/** The pictures if they arrive in time. A slow connection gets the mark without the movement. */
export async function filmInTime(): Promise<HTMLImageElement[] | null> {
  const late = new Promise<null>((give) => setTimeout(give, 1500, null));
  return Promise.race([loadFilm(), late]).catch((cause: unknown) => {
    console.warn("The stamp pictures did not load, so the mark appears without them.", cause);
    return null;
  });
}

/** Carries the stamp to the mark, presses, and lays it back where it was. */
export function press(box: HTMLElement, canvas: HTMLCanvasElement, film: HTMLImageElement[], mark: HTMLElement, land: () => void, done: () => void): gsap.core.Timeline {
  const pen = canvas.getContext("2d");
  const from = box.getBoundingClientRect();
  const to = mark.getBoundingClientRect();
  const away = { x: to.x + to.width / 2 - from.x - from.width / 2, y: to.y + to.height / 2 - from.y - from.height / 2, size: (to.width * 0.86) / (canvas.clientWidth * FACE) };
  const play = { at: 0 };
  const draw = () => {
    const image = film[Math.round(play.at)];
    if (!pen || !image) return;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(image, 0, 0, canvas.width, canvas.height);
    const way = gsap.parseEase("sine.inOut")(Math.min(1, play.at / LAST / 0.8));
    gsap.set(canvas, { x: away.x * way, y: away.y * way, scale: 1 + (away.size - 1) * way });
  };
  draw();
  const finish = () => {
    box.classList.remove("moving");
    gsap.set(canvas, { clearProps: "transform" });
    done();
  };
  box.classList.add("moving");
  return gsap
    .timeline({ onUpdate: draw, onComplete: finish, onInterrupt: finish })
    .to(play, { at: LAST, duration: 0.62, ease: "power2.in" })
    .call(land)
    .to(play, { at: 0, duration: 0.85, ease: "power2.inOut" }, "+=0.14");
}
