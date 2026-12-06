// Snelle check: rendert losse frames naar PNG. node renderer/preview.js <timeline.json> <out_dir> <frame> [frame...]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const { serve, openPage } = require("./serve");
(async () => {
  const [tlPath, outDir, ...frames] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  const { srv, base } = await serve();
  const b = await chromium.launch(); const p = await openPage(b, base, tl);
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of frames) { await p.evaluate((n) => renderFrame(n), +f); await p.screenshot({ path: path.join(outDir, `p_${f}.png`) }); }
  await b.close(); srv.close();
})();
