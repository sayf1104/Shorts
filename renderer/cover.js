// Cover/thumbnail: schoon frame (geen ondertitels/kopregel/balk) + grote titel in kanaalstijl.
// node renderer/cover.js <timeline.json> <out.png> <frame> <titel> [reeks]
const fs = require("fs"), { chromium } = require("playwright");
const { serve, openPage } = require("./serve");
(async () => {
  const [tlPath, out, frame, title, series, thumbJson] = process.argv.slice(2);
  const thumb = thumbJson ? JSON.parse(thumbJson) : null;   // clickbait-thumbnail (script.json "thumb"), anders klassieke cover
  const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
  tl.headline = "";
  tl.cover = true;                                   // overlay: geen voortgangsbalk
  for (const s of tl.scenes) s.words = s.words.map((w) => ({ ...w, start: 1e9, end: 1e9 }));  // geen ondertitels
  tl.events = tl.events.filter((e) => e.type === "poof");
  if (thumb && thumb.no_labels) for (const s of tl.scenes) delete s.labels;   // geen tekstlabels in beeld (botsen met de grote titel)  // geen flitsen/speedlines, wel de transformatie-status
  const { srv, base } = await serve();
  const b = await chromium.launch(); const p = await openPage(b, base, tl);
  await p.evaluate((n) => renderFrame(n), +frame);
  if (thumb) {
    await p.evaluate(({ thumb, series }) => {
      // inzoomen op de reactie + kleuren voller (opvallen in de feed)
      const z = thumb.zoom || { x: 540, y: 900, s: 1 };
      for (const el of [document.getElementById("c"), document.getElementById("ov")]) {
        el.style.transformOrigin = `${z.x}px ${z.y}px`; el.style.transform = `scale(${z.s})`;
      }
      document.getElementById("c").style.filter = "saturate(1.35) contrast(1.1) brightness(1.04)";
      const lines = thumb.text;   // 1-3 korte regels, groot
      const top = thumb.text_y || 230;
      const col = thumb.colors || ["#FFFFFF", "#FFD60A", "#FF3B3B"];
      const d = document.createElement("div");
      d.style.cssText = "position:absolute;left:0;top:0;width:1080px;height:1920px;pointer-events:none;font-family:'Luckiest Guy';text-align:center;overflow:hidden";
      let svg = "";
      if (thumb.circle) { const c = thumb.circle;   // rode cirkel om het belangrijke ding
        svg += `<ellipse cx="${c.x}" cy="${c.y}" rx="${c.r}" ry="${c.ry || c.r}" fill="none" stroke="#000" stroke-width="26" opacity=".55"/>
                <ellipse cx="${c.x}" cy="${c.y}" rx="${c.r}" ry="${c.ry || c.r}" fill="none" stroke="#FF1E1E" stroke-width="16"/>`; }
      if (thumb.arrow) { const a = thumb.arrow;   // dikke rode pijl, punt op (x,y), hoek in graden (0 = pijl wijst naar rechts)
        svg += `<g transform="translate(${a.x} ${a.y}) rotate(${a.angle || 0}) scale(${a.s || 1})">
          <path d="M0 0 L-110 -70 L-110 -30 L-260 -30 L-260 30 L-110 30 L-110 70 Z" fill="#FF1E1E" stroke="#000" stroke-width="12" stroke-linejoin="round"/></g>`; }
      d.innerHTML = `<svg width="1080" height="1920" style="position:absolute;left:0;top:0">${svg}</svg>
        <div style="position:absolute;top:${top}px;left:30px;width:1020px">${lines.map((l, i) =>
        `<div style="font-size:${Math.min(thumb.size || 200, Math.floor(1000 / (l.length * 0.62)))}px;white-space:nowrap;line-height:1.0;color:${col[i % col.length]};
          -webkit-text-stroke:20px #000;paint-order:stroke fill;transform:rotate(${i % 2 ? 2.5 : -2.5}deg);
          text-shadow:10px 12px 0 rgba(0,0,0,.5)">${l}</div>`).join("")}</div>` +
        (thumb.emoji_badge ? `<div style="position:absolute;top:${thumb.emoji_badge.y}px;left:${thumb.emoji_badge.x}px;background:#FF1E1E;color:#fff;border:8px solid #000;border-radius:20px;
          padding:8px 22px;font-size:70px;transform:rotate(-8deg)">${thumb.emoji_badge.text}</div>` : "") +
        (series ? `<div style="position:absolute;top:1540px;left:0;width:1080px"><span style="background:#FFD60A;border:8px solid #000;
          border-radius:24px;padding:12px 30px;font-size:58px;color:#111">${series.toUpperCase()}</span></div>` : "");
      document.body.appendChild(d);
    }, { thumb, series: series || "" });
  } else await p.evaluate(({ title, series }) => {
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
