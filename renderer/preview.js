// Snelle check: rendert losse frames naar PNG. node renderer/preview.js <timeline.json> <out_dir> <frame> [frame...]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
(async () => {
  const [tlPath, outDir, ...frames] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => { console.error(e.message); process.exit(1); });
  await p.goto("file://" + path.join(__dirname, "index.html"));
  await p.evaluate(async (d) => { setup(d); await document.fonts.load("100px 'Luckiest Guy'"); await document.fonts.ready; }, tl);
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of frames) { await p.evaluate((n) => renderFrame(n), +f); await p.screenshot({ path: path.join(outDir, `p_${f}.png`) }); }
  await b.close();
})();
