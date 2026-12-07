// Mini-webserver voor de renderpagina's (ES-modules werken niet via file://). Alleen 127.0.0.1.
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".woff2": "font/woff2", ".json": "application/json", ".png": "image/png" };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split("?")[0])));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, base: `http://127.0.0.1:${srv.address().port}` }));
  });
}
// Pagina voor deze timeline: 2D (renderer/) of 3D (renderer3d/)
const pageFor = (tl) => (tl.renderer === "3d" ? "/renderer3d/index.html"
  : tl.renderer === "documentary" ? "/renderer/documentary.html" : "/renderer/index.html");
async function openPage(browser, base, tl) {
  const page = await browser.newPage({ viewport: { width: tl.width || 1080, height: tl.height || 1920 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => { console.error("Paginafout:", e.message); process.exit(1); });
  page.on("console", (m) => { if (m.type() === "error") console.error("Console:", m.text()); });
  await page.goto(base + pageFor(tl));
  await page.waitForFunction(() => typeof window.setup === "function" && typeof window.renderFrame === "function");
  await page.evaluate(async (data) => { setup(data); await Promise.all((data.fonts || ["100px 'Luckiest Guy'"]).map((f) => document.fonts.load(f))); await document.fonts.ready; }, tl);
  return page;
}
module.exports = { serve, openPage };
