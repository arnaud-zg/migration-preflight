// Builds assets/how-it-works-phone.svg, the version of how-it-works.svg the READMEs and docs show
// on a narrow screen: the same story, stacked, with text that stays readable at 360px wide.
//
//   node assets/how-it-works-phone.mjs
//
// The viewer's system draws the emoji in the SVG, so the READMEs and docs show the PNG. To refresh
// it, screenshot the SVG with headless Chrome at twice its 1080x1536 size, then shrink the file:
//
//   chrome --headless=new --hide-scrollbars --window-size=1080,1536 --force-device-scale-factor=2 \
//     --screenshot=assets/how-it-works-phone.png file://$PWD/assets/how-it-works-phone.svg
//   pngquant --quality=85-98 --ext=.png --force assets/how-it-works-phone.png

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = import.meta.dirname;
const font = (file) => readFileSync(join(dir, "fonts", file)).toString("base64");

const INK = "#16181d";
const MUTED = "#5b616e";
const LINE = "#6f7684";
const GREEN = "#1a7f37";
const BLUE = "#0b5cd5";
const AMBER = "#8a5a00";
const RED = "#c4232d";

const emoji = (cx, cy, size, char) =>
  `<text x="${cx}" y="${cy + Math.round(size * 0.35)}" text-anchor="middle" class="emoji" style="font-size:${size}px">${char}</text>`;

const row = (y, w, color, dashed = false) => {
  const dash = dashed ? ' stroke-dasharray="14 10"' : "";
  return `<g transform="translate(570,${y})">
    <rect width="${w}" height="100" rx="20" fill="#fff" stroke="${color}" stroke-width="5"${dash}/>
    <line x1="96" y1="0" x2="96" y2="100" stroke="${color}" stroke-width="4"${dash}/>
    <text x="48" y="63" text-anchor="middle" class="mono cell">u1</text>
    <text x="${96 + (w - 96) / 2}" y="63" text-anchor="middle" class="mono cell">a@b.com</text>
  </g>`;
};

const PILL = {
  done: { box: 'fill="#fff" stroke="#d5d8de" stroke-width="2.5"', color: MUTED, weight: 500 },
  now: { box: `fill="#e7f0fd" stroke="${BLUE}" stroke-width="4"`, color: BLUE, weight: 700 },
  next: {
    box: 'fill="none" stroke="#c9cdd4" stroke-width="2.5" stroke-dasharray="9 8"',
    color: MUTED,
    weight: 500,
  },
};

const migration = (y, label, state) => {
  const { box, color, weight } = PILL[state];
  return `<rect x="570" y="${y}" width="380" height="56" rx="28" ${box}/>
  <text x="738" y="${y + 39}" text-anchor="middle" class="mono pill" style="fill:${color};font-weight:${weight}">${label}</text>
  ${state === "done" ? emoji(904, y + 28, 34, "✅") : ""}`;
};

const card = (y, { icon, verb, color, tint, caption, body }) => `<g>
  <rect x="90" y="${y}" width="900" height="220" rx="28" fill="#fff" stroke="#e3dfd6" stroke-width="2.5" filter="url(#shadow)"/>
  <rect x="116" y="${y + 36}" width="84" height="84" rx="24" fill="${tint}"/>
  ${emoji(158, y + 78, 54, icon)}
  <text x="224" y="${y + 98}" class="verb" style="fill:${color}">${verb}</text>
  <text x="120" y="${y + 180}" class="cap">${caption}</text>
  ${body}
</g>`;

const arrow = (y) => `<path d="M540,${y} V${y + 36}" class="line" marker-end="url(#arrow)"/>`;

const outcome = (y, icon, text, color, tint) =>
  `<rect x="90" y="${y}" width="900" height="104" rx="52" fill="${tint}" stroke="${color}" stroke-width="3.5"/>
  ${emoji(156, y + 52, 54, icon)}
  <text x="206" y="${y + 69}" class="out" style="fill:${color}">${text}</text>`;

// GitHub's logo, 16x16.
const GITHUB =
  "M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z";

const credit = (right, cy, size) => {
  const name = size * 4.52;
  return `<g fill="#5c606b">
    <path transform="translate(${right - size * 1.3 - name},${cy - size / 2}) scale(${size / 16})" d="${GITHUB}"/>
    <text x="${right - name}" y="${cy + size * 0.33}" textLength="${name}" style="font-size:${size}px;font-weight:600;fill:#5c606b">arnaud-zg</text>
  </g>`;
};

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1536" viewBox="0 0 1080 1536" role="img" aria-label="Will your migration work on real data? Seed: plant rows. Migrate: run the next one. Check: are the rows still right? Repeat for every migration. If one breaks, it is caught in CI; if all is good, it is safe to ship.">
  <style>
    @font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; src: url(data:font/woff2;base64,${font("bricolage-grotesque-latin.woff2")}) format("woff2"); }
    @font-face { font-family: "JetBrains Mono"; font-weight: 100 800; src: url(data:font/woff2;base64,${font("jetbrains-mono-latin.woff2")}) format("woff2"); }
    text { font-family: "Bricolage Grotesque", sans-serif; fill: ${INK}; }
    .mono { font-family: "JetBrains Mono", monospace; font-weight: 500; }
    .emoji { font-family: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif; }
    .h1 { font-size: 102px; font-weight: 800; letter-spacing: -4px; }
    .verb { font-size: 58px; font-weight: 800; letter-spacing: -1.2px; }
    .cap { font-size: 42px; font-weight: 600; }
    .cell { font-size: 38px; }
    .pill { font-size: 33px; }
    .loop { font-size: 44px; font-weight: 700; }
    .out { font-size: 50px; font-weight: 800; letter-spacing: -0.8px; }
    .line { fill: none; stroke: ${LINE}; stroke-width: 7; stroke-linejoin: round; }
  </style>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${LINE}"/></marker>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#2b2a24" flood-opacity="0.08"/></filter>
  </defs>
  <rect width="1080" height="1536" fill="#f7f5f0"/>

  <text x="540" y="122" text-anchor="middle" class="h1">Will your migration</text>
  <text x="540" y="224" text-anchor="middle" class="h1">work on real data?</text>

  ${card(276, { icon: "🌱", verb: "Seed", color: GREEN, tint: "#e3f3e7", caption: "Plant rows", body: row(336, 380, GREEN) })}
  ${arrow(496)}
  ${card(546, { icon: "⚙️", verb: "Migrate", color: BLUE, tint: "#e7f0fd", caption: "Run the next one", body: migration(564, "migration 1", "done") + migration(628, "migration 2", "now") + migration(692, "migration 3", "next") })}
  ${arrow(766)}
  ${card(816, { icon: "🔍", verb: "Check", color: AMBER, tint: "#faf0d9", caption: "Still right?", body: row(876, 310, AMBER, true) + `<text x="926" y="962" text-anchor="middle" style="font-size:104px;font-weight:800;fill:${AMBER}">?</text>` })}

  <path d="M540,1036 V1066" class="line"/>
  <path d="M190,1110 H67 Q45,1110 45,1088 V408 Q45,386 67,386 H76" class="line" marker-end="url(#arrow)"/>
  <rect x="190" y="1066" width="700" height="88" rx="44" fill="#f7f5f0" stroke="${LINE}" stroke-width="4"/>
  ${emoji(244, 1110, 44, "🔁")}
  <text x="284" y="1124" class="loop">Repeat for every migration</text>

  ${outcome(1200, "🚨", "Breaks: caught in CI", RED, "#fdecec")}
  ${outcome(1326, "🚀", "All good: safe to ship", GREEN, "#e3f3e7")}

  ${credit(990, 1497, 28)}
</svg>
`;

writeFileSync(join(dir, "how-it-works-phone.svg"), svg);
