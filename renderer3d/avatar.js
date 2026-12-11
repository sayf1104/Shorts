// Profielfoto renderen: node renderer3d/avatar.js <pack> <id> <emotion> <out.png>
const { chromium } = require("playwright");
const { serve } = require("../renderer/serve");
(async () => {
  const [pack, id, emotion, out] = process.argv.slice(2);
  const { srv, base } = await serve();
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  p.on("pageerror", (e) => { console.error(e.message); process.exit(1); });
  await p.goto(`${base}/renderer3d/avatar.html?pack=${pack}&id=${id}&emotion=${emotion}`);
  await p.waitForFunction(() => window.__done === true);
  await p.screenshot({ path: out });
  await b.close(); srv.close();
  console.log(`profielfoto -> ${out}`);
})();
