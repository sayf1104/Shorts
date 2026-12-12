import { setSvg } from "./set.js";
import { CHARACTERS } from "./characters.js";
const POS = { gary: [270, 1650, 0.95], doug: [810, 1650, 0.85] };
// stijlbeeld (frame zonder tijdlijn): ?still=1
function still() {
  const g = CHARACTERS.gary({ t: 0.5, emo: "angry", look: 1, armR: 115, armL: 25 });
  const d = CHARACTERS.doug({ t: 0.5, emo: "smug", look: -1, armL: 10, armR: 10 });
  const ch = (id, svg) => { const [x, y, s] = POS[id]; return `<g transform="translate(${x} ${y}) scale(${s})">${svg}</g>`; };
  document.getElementById("v").innerHTML = setSvg(0) + ch("gary", g) + ch("doug", d) +
    `<g transform="translate(540 290)"><rect x="-400" y="-80" width="800" height="150" rx="26" fill="#FFD23F" stroke="#1E1B2E" stroke-width="10"/>
     <text y="38" text-anchor="middle" font-family="Bangers" font-size="120" letter-spacing="4" fill="#1E1B2E">THE NEIGHBOURS</text></g>`;
}
window.still = still;
window.__ready = true;
