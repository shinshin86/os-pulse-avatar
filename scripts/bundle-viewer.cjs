// Optional static assets for hosts that cannot start inline or data: modules.
// The default single-file export remains self-contained and uses only Go.
const { buildSync } = require("esbuild");
const fs = require("node:fs");
const path = require("node:path");

const web = path.resolve(__dirname, "../web");
const out = path.resolve(__dirname, "../build/viewer");
const read = name => fs.readFileSync(path.join(web, name), "utf8");
const template = read("viewer.html");
const css = template.match(/<style>([\s\S]*?)<\/style>/)?.[1];
const body = template.match(/<body>([\s\S]*?)<script type="module">\/\* APP \*\/<\/script>/)?.[1];
if (!css || !body) throw new Error("Missing viewer template sections");

const model = fs.readFileSync(path.join(web, "miko.mavatar")).toString("base64");
const terms = [read("../LICENSE"), read("LICENSE-mesh.txt"), read("MIKO_ASSET_TERMS.md")].join("\n");
const result = buildSync({
  stdin: {
    contents: read("viewer.js").replace("__MODEL__", model),
    resolveDir: web,
    sourcefile: "viewer.js",
  },
  bundle: true,
  format: "iife",
  target: "es2022",
  legalComments: "inline",
  banner: { js: "/*!\n" + terms + "\n*/" },
  write: false,
});

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "viewer.js"), result.outputFiles[0].contents);
fs.writeFileSync(path.join(out, "viewer.css"), css);
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>OS Pulse Avatar</title>
<link rel="stylesheet" href="./viewer.css">
<script defer src="./viewer.js"></script>
</head>
<body>${body}</body>
</html>
`);
