// Rendert alle frames van een timeline.json naar JPEG's met headless Chromium (Playwright).
// Gebruik: node renderer/render.js <timeline.json> <frames_dir> [workers]
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

(async () => {
  const [tlPath, outDir, workersArg] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  const workers = Math.max(1, parseInt(workersArg || "4", 10));
  const url = "file://" + path.join(__dirname, "index.html");
  const browser = await chromium.launch();
  let done = 0;
  const t0 = Date.now();

  async function worker(w) {
    const page = await browser.newPage({ viewport: { width: tl.width, height: tl.height }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => { console.error("Paginafout:", e.message); process.exit(1); });
    await page.goto(url);
    await page.evaluate(async (data) => { setup(data); await document.fonts.load("100px 'Luckiest Guy'"); await document.fonts.load("700 40px Fredoka"); await document.fonts.ready; }, tl);
    for (let n = w; n < tl.frames; n += workers) {
      await page.evaluate((n) => renderFrame(n), n);
      await page.screenshot({ path: path.join(outDir, `f_${String(n).padStart(5, "0")}.jpg`), type: "jpeg", quality: 93 });
      done++;
      if (done % 60 === 0) process.stdout.write(`  frames ${done}/${tl.frames}\r`);
    }
    await page.close();
  }

  await Promise.all([...Array(workers).keys()].map(worker));
  await browser.close();
  console.log(`  ${tl.frames} frames gerenderd in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
})();
