# manim-web issues log

Problems found while building visuals with [manim-web](https://github.com/maloyan/manim-web), written
so each one can become a GitHub issue or PR. Add new ones as they come up; mark them once filed or fixed.

Environment: manim-web 0.42.0, Vite 6, TypeScript 5.6, Chrome (Claude desktop browser pane), Windows 10.

| # | Issue | Severity | Our workaround | Status |
|---|-------|----------|----------------|--------|
| 1 | Optional `pptxgenjs` import breaks Vite dev server | High (blocks first run) | alias to stub | not filed |
| 2 | `\color` / `\textcolor` in MathTex render nothing, silently | High | `tex()` phantom-diff colouring | not filed |
| 3 | Multi-part MathTex assigns glyphs to the wrong parts | Medium | same as #2 | not filed |
| 4 | `setColorByTex` colours the whole formula | Medium | same as #2 | not filed |
| 5 | `Triangle` has no `setStroke` | Low | `setColor` + `setFill` | not filed |
| 6 | `Matrix` `vBuff` isn't centre-to-centre like ManimCE | Low | tuned constant | not filed |
| 7 | Auto-render redraws the whole scene on every add/remove (about 12 renders per drag event) | High (laggy interaction) | `autoRender: false` + `requestRender` once per frame | not filed |

---

## 1. Optional `pptxgenjs` dynamic import breaks `vite` dev

**Repro:** new Vite vanilla-ts app, `npm i manim-web`, import anything from it, `npm run dev`, open the page.

**Actual:** 500 from the dev server:
`[plugin:vite:import-analysis] Failed to resolve import "pptxgenjs" from "node_modules/.vite/deps/manim-web.js"`.
The code is `await import(/* @vite-ignore */ "pptxgenjs")` inside a try/catch. Vite still analyses a
string-literal specifier despite `@vite-ignore`. It fails both with pre-bundling and with
`optimizeDeps.exclude: ["manim-web"]`.

**Expected:** works out of the box, since PowerPoint export is optional.

**Suggested fix (PR):** make the specifier non-literal so bundlers can't resolve it statically, e.g.
`const mod = "pptxgenjs"; await import(/* @vite-ignore */ mod);`, or declare it as an optional
peer dependency and document an alias.

**Workaround:** `resolve.alias: { pptxgenjs: "lib/stub.ts" }` in `vite.config.ts`.

## 2. KaTeX colour commands render nothing, with no error

**Repro:**
```ts
const t = new MathTex({ latex: "{\\color{#FC6255}T} = 10.00" });
await t.waitForRender();
t.getWidth();        // 0
t.submobjects.length // 0
t.getRenderError();  // null
```
The same happens with `\color{red}`, `\textcolor{red}{T}` and `\htmlStyle{color:#FC6255}{T}`. Without the colour command
(`"T = 10.00"`) it renders 7 glyphs.

**Expected:** coloured glyphs (KaTeX supports these), or at least a non-null `getRenderError()`.

**Likely cause:** to check. Probably the glyph extraction from KaTeX output doesn't descend into the
coloured span, or chokes on its inline style.

## 3. Multi-part MathTex mis-assigns glyphs when parts aren't balanced on their own

**Repro:**
```ts
const t = new MathTex({ latex: ["e^{x_1/", "T", "} \\Big/ \\sum_{n=1}^{N} e^{x_n/", "T", "}"] });
await t.waitForRender();
[0,1,2,3,4].map(i => t.getPart(i).submobjects.length); // [0, 1, 0, 1, 14]
t.getPart(1).setColor(RED);                              // colours "e", not "T"
```
The joined string renders correctly (16 glyphs), but the per-part split is wrong. ManimCE handles this
(`MathTex("e^{x_1/", "T", "}")` and `{{ }}` isolation are the standard way to colour a symbol).

**Expected:** `getPart(1)` is the first `T`, `getPart(3)` the second.

## 4. `setColorByTex("T", c)` colours every glyph of a single-string MathTex

**Repro:** `new MathTex({ latex: "e^{x_1/T} \\Big/ \\sum_{n=1}^{N} e^{x_n/T}" })`, then
`setColorByTex("T", RED)`. All 16 glyphs turn red.

**Expected (ManimCE):** only submobjects whose tex matches `T`. Probably because a single-string
MathTex is one part, so a substring match colours the whole part. ManimCE splits on the substring
first (like `substrings_to_isolate`).

## 5. `Triangle` has no `setStroke`

`new Triangle().setStroke(RED, 0)`: TS2339 `Property 'setStroke' does not exist on type 'Triangle'`,
and at runtime `TypeError: ... setStroke is not a function`. Other shapes and ManimCE support it.
Workaround: `setColor(c)` + `setFill(c, 1)`.

## 6. `Matrix` `vBuff` doesn't match ManimCE's `v_buff`

In ManimCE `v_buff` is the centre-to-centre distance between rows. In manim-web, a single-column
`Matrix` with `vBuff: 1.04, fontSize: 48` put rows about 0.8 world units apart (measured from a
screenshot, so approximate). We need `vBuff: 1.62` at `fontSize: 60` to get about 1.04. Either document
the semantics or match ManimCE.

## 7. Auto-render does a full WebGL render on every `add` / `remove`

**Repro:** softmax scene (about 14 top-level mobjects). On each drag event the handler removes one
`VGroup` and adds a new one (output vector + bars + label), and `makeDraggable` has its default
`autoRender: true`. Instrumenting `WebGLRenderer.render` during a 40-event drag gave **482 renders**
(about 12 per event, about 3.4 ms each). The drag lags visibly, especially inside a Notion iframe.

**Expected:** mutations within one frame are batched into a single render. A dirty flag plus one
`requestAnimationFrame` per frame would do it. Today `scene.add(group)` appears to render per child.

**Workaround (ours):** `new Scene(el, { autoRender: false })`, `makeDraggable(..., { autoRender: false })`,
and a `requestRender(scene)` helper that renders once on the next animation frame
(`lib/manim.ts`). After the fix: 40 renders for 40 events.

**Suggested fix (PR):** make auto-render frame-coalesced (schedule one `requestAnimationFrame`
instead of rendering synchronously), or at least render once per top-level `add(...mobjects)` call.

---

## Notes (not bugs, but worth knowing)

- MathTex is asynchronous. Use `await t.waitForRender()` before reading its size or calling `moveTo`
  (our `tex()` helper always does this).
- Production bundle for one simple 2D scene is about 1.45 MB (about 400 KB gzipped). Fine for us. A tree-shaking
  pass upstream might help (three.js, KaTeX and exporters all end up in the bundle).
