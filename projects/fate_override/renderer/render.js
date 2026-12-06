// Renders every frame of a timeline twice from ONE 3D render: frames/clean (no captions) + frames/cap (captions).
// Also writes <episode>/events.json (SFX/music cues derived from the shot list).
// Usage: node render.js <timeline.json> <frames_dir> [workers]
//        node render.js <timeline.json> <out_dir> preview <frame,frame,...>   (PNG stills with captions)
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { serve } = require("../../../renderer/serve");
const PAGE = "/projects/fate_override/renderer/index.html";

async function open(browser, base, tl) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => { console.error("Page error:", e.message); process.exit(1); });
  page.on("console", (m) => { if (m.type() === "error") console.error("Console:", m.text()); });
  await page.goto(base + PAGE);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await page.evaluate(async (data) => { await document.fonts.load("100px Anton"); await document.fonts.ready; setup(data); }, tl);
  return page;
}

(async () => {
  const [tlPath, outDir, mode, list] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  const { srv, base } = await serve();
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--ignore-gpu-blocklist"] });
  const first = await open(browser, base, tl);
  const events = await first.evaluate(() => getEvents());
  const shots = await first.evaluate(() => getShots());
  fs.writeFileSync(path.join(path.dirname(tlPath), "events.json"), JSON.stringify(events, null, 1));
  fs.writeFileSync(path.join(path.dirname(tlPath), "shots.json"), JSON.stringify(shots, null, 1));
  if (mode === "preview") {
    fs.mkdirSync(outDir, { recursive: true });
    for (const f of list.split(",").map(Number)) {
      await first.evaluate((n) => { renderFrame(n); showCaptions(true); }, f);
      await first.screenshot({ path: path.join(outDir, `p_${String(f).padStart(5, "0")}.png`) });
    }
    await browser.close(); srv.close(); return;
  }
  if (mode === "cover") {   // node render.js <tl> <cover.png> cover <frame>: clean 3D frame + title card
    await first.evaluate((n) => { renderFrame(n); showCaptions(false); document.getElementById("fx").style.display = "none"; }, +list);
    await first.evaluate(() => {
      const d = document.createElement("div");
      d.style.cssText = "position:absolute;left:0;top:0;width:1080px;height:1920px";
      const T = (x, y, txt, size, fill, rot = 0) => `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" text-anchor="middle" font-family="Anton" font-size="${size}" fill="${fill}" stroke="#000" stroke-width="${size * 0.16}" paint-order="stroke" stroke-linejoin="round">${txt}</text>`;
      d.innerHTML = `<svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
        <linearGradient id="g2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
        <rect width="1080" height="760" fill="url(#g)"/><rect y="1300" width="1080" height="620" fill="url(#g2)"/>
        ${T(540, 470, "5 DUMBEST", 210, "#FFFFFF", -3)}
        ${T(540, 690, "ROBBERS", 250, "#FFD60A", -3)}
        <g transform="translate(540 1540)"><rect x="-300" y="-62" width="600" height="96" rx="14" fill="#FF2D3A" stroke="#000" stroke-width="8"/>
        <text y="12" text-anchor="middle" font-family="Anton" font-size="62" fill="#fff" letter-spacing="3">TOP 5 BIZARRE STORIES</text></g>
        ${T(540, 1680, "ALL TRUE CASES", 70, "#FFFFFF")}
      </svg>`;
      document.body.appendChild(d);
    });
    await first.screenshot({ path: outDir });
    await browser.close(); srv.close(); return;
  }
  const workers = Math.max(1, parseInt(mode || "4", 10));
  const pages = [first];
  for (let k = 1; k < workers; k++) pages.push(await open(browser, base, tl));
  let done = 0; const t0 = Date.now();
  await Promise.all(pages.map(async (page, w) => {
    for (let n = w; n < tl.frames; n += workers) {
      const name = `f_${String(n).padStart(5, "0")}.jpg`;
      await page.evaluate((n) => { renderFrame(n); showCaptions(false); }, n);
      await page.screenshot({ path: path.join(outDir, "clean", name), type: "jpeg", quality: 95 });
      await page.evaluate(() => showCaptions(true));
      await page.screenshot({ path: path.join(outDir, "cap", name), type: "jpeg", quality: 95 });
      if (++done % 60 === 0) { const el = (Date.now() - t0) / 1000; process.stdout.write(`  frames ${done}/${tl.frames}  (${(el / done).toFixed(2)} s/frame, eta ${((tl.frames - done) * el / done / 60).toFixed(1)} min)\n`); }
    }
  }));
  await browser.close(); srv.close();
  console.log(`  ${tl.frames} frames rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
})();
