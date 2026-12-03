// Render assets/water-reveal.svg: the real shape() math, sampled into SMIL frames
// so the animation plays inside a GitHub README (no JS allowed there).
import { writeFileSync, mkdirSync } from "node:fs";

const W = 720;
const H = 360;
const CX = 612; // toggle button sits top-right, like the real header
const CY = 48;
const R = Math.hypot(Math.max(CX, W - CX), Math.max(CY, H - CY)) * 1.15;
const FRAMES = 60;
const DUR = 2; // seconds, matches DUR = 2000 in ThemeToggle.tsx

// Verbatim port of shape() from src/ThemeToggle.tsx, emitting an SVG path.
function shape(cx, cy, p, r) {
  const HALF = 0.55,
    N = 240,
    R1 = r * 0.27,
    pts = [];
  const q = Math.min(1, p / HALF),
    s = p < HALF ? 0 : (p - HALF) / (1 - HALF);
  const base =
    p < HALF
      ? 4 + (R1 - 4) * (q * 0.7 + q * q * 0.3)
      : R1 + (r * 1.1 - R1) * (s * s * (0.4 + 0.6 * s) + 0.35 * s * (1 - s));
  const g = p < HALF ? 0.1 + 0.2 * q : 0.3 * Math.pow(1 - s, 1.2);
  const fing = p < HALF ? 0.18 * q * q : 0.18 * Math.pow(1 - s, 2);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const terrain =
      Math.sin(a * 2 + 1.3) * 0.5 + Math.sin(a * 3 + 4) * 0.35 + Math.sin(a * 5 + 2) * 0.15;
    const flow =
      Math.sin(a * 4 + p * 6) * 0.04 +
      Math.sin(a * 8 - p * 10 + 1) * 0.045 +
      Math.sin(a * 13 + p * 8 + 2) * 0.02;
    const riv = Math.pow(Math.max(0, Math.sin(a * 3 + 2.1)), 2) * fing;
    const rad = base * (1 + g * terrain + flow * (1 - s) + riv);
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
}

const frames = Array.from({ length: FRAMES }, (_, i) => shape(CX, CY, i / (FRAMES - 1), R));
const values = [...frames, frames.at(-1), frames[0]].join(";");
const keyTimes = [
  ...frames.map((_, i) => ((i / (FRAMES - 1)) * 0.78).toFixed(4)),
  "0.96",
  "1",
].join(";");
const total = (DUR / 0.78).toFixed(2); // 2s reveal, then a short hold before looping

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Toggle tema: air merembes dari tombol, mode terang berubah menjadi mode gelap">
  <style>
    .ink-light { fill: #013d64; font-family: ui-sans-serif, system-ui, sans-serif; }
    .ink-dark { fill: #e6eef4; font-family: ui-sans-serif, system-ui, sans-serif; }
    .label { font-size: 15px; font-weight: 600; }
    .kicker { font-size: 11px; font-weight: 700; letter-spacing: .14em; }
  </style>
  <defs>
    <clipPath id="water" clipPathUnits="userSpaceOnUse">
      <path d="${frames[0]}">
        <animate attributeName="d" dur="${total}s" repeatCount="indefinite"
          calcMode="linear" values="${values}" keyTimes="${keyTimes}" />
      </path>
    </clipPath>
    <g id="content">
      <rect x="32" y="96" width="272" height="112" rx="18" />
      <rect x="320" y="96" width="368" height="112" rx="18" />
      <rect x="32" y="232" width="656" height="88" rx="18" />
    </g>
  </defs>

  <!-- lapisan lama: mode terang, tetap utuh di bawah -->
  <g>
    <rect width="${W}" height="${H}" fill="#f4f8fb" />
    <use href="#content" fill="#ffffff" stroke="#013d64" stroke-opacity=".10" />
    <text x="32" y="56" class="ink-light kicker">MODE TERANG</text>
    <text x="52" y="140" class="ink-light label">Suhu 29.4 &#176;C</text>
    <text x="52" y="172" class="ink-light label" opacity=".6">pH 7.8 &#183; DO 6.1 mg/L</text>
    <text x="340" y="140" class="ink-light label">Tambak A</text>
    <text x="340" y="172" class="ink-light label" opacity=".6">Semua alat normal</text>
    <text x="52" y="286" class="ink-light label">Perawatan hari ini: 2 tugas</text>
  </g>

  <!-- lapisan baru: mode gelap, dipotong clip-path yang beranimasi -->
  <g clip-path="url(#water)">
    <rect width="${W}" height="${H}" fill="#07131e" />
    <use href="#content" fill="#102a3e" stroke="#7cc4e8" stroke-opacity=".16" />
    <text x="32" y="56" class="ink-dark kicker">MODE GELAP</text>
    <text x="52" y="140" class="ink-dark label">Suhu 29.4 &#176;C</text>
    <text x="52" y="172" class="ink-dark label" opacity=".6">pH 7.8 &#183; DO 6.1 mg/L</text>
    <text x="340" y="140" class="ink-dark label">Tambak A</text>
    <text x="340" y="172" class="ink-dark label" opacity=".6">Semua alat normal</text>
    <text x="52" y="286" class="ink-dark label">Perawatan hari ini: 2 tugas</text>
  </g>

  <!-- tombol toggle, titik asal animasi -->
  <circle cx="${CX}" cy="${CY}" r="20" fill="#0f4c7a" />
  <circle cx="${CX}" cy="${CY}" r="6.5" fill="#ffffff" />
  <g stroke="#ffffff" stroke-width="2" stroke-linecap="round">
    <line x1="${CX}" y1="${CY - 11}" x2="${CX}" y2="${CY - 14}" />
    <line x1="${CX}" y1="${CY + 11}" x2="${CX}" y2="${CY + 14}" />
    <line x1="${CX - 11}" y1="${CY}" x2="${CX - 14}" y2="${CY}" />
    <line x1="${CX + 11}" y1="${CY}" x2="${CX + 14}" y2="${CY}" />
  </g>
</svg>
`;

mkdirSync(new URL("../assets/", import.meta.url), { recursive: true });
writeFileSync(new URL("../assets/water-reveal.svg", import.meta.url), svg);
console.log(`assets/water-reveal.svg: ${FRAMES} frame, R=${R.toFixed(1)}px, ${total}s/loop`);
