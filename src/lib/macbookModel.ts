/**
 * Procedural square clamshell handheld: D-pad, four round buttons in a diamond, angled
 * select/start pills, slotted speaker grille at the front, shoulder buttons at the back. Retro two-tone grey plastic with a fine grain.
 * Units are decimetres, origin at the centre of the base's footprint, front = +z.
 * The previous MacBook model is in git history (src/lib/macbookModel.ts).
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const W = 2.5;
export const D = 2.4;
export const BASE_H = 0.24;
export const LID_T = 0.14;
export const LID_H = 2.4;
// the showreel is 16:10, nearly edge to edge on the lid
export const DISPLAY_W = 2.0;
export const DISPLAY_H = DISPLAY_W / 1.6;
export const DISPLAY_Y = LID_H / 2 + 0.12;
export const OPEN_ANGLE = -0.24; // radians, tilted back
export const CLOSED_ANGLE = Math.PI / 2;
/** Lid hinge position, local to the console group */
export const HINGE = new THREE.Vector3(0, BASE_H, -D / 2 + 0.08);

/** Rounded rectangle centred on the origin */
function roundedRect(w: number, h: number, r: number) {
  const x = -w / 2;
  const y = -h / 2;
  const path = new THREE.Shape();
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

/** Extruded rounded slab with soft edges; occupies z ∈ [0, depth] and exactly w × h */
function slab(w: number, h: number, r: number, depth: number, bevel: number) {
  const shape = roundedRect(w - bevel * 2, h - bevel * 2, Math.max(r - bevel, 0.001));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.translate(0, 0, bevel);
  return geo;
}

/** Fine plastic grain (tiling noise) used as bump + roughness so the shell reads as moulded plastic */
function grainTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = 150 + Math.random() * 70;
    img.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  return t;
}

export function buildMacbook(screenTex: THREE.Texture, logoTex: THREE.Texture) {
  const grain = grainTexture();
  // retro greys: warm light-grey shell, darker grey lid and trims, charcoal controls
  const textured = (color: string, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, roughness, roughnessMap: grain, bumpMap: grain, bumpScale: 1.2 });
  const shell = textured("#aaa69c", 0.7);
  const lidShell = textured("#5f5e5b", 0.65);
  const shellDark = new THREE.MeshStandardMaterial({ color: "#5c5b58", roughness: 0.6 });
  const dish = textured("#918d83", 0.75);
  const grey = new THREE.MeshPhysicalMaterial({ color: "#2f2f32", roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const greyDark = new THREE.MeshStandardMaterial({ color: "#1d1d1f", roughness: 0.8 });
  const hole = new THREE.MeshStandardMaterial({ color: "#3b3a37", roughness: 0.9 });
  const bezel = new THREE.MeshStandardMaterial({ color: "#2e3035", roughness: 0.55 });
  const glass = new THREE.MeshStandardMaterial({ color: "#050506", metalness: 0.3, roughness: 0.06, envMapIntensity: 0.5 });
  const display = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, color: "#000000" });
  const plastic = (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 });

  const laptop = new THREE.Group();
  const top = BASE_H;
  const add = (mesh: THREE.Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z);
    laptop.add(mesh);
    return mesh;
  };
  const disc = (r: number, mat: THREE.Material, x: number, z: number, lift = 0.002) => {
    const m = add(new THREE.Mesh(new THREE.CircleGeometry(r, 32), mat), x, top + lift, z);
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  const cap = (r: number, h: number, mat: THREE.Material, x: number, z: number) =>
    add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), mat), x, top + h / 2, z);

  // ——— Base ———
  const baseGeo = slab(W, D, 0.24, BASE_H, 0.05);
  baseGeo.rotateX(-Math.PI / 2); // extrusion z → up (+y); shape y → −z
  laptop.add(new THREE.Mesh(baseGeo, shell));

  // D-pad, left, sitting in a shallow round recess
  const pad = { x: -0.62, z: -0.28 };
  disc(0.36, dish, pad.x, pad.z);
  [0, Math.PI / 2].forEach((r) => {
    const arm = add(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.07, 0.16, 2, 0.025), grey), pad.x, top + 0.035, pad.z);
    arm.rotation.y = r;
  });
  disc(0.035, greyDark, pad.x, pad.z, 0.071); // centre dimple

  // four round buttons in a diamond, right (X top, A right, B bottom, Y left)
  const face = { x: 0.62, z: -0.28 };
  [
    [0, -0.2, "#3b4fa8"],
    [0.2, 0, "#a8264a"],
    [0, 0.2, "#d9a62b"],
    [-0.2, 0, "#3f8a52"],
  ].forEach(([dx, dz, c]) => {
    disc(0.11, dish, face.x + (dx as number), face.z + (dz as number));
    cap(0.085, 0.055, plastic(c as string), face.x + (dx as number), face.z + (dz as number));
  });

  // small home button between the controls
  cap(0.05, 0.025, grey, 0, -0.5);

  // select / start: tilted pills in little recessed slots, centre
  [-0.17, 0.17].forEach((x) => {
    const slot = add(new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.01, 0.1, 2, 0.04), hole), x, top + 0.003, 0.2);
    slot.rotation.y = 0.45;
    const pill = add(new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.05, 0.065, 3, 0.03), grey), x, top + 0.025, 0.2);
    pill.rotation.y = 0.45;
  });

  // speaker grille across the front: two rows of rounded slots
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 12; c++) {
      add(new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.008, 0.035, 2, 0.015), hole), -0.77 + c * 0.14, top + 0.002, 0.74 + r * 0.08);
    }
  }

  // power LED, front right
  add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.025), new THREE.MeshBasicMaterial({ color: "#7cf0c0" })), W / 2 - 0.22, top + 0.006, 0.45);

  // shoulder buttons (L / R) on the back corners
  [-1, 1].forEach((sx) => {
    const sh = add(new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.13, 0.12, 3, 0.04), shellDark), sx * (W / 2 - 0.3), BASE_H * 0.5, -D / 2 - 0.02);
    sh.rotation.y = 0;
  });

  // side edge details: volume rocker on the left, card slot line on the right
  add(new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.06, 0.32, 2, 0.012), shellDark), -W / 2 - 0.005, BASE_H * 0.5, 0.15);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.025, 0.45), hole), W / 2 + 0.001, BASE_H * 0.4, 0.2);

  // screws in the base corners
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
    disc(0.035, greyDark, sx * (W / 2 - 0.13), sz * (D / 2 - 0.13), 0.003);
    const slot = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.008), hole), sx * (W / 2 - 0.13), top + 0.004, sz * (D / 2 - 0.13));
    slot.rotation.y = 0.6;
  });

  // hinge barrel at the back
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, W * 0.62, 24), shellDark);
  barrel.rotation.z = Math.PI / 2;
  barrel.position.copy(HINGE).add(new THREE.Vector3(0, 0.02, -0.02));
  laptop.add(barrel);

  // ——— Lid ———
  const lid = new THREE.Group();
  lid.position.copy(HINGE);
  laptop.add(lid);

  const shellGeo = slab(W, LID_H, 0.24, LID_T, 0.04);
  shellGeo.translate(0, LID_H / 2, -LID_T); // front face at z = 0, bottom edge on the hinge
  lid.add(new THREE.Mesh(shellGeo, lidShell));

  // black panel with the picture in it; the glass is just around the picture (the part drawn sharp)
  const bezelMesh = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(DISPLAY_W + 0.16, DISPLAY_H + 0.2, 0.06), 16), bezel);
  bezelMesh.position.set(0, DISPLAY_Y, 0.0012);
  lid.add(bezelMesh);
  const glassMesh = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(DISPLAY_W + 0.04, DISPLAY_H + 0.04, 0.02), 4), glass);
  glassMesh.position.set(0, DISPLAY_Y, 0.0018);
  lid.add(glassMesh);

  // classic coloured pin-stripes across the top of the bezel
  ["#a8264a", "#3b4fa8"].forEach((c, k) => {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(DISPLAY_W - 0.2, 0.012), new THREE.MeshBasicMaterial({ color: c }));
    stripe.position.set(0, DISPLAY_Y + DISPLAY_H / 2 + 0.055 + k * 0.025, 0.0016);
    lid.add(stripe);
  });

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(DISPLAY_W, DISPLAY_H), display);
  screen.position.set(0, DISPLAY_Y, 0.0024);
  lid.add(screen);

  // rubber bumpers in the top corners of the lid
  [-1, 1].forEach((sx) => {
    const s = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), shellDark);
    s.position.set(sx * (W / 2 - 0.16), LID_H - 0.13, 0.0015);
    lid.add(s);
  });

  // Discofrog logo on the back of the lid, upright for someone looking at the closed console from the front
  const logoAspect = 151 / 46;
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9 / logoAspect),
    new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, roughness: 0.5 }),
  );
  logo.rotation.set(0, Math.PI, Math.PI);
  logo.position.set(0, LID_H / 2, -LID_T - 0.001);
  lid.add(logo);

  return { laptop, lid, display, glass };
}
