// Cover/thumbnail: schoon frame (geen ondertitels/kopregel/balk) + grote titel in kanaalstijl.
// node renderer/cover.js <timeline.json> <out.png> <frame> <titel> [reeks] [achtergrond-url (documentaire)]
const fs = require("fs"), { chromium } = require("playwright");
const { serve, openPage } = require("./serve");
(async () => {
  const [tlPath, out, frame, title, series, bg] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  tl.headline = "";
  tl.cover = true;                                   // overlay: geen voortgangsbalk
  for (const s of tl.scenes) s.words = s.words.map((w) => ({ ...w, start: 1e9, end: 1e9 }));  // geen ondertitels
  tl.events = tl.events.filter((e) => e.type === "poof");  // geen flitsen/speedlines, wel de transformatie-status
  const { srv, base } = await serve();
  const b = await chromium.launch(); const p = await openPage(b, base, tl);
  await p.evaluate((n) => renderFrame(n), +frame);
  if (tl.renderer === "documentary") {
    // Echte footage als achtergrond + documentaire-typografie (Bebas Neue, wit/amber, kanaallabel).
    await p.evaluate(async ({ title, series, bg, name }) => {
      document.body.style.background = `#000 url('${bg}') center/cover no-repeat`;
      await new Promise((r) => { const i = new Image(); i.onload = r; i.onerror = r; i.src = bg; });
      // Woord voor woord afbreken: regels van max ~12 tekens, groot en strak.
      const lines = [];
      for (const w of title.toUpperCase().split(/\s+/)) {
        const last = lines[lines.length - 1];
        if (last && (last + " " + w).length <= 12) lines[lines.length - 1] = last + " " + w; else lines.push(w);
      }
      const d = document.createElement("div");
      d.style.cssText = "position:absolute;inset:0;font-family:'Bebas Neue';text-align:center;color:#fff";
      d.innerHTML = `<div style="position:absolute;inset:0;background:linear-gradient(#000c 0%,#0000 38%,#0000 70%,#000a 100%)"></div>
        <div style="position:absolute;top:250px;left:50px;width:980px">
          <div style="font-size:40px;letter-spacing:10px;color:#FFB21A">${name.toUpperCase()}</div>
          <div style="width:110px;height:8px;background:#FFB21A;margin:18px auto 26px"></div>
          ${lines.map((l, i) => `<div style="font-size:${Math.min(200, Math.floor(1900 / Math.max(5, l.length)))}px;line-height:.95;
            color:${i === lines.length - 1 && lines.length > 1 ? "#FFB21A" : "#fff"};text-shadow:0 8px 30px #000c">${l}</div>`).join("")}
        </div>` +
        (series ? `<div style="position:absolute;top:1540px;left:0;width:1080px"><span style="background:#0b0d12cc;border-left:10px solid #FFB21A;
          padding:16px 36px;font-size:66px;letter-spacing:4px">${series.toUpperCase()}</span></div>` : "");
      document.body.appendChild(d);
    }, { title, series: series || "", bg, name: tl.channel_name || "" });
    await p.screenshot({ path: out });
    await b.close(); srv.close();
    return;
  }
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
