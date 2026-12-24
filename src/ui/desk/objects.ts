import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { logoFace, logos } from "./logos";
import { canvas, context, drawLabel, noise, readers } from "./paper";
import { PAPER, texture } from "./Sheet";

const enamel = (color: string) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.2, roughness: 0.32, clearcoat: 1, side: THREE.DoubleSide });

function grain(): HTMLCanvasElement {
  const c = canvas(512, 512);
  const g = context(c);
  const random = noise(9);
  g.fillStyle = "#8a4b20";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    g.strokeStyle = `rgba(${random() > 0.5 ? "58,26,8" : "205,130,70"},${random() * 0.22})`;
    g.lineWidth = 0.6 + random() * 2.6;
    const x = random() * 512;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + random() * 18, 170, x - random() * 18, 340, x + random() * 8, 512);
    g.stroke();
  }
  return c;
}

export function materials() {
  const wood = new THREE.MeshPhysicalMaterial({ map: texture(grain()), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3 });
  return {
    wood,
    brass: new THREE.MeshStandardMaterial({ color: "#d9a441", metalness: 1, roughness: 0.24, envMapIntensity: 2.2 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#1b2f86", roughness: 0.7 }),
    red: enamel("#c22f1c"),
    felt: new THREE.MeshStandardMaterial({ color: "#182b63", roughness: 0.9 }),
  };
}
export type Materials = ReturnType<typeof materials>;

export function box(w: number, h: number, d: number, material: THREE.Material, radius = 0.06): THREE.Mesh {
  return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(radius, w / 2, h / 2, d / 2) * 0.99), material);
}

export function place<T extends THREE.Object3D>(object: T, x: number, y: number, z: number, parent: THREE.Object3D): T {
  object.position.set(x, y, z);
  object.traverse((part) => {
    if (part instanceof THREE.Mesh) part.castShadow = part.receiveShadow = true;
  });
  parent.add(object);
  return object;
}

function label(text: string, w: number, h: number, paper = "#fbf9f2", ink = "#15181e", left = 0): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> {
  const c = canvas(640, Math.round((640 * h) / w));
  drawLabel(c, text, paper, ink, left);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture(c), roughness: 0.8 }));
}

export function makeStamp(m: Materials): THREE.Group {
  const group = new THREE.Group();
  const profile = [[0, 0], [0.62, 0], [0.62, 0.1], [0.4, 0.2], [0.24, 0.44], [0.2, 0.72], [0.27, 0.92], [0.47, 1.14], [0.56, 1.42], [0.5, 1.7], [0.3, 1.9], [0, 1.96]].map(([x, y]) => new THREE.Vector2(x, y));
  place(box(1.72, 0.12, 0.8, m.rubber, 0.03), 0, 0.06, 0, group);
  place(box(1.86, 0.34, 0.94, m.wood, 0.07), 0, 0.29, 0, group);
  place(new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(70), 56), m.wood), 0, 0.45, 0, group);
  place(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 12, 48).rotateX(Math.PI / 2), m.brass), 0, 0.64, 0, group);
  return group;
}

export function makeBook(m: Materials): THREE.Group {
  const group = new THREE.Group();
  const edge = canvas(64, 128);
  const g = context(edge);
  const random = noise(5);
  g.fillStyle = "#efe9da";
  g.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 3) {
    g.fillStyle = ["#d8d1bf", "#eeb3c1", "#ecca5a", "#cfc7b2"][Math.floor(random() * 4)] ?? "#d8d1bf";
    g.fillRect(0, y, 64, 1.4);
  }
  place(box(6, 0.1, 3.2, new THREE.MeshStandardMaterial({ color: "#9b8259", roughness: 0.95 }), 0.04), 0, 0.05, 0, group);
  place(new THREE.Mesh(new THREE.BoxGeometry(5.66, 0.42, PAPER.h), new THREE.MeshStandardMaterial({ map: texture(edge), roughness: 0.9 })), 0.08, 0.31, 0, group);
  place(box(0.62, 0.62, 3.22, new THREE.MeshStandardMaterial({ color: "#10214f", roughness: 0.9 }), 0.07), -2.76, 0.32, 0, group);
  for (const z of [-0.8, 0.8]) place(box(0.05, 0.05, 0.42, m.brass, 0.02), -2.72, 0.64, z, group);
  readers.forEach((reader, index) => {
    const stub = new THREE.Mesh(new THREE.PlaneGeometry(0.72, PAPER.h), new THREE.MeshStandardMaterial({ color: reader.paper, roughness: 0.85, side: THREE.DoubleSide }));
    stub.rotation.x = -Math.PI / 2;
    place(stub, -2.1, 0.6 - index * 0.014, 0, group);
  });
  return group;
}

export function makeInkPad(m: Materials): THREE.Group {
  const group = new THREE.Group();
  place(box(2.7, 0.26, 1.7, m.red, 0.1), 0, 0.13, 0, group);
  place(box(2.4, 0.1, 1.4, m.felt, 0.04), 0, 0.27, 0, group);
  return group;
}

const POOL = { w: 4.9, d: 3.4, h: 1.25 } as const;
/** Where the client's coins and yours rest inside the pool. */
export const POOL_SEATS = { client: { x: -1.45, z: 0.75 }, you: { x: 1.45, z: 0.75 } } as const;

export function makePool(m: Materials) {
  const { w, d, h } = POOL;
  const group = new THREE.Group();
  const lid = new THREE.Group();
  place(box(w, 0.12, d, m.red), 0, 0.06, 0, group);
  for (const side of [-1, 1]) {
    place(box(0.1, h, d, m.red, 0.04), (side * (w - 0.1)) / 2, h / 2, 0, group);
    place(box(w, h, 0.1, m.red, 0.04), 0, h / 2, (side * (d - 0.1)) / 2, group);
  }
  place(new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.05, d - 0.2), m.felt), 0, 0.45, 0, group);
  for (const [text, x, z, width] of [["Your client", POOL_SEATS.client.x, 1.38, 1.7], ["You", POOL_SEATS.you.x, 1.38, 1.7], ["Other people", 0, -1.4, 1.9]] as const) {
    const tag = label(text, width, 0.4);
    tag.rotation.x = -Math.PI / 2;
    place(tag, x, 0.49, z, group);
  }
  place(label("Privacy Pools v2, one shared pool", 4.3, 0.56, "#fbf9f2", "#15181e", 70), 0, 0.62, d / 2 + 0.006, group);
  const maker = logoFace(logos.privacyPools, 0.42, 0.42);
  maker.position.set(-1.84, 0.62, d / 2 + 0.012);
  const crest = logoFace(logos.privacyPoolsLight, 1.5, 1.5);
  crest.geometry.rotateX(Math.PI / 2);
  crest.position.set(0, -0.09, d / 2 + 0.1);
  group.add(maker);
  lid.add(crest);
  place(box(w + 0.08, 0.16, d + 0.08, new THREE.MeshStandardMaterial({ color: "#a92716", roughness: 0.75 }), 0.07), 0, 0, d / 2, lid);
  place(new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 12, 40, Math.PI), m.brass), 0, 0.08, d / 2 + 0.3, lid);
  lid.position.set(0, h + 0.06, -d / 2);
  group.add(lid);

  const rim = new THREE.MeshStandardMaterial({ color: "#e0ab3d", metalness: 0.85, roughness: 0.3, envMapIntensity: 2 });
  const face = label("0.25", 0.9, 0.9, "#f0c14b", "#5a3a05").material;
  const disc = new THREE.CylinderGeometry(0.46, 0.46, 0.15, 48);
  const coins = [0, 1].map(() => place(new THREE.Mesh(disc, [rim, face, rim]), 0, 0, 0, group));
  coins.forEach((coin) => (coin.rotation.y = Math.PI / 2));
  const others = new THREE.MeshStandardMaterial({ color: "#8d96b5", metalness: 0.6, roughness: 0.45, envMapIntensity: 1.4 });
  const random = noise(31);
  for (let i = 0; i < 11; i++) place(new THREE.Mesh(disc, others), -1.8 + (i % 6) * 0.72 + random() * 0.12, i < 6 ? 0.55 : 0.7, -0.75 + random() * 0.4, group).scale.setScalar(0.82);
  return { group, lid, coins, crest };
}

export function makeLens(m: Materials, view: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  place(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.09, 18, 72).rotateX(Math.PI / 2), m.brass), 0, 0.3, 0, group);
  place(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.5, 8, 24).rotateZ(Math.PI / 2), m.wood), 1.95, 0.26, 0, group);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.9, 56).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: view, roughness: 0.05, clearcoat: 1, envMapIntensity: 0.5 }));
  glass.position.y = 0.3;
  group.add(glass);
  group.rotation.y = -2.2;
  glass.rotation.y = 2.24;
  return group;
}

/** Blue leather, with daylight from a window on it. */
export function makeDesktop(stations: readonly number[]): THREE.Group {
  const group = new THREE.Group();
  const skin = canvas(1024, 1024);
  const g = context(skin);
  const random = noise(9);
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 15000; i++) {
    const v = 228 + random() * 27;
    g.fillStyle = `rgba(${v},${v},${v},.5)`;
    g.beginPath();
    g.ellipse(random() * 1024, random() * 1024, 1 + random() * 5, 1 + random() * 3, random() * 3, 0, 7);
    g.fill();
  }
  const map = texture(skin);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(20, 20);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ color: "#143a86", map, bumpMap: map, bumpScale: 0.5, roughness: 0.8, envMapIntensity: 0.3 }));
  top.rotation.x = -Math.PI / 2;
  top.position.z = 27;
  top.receiveShadow = true;
  group.add(top);

  const panes = canvas(512, 512);
  const p = context(panes);
  p.fillStyle = "#000";
  p.fillRect(0, 0, 512, 512);
  p.filter = "blur(9px)";
  p.fillStyle = "#fff";
  p.translate(256, 256);
  p.transform(1, 0, -0.45, 1, 0, 0);
  for (const x of [-150, -48, 54]) for (const y of [-170, -20]) p.fillRect(x, y, 86, 130);
  const light = new THREE.MeshBasicMaterial({ color: "#ffe6b0", alphaMap: new THREE.CanvasTexture(panes), transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const z of stations) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(19, 15), light);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(3, 0.02, z);
    group.add(patch);
  }
  return group;
}
