// Cover/thumbnail: schoon frame (geen ondertitels/kopregel/balk) + grote titel in kanaalstijl.
// node renderer/cover.js <timeline.json> <out.png> <frame> <titel> [reeks]
const fs = require("fs"), { chromium } = require("playwright");
const { serve, openPage } = require("./serve");
(async () => {
  const [tlPath, out, frame, title, series] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  tl.headline = "";
  tl.cover = true;                                   // overlay: geen voortgangsbalk
  for (const s of tl.scenes) s.words = s.words.map((w) => ({ ...w, start: 1e9, end: 1e9 }));  // geen ondertitels
  tl.events = tl.events.filter((e) => e.type === "poof");  // geen flitsen/speedlines, wel de transformatie-status
  const { srv, base } = await serve();
  const b = await chromium.launch(); const p = await openPage(b, base, tl);
  await p.evaluate((n) => renderFrame(n), +frame);
  await p.evaluate(({ title, series }) => {
    const d = document.createElement("div");
    d.style.cssText = "position:absolute;left:0;top:0;width:1080px;height:1920px;pointer-events:none;font-family:'Luckiest Guy';text-align:center";
    const words = title.toUpperCase().split(/(?<=[.!?])\s+/);
    d.innerHTML = `<div style="position:absolute;top:270px;left:40px;width:1000px">${words.map((l, i) =>
      `<div style="font-size:${Math.min(170, Math.floor(980 / (l.length * 0.66)))}px;white-space:nowrap;line-height:1.05;color:${i % 2 ? "#FF3B3B" : "#FFD60A"};
        -webkit-text-stroke:16px #000;paint-order:stroke fill;transform:rotate(${i % 2 ? 3 : -3}deg);
        text-shadow:8px 10px 0 rgba(0,0,0,.45)">${l}</div>`).join("")}</div>` +
      (series ? `<div style="position:absolute;top:1540px;left:0;width:1080px"><span style="background:#fff;border:8px solid #2B1D14;
        border-radius:24px;padding:14px 34px;font-size:64px;color:#111">${series.toUpperCase()}</span></div>` : "");
    document.body.appendChild(d);
  }, { title, series: series || "" });
  await p.screenshot({ path: out });
  await b.close(); srv.close();
})();
