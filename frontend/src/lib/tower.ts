// La tour de progression : une tour d'échecs montée en 9 assises, une par palier.
// Socle et plinthe en pierre (1-2), fût en briques (3-6), collier (7), tête évasée (8),
// couronne crénelée (9). Les briques suivent la courbure du cylindre : elles s'amincissent
// vers les bords. Toute la géométrie est calculée une fois, au chargement du module.

import { MAX_LEVEL } from "../engine/types";

export const VIEW = { x: 0, y: 56, width: 300, height: 412 } as const;
export const CX = 150;
export const GROUND = 450;

/** Couleur des briques, seule personnalisation de la tour (champ `tower_color` du foyer). */
export interface TowerColor {
  id: string;
  name: string;
  /** Trois teintes tirées au hasard d'une brique à l'autre. */
  bricks: [string, string, string];
}

export const TOWER_COLORS: TowerColor[] = [
  { id: "brique", name: "Brique", bricks: ["#b5603a", "#a4532f", "#c27049"] },
  { id: "ardoise", name: "Ardoise", bricks: ["#5f6b78", "#535e6a", "#6e7a87"] },
  { id: "ocre", name: "Ocre", bricks: ["#c08a3e", "#b07b33", "#cc9a52"] },
  { id: "mousse", name: "Mousse", bricks: ["#6b7b4b", "#5e6d40", "#7a8a59"] },
  { id: "brun", name: "Brun", bricks: ["#7a4b2a", "#6a4024", "#8a5a36"] },
  { id: "bordeaux", name: "Bordeaux", bricks: ["#7d2e35", "#6d272e", "#8d3a41"] },
  { id: "nuit", name: "Nuit", bricks: ["#34465f", "#2c3c52", "#40536d"] },
  { id: "charbon", name: "Charbon", bricks: ["#45413c", "#3a3733", "#524d47"] },
  { id: "lavande", name: "Lavande", bricks: ["#7a6a93", "#6c5d84", "#8879a1"] },
  { id: "sarcelle", name: "Sarcelle", bricks: ["#2f6b6b", "#285d5d", "#3a7a7a"] },
];

export const DEFAULT_TOWER_COLOR = TOWER_COLORS[0];

/** Couleur enregistrée du foyer ; brique pour une valeur absente ou inconnue. */
export function towerColorOf(value: unknown): TowerColor {
  return TOWER_COLORS.find((c) => c.id === value) ?? DEFAULT_TOWER_COLOR;
}

// ---------- Géométrie ----------

type Ease = "concave" | "flare" | null;
interface Course {
  bottom: number;
  top: number;
  halfBottom: number;
  halfTop: number;
  ease: Ease;
}

const COURSES: Record<number, Course> = {
  1: { bottom: 450, top: 410, halfBottom: 108, halfTop: 108, ease: null },
  2: { bottom: 410, top: 376, halfBottom: 100, halfTop: 78, ease: "concave" },
  3: { bottom: 376, top: 332, halfBottom: 78, halfTop: 76, ease: null },
  4: { bottom: 332, top: 288, halfBottom: 76, halfTop: 74, ease: null },
  5: { bottom: 288, top: 244, halfBottom: 74, halfTop: 72, ease: null },
  6: { bottom: 244, top: 200, halfBottom: 72, halfTop: 70, ease: null },
  7: { bottom: 200, top: 178, halfBottom: 80, halfTop: 80, ease: null },
  8: { bottom: 178, top: 132, halfBottom: 72, halfTop: 95, ease: "flare" },
  9: { bottom: 132, top: 78, halfBottom: 96, halfTop: 96, ease: null },
};

/** Les merlons de la couronne, par angle sur le cylindre (degrés, 0 = face). */
const MERLONS = [-64, 0, 64];
const MERLON_SPAN = 20;
const CROWN_HALF = 96;
const PARAPET_TOP = 110;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function r1(x: number): number {
  return Math.round(x * 10) / 10;
}
function sinDeg(a: number): number {
  return Math.sin((a * Math.PI) / 180);
}

export function halfAt(k: number, y: number): number {
  const c = COURSES[k];
  let t = (c.bottom - y) / (c.bottom - c.top);
  if (c.ease === "concave") t = 1 - (1 - t) ** 2.2;
  else if (c.ease === "flare") t = t ** 1.9;
  return lerp(c.halfBottom, c.halfTop, t);
}

function outline(k: number, y0 = COURSES[k].bottom, y1 = COURSES[k].top): string {
  const ys = Array.from({ length: 15 }, (_, i) => y0 + ((y1 - y0) * i) / 14);
  const left = ys.map((y) => [CX - halfAt(k, y), y]);
  const right = [...ys].reverse().map((y) => [CX + halfAt(k, y), y]);
  return "M" + [...left, ...right].map(([x, y]) => `${r1(x)},${r1(y)}`).join(" L") + " Z";
}

/** Générateur pseudo-aléatoire à graine fixe : la tour est la même à chaque affichage. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Rôle d'une forme : mortier, brique (3 teintes), pierre (2 teintes), creux, reflet. */
export type Part = "m" | "b1" | "b2" | "b3" | "s1" | "s2" | "d" | "hl";

export interface Rect {
  part: Part;
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
}
export interface Shape {
  part: Part;
  d: string;
}

export interface CourseArt {
  n: number;
  /** Silhouette de l'assise : clip du remplissage d'avancement et du volume. */
  clip: string;
  shapes: Shape[];
  rects: Rect[];
  /** Boîte englobante (x, y, largeur, hauteur). */
  box: [number, number, number, number];
}

function brickRows(
  rnd: () => number,
  k: number,
  y0: number,
  y1: number,
  rowH: number,
  step: number,
  pool: Part[],
  offsetStart = 0,
): Rect[] {
  const out: Rect[] = [];
  const n = Math.max(1, Math.round((y0 - y1) / rowH));
  const h = (y0 - y1) / n;
  for (let r = 0; r < n; r++) {
    const yb = y0 - r * h;
    const yt = yb - h;
    const half = halfAt(k, (yb + yt) / 2);
    let th = -90 - ((r + offsetStart) % 2 ? step / 2 : 0);
    while (th < 90) {
      const x1 = CX + half * sinDeg(Math.max(-90, th)) + 0.7;
      const x2 = CX + half * sinDeg(Math.min(90, th + step)) - 0.7;
      if (x2 - x1 > 1.4) out.push({ part: pool[Math.floor(rnd() * pool.length)], x: r1(x1), y: r1(yt + 0.7), w: r1(x2 - x1), h: r1(h - 1.4), rx: 0.8 });
      th += step;
    }
  }
  return out;
}

const BRICKS: Part[] = ["b1", "b2", "b3"];
const STONES: Part[] = ["s1", "s2"];

function merlonSpans(): [number, number, number, number][] {
  return MERLONS.map((c) => {
    const a1 = Math.max(-90, c - MERLON_SPAN);
    const a2 = Math.min(90, c + MERLON_SPAN);
    return [a1, a2, CX + CROWN_HALF * sinDeg(a1), CX + CROWN_HALF * sinDeg(a2)] as [number, number, number, number];
  }).filter(([, , x1, x2]) => x2 - x1 >= 3);
}

function buildCourse(k: number, rnd: () => number): CourseArt {
  const c = COURSES[k];
  const half = Math.max(c.halfBottom, c.halfTop);
  const box: [number, number, number, number] = [Math.round(CX - half - 8), c.top, Math.round(2 * half + 16), c.bottom - c.top];
  const shapes: Shape[] = [];
  let rects: Rect[] = [];
  let clip = outline(k);

  if (k === 1) {
    const lip = `M${CX - 114},418 H${CX + 114} L${CX + 112},410 H${CX - 112} Z`;
    shapes.push({ part: "m", d: outline(k) });
    rects = brickRows(rnd, k, 450, 418, 10.7, 30, STONES);
    shapes.push({ part: "s1", d: lip }, { part: "d", d: `M${CX - 14},450 V434 A14,14 0 0 1 ${CX + 14},434 V450 Z` });
    clip += lip;
    box[0] = CX - 122;
    box[2] = 244;
  } else if (k === 2) {
    shapes.push({ part: "m", d: outline(k) });
    rects = brickRows(rnd, k, 410, 376, 11.4, 26, STONES);
  } else if (k >= 3 && k <= 6) {
    shapes.push({ part: "m", d: outline(k) });
    rects = brickRows(rnd, k, c.bottom, c.top, 8.8, 20, BRICKS, k);
    if (k === 4 || k === 6) rects.push({ part: "d", x: CX - 3.5, y: c.top + 16, w: 7, h: 22, rx: 3.5 });
  } else if (k === 7) {
    clip = `M${CX - 82},178 H${CX + 82} V200 H${CX - 82} Z`;
    rects = [
      { part: "s2", x: CX - 74, y: 194, w: 148, h: 6, rx: 1 },
      { part: "s1", x: CX - 82, y: 184, w: 164, h: 10, rx: 3 },
      { part: "hl", x: CX - 78, y: 185.5, w: 156, h: 2, rx: 1 },
      { part: "s2", x: CX - 74, y: 178, w: 148, h: 6, rx: 1 },
    ];
  } else if (k === 8) {
    shapes.push({ part: "m", d: outline(k) });
    rects = brickRows(rnd, k, c.bottom, c.top, 9.2, 18, BRICKS, 1);
    shapes.push({ part: "d", d: `M${CX - 6},${c.top + 34} V${c.top + 22} A6,6 0 0 1 ${CX + 6},${c.top + 22} V${c.top + 34} Z` });
  } else {
    // couronne : parapet puis merlons répartis autour du cylindre
    const parapet = outline(k, 132, PARAPET_TOP);
    shapes.push({ part: "m", d: parapet });
    rects = brickRows(rnd, k, 132, PARAPET_TOP, 7.4, 18, BRICKS);
    rects.push({ part: "s1", x: CX - 99, y: 126, w: 198, h: 6, rx: 2 });
    clip = parapet;
    for (const [a1, a2, x1, x2] of merlonSpans()) {
      rects.push({ part: "m", x: r1(x1), y: 80, w: r1(x2 - x1), h: 30 });
      clip += `M${r1(x1)},78 H${r1(x2)} V${PARAPET_TOP} H${r1(x1)} Z`;
      for (let r = 0; r < 3; r++) {
        const yTop = 80 + r * 10;
        const off = r % 2 ? 0 : 0.5;
        for (let col = 0; col <= 3; col++) {
          const t1 = Math.max(0, (col - off) / 3);
          const t2 = Math.min(1, (col + 1 - off) / 3);
          const bx1 = CX + CROWN_HALF * sinDeg(lerp(a1, a2, t1)) + 0.6;
          const bx2 = CX + CROWN_HALF * sinDeg(lerp(a1, a2, t2)) - 0.6;
          if (bx2 - bx1 > 1.2) rects.push({ part: BRICKS[Math.floor(rnd() * 3)], x: r1(bx1), y: yTop + 0.6, w: r1(bx2 - bx1), h: 8.8, rx: 0.8 });
        }
      }
      rects.push({ part: "s1", x: r1(x1 - 1), y: 78, w: r1(x2 - x1 + 2), h: 4, rx: 1.5 });
    }
    box[1] = 78;
    box[3] = 54;
  }
  return { n: k, clip, shapes, rects, box };
}

export const COURSE_ART: CourseArt[] = (() => {
  const rnd = seeded(7);
  return Array.from({ length: MAX_LEVEL }, (_, i) => buildCourse(i + 1, rnd));
})();

/** Fissure d'une assise : un trait brisé posé aux trois quarts de sa largeur. */
export function crackAt(n: number): string {
  const [x, y, w] = COURSE_ART[n - 1].box;
  return `M${r1(x + w * 0.72)},${y + 8} l-5,8 l5,6 l-6,9 l3,6`;
}

/** Hauteur de la plaque du numéro de palier, centrée sur l'axe de la tour. */
export const PLAQUE_H = 10;

/** Hauteur du centre de la plaque : au milieu de l'assise, ou au-dessus de la porte et des fenêtres. */
export function plaqueY(n: number): number {
  const [, y, , h] = COURSE_ART[n - 1].box;
  if (n === 1) return 414.5; // sur le larmier, au-dessus de la porte
  if (n === 4 || n === 6) return y + 8; // au-dessus de la meurtrière
  if (n === 8) return y + 8; // au-dessus de la fenêtre
  if (n === MAX_LEVEL) return 118; // sur le parapet
  return y + h / 2;
}

export function romanNumeral(n: number): string {
  return ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][n] ?? String(n);
}
