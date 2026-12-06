#!/usr/bin/env node
// Frame renderer (headless Chromium + three.js). Writes JPEG frames for the graphics version and,
// with --clean, a second textless frame set from the same render (CLEAN master).
//
//   node scripts/render.js <timeline.json> <outDir> [--workers 4] [--from F] [--to F] [--step N] [--clean] [--frames a,b,c]
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");

const SRC = path.resolve(__dirname, "..", "src");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".woff2": "font/woff2", ".json": "application/json" };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, out) => {
      const p = path.normalize(path.join(SRC, decodeURIComponent(req.url.split("?")[0])));
      if (!p.startsWith(SRC) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { out.writeHead(404); return out.end(); }
      out.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
      fs.createReadStream(p).pipe(out);
    });
    srv.listen(0, "127.0.0.1", () => res({ srv, base: `http://127.0.0.1:${srv.address().port}` }));
  });
}
function arg(name, def) { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : def; }
const flag = (name) => process.argv.includes("--" + name);

(async () => {
  const [tlPath, outDir] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  const workers = parseInt(arg("workers", "4"), 10);
  const from = parseInt(arg("from", "0"), 10), to = Math.min(tl.frames, parseInt(arg("to", String(tl.frames)), 10));
  const step = parseInt(arg("step", "1"), 10);
  const clean = flag("clean");
  let list = arg("frames", null) ? arg("frames").split(",").map(Number) : null;
  if (!list) { list = []; for (let n = from; n < to; n += step) list.push(n); }
  // resume: skip frames that already exist
  const out = (n, sub) => path.join(outDir, sub, `f_${String(n).padStart(5, "0")}.jpg`);
  fs.mkdirSync(path.join(outDir, "full"), { recursive: true });
  if (clean) fs.mkdirSync(path.join(outDir, "clean"), { recursive: true });
  if (flag("resume")) list = list.filter((n) => !fs.existsSync(out(n, "full")) || (clean && !fs.existsSync(out(n, "clean"))));
  const { srv, base } = await serve();
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  let done = 0; const t0 = Date.now();
  async function worker(w) {
    const page = await browser.newPage({ viewport: { width: tl.width, height: tl.height }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => { console.error("page error:", e.message); process.exit(1); });
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.error("console:", m.text().slice(0, 300)); });
    await page.goto(base + "/index.html");
    await page.waitForFunction(() => typeof window.setup === "function");
    await page.evaluate(async (data) => { await window.setup(data); }, tl);
    for (let k = w; k < list.length; k += workers) {
      const n = list[k];
      await page.evaluate((n) => window.renderFrame(n), n);
      await page.screenshot({ path: out(n, "full"), type: "jpeg", quality: 92 });
      if (clean) {
        await page.evaluate(() => { document.getElementById("ov").style.visibility = "hidden"; });
        await page.screenshot({ path: out(n, "clean"), type: "jpeg", quality: 92 });
        await page.evaluate(() => { document.getElementById("ov").style.visibility = "visible"; });
      }
      done++;
      if (done % 50 === 0) {
        const el = (Date.now() - t0) / 1000, rate = done / el;
        process.stdout.write(`  ${done}/${list.length} frames · ${(1 / rate).toFixed(2)} s/frame · ETA ${((list.length - done) / rate / 60).toFixed(1)} min\n`);
      }
    }
    await page.close();
  }
  await Promise.all([...Array(workers).keys()].map(worker));
  await browser.close(); srv.close();
  console.log(`  rendered ${list.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
})();
