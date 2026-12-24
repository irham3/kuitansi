import * as THREE from "three";
import { canvas, context } from "./paper";
import { texture } from "./Sheet";

/** Official logo files, never redrawn. See public/brand/partners/SOURCES.md. */
export const logos = {
  bnbChain: "/brand/partners/bnb-chain-logo.svg",
  privacyPools: "/brand/partners/privacypools-logo.svg",
  privacyPoolsLight: "/brand/partners/privacypools-logo-dark.svg",
} as const;
type Logo = (typeof logos)[keyof typeof logos];

export async function loadLogo(source: Logo): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

/** A logo on a flat face. Light, shade and tone mapping leave its colours alone. */
export function logoFace(source: Logo, w: number, h: number): THREE.Mesh {
  const c = canvas(1024, Math.round((1024 * h) / w));
  const map = texture(c);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
  face.visible = false;
  void loadLogo(source).then(
    (image) => {
      context(c).drawImage(image, 0, 0, c.width, c.height);
      map.needsUpdate = true;
      face.visible = true;
    },
    () => undefined, // The name is written beside every logo, so a missing file costs no meaning.
  );
  return face;
}
