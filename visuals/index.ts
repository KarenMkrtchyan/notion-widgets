import "../lib/viz.css";

// Lists every visual that has a meta.json next to its index.html.
const metas = import.meta.glob<{ title: string; description: string }>("./*/meta.json", { eager: true, import: "default" });
const list = document.getElementById("list")!;
for (const [path, m] of Object.entries(metas).sort()) {
  const slug = path.split("/")[1];
  const a = document.createElement("a");
  a.className = "card";
  a.href = `./${slug}/`;
  a.innerHTML = `<b></b><span></span> <code>/${slug}/</code>`;
  a.querySelector("b")!.textContent = m.title;
  a.querySelector("span")!.textContent = m.description;
  list.append(a);
}
