// A standalone file for classrooms without a network connection or a local server.
import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const bundled = await build({
  stdin: {
    contents: `
      import {createRoot} from "react-dom/client";
      import Home from "./app/page.tsx";
      import "katex/dist/katex.min.css";
      import "./app/globals.css";
      import "./app/override.css";
      import "./app/theory.css";
      import "./app/lab.css";
      import "./app/engines.css";
      import "./app/knowledge.css";
      createRoot(document.getElementById("root")).render(<Home/>);
    `,
    loader: "tsx",
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  write: false,
  outfile: "offline.js",
  jsx: "automatic",
  format: "iife",
  target: ["safari16", "chrome110"],
  conditions: ["style", "module"],
  loader: { ".woff2": "dataurl" },
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "embed-fonts",
      setup(context) {
        context.onLoad({ filter: /katex\.min\.css$/ }, async ({ path }) => {
          // All supported browsers use WOFF2. Skip duplicate TTF and WOFF versions.
          const css = await readFile(path, "utf8");
          return {
            loader: "css",
            contents: css.replace(/,url\([^)]+\.(?:woff|ttf)\)\s*format\([^)]+\)/g, ""),
          };
        });
      },
    },
  ],
});
const script = bundled.outputFiles.find((f) => f.path.endsWith(".js")).text;
const styles = bundled.outputFiles.find((f) => f.path.endsWith(".css")).text;
if (/@import\s|url\((?!["']?data:)/.test(styles)) throw new Error("Found a non-embedded resource");
const licenses = await Promise.all(
  ["react", "react-dom", "katex", "tailwindcss"].map((name) =>
    readFile("node_modules/" + name + "/LICENSE", "utf8"),
  ),
);
const file = "outputs/lanthanide-3d-lab.html";
await mkdir("outputs", { recursive: true });
await writeFile(
  file,
  `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>ORBITAL｜镧系配位的物理与数学</title>
<style>${styles}</style></head><body><div id="root"></div>
<noscript>请在允许 JavaScript 的浏览器中打开此文件。</noscript>
<script>${script.replace(/<\/script/gi, "<\\/script")}</script>
<!-- ${licenses.join("\n")} -->
</body></html>`,
);
console.log("Offline lab:", file);
