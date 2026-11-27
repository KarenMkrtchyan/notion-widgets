import { C, arrow, bars, col, fmtSigned, gradient, mtext, numberLine, panel, place, stage, tex, vector } from "../../lib/viz";

// Softmax with temperature: p_i = e^{x_i/T} / sum_n e^{x_n/T}. Drag the red marker to change T.
const X = [6.0, -5.0, 4.0, 1.5, 9.9, -2.3, 4.0];
const N = X.length;

const softmax = (x: number[], t: number) => {
  const m = Math.max(...x);
  const e = x.map((v) => Math.exp((v - m) / t)); // shift by max for stability
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
};

const W = 1060, H = 700;
const s = stage(document.getElementById("app")!, W, H);

// layout (stage px)
const ROW = 73;
const rowY = (i: number) => 165 + ROW * i;
const MID = rowY((N - 1) / 2);
const T_ = col("T", C.RED_C);

vector(s, { entries: X.map((v) => fmtSigned(v)), x: 112, y: MID, row: ROW });
arrow(s, 200, MID, 300, MID);
panel(s, { x: 452, y: MID, w: 270, h: 548 });
X.forEach((_, i) =>
  place(tex(s, `e^{x_{${i + 1}}/${T_}} \\Big/ \\displaystyle\\sum_{n=1}^{N} e^{x_n/${T_}}`, 22), 452, rowY(i)));
place(tex(s, "=", 52), 630, MID);
const out = vector(s, { entries: X.map(() => "0.00"), x: 737, y: MID, row: ROW, minWidth: 140 });
const bar = bars(s, { x: 828, ys: X.map((_, i) => rowY(i)), height: 30, maxWidth: 212, colors: gradient(N) });

// "T = 10.00", follows the marker
const label = document.createElement("div");
label.style.display = "flex";
label.style.gap = "10px";
s.append(label);
mtext(label, "T", 40, { italic: true, color: C.RED_C });
mtext(label, "=", 40);
const tVal = mtext(label, "10.00", 40);

numberLine(s, {
  x0: 252, x1: 641, y: 76, min: 0, max: 10, tick: 0.2, value: 10, floor: 0.1,
  onChange: (T, mx) => {
    const p = softmax(X, T);
    out.set(p.map((v) => v.toFixed(2)));
    bar.set(p);
    tVal.textContent = T.toFixed(2);
    place(label, mx + 16, 32, "left");
  },
});
