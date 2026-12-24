import gsap from "gsap";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { box, makeBook, makeDesktop, makeInkPad, makeLens, makePool, makeStamp, materials, place, POOL_SEATS } from "./objects";
import { logoFace, logos } from "./logos";
import { canvas, drawCheck, drawInvoice, drawLens, drawRecord, readers, RECORD, RECORD_LOGO, recordFor } from "./paper";
import { Sheet, texture } from "./Sheet";
import { isExample, travel, type CheckText, type DeskState, type ReaderId } from "./state";

const POOL_Z = 27;
const CHECK_Z = 54;
const STAMP_REST = { x: 4.45, y: 0.31, z: -0.75, turn: -0.16 };

interface Pose {
  x: number;
  z: number;
  /** Desk width that must fit across the screen. */
  fit: number;
  pitch: number;
  /** Shift of the picture, as a share of the screen. */
  sx: number;
  sy: number;
}
const wide: Record<"invoice" | "pool" | "check" | "app" | "audit", Pose> = {
  invoice: { x: 1.15, z: 0.95, fit: 14.4, pitch: 1.0, sx: 0.19, sy: -0.03 },
  pool: { x: 1.5, z: POOL_Z - 0.1, fit: 20, pitch: 0.95, sx: 0.18, sy: 0.02 },
  check: { x: 0.75, z: CHECK_Z + 0.25, fit: 13.8, pitch: 1.02, sx: 0.19, sy: 0.01 },
  app: { x: 1.15, z: 0.75, fit: 16.2, pitch: 1.1, sx: 0.22, sy: 0 },
  audit: { x: 1.05, z: CHECK_Z + 0.25, fit: 15.6, pitch: 1.05, sx: 0.22, sy: 0 },
};
const tall: typeof wide = {
  invoice: { x: 0.3, z: 1.2, fit: 7.2, pitch: 1.1, sx: 0, sy: 0.025 },
  pool: { x: 0.0, z: POOL_Z + 1.5, fit: 6.7, pitch: 1.05, sx: 0, sy: 0.15 },
  check: { x: 0.2, z: CHECK_Z + 0.2, fit: 6.5, pitch: 1.05, sx: 0, sy: 0.2 },
  app: { x: 0.1, z: 0.2, fit: 6.5, pitch: 1.15, sx: 0, sy: -0.23 },
  audit: { x: 0.2, z: CHECK_Z + 0.3, fit: 6.8, pitch: 1.1, sx: 0, sy: -0.23 },
};

const appPlace = ({ view }: DeskState) => ({ at: view === "home" ? 0 : 1, audit: view === "check" ? 1 : 0 });

export class Scene {
  private readonly renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 120);
  private readonly sun = new THREE.DirectionalLight("#fff1d8", 2.5);
  private readonly m = materials();
  private readonly sheets = new Map(readers.map((reader) => [reader.id, new Sheet()]));
  private readonly record = canvas(RECORD.w, RECORD.short);
  private readonly recordMap = texture(this.record);
  private readonly poolRecord = canvas(RECORD.w, RECORD.tall);
  private readonly poolRecordMap = texture(this.poolRecord);
  private readonly stamp = makeStamp(this.m);
  private readonly checkStamp = makeStamp(this.m);
  private readonly pool = makePool(this.m);
  private readonly checkSheet = new Sheet();
  private readonly lens = canvas(512, 512);
  private readonly lensMap = texture(this.lens);
  private readonly app = { at: 0, audit: 0 };
  private readonly shake = { v: 0 };
  private readonly pointer = new THREE.Vector2();
  private readonly sway = new THREE.Vector2();
  private readonly began = performance.now();
  private out: ReaderId | null = null;
  private busy: gsap.core.Timeline | null = null;
  private raf = 0;
  private shown: DeskState;

  constructor(private readonly host: HTMLElement, state: DeskState, private readonly still: boolean) {
    this.shown = state;
    const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 2 : 1.6));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    host.append(r.domElement);
    this.scene.background = new THREE.Color("#173f8c");
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    this.build();
    this.write(state);
    this.drawRecords(state);
    this.drawCheck(state.check);
    Object.assign(this.app, appPlace(state));
    if (state.reader !== "client") this.tear(state.reader);
    this.setPool(state.pool, true);
    this.resize();
    this.loop();
  }

  private build(): void {
    this.scene.add(new THREE.HemisphereLight("#eaf2ff", "#34508f", 0.75), this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 5;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    Object.assign(this.sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 50 });
    this.scene.add(makeDesktop([0, POOL_Z, CHECK_Z]), makeBook(this.m));
    readers.forEach(({ id }, index) => {
      const sheet = this.sheets.get(id)!;
      sheet.mesh.name = id;
      sheet.mesh.position.set(-1.72, 0.602 - index * 0.014, 0);
      this.scene.add(sheet.mesh);
    });
    const pad = place(makeInkPad(this.m), STAMP_REST.x, 0, STAMP_REST.z - 0.05, this.scene);
    pad.rotation.y = STAMP_REST.turn;
    pad.visible = !this.narrow;
    this.stamp.name = "stamp";
    this.stamp.scale.setScalar(0.85);
    this.stamp.position.set(STAMP_REST.x, STAMP_REST.y, STAMP_REST.z);
    this.stamp.rotation.y = STAMP_REST.turn;
    this.scene.add(this.stamp);

    const card = (map: THREE.CanvasTexture<HTMLCanvasElement>, w: number, x: number, z: number, turn: number) => {
      const d = (w * map.image.height) / RECORD.w;
      const mesh = box(w, 0.05, d, new THREE.MeshStandardMaterial({ color: "#1b2140", roughness: 0.85 }), 0.02);
      place(mesh, x, 0.03, z, this.scene).rotation.y = turn;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.85 }));
      face.position.y = 0.028;
      face.receiveShadow = true;
      const unit = w / RECORD.w;
      const logo = logoFace(logos.bnbChain, RECORD_LOGO.w * unit, RECORD_LOGO.h * unit);
      logo.geometry.rotateX(-Math.PI / 2);
      logo.position.set((RECORD_LOGO.x + RECORD_LOGO.w / 2) * unit - w / 2, 0.034, (RECORD_LOGO.y + RECORD_LOGO.h / 2) * unit - d / 2);
      mesh.add(face, logo);
    };
    card(this.recordMap, 5.8, 0.45, 2.75, -0.03);
    card(this.poolRecordMap, 5.4, this.narrow ? 0.1 : 4.95, POOL_Z + (this.narrow ? 3.75 : 0.4), this.narrow ? 0.02 : -0.07);

    this.pool.group.position.set(this.narrow ? 0 : -0.9, 0, POOL_Z - 0.2);
    this.pool.group.rotation.y = this.narrow ? 0.05 : 0.12;
    // On a phone the page's button lies over the lid and would cut the logo.
    if (this.narrow) this.pool.lid.remove(this.pool.crest);
    this.scene.add(this.pool.group);

    const board = place(box(5.3, 0.06, 3.5, this.m.wood, 0.03), 0.05, 0, CHECK_Z, this.scene);
    board.rotation.y = this.checkSheet.mesh.rotation.y = 0.05;
    this.checkSheet.mesh.position.set(-2.3, 0.04, CHECK_Z + 0.08);
    this.scene.add(this.checkSheet.mesh);
    place(box(1.5, 0.12, 0.42, this.m.brass, 0.05), 0.75, 0.1, CHECK_Z - 1.6, this.scene);
    const lens = makeLens(this.m, this.lensMap);
    lens.position.set(-1.15, 0.02, CHECK_Z + 1.02);
    this.scene.add(lens);
    this.checkStamp.position.set(3.75, 0, CHECK_Z + 0.2);
    this.checkStamp.rotation.y = 0.3;
    this.scene.add(this.checkStamp);
  }

  /** Moves the desk from what it shows to what the page asks for. */
  apply(next: DeskState): void {
    const before = this.shown;
    this.shown = next;
    if (next.view !== before.view) gsap.to(this.app, { ...appPlace(next), duration: this.still ? 0 : 1, ease: "power3.inOut", overwrite: true });
    if (next.mark !== before.mark && next.mark !== "none") this.press(next);
    else if (next.invoice !== before.invoice || next.mark !== before.mark) {
      this.write(next);
      this.drawRecords(next);
    }
    if (next.reader !== before.reader) this.tear(next.reader);
    if (next.pool !== before.pool) this.setPool(next.pool, next.pool === 0);
    if (next.check !== before.check) this.showCheck(next.check, next.check !== null && before.check?.ok !== next.check.ok);
  }

  private write(state: DeskState): void {
    for (const [id, sheet] of this.sheets) {
      drawInvoice(sheet.canvas, id, state.invoice, state.mark, isExample(state.invoice));
      sheet.redrawn();
    }
  }
  private drawRecords(state: DeskState): void {
    drawRecord(this.record, recordFor(state.mark === "paid" ? 2 : 0, false));
    this.recordMap.needsUpdate = true;
  }
  private drawCheck(check: CheckText | null): void {
    drawCheck(this.checkSheet.canvas, check);
    this.checkSheet.redrawn();
    drawLens(this.lens, check);
    this.lensMap.needsUpdate = true;
  }

  private play(timeline: gsap.core.Timeline): void {
    this.busy?.progress(1);
    this.busy = timeline;
    if (this.still) timeline.progress(1);
  }

  private press(state: DeskState): void {
    const p = this.stamp.position;
    const r = this.stamp.rotation;
    const mark = () => {
      this.write(state);
      this.drawRecords(state);
    };
    this.play(
      gsap
        .timeline()
        .to(p, { y: 2.4, duration: 0.28, ease: "power2.out" })
        .to(p, { x: 1.82, z: 0.93, duration: 0.38, ease: "power2.inOut" }, "-=.12")
        .to(r, { y: 0.13, duration: 0.38 }, "<")
        .to(p, { y: 0.7, duration: 0.12, ease: "power4.in", onComplete: mark })
        .to(this.shake, { v: 1, duration: 0.03 })
        .to(this.shake, { v: 0, duration: 0.4, ease: "power2.out" })
        .to(p, { y: 2.3, duration: 0.3, ease: "power2.out" }, "<.1")
        .to(p, { x: STAMP_REST.x, z: STAMP_REST.z, duration: 0.45, ease: "power2.inOut" }, "-=.1")
        .to(r, { y: STAMP_REST.turn, duration: 0.45 }, "<")
        .to(p, { y: STAMP_REST.y, duration: 0.18, ease: "power2.in" }),
    );
  }

  /** Lifts a reader's copy out of the book and lays it on top. The client's copy is the top sheet. */
  private tear(id: ReaderId): void {
    const timeline = gsap.timeline();
    const back = this.out;
    this.out = id === "client" ? null : id;
    if (back) {
      const { position, rotation } = this.sheets.get(back)!.mesh;
      const home = 0.602 - readers.findIndex((reader) => reader.id === back) * 0.014;
      timeline
        .to(position, { x: 5, y: 1.6, z: -2.4, duration: 0.32, ease: "power2.in" }, 0)
        .to(rotation, { y: -0.5, duration: 0.32 }, 0)
        .set(position, { x: -1.72, y: home, z: 0 })
        .set(rotation, { y: 0 });
    }
    if (this.out) {
      const sheet = this.sheets.get(id)!;
      timeline
        .to(sheet, { curl: 1, duration: 0.34, ease: "power2.in" }, 0.02)
        .to(sheet.mesh.position, { x: -1.3, y: 1.4, duration: 0.24, ease: "power2.out" }, ">-0.08")
        .to(sheet, { curl: 0, duration: 0.55, ease: "back.out(1.4)" }, "<")
        .to(sheet.mesh.position, { x: -1.66, y: 0.7, z: 0.1, duration: 0.5, ease: "power3.out" }, ">-0.4")
        .to(sheet.mesh.rotation, { y: 0.02, duration: 0.4 }, "<");
    }
    this.play(timeline);
  }

  private setPool(step: DeskState["pool"], instant: boolean): void {
    const { lid, coins } = this.pool;
    const show = () => {
      drawRecord(this.poolRecord, recordFor(step, true));
      this.poolRecordMap.needsUpdate = true;
    };
    const timeline = gsap.timeline();
    if (step === 0) {
      lid.rotation.x = -1.62;
      coins.forEach((coin, i) => coin.position.set(-1.9 + i * 1.02, 0.09, 2.25));
      show();
      return;
    }
    if (step === 1) {
      coins.forEach((coin, i) => {
        timeline
          .to(coin.position, { ...POOL_SEATS.client, duration: 0.6, ease: "power1.inOut" }, i * 0.16)
          .to(coin.position, { y: 2.3, duration: 0.3, ease: "power2.out" }, "<")
          .to(coin.position, { y: 0.56 + i * 0.16, duration: 0.3, ease: "bounce.out" }, ">");
      });
    } else {
      const coin = coins[1]!;
      timeline
        .to(coin.position, { ...POOL_SEATS.you, duration: 0.65, ease: "power1.inOut" }, 0)
        .to(coin.position, { y: 1.8, duration: 0.32, ease: "power2.out" }, 0)
        .to(coin.position, { y: 0.56, duration: 0.33, ease: "bounce.out" }, 0.32);
    }
    timeline.call(show, [], step === 1 ? 0.6 : 0.55);
    this.play(timeline);
    if (instant) timeline.progress(1);
  }

  private showCheck(check: CheckText | null, press: boolean): void {
    const p = this.checkStamp.position;
    gsap.killTweensOf(p);
    if (!press || this.still) return this.drawCheck(check);
    const rest = { x: 3.75, y: 0, z: CHECK_Z + 0.2 };
    gsap
      .timeline()
      .to(p, { x: 1.05, y: 1.1, z: CHECK_Z + 0.86, duration: 0.28, ease: "power2.out" })
      .to(p, { y: 0.06, duration: 0.1, ease: "power3.in", onComplete: () => this.drawCheck(check) })
      .to(p, { y: 1.2, duration: 0.22, ease: "power2.out" })
      .to(p, { ...rest, duration: 0.42, ease: "power2.inOut" });
  }

  private get narrow(): boolean {
    return this.host.clientWidth / this.host.clientHeight < 0.85;
  }

  private aim(): void {
    const poses = this.narrow ? tall : wide;
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const at = THREE.MathUtils.clamp(travel.at, 0, 2);
    const [from, to] = at < 1 ? [poses.invoice, poses.pool] : [poses.pool, poses.check];
    const between = at < 1 ? at : at - 1;
    const mix = (key: keyof Pose) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(from[key], to[key], between), THREE.MathUtils.lerp(poses.app[key], poses.audit[key], this.app.audit), this.app.at);
    // On a low, wide window the desk's height decides the distance, not its width.
    const fit = Math.max(mix("fit"), this.narrow ? 0 : 8.5 * this.camera.aspect);
    const distance = (fit / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect)) * (1 + Math.sin(between * Math.PI) * 0.1);
    const pitch = mix("pitch");
    const x = mix("x") + this.sway.x * 0.2;
    const z = mix("z") + this.sway.y * 0.15;
    const jolt = this.shake.v * 0.05;
    this.camera.position.set(x + this.sway.x * 0.4 + (Math.random() - 0.5) * jolt, Math.sin(pitch) * distance - jolt, z + Math.cos(pitch) * distance);
    this.camera.lookAt(x, 0.3, z);
    this.camera.setViewOffset(w, h, -mix("sx") * w, -mix("sy") * h, w, h);
    this.sun.position.set(x - 7, 14, z - 6.5);
    this.sun.target.position.set(x, 0, z);
  }

  resize(): void {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.frame();
  }

  /** Name of the operable object under a point given in -1..1. */
  pick(x: number, y: number): string {
    if (!this.still) this.pointer.set(x, -y);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    let hit: THREE.Object3D | null = ray.intersectObject(this.stamp, true)[0]?.object ?? null;
    while (hit && !hit.name) hit = hit.parent;
    return hit?.name ?? "";
  }

  private frame(): void {
    const t = this.still ? 0 : (performance.now() - this.began) / 1000;
    this.sway.lerp(this.pointer, 0.04);
    for (const [id, sheet] of this.sheets) {
      sheet.flutter = id === (this.out ?? "client") ? 0.03 + 0.09 * Math.max(0, Math.sin(t * 1.4)) ** 3 : 0;
      sheet.bend();
    }
    this.checkSheet.bend();
    this.aim();
    this.renderer.render(this.scene, this.camera);
  }

  private readonly loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    if (!travel.covered && !document.hidden) this.frame();
  };

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.busy?.kill();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
