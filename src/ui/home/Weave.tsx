import { useEffect, useRef } from "react";
import { reducedMotion } from "../smooth";

const vertex = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

// Security paper, as printed on receipt books: two wave families and a rosette.
// The rosette is the pool. Notes are bright while outside it and vanish into the
// weave once inside, which is what the pool does to a payment.
const fragment = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
uniform vec3 pool; // centre x, centre y, radius, in pixels
out vec4 color;

float line(float distance) {
  return 1.0 - smoothstep(0.0, 1.5, abs(distance) / max(fwidth(distance), 1e-4));
}

float wave(float x, float row) {
  return row * 34.0 + 11.0 * sin(x * 0.012 + row * 0.55 + time * 0.12) + 6.0 * sin(x * 0.031 - row * 0.9);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec3 paper = vec3(0.051, 0.141, 0.322);
  vec3 ink = vec3(0.45, 0.56, 0.83);

  float weave = 0.0;
  float row = floor(p.y / 34.0);
  for (float i = -1.0; i <= 1.0; i++) {
    // Plain pixel distance: a screen-space derivative would jump between rows.
    weave = max(weave, 1.0 - smoothstep(0.0, 1.5, abs(p.y - wave(p.x, row + i))));
  }
  float strength = weave * 0.2;

  vec2 from = p - pool.xy;
  float r = length(from);
  float angle = atan(from.y, from.x);
  for (float ring = 0.0; ring < 7.0; ring++) {
    float base = pool.z * (0.42 + ring * 0.095);
    float petals = base + pool.z * 0.07 * sin(angle * 18.0 + ring * 0.9 + time * (0.1 + ring * 0.015));
    strength = max(strength, line(r - petals) * 0.36);
  }

  float inside = 1.0 - smoothstep(pool.z * 0.75, pool.z * 1.15, r);
  for (float n = 0.0; n < 6.0; n++) {
    float lane = floor(size.y / 34.0 * fract(0.13 + n * 0.381));
    float x = mod(time * (26.0 + n * 3.0) + n * size.x * 0.217, size.x);
    vec2 offset = abs(p - vec2(x, wave(x, lane))) - vec2(9.0, 4.0);
    float note = 1.0 - smoothstep(0.0, 1.0, max(offset.x, offset.y));
    strength = max(strength, note * (1.0 - inside) * 0.85);
  }

  color = vec4(mix(paper, ink, strength), 1.0);
}`;

function compile(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Decorative canvas behind the hero. Without WebGL2 the CSS pattern under it shows. */
export function Weave() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
    const program = gl && compile(gl);
    if (!canvas || !gl || !program) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const [size, time, pool] = [uniform("size"), uniform("time"), uniform("pool")];

    const still = reducedMotion();
    let frame = 0;
    let visible = true;
    const draw = (milliseconds: number) => {
      gl.uniform1f(time, still ? 8 : milliseconds / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still && visible) frame = requestAnimationFrame(draw);
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };

    const resize = new ResizeObserver(() => {
      const scale = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      // Centre the pool behind the receipt: right of the text, or low on a phone.
      const wide = canvas.clientWidth >= 896;
      const radius = Math.min(canvas.width, canvas.height) * (wide ? 0.62 : 0.7);
      gl.uniform3f(pool, canvas.width * (wide ? 0.66 : 0.5), canvas.height * (wide ? 0.5 : 0.76), radius);
      restart();
    });
    resize.observe(canvas);
    const inView = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) restart();
    });
    inView.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      inView.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="weave" aria-hidden="true" />;
}
