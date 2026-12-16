// Builds assets/how-it-works.svg, the diagram the READMEs and docs show.
//
//   node assets/how-it-works.mjs
//
// The fonts are embedded so the SVG renders the same as an <img> on GitHub and npm. To refresh the
// 1600x960 PNG used for social posts, screenshot the SVG with headless Chrome:
//
//   chrome --headless=new --hide-scrollbars --window-size=1600,960 \
//     --screenshot=assets/how-it-works.png file://$PWD/assets/how-it-works.svg

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = import.meta.dirname;
const font = (file) => readFileSync(join(dir, "fonts", file)).toString("base64");

const INK = "#16181d";
const MUTED = "#5b616e";
const LINE = "#a3a8b2";
const GREEN = "#1a7f37";
const BLUE = "#0b5cd5";
const AMBER = "#8a5a00";
const RED = "#c4232d";

const row = (x, y, w, color, dashed = false) => {
  const dash = dashed ? ' stroke-dasharray="14 10"' : "";
  return `<g transform="translate(${x},${y})">
    <rect width="${w}" height="80" rx="14" fill="#fff" stroke="${color}" stroke-width="4"${dash}/>
    <line x1="86" y1="0" x2="86" y2="80" stroke="${color}" stroke-width="3"${dash}/>
    <text x="43" y="51" text-anchor="middle" class="mono cell">u1</text>
    <text x="${86 + (w - 86) / 2}" y="51" text-anchor="middle" class="mono cell">a@b.com</text>
  </g>`;
};

const card = (x, n, verb, color, body, caption) => `<g>
  <rect x="${x}" y="220" width="440" height="330" rx="28" fill="#fff" stroke="#e3dfd6" stroke-width="2" filter="url(#shadow)"/>
  <circle cx="${x + 60}" cy="282" r="30" fill="${color}"/>
  <text x="${x + 60}" y="294" text-anchor="middle" class="num">${n}</text>
  <text x="${x + 108}" y="300" class="verb" style="fill:${color}">${verb}</text>
  ${body}
  <text x="${x + 220}" y="522" text-anchor="middle" class="cap">${caption}</text>
</g>`;

const check = (cx, cy, s, c) =>
  `<path d="M${cx - s * 0.5},${cy} l${s * 0.32},${s * 0.32} l${s * 0.68},-${s * 0.68}" fill="none" stroke="${c}" stroke-width="${s * 0.2}" stroke-linecap="round" stroke-linejoin="round"/>`;

const cross = (cx, cy, s, c) =>
  `<path d="M${cx - s * 0.42},${cy - s * 0.42} L${cx + s * 0.42},${cy + s * 0.42} M${cx + s * 0.42},${cy - s * 0.42} L${cx - s * 0.42},${cy + s * 0.42}" fill="none" stroke="${c}" stroke-width="${s * 0.2}" stroke-linecap="round"/>`;

const migration = (y, label, state) => {
  if (state === "done") {
    return `<rect x="650" y="${y}" width="300" height="44" rx="22" fill="#fff" stroke="#d5d8de" stroke-width="2"/>
  <text x="790" y="${y + 31}" text-anchor="middle" class="mono pill" style="fill:${MUTED}">${label}</text>
  ${check(905, y + 22, 22, GREEN)}`;
  }
  if (state === "now") {
    return `<rect x="650" y="${y}" width="300" height="44" rx="22" fill="#e7f0fd" stroke="${BLUE}" stroke-width="3"/>
  <text x="800" y="${y + 31}" text-anchor="middle" class="mono pill" style="fill:${BLUE};font-weight:700">${label}</text>`;
  }
  return `<rect x="650" y="${y}" width="300" height="44" rx="22" fill="none" stroke="#d5d8de" stroke-width="2" stroke-dasharray="8 7"/>
  <text x="800" y="${y + 31}" text-anchor="middle" class="mono pill" style="fill:#8a909b">${label}</text>`;
};

const arrow = (x) =>
  `<line x1="${x}" y1="385" x2="${x + 40}" y2="385" stroke="${LINE}" stroke-width="7" stroke-linecap="round" marker-end="url(#arrow)"/>`;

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

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="960" viewBox="0 0 1600 960" role="img" aria-label="How migration-preflight works. For every migration: 1 seed rows, 2 run the migration, 3 check the rows are still right, then repeat with the next migration. A migration blocked by the rows, or one that corrupts them, is caught at that migration; if every one applies and every row is right, it is safe to ship.">
  <style>
    @font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; src: url(data:font/woff2;base64,${font("bricolage-grotesque-latin.woff2")}) format("woff2"); }
    @font-face { font-family: "JetBrains Mono"; font-weight: 100 800; src: url(data:font/woff2;base64,${font("jetbrains-mono-latin.woff2")}) format("woff2"); }
    text { font-family: "Bricolage Grotesque", sans-serif; fill: ${INK}; }
    .mono { font-family: "JetBrains Mono", monospace; }
    .h1 { font-size: 78px; font-weight: 800; letter-spacing: -2px; }
    .sub { font-size: 36px; font-weight: 500; fill: ${MUTED}; }
    .verb { font-size: 54px; font-weight: 800; letter-spacing: -0.5px; }
    .num { font-size: 34px; font-weight: 800; fill: #fff; }
    .cap { font-size: 38px; font-weight: 700; }
    .cell { font-size: 30px; font-weight: 500; }
    .pill { font-size: 25px; }
    .loop { font-size: 32px; font-weight: 700; }
    .out { font-size: 40px; font-weight: 800; }
    .foot { font-size: 30px; fill: ${MUTED}; font-weight: 500; }
  </style>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${LINE}"/></marker>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#2b2a24" flood-opacity="0.08"/></filter>
  </defs>
  <rect width="1600" height="960" fill="#f7f5f0"/>

  <text x="800" y="112" text-anchor="middle" class="h1">Will your migration work on real data?</text>
  <text x="800" y="170" text-anchor="middle" class="sub">Seed rows between migrations. Check them after each one.</text>

  ${card(80, 1, "SEED", GREEN, row(130, 355, 340, GREEN), "Plant rows")}
  ${arrow(528)}
  ${card(580, 2, "MIGRATE", BLUE, migration(330, "migration 1", "done") + migration(384, "migration 2", "now") + migration(438, "migration 3", "next"), "Run the next one")}
  ${arrow(1028)}
  ${card(1080, 3, "CHECK", AMBER, row(1120, 355, 300, AMBER, true) + `<text x="1462" y="425" text-anchor="middle" style="font-size:88px;font-weight:800;fill:${AMBER}">?</text>`, "Still right?")}

  <path d="M1300,552 V586 Q1300,606 1280,606 H320 Q300,606 300,586 V566" fill="none" stroke="${LINE}" stroke-width="6" stroke-linecap="round" marker-end="url(#arrow)"/>
  <rect x="520" y="578" width="560" height="56" rx="28" fill="#f7f5f0" stroke="${LINE}" stroke-width="3"/>
  <g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M577,594 A13,13 0 1 0 584,612"/><path d="M571,588 L578,595 L570,600"/>
  </g>
  <text x="608" y="617" class="loop">Repeat for every migration</text>

  <rect x="80" y="668" width="700" height="104" rx="52" fill="#fdecec" stroke="${RED}" stroke-width="3"/>
  <circle cx="142" cy="720" r="30" fill="${RED}"/>${cross(142, 720, 26, "#fff")}
  <text x="196" y="735" class="out" style="fill:${RED}">Breaks: caught in CI</text>
  <rect x="820" y="668" width="700" height="104" rx="52" fill="#e8f5ec" stroke="${GREEN}" stroke-width="3"/>
  <circle cx="882" cy="720" r="30" fill="${GREEN}"/>${check(882, 722, 30, "#fff")}
  <text x="936" y="735" class="out" style="fill:${GREEN}">All good: safe to ship</text>

  <text x="80" y="848" class="mono foot">npm i -D migration-preflight</text>
  <text x="1520" y="848" text-anchor="end" class="foot">Drizzle · Prisma · SQL  |  Postgres · SQLite</text>

  ${credit(1520, 914, 30)}
</svg>
`;

writeFileSync(join(dir, "how-it-works.svg"), svg);
