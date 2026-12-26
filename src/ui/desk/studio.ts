import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { noise } from "./noise";

export function sheetOf(w: number, h: number) {
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser cannot draw on a canvas.");
  return { canvas, pen };
}

export function texture(canvas: HTMLCanvasElement, colour = true): THREE.CanvasTexture {
  const map = new THREE.CanvasTexture(canvas);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** Fine grain used as a bump, so light picks out paper and desk. */
export function grain(amount: number, seed: number, fibres = 0): THREE.CanvasTexture {
  const size = 512;
  const { canvas, pen } = sheetOf(size, size);
  const next = noise(seed);
  const data = pen.createImageData(size, size);
  for (let i = 0; i < data.data.length; i += 4) {
    data.data.fill(128 + (next() - 0.5) * amount, i, i + 3);
    data.data[i + 3] = 255;
  }
  pen.putImageData(data, 0, 0);
  for (let i = 0; i < fibres; i++) {
    const x = next() * size;
    const y = next() * size;
    pen.strokeStyle = `rgba(${next() > 0.5 ? "255,255,255" : "0,0,0"},${next() * 0.2})`;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + (next() - 0.5) * 50, y + (next() - 0.5) * 50, x + (next() - 0.5) * 80, y + (next() - 0.5) * 80);
    pen.stroke();
  }
  const map = texture(canvas, false);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function renderer(host: HTMLElement): THREE.WebGLRenderer {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.toneMapping = THREE.NeutralToneMapping;
  host.append(gl.domElement);
  return gl;
}

/** Soft boxes for metal and lacquer to reflect. */
export function studio(gl: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#5c636b");
  const lamps = [
    [5, 9, -9, 4, 5, 9],
    [2, 10, 8, -2, 5, 3.4],
    [8, 3, 0, 9, 3, 3],
    [4, 4, 2, -4, 10, 1.6],
  ] as const;
  for (const [w, h, x, y, z, power] of lamps) {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power * 1.03), side: THREE.DoubleSide }));
    lamp.position.set(x, y, z);
    lamp.lookAt(0, 0, 0);
    room.add(lamp);
  }
  const maker = new THREE.PMREMGenerator(gl);
  const map = maker.fromScene(room, 0.02).texture;
  maker.dispose();
  scrap(room);
  return map;
}

/** Window light: several slightly moved suns give a shadow that softens with distance. */
export function sun(scene: THREE.Scene, direction: THREE.Vector3, size: number, power: number, count: number) {
  const next = noise(77);
  const suns = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const spread = i ? 0.075 * (0.55 + next() * 0.45) : 0;
    const light = new THREE.DirectionalLight("#fffaf2", power / count);
    light.castShadow = true;
    light.shadow.mapSize.set(1536, 1536);
    light.shadow.radius = 3;
    light.shadow.bias = -0.0008;
    light.shadow.normalBias = size * 0.0012;
    scene.add(light, light.target);
    return { light, from: direction.clone().normalize().add(new THREE.Vector3(Math.cos(angle) * spread, Math.sin(angle) * spread, 0)) };
  });
  return (w: number, h: number, centre = new THREE.Vector3()) => {
    const reach = Math.hypot(w, h) * 0.56;
    for (const { light, from } of suns) {
      light.target.position.copy(centre);
      light.position.copy(from).multiplyScalar(reach * 2.4).add(centre);
      Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: reach * 0.3, far: reach * 5 });
      light.shadow.camera.updateProjectionMatrix();
    }
  };
}

/** Hand stamp standing on +z with its rubber at z = 0. One unit is one pixel. */
export function stamp(): THREE.Group {
  const group = new THREE.Group();
  const add = (shape: THREE.BufferGeometry, material: THREE.Material, z: number) => {
    const part = new THREE.Mesh(shape, material);
    part.position.z = z;
    part.castShadow = part.receiveShadow = true;
    group.add(part);
  };
  const lacquer = new THREE.MeshPhysicalMaterial({ color: "#1a1c1f", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
  const steel = new THREE.MeshStandardMaterial({ color: "#c9ced3", metalness: 1, roughness: 0.28 });
  add(new RoundedBoxGeometry(118, 50, 7, 3, 1.5), new THREE.MeshStandardMaterial({ color: "#5d6268", roughness: 0.95 }), 3.5);
  add(new RoundedBoxGeometry(124, 56, 11, 4, 2), steel, 12);
  add(new RoundedBoxGeometry(120, 52, 20, 5, 7), lacquer, 27);
  const profile = [[0, 34], [20, 34], [21, 39], [14, 47], [11, 60], [11.5, 78], [17, 94], [25, 110], [28, 126], [24.5, 142], [14, 152], [0, 155]] as const;
  const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)));
  add(new THREE.LatheGeometry(curve.getPoints(70), 64).rotateX(Math.PI / 2), lacquer, 0);
  add(new THREE.TorusGeometry(15.5, 3.4, 14, 60), steel, 45);
  return group;
}

/** A sheet whose lower right corner lifts a little. */
export function curled(w: number, h: number, lift: number): THREE.PlaneGeometry {
  const shape = new THREE.PlaneGeometry(w, h, 40, 60);
  const at = shape.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const across = at.getX(i) / w + 0.5;
    const down = 0.5 - at.getY(i) / h;
    at.setZ(i, lift * Math.max(0, (across * 0.55 + down - 1.12) / 0.43) ** 2.4);
  }
  shape.computeVertexNormals();
  return shape;
}

export function deskMaterial(tiles: number): THREE.MeshStandardMaterial {
  const bump = grain(60, 3);
  bump.repeat.set(tiles, tiles);
  return new THREE.MeshStandardMaterial({ color: "#c4c9ce", roughness: 0.86, bumpMap: bump, bumpScale: 1.5 });
}

/** Frees everything a scene holds on the graphics card. */
export function scrap(root: THREE.Object3D): void {
  root.traverse((item) => {
    if (item instanceof THREE.DirectionalLight) item.dispose();
    if (!(item instanceof THREE.Mesh)) return;
    const { geometry, material } = item as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
    geometry.dispose();
    for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
    material.dispose();
  });
}

/** Removes a renderer and its canvas, and gives the WebGL context back. */
export function closeRenderer(gl: THREE.WebGLRenderer): void {
  gl.setAnimationLoop(null);
  gl.dispose();
  gl.forceContextLoss();
  gl.domElement.remove();
}
