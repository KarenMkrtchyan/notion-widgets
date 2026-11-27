// Usage: npm run new -- <slug> "Title"
// Creates visuals/<slug>/ with index.html, main.ts (a static scene built from lib/viz) and meta.json.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [slug, ...titleParts] = process.argv.slice(2);
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Usage: npm run new -- <slug> "Title"   (slug: lowercase letters, digits, dashes)');
  process.exit(1);
}
const title = titleParts.join(" ") || slug;
const dir = join("visuals", slug);
if (existsSync(dir)) { console.error(`${dir} already exists`); process.exit(1); }
mkdirSync(dir, { recursive: true });

writeFileSync(join(dir, "meta.json"), JSON.stringify({ title, description: "TODO: one line on what this shows." }, null, 2) + "\n");

writeFileSync(join(dir, "index.html"), `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="./main.ts"></script>
</body>
</html>
`);

writeFileSync(join(dir, "main.ts"), `import { C, arrow, col, fmtSigned, place, stage, tex, vector } from "../../lib/viz";

// ${title}: static scene. Add a control (see visuals/softmax) only if the formula has a free parameter.
const s = stage(document.getElementById("app")!, 1060, 700);
const ROW = 73, MID = 350;

vector(s, { entries: [1, -2, 0.5].map((v) => fmtSigned(v)), x: 300, y: MID, row: ROW });
arrow(s, 400, MID, 520, MID);
place(tex(s, \`f(\${col("x", C.BLUE_C)})\`, 52), 640, MID);
`);

console.log(`Created ${dir}/  ->  served at /${slug}/  (npm run dev to preview)`);
