import { defineConfig } from "vite";
import { resolve } from "node:path";
import { existsSync, readdirSync } from "node:fs";

// Every folder in visuals/ with an index.html becomes its own page:
// visuals/softmax/index.html -> /softmax/
const root = resolve(__dirname, "visuals");
const input: Record<string, string> = { index: resolve(root, "index.html") };
for (const d of readdirSync(root, { withFileTypes: true })) {
  const page = resolve(root, d.name, "index.html");
  if (d.isDirectory() && existsSync(page)) input[d.name] = page;
}

export default defineConfig({
  root,
  build: {
    outDir: resolve(__dirname, "dist"),
    emptyOutDir: true,
    rollupOptions: { input },
  },
  server: { fs: { allow: [__dirname] } },
});
