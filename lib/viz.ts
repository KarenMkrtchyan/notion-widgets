// Math-diagram primitives for Notion visuals. Plain DOM + CSS, KaTeX for static formulas only.
// Rules: see the notion-viz skill. Every visual places these on a fixed-size stage.
import katex from "katex";
import "katex/dist/katex.min.css";
import "./viz.css";

/** manim palette. Use these names, never other hex values. */
export const C = {
  WHITE: "#FFFFFF", GREY_A: "#DDDDDD", GREY_B: "#BBBBBB", GREY_C: "#888888",
  BLUE_C: "#58C4DD", BLUE_E: "#1C758A", TEAL_C: "#5CD0B3", GREEN_C: "#83C167",
  YELLOW_C: "#FFFF00", GOLD_C: "#F0AC5F", RED_C: "#FC6255", PURPLE_C: "#9A72AC",
  BAR_START: "#50B6DD", BAR_END: "#FEEB00", // sampled from 3b1b's softmax bars
} as const;

type Anchor = "center" | "left" | "right" | "top" | "bottom";
const ANCHOR: Record<Anchor, string> = {
  center: "translate(-50%,-50%)", left: "translate(0,-50%)", right: "translate(-100%,-50%)",
  top: "translate(-50%,0)", bottom: "translate(-50%,-100%)",
};

/** Put an element at stage coordinates (px), anchored by its centre or an edge. */
export function place<E extends HTMLElement | SVGElement>(el: E, x: number, y: number, anchor: Anchor = "center"): E {
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.transform = ANCHOR[anchor];
  return el;
}

function div(parent: HTMLElement, cls = "", text?: string) {
  const d = document.createElement("div");
  if (cls) d.className = cls;
  if (text !== undefined) d.textContent = text;
  parent.append(d);
  return d;
}

/**
 * A fixed-size design surface (default 1060 x 662, ~3:2 like a manim frame), scaled to the
 * container's width. Lay everything out in these stage pixels.
 */
export function stage(container: HTMLElement, width = 1060, height = 662) {
  const frame = div(container, "viz-frame");
  const s = div(frame, "viz-stage");
  s.style.width = `${width}px`;
  s.style.height = `${height}px`;
  const fit = () => {
    const k = frame.clientWidth / width;
    s.style.transform = `scale(${k})`;
    frame.style.height = `${height * k}px`;
  };
  new ResizeObserver(fit).observe(frame);
  fit();
  return s;
}

/** Static LaTeX (typeset once). Colour symbols with col(): tex(s, `e^{x/${col("T", C.RED_C)}}`). */
export function tex(parent: HTMLElement, latex: string, size: number, color: string = C.WHITE) {
  const el = div(parent, "tex");
  el.style.fontSize = `${size}px`;
  el.style.color = color;
  katex.render(latex, el, { throwOnError: false, displayMode: false });
  return el;
}
export const col = (s: string, color: string) => `\\textcolor{${color}}{${s}}`;

/** Plain math-font text that can change cheaply (numbers, labels). italic = KaTeX_Math (variables). */
export function mtext(parent: HTMLElement, text: string, size: number, opts: { italic?: boolean; color?: string } = {}) {
  const el = div(parent, opts.italic ? "mi" : "m", text);
  el.style.fontSize = `${size}px`;
  if (opts.color) el.style.color = opts.color;
  return el;
}

/** "+6.0" / "−5.0" with a true minus sign (U+2212), as manim typesets it. */
export const fmtSigned = (v: number, digits = 1) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(digits);
export const fmt = (v: number, digits = 2) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(digits);

/**
 * Column vector: entries stacked between [ ] brackets. Centre at (x, y), one row every `row` px.
 * Returns set() to update the entries in place (cheap: text only).
 */
export function vector(parent: HTMLElement, o: {
  entries: string[]; x: number; y: number; row: number; size?: number; color?: string;
  padX?: number; minWidth?: number;
}) {
  const el = div(parent, "vec");
  const size = o.size ?? 46;
  const padY = o.row * 0.25;
  el.style.padding = `${padY}px ${o.padX ?? 22}px`;
  if (o.minWidth) el.style.minWidth = `${o.minWidth}px`;
  const cells = o.entries.map((e) => {
    const c = mtext(el, e, size, { color: o.color });
    c.style.height = `${o.row}px`;
    return c;
  });
  place(el, o.x, o.y);
  return {
    el,
    set(entries: string[]) { entries.forEach((e, i) => { if (cells[i].textContent !== e) cells[i].textContent = e; }); },
  };
}

/** Straight arrow with a filled head (manim's Arrow). */
export function arrow(parent: HTMLElement, x1: number, y1: number, x2: number, y2: number,
  o: { color?: string; width?: number; head?: number } = {}) {
  const color = o.color ?? C.GREY_A, w = o.width ?? 3.5, head = o.head ?? 18;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "1"); svg.setAttribute("height", "1");
  svg.style.overflow = "visible";
  svg.style.left = "0"; svg.style.top = "0";
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - head * Math.cos(ang), by = y2 - head * Math.sin(ang);
  const nx = Math.sin(ang) * head * 0.38, ny = -Math.cos(ang) * head * 0.38;
  svg.innerHTML =
    `<line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" stroke="${color}" stroke-width="${w}"/>` +
    `<polygon points="${x2},${y2} ${bx + nx},${by + ny} ${bx - nx},${by - ny}" fill="${color}"/>`;
  parent.append(svg);
  return svg;
}

/** The dark-teal box that holds per-row formulas. (x, y) is its centre. */
export function panel(parent: HTMLElement, o: { x: number; y: number; w: number; h: number }) {
  const el = div(parent, "panel");
  el.style.width = `${o.w}px`;
  el.style.height = `${o.h}px`;
  return place(el, o.x, o.y);
}

/**
 * Horizontal bars starting at x, one per row centre in ys. set(values) sets widths as
 * value * maxWidth, so value 1 fills maxWidth (keep values in [0, 1]).
 */
export function bars(parent: HTMLElement, o: { x: number; ys: number[]; height: number; maxWidth: number; colors: string[] }) {
  const els = o.ys.map((y, i) => {
    const b = div(parent, "bar");
    b.style.height = `${o.height}px`;
    b.style.borderColor = o.colors[i];
    b.style.background = withAlpha(o.colors[i], 0.78);
    return place(b, o.x, y, "left");
  });
  return {
    set(values: number[]) { values.forEach((v, i) => { els[i].style.width = `${Math.max(v * o.maxWidth, 2)}px`; }); },
  };
}

/**
 * Number line with a draggable red triangle (the only control type for now).
 * Pointer only: click or drag anywhere on the line. onChange gets the value and the marker's x.
 */
export function numberLine(parent: HTMLElement, o: {
  x0: number; x1: number; y: number; min: number; max: number; tick: number;
  value: number; floor?: number; onChange: (v: number, markerX: number) => void;
}) {
  const len = o.x1 - o.x0;
  const el = div(parent, "numberline");
  Object.assign(el.style, { left: `${o.x0}px`, top: `${o.y - 34}px`, width: `${len}px`, height: "52px" });
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(len)); svg.setAttribute("height", "52");
  const n = Math.round((o.max - o.min) / o.tick);
  let lines = `<line x1="0" y1="34" x2="${len}" y2="34" stroke="${C.GREY_B}" stroke-width="1.5"/>`;
  for (let i = 0; i <= n; i++) {
    const tx = (i / n) * len, h = i % 5 === 0 ? 6 : 4;
    lines += `<line x1="${tx}" y1="${34 - h}" x2="${tx}" y2="${34 + h}" stroke="${C.GREY_B}" stroke-width="1.2"/>`;
  }
  svg.innerHTML = lines;
  el.append(svg);
  const marker = div(el, "marker");
  marker.style.top = "8px";
  // Affordance (see viz.css): wiggle with faint chevrons until first moved; grow on hover.
  const hint = div(el, "wiggle-hint", "‹›");
  hint.style.top = "2px";
  el.classList.add("idle");

  const toX = (v: number) => ((v - o.min) / (o.max - o.min)) * len;
  const set = (v: number) => {
    v = Math.min(o.max, Math.max(o.floor ?? o.min, v));
    marker.style.left = hint.style.left = `${toX(v)}px`;
    o.onChange(v, o.x0 + toX(v));
  };
  const fromEvent = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    return o.min + ((e.clientX - r.left) / r.width) * (o.max - o.min);
  };
  el.addEventListener("pointerdown", (e) => {
    el.classList.remove("idle");
    el.setPointerCapture(e.pointerId); el.classList.add("dragging"); set(fromEvent(e));
  });
  el.addEventListener("pointermove", (e) => { if (el.hasPointerCapture(e.pointerId)) set(fromEvent(e)); });
  el.addEventListener("pointerup", () => el.classList.remove("dragging"));
  set(o.value);
  return { set };
}

/** n colours blended from `from` to `to` (manim's color_gradient). */
export function gradient(n: number, from: string = C.BAR_START, to: string = C.BAR_END) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(from), b = p(to);
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : i / (n - 1);
    return "#" + a.map((v, k) => Math.round(v + (b[k] - v) * t).toString(16).padStart(2, "0")).join("");
  });
}

function withAlpha(hex: string, a: number) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}
