import * as THREE from "three";
import { chainLogo, copies, COPY, paintCopy } from "./copies";
import type { InvoiceText } from "./example";
import { closeRenderer, curled, deskMaterial, renderer, scrap, sheetOf, studio, sun, texture } from "./studio";

const WIDE = 3.3;
const TALL = (WIDE * COPY.h) / COPY.w;
/** How far a held copy moves toward the viewer: it clears the pile, and its size on screen stays the same. */
const NEAR = 0.18;

const smooth = (t: number) => THREE.MathUtils.smoothstep(t, 0, 1);

/** Four copies of one payment. `at` runs from 0 (a closed pad) to 4 (the last copy held up). */
export class PileScene {
  private readonly gl;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80);
  private readonly aim;
  private readonly sheets;
  private readonly sizes = new ResizeObserver(() => this.layout());
  private readonly sight = new IntersectionObserver(([entry]) => this.run(!!entry?.isIntersecting), { rootMargin: "200px" });
  private logo: HTMLImageElement | null = null;
  private facts: [InvoiceText, string] | null = null;
  private place = 0;
  private dirty = true;

  constructor(private readonly host: HTMLElement) {
    this.gl = renderer(host);
    this.aim = sun(this.scene, new THREE.Vector3(-0.75, 1.25, 0.55), 12, 2.7, 6);
    this.scene.environment = studio(this.gl);
    this.scene.environmentIntensity = 0.62;
    this.scene.background = new THREE.Color("#c9ced2");
    this.scene.fog = new THREE.Fog("#c9ced2", 24, 46);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), deskMaterial(14));
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.sheets = copies.map((copy) => {
      const { canvas } = sheetOf(COPY.w, COPY.h);
      const map = texture(canvas);
      const mesh = new THREE.Mesh(curled(WIDE, TALL, 0.13), new THREE.MeshStandardMaterial({ map, roughness: 0.92, side: THREE.DoubleSide }));
      mesh.castShadow = mesh.receiveShadow = true;
      this.scene.add(mesh);
      return { copy, canvas, map, mesh };
    });
    this.layout();
    this.sizes.observe(host);
    this.sight.observe(host);
    void chainLogo().then((logo) => {
      this.logo = logo;
      this.paint();
    });
  }

  set at(value: number) {
    this.place = value;
    this.dirty = true;
  }

  write(invoice: InvoiceText, code: string): void {
    this.facts = [invoice, code];
    this.paint();
  }

  dispose(): void {
    this.sizes.disconnect();
    this.sight.disconnect();
    scrap(this.scene);
    this.scene.environment?.dispose();
    closeRenderer(this.gl);
  }

  private paint(): void {
    if (!this.facts) return;
    for (const { copy, canvas, map } of this.sheets) {
      paintCopy(canvas, copy, ...this.facts, this.logo);
      map.needsUpdate = true;
    }
    this.dirty = true;
  }

  private run(visible: boolean): void {
    this.dirty = true;
    this.gl.setAnimationLoop(visible ? () => this.draw() : null);
  }

  private draw(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.pose();
    this.gl.render(this.scene, this.camera);
  }

  private layout(): void {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    const { camera } = this;
    const phone = w < 761;
    this.gl.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = phone || camera.aspect < 1.5 ? 27 : 24;
    camera.position.set(0, phone ? 11.6 : 9.2, phone ? 15 : 14.2);
    camera.lookAt(0, phone ? 3.75 : h < 560 ? 2.15 : 1.75, 0);
    camera.updateProjectionMatrix();
    this.aim(13, 13, new THREE.Vector3(1, 0, 0));
    this.dirty = true;
  }

  private pose(): void {
    const phone = this.host.clientWidth < 761;
    const short = this.host.clientHeight < 560;
    const x = phone ? 0 : 2.75;
    const open = smooth(this.place * 1.6);
    const last = this.sheets.length - 1;
    const shrink = short ? 0.2 : phone ? 0.06 : 0;
    const hold = phone ? new THREE.Vector3(0, 2.75, 0.2) : short ? new THREE.Vector3(x - 0.3, 2.3, -0.6) : new THREE.Vector3(x - 0.35, 2.22, -0.55);
    const facing = this.camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, phone ? 0.05 : -0.16, 0.012)));
    this.sheets.forEach(({ mesh }, i) => {
      const read = i < last ? smooth(this.place - i - 1) : 0;
      const lift = smooth(this.place - i) * (1 - read);
      const waiting = new THREE.Vector3(x + (phone ? 0 : (i - 1.5) * 0.07 * open), 0.06 + (last - i) * (0.012 + 0.34 * open), -0.2);
      const aside = new THREE.Vector3(x + (phone ? -0.15 : 1.5 - i * 0.12), 0.05 + (last - i) * 0.03, phone ? -5.2 : -4.6 + i * 0.2);
      mesh.position.copy(waiting).lerp(aside, read).lerp(hold, lift).lerp(this.camera.position, NEAR * lift);
      mesh.scale.setScalar((1 - shrink * lift) * (1 - NEAR * lift));
      mesh.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, phone ? 0.1 : 0.24 - read * 0.3)).slerp(facing, lift);
    });
  }
}
