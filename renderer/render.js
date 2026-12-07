// Rendert alle frames van een timeline.json naar JPEG's met headless Chromium (Playwright).
// Gebruik: node renderer/render.js <timeline.json> <frames_dir> [workers]
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { serve, openPage } = require("./serve");

(async () => {
  const [tlPath, outDir, workersArg] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  const workers = Math.max(1, parseInt(workersArg || "4", 10));
  const doc = tl.renderer === "documentary";
  const { srv, base } = await serve();
  const browser = await chromium.launch();
  let done = 0;
  const t0 = Date.now();
  async function worker(w) {
    const page = await openPage(browser, base, tl);
    for (let n = w; n < tl.frames; n += workers) {
      await page.evaluate((n) => renderFrame(n), n);
      // Documentaire: transparante overlay (PNG met alfa) die ffmpeg over de footage legt.
      if (doc) await page.screenshot({ path: path.join(outDir, `f_${String(n).padStart(5, "0")}.png`), type: "png", omitBackground: true });
      else await page.screenshot({ path: path.join(outDir, `f_${String(n).padStart(5, "0")}.jpg`), type: "jpeg", quality: 93 });
      if (++done % 60 === 0) process.stdout.write(`  frames ${done}/${tl.frames}\r`);
    }
    await page.close();
  }
  await Promise.all([...Array(workers).keys()].map(worker));
  await browser.close(); srv.close();
  console.log(`  ${tl.frames} frames gerenderd (${tl.renderer || "2d"}) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
})();
