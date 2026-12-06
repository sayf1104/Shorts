#!/usr/bin/env node
// Phase 13: three 1280x720 thumbnails. The 3D image is rendered with the same engine as the episode
// (clean frame, no overlay), the title type is composed in HTML (Anton) and captured by Playwright.
// Also writes a "small size" check sheet (thumbnails at 320x180 and 168x94, as in YouTube lists/mobile).
//
//   node scripts/generate-thumbnails.js episode-001
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const ep = process.argv[2] || "episode-001";
const EP = path.join(ROOT, "episodes", ep);
const OUT = path.join(EP, "renders", "thumbnails");
fs.mkdirSync(OUT, { recursive: true });

// one shot per thumbnail; camDef overrides the stage camera for a poster composition
const THUMBS = {
  A: { text: ["0 IQ", "ROBBERS"], colors: ["#FFD60A", "#FFFFFF"], side: "right",
       shot: { set: "void_figure", cam: "cu", grade: "noir", p: { cctv: true, handItem: "lemon" }, cast: { wheeler: "hold_up:shock" },
               camDef: { pos: [-0.2, 1.65, 2.2], look: [0.55, 1.75, 0], fov: 40, ap: 0.12 } } },
  B: { text: ["HOW?!"], colors: ["#FF2D2D"], side: "right",
       shot: { set: "taxi_ext:norwalk", cam: "curb", grade: "day_warm", p: { red: 1, taxi: "parked", handItem: "lemon" }, cast: { tolliver: "hold_up:shock@taxi_side" },
               camDef: { pos: [-3.1, 1.5, 4.3], look: [-3.05, 1.45, 7.4], fov: 31, ap: 0.1 } } },
  C: { text: ["HE THOUGHT", "THIS WORKED"], colors: ["#FFFFFF", "#FFD60A"], side: "left",
       shot: { set: "monitor_room", cam: "wide", grade: "noir", p: { feed: "bank_wheeler", handItem: "lemon" }, cast: { wheeler: "hold_up:smug@front" },
               camDef: { pos: [1.05, 1.45, 2.95], look: [0.05, 1.42, 0.2], fov: 36, ap: 0.1 } } },
};

const tl0 = JSON.parse(fs.readFileSync(path.join(EP, "timeline.json"), "utf8"));
const keys = Object.keys(THUMBS);
const shots = keys.map((k, i) => ({ ...THUMBS[k].shot, mv: "static", start: i * 2, end: i * 2 + 2, chapter: "thumb", beat: 0 }));
const tl = { ...tl0, shots, graphics: [], fx: [], chapters: [], duration: keys.length * 2, frames: keys.length * 60 };
const tlPath = path.join(OUT, "thumb_timeline.json");
fs.writeFileSync(tlPath, JSON.stringify(tl));
const frames = keys.map((k, i) => i * 60 + 30);
execFileSync("node", [path.join(__dirname, "render.js"), tlPath, path.join(OUT, "raw"), "--workers", "1", "--frames", frames.join(",")], { stdio: "inherit" });

const font = (f) => "file://" + path.join(ROOT, "src", "fonts", f);
function html(k, img) {
  const t = THUMBS[k];
  const lines = t.text.map((s, i) => `<div class="l" style="color:${t.colors[i]};font-size:${t.text.length === 1 ? 250 : s.length > 8 ? 120 : 150}px">${s}</div>`).join("");
  return `<!doctype html><html><head><style>
@font-face{font-family:Anton;src:url(${font("anton-latin-400-normal.woff2")})}
@font-face{font-family:Oswald;src:url(${font("oswald-latin-700-normal.woff2")})}
html,body{margin:0;width:1280px;height:720px;overflow:hidden;background:#000}
.bg{position:absolute;inset:0;background:url(${img}) center/cover;filter:saturate(1.25) contrast(1.12)}
.v{position:absolute;inset:0;background:radial-gradient(ellipse at ${t.side === "right" ? "35%" : "65%"} 50%,transparent 45%,rgba(0,0,0,.6) 100%)}
.side{position:absolute;top:0;bottom:0;${t.side}:0;width:56%;background:linear-gradient(${t.side === "right" ? "to left" : "to right"},rgba(0,0,0,.6),transparent)}
.txt{position:absolute;${t.side}:44px;top:50%;transform:translateY(-50%) rotate(-3deg);text-align:${t.side === "right" ? "right" : "left"}}
.l{font-family:Anton;line-height:.98;letter-spacing:1px;-webkit-text-stroke:10px #000;paint-order:stroke fill;text-shadow:0 8px 0 rgba(0,0,0,.65)}
.brand{position:absolute;bottom:22px;${t.side === "right" ? "left" : "right"}:28px;font-family:Oswald;font-size:26px;letter-spacing:4px;color:#fff;text-shadow:0 2px 4px #000}
.brand b{color:#FFD60A}
</style></head><body><div class="bg"></div><div class="v"></div><div class="side"></div><div class="txt">${lines}</div>
<div class="brand">FATE <b>OVERRIDE</b></div></body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  for (const [i, k] of keys.entries()) {
    const img = "file://" + path.join(OUT, "raw", "full", `f_${String(frames[i]).padStart(5, "0")}.jpg`);
    const f = path.join(OUT, `thumb_${k}.html`);
    fs.writeFileSync(f, html(k, img));
    await page.goto("file://" + f);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `THUMBNAIL_${k}.png`) });
  }
  // small-size legibility sheet
  const cells = keys.map((k) => `<div><img src="THUMBNAIL_${k}.png" width=320><img src="THUMBNAIL_${k}.png" width=168><p>${k}</p></div>`).join("");
  fs.writeFileSync(path.join(OUT, "small.html"), `<body style="margin:0;background:#0f0f0f;color:#fff;font:16px sans-serif;display:flex;gap:18px;padding:16px">${cells}<style>div{display:flex;flex-direction:column;gap:8px}</style></body>`);
  const p2 = await browser.newPage({ viewport: { width: 1060, height: 340 } });
  await p2.goto("file://" + path.join(OUT, "small.html"));
  await p2.screenshot({ path: path.join(OUT, "small_size_check.png") });
  await browser.close();
  console.log("  thumbnails ->", OUT);
})();
