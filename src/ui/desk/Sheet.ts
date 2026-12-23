import * as THREE from "three";
import { canvas, SHEET } from "./paper";

export const PAPER = { w: 4.6, h: 2.9 } as const;

export function texture(source: HTMLCanvasElement): THREE.CanvasTexture<HTMLCanvasElement> {
  const map = new THREE.CanvasTexture(source);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** A sheet lying in x/z, bound at its left edge, that can roll up from the right. */
export class Sheet {
  readonly canvas = canvas(SHEET.w, SHEET.h);
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  curl = 0;
  flutter = 0;
  private readonly map = texture(this.canvas);
  private readonly flat: Float32Array;

  constructor() {
    const shape = new THREE.PlaneGeometry(PAPER.w, PAPER.h, 46, 8);
    shape.rotateX(-Math.PI / 2);
    shape.translate(PAPER.w / 2, 0, 0);
    this.flat = Float32Array.from(shape.getAttribute("position").array);
    this.mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.82, side: THREE.DoubleSide, alphaTest: 0.5 }));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  redrawn(): void {
    this.map.needsUpdate = true;
  }

  bend(): void {
    const points = this.mesh.geometry.getAttribute("position");
    const radius = Math.abs(this.curl) > 0.001 ? PAPER.w / (this.curl * 2.4) : 0;
    for (let i = 0; i < points.count; i++) {
      const u = this.flat[i * 3] ?? 0;
      const z = this.flat[i * 3 + 2] ?? 0;
      const corner = Math.max(0, (u / PAPER.w - 0.55) / 0.45) ** 2 * Math.max(0, z / PAPER.h + 0.5);
      const lift = this.flutter * corner;
      if (radius) points.setXYZ(i, radius * Math.sin(u / radius), lift + radius * (1 - Math.cos(u / radius)), z);
      else points.setXYZ(i, u, lift, z);
    }
    points.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
