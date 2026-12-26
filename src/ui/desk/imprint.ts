import { noise } from "./noise";

/** Draws a rubber stamp's mark. The small line is left out where it would be too small to read. */
export function paintImprint(canvas: HTMLCanvasElement, text: string, under: string): void {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const { width: w, height: h } = canvas;
  const readable = (13 * w) / Math.max(1, canvas.clientWidth);
  const small = Math.max(39, readable);
  const both = under !== "" && small <= 46;
  pen.globalCompositeOperation = "source-over";
  pen.clearRect(0, 0, w, h);
  pen.save();
  pen.translate(w / 2, h / 2);
  pen.rotate(-0.1);
  pen.strokeStyle = pen.fillStyle = "#23282e";
  pen.lineWidth = 11;
  pen.beginPath();
  pen.roundRect(-300, -112, 600, 224, 14);
  pen.stroke();
  pen.textAlign = "center";
  const write = (line: string, y: number, size: number, weight: number) => {
    do pen.font = `${weight} ${size--}px "Schibsted Grotesk Variable"`;
    while (pen.measureText(line).width > 550 && size > 20);
    pen.fillText(line, 0, y);
  };
  write(text, both ? 26 : text.length > 5 ? 34 : 58, both ? 128 : 168, 800);
  if (both) write(under, 83, small, 650);
  pen.restore();
  // Worn rubber leaves gaps.
  pen.globalCompositeOperation = "destination-out";
  const next = noise(40);
  for (let i = 0; i < 2600; i++) {
    pen.globalAlpha = next() * 0.55;
    pen.beginPath();
    pen.arc(next() * w, next() * h, next() * 2.3, 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
}
