import { build } from "esbuild";
import {
  readFileSync as read,
  readdirSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import path from "node:path";
const options = {
  bundle: true,
  write: false,
  minify: true,
  legalComments: "inline",
  define: { "process.env.NODE_ENV": '"production"' },
};
const worker = (
  await build({ ...options, entryPoints: ["src/batch.worker.ts"] })
).outputFiles[0].text;
// Price templates are downloads in the app, so embed every one of them.
const downloads = Object.fromEntries(
  readdirSync("public", { recursive: true })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".csv"))
    .map((f) => ["/" + f, read("public/" + f, "utf8")]),
);
const js = (
  await build({
    ...options,
    entryPoints: ["scripts/offline.tsx"],
    define: {
      ...options.define,
      DOWNLOADS: JSON.stringify(downloads),
    },
    plugins: [
      {
        name: "offline",
        setup(b) {
          b.onResolve(
            { filter: /^(next\/link|\.\/makeWorker)$/ },
            ({ path }) => ({ path, namespace: "inline" }),
          );
          b.onLoad({ filter: /.*/, namespace: "inline" }, ({ path }) => ({
            contents:
              path === "next/link"
                ? 'export default "a"'
                : `const url=URL.createObjectURL(new Blob([${JSON.stringify(worker)}],{type:"text/javascript"}));export function makeWorker(){return new Worker(url)}`,
          }));
        },
      },
    ],
  })
).outputFiles[0].text;
const fonts = Array.from(
  read("src/app/layout.tsx", "utf8").matchAll(
    /['"](@fontsource[^'"]+\.css)['"]/g,
  ),
  (m) => m[1],
);
const css = (
  await build({
    ...options,
    stdin: {
      contents:
        fonts.map((f) => '@import "' + f + '";').join("\n") +
        '@import "./src/app/styles.css";',
      resolveDir: process.cwd(),
      loader: "css",
    },
    loader: { ".woff2": "dataurl", ".woff": "dataurl", ".svg": "dataurl" },
    plugins: [
      {
        name: "stadium",
        setup(b) {
          b.onResolve({ filter: /ballpark.svg$/ }, () => ({
            path: path.resolve("public/ballpark.svg"),
          }));
        },
      },
    ],
  })
).outputFiles[0].text;
const notices = [
  ...fonts.map((f) => "node_modules/" + path.dirname(f) + "/LICENSE"),
  ...[
    "react",
    "react-dom",
    "scheduler",
    "lucide-react",
    "papaparse",
    "zod",
  ].map((f) => "node_modules/" + f + "/LICENSE"),
]
  .map((f) => read(f, "utf8"))
  .join("\n");
mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/Riponomics.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Riponomics · Sports card simulator</title><style>${css}</style><body><div id="app"></div><script>${js.replaceAll("</script", "<\\/script")}</script><!--${notices.replaceAll("--", "–")}--></body></html>`,
);
