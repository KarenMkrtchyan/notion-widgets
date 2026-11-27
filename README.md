# notion-widgets

> **Motto: use the minimal-complexity tool the job needs.**

3Blue1Brown-style math visuals for Notion notes. Plain HTML/CSS and a small TypeScript component file
(`lib/viz.ts`), with KaTeX for static formulas. No rendering framework. Each visual is its own page
(`/softmax/`, …).

Design rules and how to build a visual: the `notion-viz` skill (`.claude/skills/notion-viz/SKILL.md`).

```
lib/viz.css      design tokens + primitive styles (palette, brackets, panel, bars, marker)
lib/viz.ts       primitives: stage, place, tex, mtext, vector, arrow, panel, bars, numberLine, gradient
visuals/<slug>/  index.html + main.ts + meta.json, one folder per visual
scripts/new.mjs  npm run new -- <slug> "Title"
```

```powershell
npm install
npm run dev        # http://localhost:5173/softmax/
npm run build      # type-check + build to dist/
```

Live at **https://notion-widgets-seven-xi.vercel.app/** (Vercel project `notion-widgets`, scope `karen-51cc`).
Vercel builds from this repo: every push to `main` deploys production.
Embed in Notion with `/embed` → `https://notion-widgets-seven-xi.vercel.app/<slug>/`.

`MANIM_WEB_ISSUES.md` records problems found in manim-web before we dropped it (Nov 2026), in case
they're worth filing upstream.
