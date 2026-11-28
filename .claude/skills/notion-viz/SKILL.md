---
name: notion-viz
description: Make 3Blue1Brown-style math/ML visuals for Karen's Notion notes (softmax, embeddings, attention, ...) in the notion-widgets repo with plain HTML/CSS + lib/viz.ts + KaTeX, then host and embed them. Use when asked to visualize a concept, turn a Notion page's static images into interactive ones, or add/edit a visual in notion-widgets.
---

# Notion visuals (3b1b style)

> **Motto: use the minimal-complexity tool the job needs.** Reach for something heavier only when
> the simpler tool provably can't do it, and say why.

Visuals live in the `notion-widgets` repo (its own git repo, not inside Claude-Context): one folder per visual in `visuals/<slug>/`, served at `/<slug>/`,
embedded in Notion with `/embed`. Reference implementation: `visuals/softmax/main.ts` (about 50 lines).

## 0. Use the simplest tool

- **Default: DOM + CSS** through `lib/viz.ts`. Changing numbers are plain text, bars are divs. A drag
  update costs under 1 ms.
- **KaTeX only for formulas that never change**, typeset once at load. Numbers that change are
  `mtext` / `vector` text in KaTeX's fonts, so they look identical.
- **SVG** for lines, arrows, ticks, curves and 2D plots.
- **3D**: an SVG projection with drag-to-rotate first. Three.js only if that really isn't enough, and
  then labels stay HTML/KaTeX overlays (`CSS2DRenderer`) so the style rules still apply.
- **Never** a render framework (manim-web was dropped: about 12 WebGL renders per drag, 400 KB bundle;
  see `MANIM_WEB_ISSUES.md`). No React/Svelte: a visual is one static scene.

## 1. Break the concept into cores first

Read the Notion page (Notion connector) and list its **cores**: the smallest ideas that each deserve one
picture. Example: the Transformer page's cores are embedding (words → vectors), the forward pass
(matrix × vector), attention, softmax, unembedding. One visual = one core. Agree with Karen on which to build.

## 2. Static first; a control only if the formula is dynamic

- Default is a **static** scene showing the exact math: vectors with numbers, the formula, the result.
- Add **one** control only when the formula has a free parameter whose effect is the point (softmax's T),
  so you see change in input vs change in output. The control is `numberLine` (red triangle on ticks).
  Its affordance is built in, so don't add labels like "drag me": the marker **wiggles with faint ‹ ›
  chevrons every few seconds until it is first moved**, then never again, and it **grows 1.3× on
  hover**. It respects `prefers-reduced-motion`.
- **No keyboard interactions.** No buttons, presets, legends, captions or "try it" text unless asked.

## 3. Design rules (follow exactly)

**Frame.** `stage(app, 1060, 700)`: black, fixed design size, scaled to the embed width. Lay out in stage
px with `place(el, x, y, anchor)`. Keep about 30 px clear at every edge.

**Palette** (`C` in viz.ts, CSS vars in viz.css); never other colours:
- white: numbers, brackets, formulas
- `GREY_A`: arrows; `GREY_B`: ticks and axes
- `RED_C`: the parameter being varied (T), wherever it appears
- `BLUE_C`: vectors/inputs as a concept, panel border; `YELLOW_C`: highlight, the "word" side
- bars/sequences: `gradient(n)` (blue → yellow, sampled from 3b1b), fill 78% + solid edge
- panel fill `--panel-fill` (dark teal)

**Type.** All math is Computer Modern via KaTeX fonts: `tex()` for formulas, `mtext()` for changing
text (`italic: true` for variables like T, x). Sizes: vector entries 46, labels 40, `=` 52, formulas
inside a panel 22. Use `fmtSigned` for signed entries (true minus sign `−`), `toFixed(2)` for probabilities.

**Rows.** Things that line up row-by-row (vector entries, panel formulas, bars) share one
`rowY(i) = top + ROW * i` with `ROW = 73`. Never position rows independently.

**Math primitives** (add new ones to `viz.ts` + `viz.css`, never one-off in a visual):
| Primitive | Use |
|---|---|
| `vector({entries, x, y, row})` | column vector in [ ] brackets with serifs; `.set()` updates entries |
| `tex(parent, latex, size)` + `col(s, color)` | static formula; colour a symbol with `col` |
| `mtext(parent, text, size, {italic, color})` | changing text in the math font |
| `arrow(x1, y1, x2, y2)` | grey arrow with filled head |
| `panel({x, y, w, h})` | dark-teal box holding per-row formulas |
| `bars({x, ys, height, maxWidth, colors})` | horizontal bars; value 1 = maxWidth |
| `numberLine({x0, x1, y, min, max, tick, value, floor, onChange})` | the one control type (idle wiggle + hover zoom built in) |

When a new visual needs something missing (matrix, axes, dot product, heatmap...), write it as a
primitive with the same conventions: centre-anchored, stage px, `.set()` for anything that changes.
Name it after the math object (`matrix`, `axes2d`, `heatmap`). If it has variants, use options, not new names.

**Math correctness.** Consistent indices (x_1…x_N with Σ_{n=1}^{N}), numbers recomputed on every
change, and nothing overflows at the parameter extremes (bars scale so value 1 still fits).

## 4. Build

```powershell
npm run new -- <slug> "Title"     # scaffolds visuals/<slug>/ with a static scene
npm run dev                       # or preview_start "notion-widgets" (port 5174)
```

## 5. Verify

- `npx tsc --noEmit` and `npx vite build` pass.
- Preview at about 983×660, screenshot, compare against any reference image Karen gave.
- Drive the control with pointer events and check both extremes (layout fits, numbers right).
  To time it, measure the handler per move (softmax: about 0.7 ms). The preview pane throttles
  animation frames when hidden, so frame timings from it are meaningless.

## 6. Ship

- Repo: public `github.com/KarenMkrtchyan/notion-widgets`, branch `main`. Vercel project
  `notion-widgets` (`prj_ONlBBZfZnyddDWLSzyie5oAdlwF5`, scope `karen-51cc`,
  `team_NQogtyZVaMnOx0RtpWJMbv2w`) builds from that repo: **pushing to `main` deploys production**.
  Commit and push only when Karen asks; a push is a deploy.
- Fallback if the Git link is broken: `create_deployment` (framework `vite`, build `npm run build`,
  output `dist`, target `production`). Unchanged files can be referenced by `{file, sha, size}` (sha1).
  If it returns 403, call `authorize_team_access` and give Karen the link (it expires in 10 minutes).
- **Public URL: `https://notion-widgets-seven-xi.vercel.app/<slug>/`.** The `*-karen-51cc.vercel.app`
  aliases are behind Vercel login, so never embed those.
- Confirm live with `curl` (the bundle hash matches the local build). The browser pane can't open vercel.app.
- Embed with `notion-update-page` → `insert_content` of
  `<embed source="https://notion-widgets-seven-xi.vercel.app/<slug>/"></embed>` next to (not
  replacing) the image it upgrades, unless Karen says to replace it.
