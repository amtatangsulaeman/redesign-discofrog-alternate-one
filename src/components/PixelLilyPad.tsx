/**
 * Lily pad drawn on the same pixel grid as the frogs: a 40 × 18 grid of cells in the old
 * 220 × 100 viewBox, so one cell (5.5 units) lands close to one frog pixel at the sizes the
 * pads are shown. Ellipse with the classic notch, a dark outline, three stepped tones for
 * light, pixel veins and a pixel shadow underneath.
 */
type Tone = "night" | "day";

const W = 40;
const H = 18;
const S = 220 / W;

const PALETTE: Record<Tone, { tones: [string, string, string]; outline: string; vein: string; shadow: string }> = {
  night: { tones: ["#55a161", "#478d53", "#3f7d4a"], outline: "#2a5a33", vein: "#5f9f69", shadow: "rgba(0, 0, 0, 0.25)" },
  day: { tones: ["#9bd79a", "#7dc07f", "#5ea964"], outline: "#3f8a4a", vein: "#b6e4b4", shadow: "rgba(20, 90, 110, 0.14)" },
};

// pad: centre and radii in cells (from the old 110,50 / 104 × 40 ellipse); notch 5°–25° to the right
const PAD = { cx: 20, cy: 9.1, rx: 18.9, ry: 7.3 };
const SHADOW = { cx: 20, cy: 10.9, rx: 18.9, ry: 6.5 };
const VEINS: [number, number][] = [
  [5, 6],
  [6.5, 12.7],
  [20, 16],
  [32.7, 14.2],
  [10.9, 2.9],
];

const inEllipse = (x: number, y: number, e: typeof PAD) => {
  const u = (x + 0.5 - e.cx) / e.rx;
  const v = (y + 0.5 - e.cy) / e.ry;
  return u * u + v * v <= 1;
};

const inPad = (x: number, y: number) => {
  if (!inEllipse(x, y, PAD)) return false;
  const a = (Math.atan2(-(y + 0.5 - PAD.cy) / PAD.ry, (x + 0.5 - PAD.cx) / PAD.rx) * 180) / Math.PI;
  return !(a > 5 && a < 25);
};

type Cell = { x: number; y: number; kind: "shadow" | "outline" | "vein" | 0 | 1 | 2 };

function buildCells(): Cell[] {
  const vein = new Set<string>();
  for (const [tx, ty] of VEINS) {
    // sample the line from the centre to the rim, one cell per step
    const steps = Math.ceil(Math.max(Math.abs(tx - PAD.cx), Math.abs(ty - PAD.cy)));
    for (let i = 2; i <= steps; i++) {
      const t = i / steps;
      vein.add(`${Math.floor(PAD.cx + (tx - PAD.cx) * t)},${Math.floor(PAD.cy + (ty - PAD.cy) * t)}`);
    }
  }
  const cells: Cell[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (inPad(x, y)) {
        const edge = !inPad(x - 1, y) || !inPad(x + 1, y) || !inPad(x, y - 1) || !inPad(x, y + 1);
        if (edge) cells.push({ x, y, kind: "outline" });
        else if (vein.has(`${x},${y}`)) cells.push({ x, y, kind: "vein" });
        else {
          // light from the upper left, in three hard steps
          const d = Math.hypot((x + 0.5 - W * 0.4) / PAD.rx, (y + 0.5 - H * 0.35) / PAD.ry);
          cells.push({ x, y, kind: d < 0.5 ? 0 : d < 0.9 ? 1 : 2 });
        }
      } else if (inEllipse(x, y, SHADOW)) {
        cells.push({ x, y, kind: "shadow" });
      }
    }
  }
  return cells;
}

const CELLS = buildCells();

// pixel water lily, sat on the left of the pad
const FLOWER: [number, number, string][] = [
  [8, 4, "#f7b6cf"],
  [8, 5, "#f7b6cf"],
  [7, 5, "#f39cbd"],
  [9, 5, "#f39cbd"],
  [6, 6, "#f39cbd"],
  [7, 6, "#fdd26e"],
  [8, 6, "#fdd26e"],
  [9, 6, "#fdd26e"],
  [10, 6, "#f39cbd"],
  [7, 7, "#f39cbd"],
  [8, 7, "#f7b6cf"],
  [9, 7, "#f39cbd"],
];

export default function PixelLilyPad({ tone, flower, className }: { tone: Tone; flower?: boolean; className?: string }) {
  const p = PALETTE[tone];
  const fill = (k: Cell["kind"]) => (k === "shadow" ? p.shadow : k === "outline" ? p.outline : k === "vein" ? p.vein : p.tones[k]);
  return (
    <svg className={className} viewBox="0 0 220 100" shapeRendering="crispEdges" aria-hidden>
      {CELLS.map((c) => (
        <rect key={`${c.x},${c.y}`} x={c.x * S} y={c.y * S} width={S} height={S} fill={fill(c.kind)} />
      ))}
      {flower && FLOWER.map(([x, y, f]) => <rect key={`f${x},${y}`} x={x * S} y={y * S} width={S} height={S} fill={f} />)}
    </svg>
  );
}
