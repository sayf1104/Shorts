const { chromium } = require("playwright"); const { serve } = require("../../../../renderer/serve");
(async () => { const { srv, base } = await serve(); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  p.on("pageerror", (e) => console.error("ERR", e.message)); p.on("console", (m) => console.log(m.text()));
  await p.goto(base + "/projects/fate_override/renderer/dev/test.html?mode=" + process.argv[2]); await p.waitForFunction(() => window.done, null, { timeout: 30000 });
  await p.screenshot({ path: process.argv[3] }); await b.close(); srv.close(); })();
