import gsap from "gsap";
import * as THREE from "three";
import { closeRenderer, curled, deskMaterial, grain, renderer, scrap, sheetOf, stamp, studio, sun, texture } from "./studio";

const EYE = 2100;

interface Places {
  sheet: HTMLElement;
  card: HTMLElement;
  imprint: HTMLElement;
}

/**
 * The desk seen from above. World units are page pixels, so the pad, the card
 * and the stamp sit exactly where the layout puts the text that lies on them.
 */
export class PadScene {
  private readonly gl;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 100, 6000);
  private readonly aim;
  private readonly pad = new THREE.Group();
  private readonly slip = new THREE.Group();
  private readonly stamp = stamp();
  private readonly pane = sheetOf(2, 2);
  private readonly paneMap = texture(this.pane.canvas);
  private readonly light = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: this.paneMap, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, toneMapped: false, depthTest: false }),
  );
  private readonly paper;
  private readonly under;
  private readonly board;
  private readonly slipInk;
  private readonly steel = new THREE.MeshStandardMaterial({ color: "#b9bfc5", metalness: 1, roughness: 0.33 });
  private readonly pose = { x: 0, y: 0, z: 0, up: 0 };
  private readonly rest = { x: 0, y: 0, z: 0 };
  private readonly target = { x: 0, y: 0 };
  private readonly lying = new THREE.Quaternion();
  private readonly upright = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.1));
  private readonly sizes = new ResizeObserver(() => this.layout());
  private readonly sight = new IntersectionObserver(([entry]) => this.run(!!entry?.isIntersecting));
  private w = 0;
  private h = 0;
  private moving: gsap.core.Timeline | null = null;
  private dirty = true;

  constructor(
    private readonly host: HTMLElement,
    private readonly places: Places,
  ) {
    this.gl = renderer(host);
    this.scene.environment = studio(this.gl);
    this.scene.environmentIntensity = 0.62;
    this.aim = sun(this.scene, new THREE.Vector3(-0.72, 0.52, 1), 1000, 2.75, 7);
    const bump = grain(34, 9, 900);
    const matt = (color: string, bumpScale: number, roughness = 0.93) => new THREE.MeshStandardMaterial({ color, roughness, bumpMap: bump, bumpScale, side: THREE.DoubleSide });
    this.paper = matt("#f8f9f9", 0.7);
    this.board = matt("#363b41", 1, 0.8);
    this.slipInk = matt("#1c2024", 0.8, 0.78);
    this.under = ["#dfe3e6", "#cfd4d9", "#e6e9eb"].map((color) => matt(color, 0.7));
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), deskMaterial(20));
    desk.position.z = -26;
    desk.receiveShadow = true;
    this.light.renderOrder = 9;
    this.light.position.z = 1;
    this.scene.add(desk, this.pad, this.slip, this.stamp, this.light);
    this.layout();
    for (const item of [host, places.sheet, places.card]) this.sizes.observe(item);
    this.sight.observe(host);
  }

  /** Lifts the stamp, presses it where the mark belongs, and puts it back. */
  press(landed: () => void, done: () => void): void {
    this.moving?.progress(1);
    const { pose, rest, target } = this;
    this.moving = gsap
      .timeline({
        onUpdate: () => void (this.dirty = true),
        onComplete: () => {
          this.moving = null;
          this.dirty = true;
          done();
        },
      })
      .to(pose, { z: 150, up: 1, duration: 0.55, ease: "power2.inOut" })
      .to(pose, { x: target.x, y: target.y, duration: 0.62, ease: "power3.inOut" }, 0.12)
      .to(pose, { z: 0.5, duration: 0.15, ease: "power3.in", onComplete: landed })
      .to(pose, { z: 150, duration: 0.42, ease: "power2.out" }, "+=.12")
      .to(pose, { x: rest.x, y: rest.y, duration: 0.7, ease: "power3.inOut" }, "-=.22")
      .to(pose, { up: 0, duration: 0.55, ease: "power2.inOut" }, "-=.5")
      .to(pose, { z: rest.z, duration: 0.35, ease: "power2.in" }, "-=.3");
  }

  dispose(): void {
    this.moving?.kill();
    this.sizes.disconnect();
    this.sight.disconnect();
    for (const material of [this.paper, this.board, this.slipInk, this.steel, ...this.under]) material.dispose();
    scrap(this.scene);
    this.scene.environment?.dispose();
    closeRenderer(this.gl);
  }

  private run(visible: boolean): void {
    this.dirty = true;
    this.gl.setAnimationLoop(visible ? () => this.draw() : null);
  }

  private draw(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.stamp.position.set(this.pose.x, this.pose.y, this.pose.z);
    this.stamp.quaternion.copy(this.lying).slerp(this.upright, this.pose.up);
    this.gl.render(this.scene, this.camera);
  }

  /** An element's centre and size, measured from the middle of the desk. */
  private placeOf(element: HTMLElement) {
    const desk = this.host.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return { x: box.left - desk.left + box.width / 2 - this.w / 2, y: this.h / 2 - (box.top - desk.top + box.height / 2), w: box.width, h: box.height };
  }

  private layout(): void {
    const w = (this.w = this.host.clientWidth);
    const h = (this.h = this.host.clientHeight);
    if (!w || !h) return;
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / EYE));
    this.camera.position.set(0, 0, EYE);
    this.camera.updateProjectionMatrix();
    this.aim(w, h);
    const sheet = this.placeOf(this.places.sheet);
    const card = this.placeOf(this.places.card);
    this.buildPad(sheet);
    this.empty(this.slip);
    this.slip.position.set(card.x, card.y, 0);
    this.box(this.slip, this.slipInk, [card.w, card.h, 7], [0, 0, -21]);
    this.paintLight();
    this.placeStamp(card);
    this.dirty = true;
    this.draw();
  }

  private empty(group: THREE.Group): void {
    for (const item of group.children) if (item instanceof THREE.Mesh) (item.geometry as THREE.BufferGeometry).dispose();
    group.clear();
  }

  private box(to: THREE.Group, material: THREE.Material, size: [number, number, number], at: [number, number, number]): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    to.add(mesh);
  }

  private buildPad({ x, y, w, h }: { x: number; y: number; w: number; h: number }): void {
    const { pad, board } = this;
    this.empty(pad);
    pad.position.set(x, y, 0);
    this.box(pad, board, [w + 10, h + 10, 6], [0, -2, -23]);
    const slipped = [[3.4, -3.6], [-1.6, -1.8], [1.4, -4.8]] as const;
    this.under.forEach((material, i) => this.box(pad, material, [w, h, 4.6], [slipped[i]![0], slipped[i]![1], -17 + i * 5]));
    const top = new THREE.Mesh(curled(w, h, 12), this.paper);
    top.castShadow = top.receiveShadow = true;
    pad.add(top);
    const clamp = Math.min(34, h * 0.06);
    const edge = h / 2 - clamp / 2 + 5;
    this.box(pad, board, [w + 10, clamp, 15], [0, edge, 6]);
    for (const side of [-0.3, 0.3]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(clamp * 0.24, clamp * 0.24, 3, 40).rotateX(Math.PI / 2), this.steel);
      screw.position.set(side * w, edge, 14.5);
      screw.castShadow = true;
      pad.add(screw);
    }
  }

  private placeStamp(card: { x: number; y: number; w: number; h: number }): void {
    const phone = innerWidth < 761;
    const under = card.y - card.h / 2;
    const scale = phone ? 0.6 : THREE.MathUtils.clamp(Math.min((this.h / 2 + under - 56) / 165, card.w / 165), 0.42, 1.35);
    const turn = phone ? 1.5 : 0.62;
    const along = new THREE.Vector3(Math.cos(turn), Math.sin(turn), 0);
    const middle = phone ? { x: this.w / 2 - 46, y: card.y } : { x: card.x, y: (under - this.h / 2 + 40) / 2 };
    this.stamp.scale.setScalar(scale);
    Object.assign(this.rest, { x: middle.x - along.x * 76 * scale, y: middle.y - along.y * 76 * scale, z: 28 * scale - 26 });
    this.lying.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-along.y, along.x, 0), new THREE.Vector3(0, 0, 1), along));
    const { x, y } = this.placeOf(this.places.imprint);
    Object.assign(this.target, { x, y });
    if (!this.moving) Object.assign(this.pose, this.rest, { up: 0 });
  }

  /** The window's pattern of light, kept off the headline column. */
  private paintLight(): void {
    const { canvas, pen } = this.pane;
    const w = (canvas.width = Math.round(this.w / 2));
    const h = (canvas.height = Math.round(this.h / 2));
    const wide = innerWidth > 760;
    const hero = wide && this.w > innerWidth * 0.8;
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, w, h);
    pen.filter = `blur(${Math.round(h / 60)}px)`;
    pen.save();
    pen.translate(w * (hero ? 0.74 : 0.5), h * 0.42);
    pen.transform(1, -0.36, 0.3, 1, 0, 0);
    pen.fillStyle = wide ? "#b9bfc7" : "#d2d6db";
    const size = wide ? h : h * 0.5;
    const pane = [size * 0.47, size * 0.42] as const;
    pen.beginPath();
    pen.rect(-w * 2, -h * 3, w * 4, h * 6);
    for (const [x, y] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) pen.rect(x * pane[0] * 1.09, y * pane[1] * 1.1, ...pane);
    pen.fill("evenodd");
    pen.restore();
    pen.filter = "none";
    if (hero) {
      const calm = pen.createLinearGradient(w * 0.3, 0, w * 0.46, 0);
      calm.addColorStop(0, "#e9ebedff");
      calm.addColorStop(1, "#e9ebed00");
      pen.fillStyle = calm;
      pen.fillRect(0, 0, w, h);
    }
    this.paneMap.dispose();
    this.paneMap.needsUpdate = true;
    this.light.scale.set(this.w, this.h, 1);
  }
}
