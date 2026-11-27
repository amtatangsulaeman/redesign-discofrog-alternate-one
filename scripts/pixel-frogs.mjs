/**
 * Pixel frogs — generates both
 *   public/frogs/frog-<name>.svg   (used as <img> / canvas in a few places)
 *   src/lib/frogArt.ts             (the same art inline, for the animated frogs)
 *
 * The drawing comes from the designer's file scripts/frog-base.svg (32 × 30 cells of 62.5 units:
 * body green, a darker green for outline and shade, navy eyes and mouth, a white glint). It is
 * read into a grid here and split into the named layers the animations move
 * ([data-part="Eyes"], "Pupil L", "Mouth"…). It sits in the 216 × 226 viewBox the site has always
 * used (one cell = 6.75 units, feet on y 216), and the points the animations pivot on are
 * exported as FROG_ANCHORS. Run: node scripts/pixel-frogs.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = 32;
const H = 30;
const S = 216 / W; // one cell, in viewBox units
const OY = 226 - 10 - H * S; // feet on y 216; leaves two rows above the head for hats
const INK = "#0b053f";

// ——— read the designer's grid (later rects paint over earlier ones, as in the file) ———
const src = fs.readFileSync(path.join(ROOT, "scripts/frog-base.svg"), "utf8");
const CODE = { "cls-1": "x", "cls-4": "o", "cls-3": "#", "cls-2": "w" }; // body, shade, ink, glint
const grid = Array.from({ length: H }, () => Array(W).fill("."));
const attr = (a, k) => {
  const m = a.match(new RegExp(` ${k}="([0-9.]+)"`));
  return m ? Number(m[1]) : 0;
};
for (const m of src.matchAll(/<rect class="(cls-[0-9])"([^>]*)\/>/g)) {
  const cell = 62.5;
  const c0 = Math.round(attr(m[2], "x") / cell);
  const r0 = Math.round(attr(m[2], "y") / cell); // the eyes sit 0.37 cell low in the file: snapped
  const cw = Math.max(1, Math.round(attr(m[2], "width") / cell));
  const rh = Math.max(1, Math.round(attr(m[2], "height") / cell));
  for (let r = r0; r < r0 + rh && r < H; r++) for (let c = c0; c < c0 + cw && c < W; c++) grid[r][c] = CODE[m[1]];
}

// where the face is, in grid cells (from the drawing)
const EYES = { L: [9, 12], R: [19, 22], rows: [4, 7] };
const MOUTH_ROW = 11;
const CHEEK_ROW = 10;

// the designer's frog, recoloured per frog (disco keeps the design's own greens), each with its prop
const FROGS = {
  disco: { body: "#59c135", shade: "#14a02e", open: true, props: true },
  goldie: { body: "#ffc94a", shade: "#d9900f", props: true },
  byte: { body: "#3f93da", shade: "#1c5f9e", props: true },
  hopper: { body: "#31c6a8", shade: "#178a73", props: true },
  groove: { body: "#ff8db4", shade: "#d9527f", props: true },
};

const cell = (c, r, fill) => ({ c, r, fill });
const span = (r, c0, c1, fill) => Array.from({ length: c1 - c0 + 1 }, (_, i) => cell(c0 + i, r, fill));
const n = (v) => +v.toFixed(3);

/** cells → rects, merging horizontal runs of one colour */
function rects(cells, extra = "") {
  const rows = new Map();
  for (const k of cells) {
    const key = `${k.r}|${k.fill}`;
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(k.c);
  }
  let out = "";
  for (const [key, cols] of rows) {
    const [r, fill] = key.split("|");
    cols.sort((a, b) => a - b);
    let start = cols[0];
    let prev = cols[0];
    const flush = () =>
      (out += `<rect x="${n(start * S)}" y="${n(Number(r) * S + OY)}" width="${n((prev - start + 1) * S)}" height="${n(S)}" fill="${fill}"${extra}/>`);
    for (const c of cols.slice(1)) {
      if (c === prev + 1) prev = c;
      else {
        flush();
        start = prev = c;
      }
    }
    flush();
  }
  return out;
}

const isEye = (c, r) => r >= EYES.rows[0] && r <= EYES.rows[1] && ((c >= EYES.L[0] && c <= EYES.L[1]) || (c >= EYES.R[0] && c <= EYES.R[1]));

function frogSvg(name, p) {
  // body: every drawn cell; eyes and mouth get body colour underneath so blinks show skin
  const body = [];
  const eye = { L: [], R: [] };
  const glint = { L: [], R: [] };
  const mouth = [];
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const v = grid[r][c];
      if (v === ".") continue;
      if (v === "#" || v === "w") {
        body.push(cell(c, r, p.body));
        if (isEye(c, r)) (v === "w" ? glint : eye)[c < W / 2 ? "L" : "R"].push(cell(c, r, v === "w" ? "#ffffff" : INK));
        else mouth.push(cell(c, r, INK));
        continue;
      }
      body.push(cell(c, r, v === "o" ? p.shade : p.body));
    }
  }

  // eyes: the navy ovals blink as a group; the white glint is what looks around
  const eyes =
    `<g data-part="Eyes">` +
    ["L", "R"].map((s) => `<g data-part="White ${s}">${rects(eye[s])}</g><g data-part="Pupil ${s}">${rects(glint[s])}</g><g data-part="Shine ${s}"/>`).join("") +
    `</g>`;

  // the small navy smile, or opened with a tongue
  const M = MOUTH_ROW;
  const mouthArt = p.open
    ? rects([...mouth, cell(14, M + 2, INK), cell(17, M + 2, INK), ...span(M + 3, 15, 16, INK)]) + `<g data-part="Tongue">${rects(span(M + 2, 15, 16, "#ff6f95"))}</g>`
    : rects(mouth);

  // cheeks: hidden until the frog talks and blushes
  const cheeks = ["L", "R"]
    .map((s, i) => `<g data-part="Cheek ${s}" opacity="0">${rects(span(CHEEK_ROW, i ? 23 : 7, i ? 24 : 8, "#ff7a9a"), ' fill-opacity="0.75"')}</g>`)
    .join("");

  // accessories, in cells (only for frogs with `props`)
  let extra = "";
  const prop = p.props ? name : "";
  if (prop === "disco") {
    const plus = (c, r) => [cell(c, r - 1, "#fdd26e"), cell(c - 1, r, "#fdd26e"), cell(c, r, "#fff1b8"), cell(c + 1, r, "#fdd26e"), cell(c, r + 1, "#fdd26e")];
    extra += `<g data-part="Sparkle">${rects(plus(28, 1))}</g><g data-part="Sparkle 2">${rects([cell(3, 2, "#fdd26e")])}</g>`;
  }
  if (prop === "goldie") {
    extra += `<g data-part="Beret">${rects([cell(17, -2, INK), ...span(-1, 14, 20, INK), ...span(0, 12, 22, INK), ...span(1, 13, 21, INK), ...span(-1, 15, 16, "#2c2860")])}</g>`;
  }
  if (prop === "byte") {
    const frame = (c0, c1) => [
      ...span(EYES.rows[0] - 1, c0, c1, INK),
      ...span(EYES.rows[1] + 1, c0, c1, INK),
      ...[0, 1, 2, 3].flatMap((k) => [cell(c0, EYES.rows[0] + k, INK), cell(c1, EYES.rows[0] + k, INK)]),
    ];
    extra += `<g data-part="Glasses">${rects([...frame(8, 13), ...frame(18, 23), ...span(5, 14, 17, INK)])}</g>`;
  }
  if (prop === "hopper") {
    const gold = "#fdd26e";
    extra += `<g data-part="Badge">${rects([
      ...span(20, 15, 17, gold),
      ...[21, 22, 23].flatMap((r) => span(r, 14, 18, gold)),
      ...span(24, 15, 17, gold),
      cell(15, 21, INK), cell(16, 21, INK), cell(16, 22, INK), cell(16, 23, INK),
    ])}</g>`;
  }
  if (prop === "groove") {
    extra += `<g data-part="Headband">${rects([
      ...span(-1, 9, 22, INK),
      ...span(0, 7, 8, INK),
      ...span(0, 23, 24, INK),
      cell(6, 1, INK), cell(25, 1, INK), cell(5, 2, INK), cell(26, 2, INK),
      ...[3, 4, 5].flatMap((r) => [cell(4, r, INK), cell(27, r, INK)]),
      // ear cups stick out past the head so they read as headphones: ink rim, pink pad
      ...[6, 7, 8, 9, 10, 11].flatMap((r) => [cell(2, r, INK), cell(3, r, INK), cell(4, r, INK), cell(27, r, INK), cell(28, r, INK), cell(29, r, INK)]),
      ...[7, 8, 9, 10].flatMap((r) => [cell(3, r, "#ff6f95"), cell(28, r, "#ff6f95")]),
    ])}</g>`;
  }

  const label = name[0].toUpperCase() + name.slice(1);
  return (
    `<svg viewBox="0 0 216 226" fill="none" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">` +
    `<g data-part="Frog mascot"><g data-part="Name=${label}">` +
    `<g data-part="Body">${rects(body)}</g>` +
    eyes +
    cheeks +
    `<g data-part="Mouth">${mouthArt}</g>` +
    extra +
    `</g></g></svg>`
  );
}

const art = {};
for (const [name, p] of Object.entries(FROGS)) {
  const svg = frogSvg(name, p);
  art[name] = svg;
  // the standalone files keep width/height (an <img> needs an intrinsic size) and ids for parts
  const file = svg.replace("<svg ", '<svg width="216" height="226" ').replace(/ data-part="/g, ' id="');
  fs.writeFileSync(path.join(ROOT, "public/frogs", `frog-${name}.svg`), file + "\n");
}

const y = (row) => n(row * S + OY); // top of a grid row, in art units
const ts = `/**
 * Inline frog art — GENERATED by scripts/pixel-frogs.mjs from the designer's scripts/frog-base.svg;
 * edit those, not this file. Every named layer is a [data-part="…"] (Eyes, Pupil L, Mouth, Beret…)
 * so the animations in frogLife.ts can move it. The previous 3D frogs are in mascot-backup/3d-v1/.
 */
export const FROG_ART = ${JSON.stringify(art, null, 2)} as const;

export type FrogName = keyof typeof FROG_ART;

/**
 * Points (in the 216 × 226 art) that animations pivot on, for the current drawing:
 * eye line (blinks, squints, wide eyes) · mouth (talking) · cheeks · feet (breathing) ·
 * props (hats & glasses wobble) · mouthY: the mouth as a fraction of the art height (tongue).
 */
export const FROG_ANCHORS = {
  eye: "108 ${y((EYES.rows[0] + EYES.rows[1] + 1) / 2)}",
  mouth: "108 ${y(MOUTH_ROW + 1)}",
  cheek: "108 ${y(CHEEK_ROW + 0.5)}",
  feet: "108 ${y(H)}",
  props: "108 ${y(0)}",
  // the middle of the mouth, where the tongue comes out
  mouthY: ${n((y(MOUTH_ROW + 1) + S) / 226)},
} as const;

/** the art with any defs ids made unique (\`uid\` from useId); the pixel art has none today */
export function withIds(name: FrogName, uid: string) {
  return FROG_ART[name]
    .replace(/id="((?:filter|paint|clip|mask)\\d[^"]*)"/g, \`id="$1-\${uid}"\`)
    .replace(/url\\(#((?:filter|paint|clip|mask)\\d[^)]*)\\)/g, \`url(#$1-\${uid})\`);
}
`;
fs.writeFileSync(path.join(ROOT, "src/lib/frogArt.ts"), ts);
console.log("pixel frogs:", Object.keys(art).map((k) => `${k} ${art[k].length}b`).join(", "));
