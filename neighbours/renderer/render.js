// Rendert alle frames van een timeline.json met N parallelle Chromium-pagina's.
// node render.js <timeline.json> <frames-dir> [workers]
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const [tlPath, outDir, nw = "4", only] = process.argv.slice(2);
const root = __dirname;
const types = { ".html": "text/html", ".js": "text/javascript", ".woff2": "font/woff2", ".json": "application/json" };
const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
const frames = only ? only.split(",").map(Number) : [...Array(tl.frames).keys()];
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); r.end(d); });
}).listen(0, async () => {
  const b = await chromium.launch();
  const N = Math.min(+nw, frames.length);
  let done = 0; const t0 = Date.now();
  await Promise.all([...Array(N).keys()].map(async (w) => {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    p.on("pageerror", (e) => console.log("ERR", e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
    await p.waitForFunction(() => window.__ready);
    await p.evaluate((x) => window.setup(x), tl);
    await p.evaluate(() => document.fonts.ready);
    for (let i = w; i < frames.length; i += N) {
      const n = frames[i];
      await p.evaluate((k) => window.renderFrame(k), n);
      await p.screenshot({ path: path.join(outDir, `f_${String(n).padStart(5, "0")}.png`) });
      if (++done % 60 === 0) console.log(`  ${done}/${frames.length} frames (${((Date.now() - t0) / done).toFixed(0)} ms/frame)`);
    }
  }));
  await b.close(); srv.close();
});
