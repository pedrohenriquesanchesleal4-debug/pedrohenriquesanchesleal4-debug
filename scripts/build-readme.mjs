// Build do GitHub Profile README: gera as pranchas SVG em assets/sheets/ e o README.md.
// Conceito: o perfil é a planta técnica de um sistema. Rode: node scripts/build-readme.mjs
import { mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const ROOT = new URL('../', import.meta.url);
const SRC = new URL('assets/src/', ROOT);
const OUT = new URL('assets/sheets/', ROOT);
const CACHE = new URL('assets/src/cache/', ROOT);
await mkdir(OUT, { recursive: true });
await mkdir(CACHE, { recursive: true });

const USER = 'pedrohenriquesanchesleal4-debug';
const ICONS = JSON.parse(await readFile(new URL('icons.json', SRC), 'utf8'));

// ---------- tokens ----------
const C = {
  bg: '#0A1F45', bg2: '#0E2756', bg3: '#133472', deep: '#071533',
  ln: '#DCE6F7', mu: '#8AA2CC', dm: '#4F6EA6', grid: '#9DB8EE', am: '#FFC23D',
};
const FONTS = {
  fX: { file: 'Archivo:wdth,wght@125,800', w: 800 },
  fH: { file: 'Archivo:wdth,wght@112.5,700', w: 700 },
  fB: { file: 'Archivo:wdth,wght@100,500', w: 500 },
  fM: { file: 'IBM+Plex+Mono:wght@400', w: 400 },
  fS: { file: 'IBM+Plex+Mono:wght@600', w: 600 },
};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

async function subsetFont(key, chars) {
  const text = [...new Set(chars + '0123456789 ')].sort().join('');
  const hash = createHash('sha1').update(key + text).digest('hex').slice(0, 12);
  const file = new URL(`${key}-${hash}.woff2`, CACHE);
  if (existsSync(file)) return readFile(file);
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${FONTS[key].file}&text=${encodeURIComponent(text)}&display=block`, { headers: { 'User-Agent': UA } })).text();
  const url = css.match(/url\((https:[^)]+)\)\s*format\('woff2'\)/)?.[1];
  if (!url) throw new Error(`subset falhou: ${key}`);
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  await writeFile(file, buf);
  return buf;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

const T = (x, y, s, cls, size, fill = C.ln, extra = '') =>
  `<text x="${x}" y="${y}" class="${cls}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const D = (s) => `style="animation-delay:${s}s"`;

const CSS = `
.fX{font-family:fX;font-weight:800}.fH{font-family:fH;font-weight:700}.fB{font-family:fB;font-weight:500}
.fM{font-family:fM;font-weight:400}.fS{font-family:fS;font-weight:600}
.dr{stroke-dasharray:1 1;stroke-dashoffset:0;animation:dr 1.6s cubic-bezier(.65,0,.35,1) backwards}
@keyframes dr{from{stroke-dashoffset:1}}
.fi{animation:fi .9s ease-out backwards}@keyframes fi{from{opacity:0}}
.up{animation:up .9s cubic-bezier(.16,1,.3,1) backwards}@keyframes up{from{opacity:0;transform:translateY(14px)}}
.lift{animation:lift 1.4s cubic-bezier(.16,1,.3,1) backwards}@keyframes lift{from{opacity:0;transform:translateY(70px)}}
.bl{animation:bl 1.2s steps(1) infinite}@keyframes bl{50%{opacity:0}}
.led{animation:led 2.4s ease-in-out infinite}@keyframes led{0%,100%{opacity:.3}50%{opacity:1}}
.spin{animation:spin 6s linear infinite}@keyframes spin{to{stroke-dashoffset:-160}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.sm{display:none}}`;

async function svg(name, w, h, body, { title, desc = '', light = false }) {
  const used = Object.keys(FONTS).filter((k) => new RegExp(`class="[^"]*\\b${k}\\b`).test(body));
  const chars = [...body.matchAll(/<text[^>]*>([^<]*)<\/text>|<tspan[^>]*>([^<]*)<\/tspan>/g)].map((m) => unesc(m[1] ?? m[2] ?? '')).join('');
  let faces = '';
  for (const k of used) {
    const b64 = (await subsetFont(k, chars)).toString('base64');
    faces += `@font-face{font-family:${k};font-weight:${FONTS[k].w};src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
  }
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>
<style>${faces}${CSS}</style>
<defs>
<pattern id="g" width="120" height="120" patternUnits="userSpaceOnUse">
<path d="M24 0V120M48 0V120M72 0V120M96 0V120M0 24H120M0 48H120M0 72H120M0 96H120" stroke="${C.grid}" stroke-opacity=".06" stroke-width="1"/>
<path d="M0 0V120M0 0H120" stroke="${C.grid}" stroke-opacity=".13" stroke-width="1"/>
</pattern>
<linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.am}" stop-opacity="0"/><stop offset="1" stop-color="${C.am}" stop-opacity=".38"/></linearGradient>
</defs>
<rect width="${w}" height="${h}" fill="${C.bg}"/><rect width="${w}" height="${h}" fill="url(#g)"/>
${light ? `<rect x="6.5" y="6.5" width="${w - 13}" height="${h - 13}" fill="none" stroke="${C.dm}" stroke-opacity=".55"/>` : frame(w, h)}
${body}
</svg>`;
  await writeFile(new URL(`${name}.svg`, OUT), doc);
  return `assets/sheets/${name}.svg`;
}

function frame(w, h, i = 12.5, k = 14) {
  const r = w - i, b = h - i;
  return `<rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" fill="none" stroke="${C.dm}" stroke-opacity=".7"/>
<path d="M${i} ${i + k}V${i}H${i + k}M${r - k} ${i}H${r}V${i + k}M${r} ${b - k}V${b}H${r - k}M${i + k} ${b}H${i}V${b - k}" fill="none" stroke="${C.am}" stroke-width="2"/>`;
}

// ---------- HERO: a interface é uma camada do sistema ----------
async function hero() {
  const cx = 870;
  const layers = [
    { cy: 465, name: 'DATA', sub: 'state & memory', delay: 0.2 },
    { cy: 360, name: 'AGENTS', sub: 'orchestration', delay: 0.5 },
    { cy: 255, name: 'API', sub: 'contracts', delay: 0.8 },
    { cy: 150, name: 'INTERFACE', sub: 'what users see', delay: 1.4, top: true },
  ];
  const M = (cy) => `matrix(0.9 0.45 -0.9 0.45 ${cx} ${cy - 90})`;
  const content = {
    DATA: `${[0, 1, 2, 3, 4].map((r) => `<path d="M20 ${40 + r * 30}H180" stroke="${C.mu}" stroke-opacity=".6"/>`).join('')}
      ${[0, 1, 2].map((c) => `<path d="M${60 + c * 40} 40V160" stroke="${C.mu}" stroke-opacity=".4"/>`).join('')}
      <rect x="20" y="40" width="160" height="30" fill="${C.mu}" fill-opacity=".18"/>`,
    AGENTS: `<path d="M100 100L45 50M100 100L160 55M100 100L50 155M100 100L155 150" stroke="${C.mu}" stroke-opacity=".7"/>
      ${[[45, 50], [160, 55], [50, 155], [155, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${C.bg2}" stroke="${C.ln}"/>`).join('')}
      <circle cx="100" cy="100" r="17" fill="${C.am}" fill-opacity=".15" stroke="${C.am}" stroke-width="1.5"/>`,
    API: `${['GET  /leads', 'POST /orders', 'PUT  /cases/:id', 'SSE  /events'].map((s, i) => T(26, 56 + i * 36, s, 'fM', 15, i === 3 ? C.am : C.ln)).join('')}`,
    INTERFACE: `<rect x="14" y="14" width="172" height="22" fill="none" stroke="${C.ln}" stroke-opacity=".7"/>
      <circle cx="26" cy="25" r="4" fill="${C.am}"/>
      <rect x="14" y="50" width="110" height="10" fill="${C.ln}"/><rect x="14" y="68" width="80" height="6" fill="${C.mu}"/>
      <rect x="14" y="88" width="80" height="58" fill="none" stroke="${C.ln}" stroke-opacity=".5"/>
      <rect x="104" y="88" width="82" height="58" fill="none" stroke="${C.ln}" stroke-opacity=".5"/>
      <rect x="14" y="160" width="64" height="24" fill="${C.am}"/>`,
  };
  const diamond = (cy) => `M${cx} ${cy - 90}L${cx + 180} ${cy}L${cx} ${cy + 90}L${cx - 180} ${cy}Z`;
  const slab = (cy) => `M${cx - 180} ${cy}L${cx} ${cy + 90}L${cx + 180} ${cy}V${cy + 9}L${cx} ${cy + 99}L${cx - 180} ${cy + 9}Z`;

  let L = `<path d="M${cx - 180} 150V465M${cx + 180} 150V465" stroke="${C.dm}" stroke-dasharray="4 5" class="fi" ${D(1)}/>`;
  for (const l of layers) {
    const face = `<path d="${slab(l.cy)}" fill="${C.deep}" stroke="${C.dm}"/>
      <path d="${diamond(l.cy)}" fill="${l.top ? C.bg3 : C.bg2}" fill-opacity=".96"/>
      <path d="${diamond(l.cy)}" fill="none" stroke="${l.top ? C.ln : C.mu}" stroke-width="${l.top ? 1.5 : 1}" pathLength="1" class="dr" ${D(l.delay)}/>
      <g transform="${M(l.cy)}" class="fi" ${D(l.delay + 0.6)}>${content[l.name]}</g>`;
    L += l.top ? `<g class="lift" ${D(l.delay)}>${face}</g>` : face;
    L += `<path d="M${cx + 180} ${l.cy}H1150" stroke="${l.top ? C.am : C.dm}" pathLength="1" class="dr" ${D(l.delay + 0.4)}/>
      <g class="fi" ${D(l.delay + 0.7)}>${T(1150, l.cy - 9, l.name, 'fS', 15, l.top ? C.am : C.ln, 'text-anchor="end"')}${T(1150, l.cy + 21, l.sub, 'fM', 14, C.mu, 'text-anchor="end"')}</g>`;
  }
  // fio de luz: a requisição atravessa todas as camadas
  L += `<path d="M${cx} 150V465" stroke="${C.am}" stroke-opacity=".55" stroke-width="1.5" pathLength="1" class="dr" ${D(2.4)}/>
    ${[150, 255, 360, 465].map((y, i) => `<circle cx="${cx}" cy="${y}" r="3.5" fill="${C.am}" class="fi" ${D(2.6 + i * 0.15)}/>`).join('')}
    <circle class="sm" cx="0" cy="0" r="5" fill="${C.am}" opacity="0"><animateMotion path="M${cx} 150V465" dur="2.4s" begin="3.2s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".6 0 .4 1"/><set attributeName="opacity" to="1" begin="3.2s"/></circle>`;

  const body = `
  ${T(48, 60, 'SHEET 01 · PROFILE ELEVATION', 'fM', 15, C.mu)}
  ${T(1150, 60, 'BRASÍLIA · DF · 2026', 'fM', 15, C.mu, 'text-anchor="end"')}
  <g class="up" ${D(0.1)}>${T(44, 170, 'PEDRO HENRIQUE', 'fX', 60)}</g>
  <g class="up" ${D(0.25)}>${T(44, 238, 'SANCHES LEAL', 'fX', 60)}</g>
  <g class="fi" ${D(0.6)}>${T(48, 290, 'Full Stack Developer', 'fS', 17)}${T(268, 290, '/', 'fS', 17, C.am)}${T(290, 290, 'AI Engineer', 'fS', 17)}${T(418, 290, '/', 'fS', 17, C.am)}${T(440, 290, 'Digital Product Builder', 'fS', 17)}</g>
  <g class="up" ${D(1.9)}>${T(46, 470, 'Building systems,', 'fH', 42)}</g>
  <g class="up" ${D(2.1)}>${T(46, 524, 'not just interfaces.', 'fH', 42, C.mu)}</g>
  <path d="M210 484H404" stroke="${C.am}" stroke-width="3" pathLength="1" class="dr" ${D(2.6)}/>
  ${T(48, 578, '↳ the interface is the part you see. the rest is the job.', 'fM', 15, C.dm)}
  ${L}
  ${T(1150, 612, 'FIG. 01 · A REQUEST CROSSING EVERY LAYER', 'fM', 14, C.dm, 'text-anchor="end"')}`;
  return svg('hero', 1200, 640, body, {
    title: 'Pedro Henrique Sanches Leal',
    desc: 'Full Stack Developer, AI Engineer, Digital Product Builder. Building systems, not just interfaces. An exploded technical drawing: the interface layer lifts to reveal the API, agents and data layers beneath, crossed by a single request.',
  });
}

// ---------- contato ----------
async function contact(name, label, big) {
  const body = `${T(24, 44, label, 'fM', 14, C.mu)}${T(276, 46, '↗', 'fS', 22, C.am, 'text-anchor="end"')}
  ${T(24, 92, big, 'fH', 26)}`;
  return svg(`contact-${name}`, 300, 120, body, { title: `${label}: ${big}` });
}

// ---------- divisória de seção ----------
async function divider(name, title, right) {
  const body = `${T(46, 64, title, 'fH', 34)}
  <path d="M48 80H112" stroke="${C.am}" stroke-width="3" pathLength="1" class="dr" ${D(0.2)}/>
  ${T(1152, 62, right, 'fM', 14, C.mu, 'text-anchor="end"')}`;
  return svg(`div-${name}`, 1200, 104, body, { title });
}

// ---------- about ----------
async function about() {
  const lines = ['I build the whole thing:', 'the screen, the API', 'behind it, the data and', 'the AI agents that now', 'do part of the work.'];
  const notes = [
    ['IT Intern at ANASPS', 'since July 2026.'],
    ['Analysis & Systems Development', 'at UCB, ProUni scholar.'],
    ['Maintainer of Izanagi AI,', 'an open source agent runtime.'],
    ['Ships SaaS products', 'end to end, solo.'],
    ['Into intelligent systems', 'and automation that removes real work.'],
  ];
  const body = `${T(48, 64, 'GENERAL NOTES', 'fM', 15, C.mu)}
  ${lines.map((l, i) => `<g class="up" ${D(0.1 + i * 0.08)}>${i === 0 ? `<text x="46" y="${126 + i * 50}" class="fH" font-size="38" fill="${C.ln}">I build <tspan fill="${C.am}">the whole thing:</tspan></text>` : T(46, 126 + i * 50, l, 'fH', 38)}</g>`).join('')}
  <path d="M660 40V380" stroke="${C.dm}" stroke-opacity=".7"/>
  ${notes.map(([a, b], i) => `<g class="fi" ${D(0.4 + i * 0.1)}>${T(690, 92 + i * 62, String(i + 1).padStart(2, '0'), 'fS', 15, C.am)}${T(730, 92 + i * 62, a, 'fS', 17)}${T(730, 116 + i * 62, b, 'fM', 16, C.mu)}</g>`).join('')}`;
  return svg('about', 1200, 400, body, {
    title: 'About',
    desc: 'I build the whole thing: the screen, the API behind it, the data and the AI agents that now do part of the work. IT Intern at ANASPS since July 2026. Analysis and Systems Development at UCB, ProUni scholar. Maintainer of Izanagi AI. Ships SaaS products end to end. Into intelligent systems and automation.',
  });
}

// ---------- Izanagi ----------
async function izanagi(version) {
  const steps = ['COMMANDER', 'CONTRACT', 'ROUTER', 'GRAPH', 'VERIFY', 'HEAL', 'MEMORY'];
  const y0 = 64, st = 66, bx = 800, bw = 240, bh = 42, sx = bx + bw / 2;
  let dia = '';
  steps.forEach((s, i) => {
    const y = y0 + i * st, key = s === 'VERIFY';
    dia += `<g class="fi" ${D(0.3 + i * 0.12)}><rect x="${bx}" y="${y}" width="${bw}" height="${bh}" fill="${key ? C.bg3 : C.bg2}" stroke="${key ? C.am : C.mu}" stroke-width="${key ? 1.5 : 1}"/>
      ${T(bx + 14, y + 27, String(i + 1).padStart(2, '0'), 'fM', 13, C.dm)}${T(sx, y + 27, s, 'fS', 15, key ? C.am : C.ln, 'text-anchor="middle"')}</g>`;
    if (i < steps.length - 1) dia += `<path d="M${sx} ${y + bh}V${y + st}" stroke="${C.mu}" pathLength="1" class="dr" ${D(0.4 + i * 0.12)}/>`;
  });
  const gy = y0 + 3 * st + bh / 2, hy = y0 + 5 * st + bh / 2;
  dia += `<path d="M${bx + bw} ${hy}H${bx + bw + 50}V${gy}H${bx + bw + 6}" fill="none" stroke="${C.am}" stroke-dasharray="5 5" class="fi" ${D(1.4)}/>
    <path d="M${bx + bw + 12} ${gy - 6}L${bx + bw + 4} ${gy}L${bx + bw + 12} ${gy + 6}" fill="none" stroke="${C.am}" stroke-width="1.5" class="fi" ${D(1.4)}/>
    <g class="fi" ${D(1.6)}>${T(bx + bw + 62, (gy + hy) / 2 - 4, 'replan', 'fM', 13, C.am)}${T(bx + bw + 62, (gy + hy) / 2 + 14, 'on fail', 'fM', 13, C.mu)}</g>
    <circle class="sm" r="5" fill="${C.am}" opacity="0"><animateMotion path="M${sx} ${y0 + bh}V${y0 + 6 * st}" dur="3.6s" begin="2s" repeatCount="indefinite" calcMode="linear"/><set attributeName="opacity" to="1" begin="2s"/></circle>`;
  const specs = [
    ['AGENTS', '23 specialized, one coordinator'],
    ['SKILLS', 'versioned library, read before coding'],
    ['LIMITS', 'tokens, cost, time, retries: enforced'],
    ['RUNS', 'through your agent CLI, no API key'],
    ['EXPORTS', 'Claude Code · Codex · Cursor · OpenCode'],
  ];
  const body = `${T(48, 74, `OPEN SOURCE · NPM v${version} · MIT`, 'fM', 15, C.am)}
  <g class="up" ${D(0.1)}>${T(44, 148, 'IZANAGI AI', 'fX', 64)}</g>
  <g class="fi" ${D(0.3)}>${['A runtime for agent-driven software engineering.', 'Tasks become contracts, run as a graph of', 'specialized agents and pass only with evidence.'].map((l, i) => T(48, 196 + i * 29, l, 'fB', 20)).join('')}</g>
  ${specs.map(([k, v], i) => `<g class="fi" ${D(0.5 + i * 0.08)}><path d="M48 ${300 + i * 40}H700" stroke="${C.dm}" stroke-opacity=".6"/>${T(48, 326 + i * 40, k, 'fM', 14, C.mu)}${T(170, 326 + i * 40, v, 'fM', 16)}</g>`).join('')}
  ${T(48, 528, 'github.com/' + USER + '/izanagi-ai', 'fM', 14, C.dm)}
  ${dia}`;
  return svg('izanagi', 1200, 560, body, {
    title: 'Izanagi AI',
    desc: `Open source runtime for agent-driven software engineering, npm v${version}, MIT. Pipeline: commander, contract, router, graph, verify, heal, memory. 23 specialized agents, versioned skills, enforced limits, runs through an authenticated agent CLI without API key.`,
  });
}

// ---------- pranchas de projeto ----------
async function project(name, { tag, title, desc, art, alt }) {
  const body = `<g>${art}</g>
  ${T(562, 50, 'VISIT ↗', 'fS', 14, C.am, 'text-anchor="end"')}
  <path d="M36 262H564" stroke="${C.dm}" stroke-opacity=".7"/>
  ${T(36, 296, tag, 'fM', 14, C.am)}
  ${T(34, 338, title, 'fH', 34)}
  ${desc.map((l, i) => T(36, 370 + i * 24, l, 'fB', 17, C.mu)).join('')}`;
  return svg(`project-${name}`, 600, 420, body, { title, desc: alt });
}

const ART = {
  eco: () => {
    const mer = [0, -1, -2].map((b) => `<ellipse cx="300" cy="150" rx="76" ry="56" fill="none" stroke="${C.mu}" stroke-opacity=".7" clip-path="url(#dome)"><animate attributeName="rx" values="76;0;76" dur="3s" begin="${b}s" repeatCount="indefinite"/></ellipse>`).join('');
    return `<defs><clipPath id="dome"><rect x="200" y="80" width="200" height="70"/></clipPath></defs>
    <ellipse cx="300" cy="196" rx="160" ry="36" fill="none" stroke="${C.dm}"/>
    <ellipse cx="300" cy="196" rx="128" ry="27" fill="none" stroke="${C.am}" stroke-dasharray="6 10" class="spin"/>
    <ellipse cx="300" cy="186" rx="78" ry="13" fill="${C.bg2}" stroke="${C.ln}"/>
    <path d="M226 180V170M374 180V170" stroke="${C.ln}"/><ellipse cx="300" cy="170" rx="80" ry="13" fill="${C.bg3}" stroke="${C.am}"/>
    <path d="M224 150C224 92 376 92 376 150Z" fill="${C.bg2}" stroke="${C.ln}"/>${mer}
    <ellipse cx="300" cy="150" rx="76" ry="10" fill="none" stroke="${C.ln}"/>
    <ellipse cx="300" cy="122" rx="62" ry="7" fill="none" stroke="${C.mu}" stroke-opacity=".6"/>
    <path d="M372 118L460 82H500" stroke="${C.dm}"/>${T(506, 87, 'spin 360°', 'fM', 14, C.mu)}
    <path d="M226 186L140 222H100" stroke="${C.dm}"/>${T(94, 227, 'add-ons', 'fM', 14, C.mu, 'text-anchor="end"')}
    ${T(36, 58, 'FIG. 02', 'fM', 13, C.dm)}`;
  },
  hunter: () => {
    const cx = 180, cy = 150;
    const blips = [[222, 110, 0.4], [140, 190, 1.4], [236, 182, 2.4], [126, 104, 3.2]];
    const rows = [['92', 'clinic · new branch'], ['81', 'bistro · hiring now'], ['74', 'realty · no CRM yet']];
    return `${[34, 68, 100].map((r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.dm}"/>`).join('')}
    <path d="M${cx - 110} ${cy}H${cx + 110}M${cx} ${cy - 110}V${cy + 106}" stroke="${C.dm}" stroke-opacity=".7"/>
    <g><path d="M${cx} ${cy}L${cx + 100} ${cy}A100 100 0 0 0 ${cx + 70.7} ${cy - 70.7}Z" fill="url(#sweep)"/>
    <path d="M${cx} ${cy}H${cx + 100}" stroke="${C.am}" stroke-width="1.5"/>
    <animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="4s" repeatCount="indefinite"/></g>
    ${blips.map(([x, y, b]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${C.am}" class="led" ${D(b)}/>`).join('')}
    ${rows.map(([s, t], i) => `<g class="fi" ${D(0.4 + i * 0.3)}>${T(330, 112 + i * 40, s, 'fS', 18, C.am)}${T(362, 112 + i * 40, t, 'fM', 15)}<path d="M330 ${124 + i * 40}H560" stroke="${C.dm}" stroke-opacity=".6"/></g>`).join('')}
    ${T(330, 76, 'LEADS WITH PROOF', 'fM', 13, C.mu)}`;
  },
  cortan: () => {
    const b = (x, y, w, txt, mine, d, cls = 'fM', col = C.ln) => `<g class="up" ${D(d)}><rect x="${x}" y="${y}" width="${w}" height="40" rx="${mine ? 4 : 16}" fill="${mine ? C.bg3 : C.bg2}" stroke="${mine ? C.ln : C.dm}"/>${T(x + 18, y + 26, txt, cls, 15, col)}</g>`;
    return `${b(48, 50, 230, 'do you deliver today?', false, 0.3)}
    ${b(232, 102, 320, 'yes, until 6pm. want the menu?', true, 0.9)}
    ${b(48, 154, 270, 'I need to change my order', false, 1.5)}
    <g class="up" ${D(2.1)}><rect x="252" y="206" width="300" height="38" fill="none" stroke="${C.am}" stroke-dasharray="5 4"/>${T(270, 231, '→ handed to Ana · a human', 'fS', 15, C.am)}</g>
    ${T(560, 96, 'AI', 'fS', 12, C.am, 'text-anchor="end"')}`;
  },
  pulsar: () => {
    const cols = ['LEAD', 'PROPOSAL', 'NEGOTIATION', 'WON'];
    const cards = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1]];
    return `<style>.mv{animation:mv 9s cubic-bezier(.65,0,.35,1) infinite}@keyframes mv{0%,14%{transform:translate(0,0)}28%,42%{transform:translate(130px,58px)}56%,70%{transform:translate(260px,58px)}84%,100%{transform:translate(390px,116px)}}</style>
    ${cols.map((c, i) => `${T(50 + i * 130, 66, c, 'fM', 13, i === 3 ? C.am : C.mu)}<rect x="44" y="78" width="118" height="164" transform="translate(${i * 130} 0)" fill="none" stroke="${C.dm}" stroke-dasharray="3 5"/>`).join('')}
    ${cards.map(([c, r]) => `<g transform="translate(${52 + c * 130} ${88 + r * 50})"><rect width="102" height="40" fill="${C.bg2}" stroke="${C.mu}" stroke-opacity=".7"/><rect x="10" y="12" width="56" height="5" fill="${C.ln}" fill-opacity=".8"/><rect x="10" y="24" width="34" height="4" fill="${C.mu}"/></g>`).join('')}
    <g class="mv"><g transform="translate(52 88)"><rect width="102" height="40" fill="${C.bg3}" stroke="${C.am}" stroke-width="1.5"/><rect x="10" y="12" width="64" height="5" fill="${C.am}"/><rect x="10" y="24" width="40" height="4" fill="${C.ln}"/></g></g>`;
  },
  juridico: () => {
    const lines = Array.from({ length: 13 }, (_, i) => `<rect x="76" y="${76 + i * 12}" width="${[110, 96, 118, 80, 104][i % 5]}" height="4" fill="${C.mu}" fill-opacity=".6"/>`).join('');
    const chunks = [62, 122, 182];
    return `<path d="M60 50H186L210 74V242H60Z" fill="${C.bg2}" stroke="${C.ln}"/><path d="M186 50V74H210" fill="none" stroke="${C.ln}"/>${lines}
    <rect x="70" y="${72}" width="128" height="12" fill="${C.am}" fill-opacity=".25"><animate attributeName="y" values="72;120;168;216;72" dur="6s" repeatCount="indefinite" calcMode="discrete"/></rect>
    ${chunks.map((y, i) => `<path d="M210 ${100 + i * 48}C240 ${100 + i * 48} 240 ${y + 20} 270 ${y + 20}" fill="none" stroke="${C.mu}" pathLength="1" class="dr" ${D(0.3 + i * 0.2)}/>
      <g class="fi" ${D(0.6 + i * 0.2)}><rect x="270" y="${y}" width="120" height="40" fill="${C.bg2}" stroke="${C.mu}"/>${T(282, y + 25, `§ ${['art. 219', 'prazo 15d', 'DJe 04/12'][i]}`, 'fM', 13)}</g>
      <path d="M390 ${y + 20}C410 ${y + 20} 410 140 430 140" fill="none" stroke="${C.am}" stroke-opacity=".8" pathLength="1" class="dr" ${D(1.1 + i * 0.15)}/>`).join('')}
    <g class="fi" ${D(1.6)}><rect x="430" y="98" width="128" height="84" fill="${C.bg3}" stroke="${C.am}" stroke-width="1.5"/>${T(444, 122, 'ANSWER', 'fS', 13, C.am)}<rect x="444" y="134" width="96" height="4" fill="${C.ln}"/><rect x="444" y="146" width="80" height="4" fill="${C.ln}"/>${T(444, 170, 'cited: 3 sources', 'fM', 12, C.mu)}</g>
    ${T(330, 252, 'retrieve', 'fM', 13, C.mu, 'text-anchor="middle"')}${T(494, 252, 'ground · answer', 'fM', 13, C.mu, 'text-anchor="middle"')}`;
  },
  dataflow: () => {
    const grid = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) grid.push(`<rect x="${48 + c * 42}" y="${56 + r * 26}" width="42" height="26" fill="${r === 0 ? C.bg3 : 'none'}" stroke="${C.dm}"/>${r ? `<rect x="${55 + c * 42}" y="${67 + r * 26}" width="${[24, 18, 28, 14][(r + c) % 4]}" height="4" fill="${C.mu}" fill-opacity=".7"/>` : ''}`);
    const dots = [0, 0.6, 1.2].map((b) => `<circle class="sm" r="4" fill="${C.am}" opacity="0"><animateMotion path="M222 133H366" dur="1.8s" begin="${b}s" repeatCount="indefinite"/><set attributeName="opacity" to="1" begin="${b}s"/></circle>`).join('');
    const fields = [0, 1, 2, 3].map((i) => `${T(386, 82 + i * 38, ['name', 'cpf', 'value', 'date'][i], 'fM', 12, C.mu)}<rect x="386" y="${88 + i * 38}" width="164" height="16" fill="none" stroke="${C.mu}" stroke-opacity=".7"/>
      <rect x="388" y="${90 + i * 38}" width="160" height="12" fill="${C.am}" fill-opacity=".35"><animate attributeName="width" values="0;160;160;0" keyTimes="0;.35;.9;1" dur="4s" begin="${i * 0.5}s" repeatCount="indefinite"/></rect>`).join('');
    return `${grid.join('')}
    <rect x="48" y="82" width="168" height="26" fill="none" stroke="${C.am}" stroke-width="1.5"><animate attributeName="y" values="82;108;134;160;186" dur="4s" repeatCount="indefinite" calcMode="discrete"/></rect>
    <path d="M222 133H366" stroke="${C.dm}" stroke-dasharray="3 4"/>${dots}
    <rect x="372" y="56" width="192" height="168" fill="${C.bg2}" stroke="${C.ln}"/>${fields}
    ${T(294, 112, 'PyAutoGUI', 'fM', 12, C.mu, 'text-anchor="middle"')}
    ${T(294, 178, '-85%', 'fX', 30, C.am, 'text-anchor="middle"')}${T(294, 200, 'time spent', 'fM', 12, C.mu, 'text-anchor="middle"')}`;
  },
};

// ---------- lista de materiais (stack) ----------
const glyph = {
  rest: `${T(75, 78, '{ }', 'fS', 36, C.ln, 'text-anchor="middle"')}`,
  llm: `<g fill="none" stroke="${C.ln}" stroke-width="2">${[[55, 48], [55, 64], [55, 80], [95, 56], [95, 72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}<path d="M60 48L90 56M60 64L90 56M60 64L90 72M60 80L90 72M60 48L90 72M60 80L90 56" stroke-opacity=".6"/></g>`,
  rag: `<g fill="none" stroke="${C.ln}" stroke-width="2"><path d="M52 40H82L92 50V88H52Z"/><path d="M60 56H84M60 64H80M60 72H76" stroke-opacity=".6"/><circle cx="92" cy="80" r="9" stroke="${C.am}"/><path d="M99 87L106 94" stroke="${C.am}"/></g>`,
  agents: `<g fill="none" stroke="${C.ln}" stroke-width="2"><path d="M75 64L52 44M75 64L98 44M75 64V90" stroke-opacity=".6"/><circle cx="75" cy="64" r="8" stroke="${C.am}"/><circle cx="52" cy="44" r="6"/><circle cx="98" cy="44" r="6"/><circle cx="75" cy="92" r="6"/></g>`,
  prompt: `<g fill="none" stroke="${C.ln}" stroke-width="2.5"><path d="M54 50L68 64L54 78"/><path d="M74 80H98" stroke="${C.am}" class="bl"/></g>`,
  orch: `<g fill="none" stroke="${C.ln}" stroke-width="2"><circle cx="75" cy="64" r="24" stroke-opacity=".5" stroke-dasharray="4 4"/><circle cx="75" cy="64" r="7" stroke="${C.am}"/>${[[75, 40], [99, 64], [75, 88], [51, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${C.bg}"/>`).join('')}</g>`,
};
const STACK = [
  ['frontend', ['FRONTEND'], [
    ['React', 'react', 'https://react.dev'], ['TypeScript', 'typescript', 'https://www.typescriptlang.org'],
    ['JavaScript', 'javascript', 'https://developer.mozilla.org/docs/Web/JavaScript'], ['HTML', 'html5', 'https://developer.mozilla.org/docs/Web/HTML'],
    ['CSS', 'css3', 'https://developer.mozilla.org/docs/Web/CSS'], ['Tailwind', 'tailwindcss', 'https://tailwindcss.com']]],
  ['backend', ['BACKEND'], [
    ['Node.js', 'nodedotjs', 'https://nodejs.org'], ['PHP', 'php', 'https://www.php.net'], ['Laravel', 'laravel', 'https://laravel.com'],
    ['REST APIs', '@rest', 'https://pulsar-saas.vercel.app/']]],
  ['ai', ['AI', 'ENGINEERING'], [
    ['LLMs', '@llm', `https://github.com/${USER}/izanagi-ai`], ['RAG', '@rag', 'https://juridico-ia-saas.vercel.app/'],
    ['AI Agents', '@agents', 'https://cortan-ia.vercel.app/'], ['Prompting', '@prompt', `https://github.com/${USER}/izanagi-ai`],
    ['Orchestration', '@orch', `https://github.com/${USER}/izanagi-ai`]]],
  ['data', ['DATABASES'], [
    ['MySQL', 'mysql', 'https://www.mysql.com'], ['SQL Server', 'microsoftsqlserver', 'https://www.microsoft.com/sql-server']]],
  ['tools', ['TOOLS'], [
    ['Git', 'git', 'https://git-scm.com'], ['GitHub', 'github', `https://github.com/${USER}`], ['Linux', 'linux', 'https://www.kernel.org'],
    ['Bash', 'gnubash', 'https://www.gnu.org/software/bash/'], ['npm', 'npm', 'https://www.npmjs.com/package/izanagi-ai'],
    ['Figma', 'figma', 'https://www.figma.com'], ['Power BI', 'powerbi', 'https://www.microsoft.com/power-platform/products/power-bi']]],
];

async function chip(id, label, icon, i) {
  const art = icon.startsWith('@') ? glyph[icon.slice(1)] : `<path transform="translate(54 43) scale(1.75)" d="${ICONS[icon]}" fill="${C.ln}"/>`;
  const body = `<circle cx="132" cy="22" r="3.5" fill="${C.am}" class="led" ${D((i * 0.18).toFixed(2))}/>${art}
  ${T(75, 128, label, 'fS', 14, C.ln, 'text-anchor="middle"')}`;
  return svg(`chip-${id}`, 150, 150, body, { title: label, light: true });
}
async function chipLabel(id, words, count) {
  const body = `<rect x="7" y="7" width="136" height="136" fill="${C.bg3}" fill-opacity=".55"/>
  ${words.map((w, i) => T(24, 46 + i * 20, w, 'fS', 15, C.am)).join('')}
  ${T(22, 124, String(count).padStart(2, '0'), 'fX', 38)}`;
  return svg(`chip-label-${id}`, 150, 150, body, { title: words.join(' '), light: true });
}

// ---------- registro (experiência) ----------
async function record() {
  const rows = [
    ['JUL 2026 → NOW', 'IT Intern', 'ANASPS · web systems with React, TypeScript, PHP/Laravel and MySQL', true],
    ['IN PROGRESS', 'Analysis & Systems Development', 'Universidade Católica de Brasília · ProUni scholarship'],
    ['CERTIFICATION', 'Azure AI Fundamentals · AI-900', 'Microsoft Certified'],
  ];
  const body = rows.map(([p, r, o, now], i) => {
    const y = 30 + i * 96;
    return `<g class="fi" ${D(0.1 + i * 0.15)}>${i ? `<path d="M48 ${y}H1152" stroke="${C.dm}" stroke-opacity=".7"/>` : ''}
      ${T(48, y + 52, p, 'fM', 15, C.am)}${T(300, y + 48, r, 'fH', 28)}${T(300, y + 76, o, 'fB', 17, C.mu)}
      ${now ? `<circle cx="1102" cy="${y + 46}" r="5" fill="${C.am}" class="bl"/>${T(1152, y + 51, 'NOW', 'fS', 14, C.am, 'text-anchor="end"')}` : ''}</g>`;
  }).join('');
  return svg('record', 1200, 330, body, {
    title: 'Experience and education',
    desc: 'IT Intern at ANASPS since July 2026. Analysis and Systems Development at Universidade Católica de Brasília, ProUni scholarship. Azure AI Fundamentals AI-900, Microsoft Certified.',
  });
}

// ---------- carimbo (rodapé) ----------
async function footer() {
  const cells = [
    [640, 40, 256, 'DRAWN BY', 'Pedro Henrique Sanches Leal'], [896, 40, 256, 'LOCATION', 'Brasília, DF, Brazil'],
    [640, 100, 256, 'STATUS', '   building'], [896, 100, 256, 'SHEET', '1 of 1 · rev 4'],
    [640, 160, 512, 'CONTACT', 'pedrohenriquesanchesleal4@gmail.com'],
  ];
  const body = `<g class="up" ${D(0.1)}>${T(38, 178, 'PHSL.', 'fX', 150)}</g>
  ${T(48, 226, 'building systems, not just interfaces.', 'fM', 15, C.mu)}
  ${cells.map(([x, y, w, k, v]) => `<rect x="${x}" y="${y}" width="${w}" height="60" fill="none" stroke="${C.dm}"/>${T(x + 14, y + 22, k, 'fM', 12, C.mu)}${T(x + 14, y + 46, v, 'fS', 14)}`).join('')}
  <circle cx="660" cy="141" r="5" fill="${C.am}" class="bl"/>`;
  return svg('footer', 1200, 250, body, { title: 'Pedro Henrique Sanches Leal · pedrohenriquesanchesleal4@gmail.com' });
}

// ---------- montagem ----------
const version = await fetch('https://registry.npmjs.org/izanagi-ai/latest').then((r) => r.json()).then((j) => j.version).catch(() => '3');

for (const f of await readdir(OUT)) if (f.endsWith('.svg')) await unlink(new URL(f, OUT));

const img = (src, w, alt, href) => {
  const tag = `<img src="${src}" width="${w}" alt="${esc(alt)}" align="top">`;
  return href ? `<a href="${href}">${tag}</a>` : tag;
};

const H = await hero();
const contacts = [
  ['portfolio', 'PORTFOLIO', 'Case studies', 'https://pedrohsl-portfolio.vercel.app/'],
  ['linkedin', 'LINKEDIN', 'Career', 'https://linkedin.com/in/pedro-henrique-sanches-leal-a7a721278'],
  ['email', 'EMAIL', 'Write to me', 'mailto:pedrohenriquesanchesleal4@gmail.com'],
  ['github', 'GITHUB', 'Repositories', `https://github.com/${USER}?tab=repositories`],
];
const contactImgs = [];
for (const [n, l, b, href] of contacts) contactImgs.push(img(await contact(n, l, b), '25%', `${l[0] + l.slice(1).toLowerCase()}: ${b}`, href));

const PROJECTS = [
  ['eco', 'https://hypex-eco.vercel.app/cardapio/brasa-e-miolo', { tag: 'HYPEX ECO · 3D MENU', title: 'Hypex Eco', desc: ['A 3D digital menu: spin the dish, pick add-ons', 'and send the order straight to WhatsApp.'], art: ART.eco(), alt: 'Hypex Eco: AI agents, automation and custom systems for businesses. Highlight: 3D menu for Brasa e Miolo restaurant, order via WhatsApp.' }],
  ['hunter', 'https://hypex-hunter.vercel.app/', { tag: 'SALES INTELLIGENCE', title: 'Hypex Hunter', desc: ['Say what you sell. It finds companies with an open', 'need, shows the proof and drafts the approach.'], art: ART.hunter(), alt: 'Hypex Hunter: prospecting and sales intelligence that finds companies with open needs and tracks deals to closing.' }],
  ['cortania', 'https://cortan-ia.vercel.app/', { tag: 'UNIVERSITY PROJECT → SAAS', title: 'CortanIA', desc: ['Answers customers on WhatsApp with the company’s', 'own data and hands off to a person when it matters.'], art: ART.cortan(), alt: 'CortanIA: started as a university project, now a SaaS for AI customer service and sales automation on WhatsApp.' }],
  ['pulsar', 'https://pulsar-saas.vercel.app/', { tag: 'CRM · FINANCE · AUTOMATION', title: 'PULSAR', desc: ['Multi-tenant SaaS: CRM pipeline, inventory, finance,', 'real-time events and signed webhooks.'], art: ART.pulsar(), alt: 'PULSAR: multi-tenant business management SaaS with CRM, inventory, finance and automations.' }],
  ['juridico', 'https://juridico-ia-saas.vercel.app/', { tag: 'LEGAL · RAG', title: 'Jurídico IA', desc: ['Reads case files, finds deadlines in official', 'gazettes and answers grounded in the documents.'], art: ART.juridico(), alt: 'Jurídico IA: legal platform with AI and RAG architecture.' }],
  ['dataflow', `https://github.com/${USER}/Automatizador-de-tabelas`, { tag: 'PROCESS AUTOMATION · PYTHON', title: 'DataFlow Automation', desc: ['Moves spreadsheet data into web systems with no', 'manual work. Pandas, and PyAutoGUI where no API exists.'], art: ART.dataflow(), alt: 'DataFlow Automation: Python, Pandas and PyAutoGUI automation that cut about 85 percent of the manual time.' }],
];
const projImgs = [];
for (const [n, href, p] of PROJECTS) projImgs.push(img(await project(n, p), '50%', p.alt, href));

const stackRows = [];
for (const [id, words, items] of STACK) {
  let row = img(await chipLabel(id, words, items.length), '12.5%', words.join(' '), null);
  for (const [i, [label, icon, href]] of items.entries()) row += img(await chip(`${id}-${i}`, label, icon, i), '12.5%', label, href);
  stackRows.push(row);
}

const s = 'bg_color=0A1F45&title_color=FFC23D&text_color=DCE6F7&icon_color=FFC23D&border_color=4F6EA6&border_radius=0';
const readme = `<!-- Gerado por scripts/build-readme.mjs. Edite o script, não este arquivo. -->
<p>
${img(H, '100%', 'Pedro Henrique Sanches Leal. Full Stack Developer, AI Engineer, Digital Product Builder. Building systems, not just interfaces.', 'https://pedrohsl-portfolio.vercel.app/')}
${contactImgs.join('')}
</p>

<p>
${img(await about(), '100%', 'About: I build the whole thing, from the screen and the API to the data and the AI agents. IT Intern at ANASPS since July 2026, Analysis and Systems Development at UCB with a ProUni scholarship, maintainer of Izanagi AI.', 'https://pedrohsl-portfolio.vercel.app/')}
</p>

<p>
${img(await divider('work', 'Selected work.', '7 SYSTEMS · CLICK ANY SHEET TO OPEN IT'), '100%', 'Selected work', null)}
${img(await izanagi(version), '100%', 'Izanagi AI: open source runtime for agent-driven software engineering.', `https://github.com/${USER}/izanagi-ai`)}
${projImgs.slice(0, 2).join('')}
${projImgs.slice(2, 4).join('')}
${projImgs.slice(4, 6).join('')}
</p>

<sub>Live: <a href="https://github.com/${USER}/izanagi-ai">Izanagi AI</a> · <a href="https://hypex-eco.vercel.app/">Hypex Eco</a> (<a href="https://hypex-eco.vercel.app/cardapio/brasa-e-miolo">3D menu</a>) · <a href="https://hypex-hunter.vercel.app/">Hypex Hunter</a> · <a href="https://cortan-ia.vercel.app/">CortanIA</a> · <a href="https://pulsar-saas.vercel.app/">PULSAR</a> · <a href="https://juridico-ia-saas.vercel.app/">Jurídico IA</a> · <a href="https://github.com/${USER}/Automatizador-de-tabelas">DataFlow</a></sub>

<p>
${img(await divider('stack', 'Bill of materials.', 'EVERY PART LINKS TO ITS SOURCE OR TO WHERE I USED IT'), '100%', 'Tech stack', null)}
${stackRows.join('\n')}
</p>

<p>
${img(await divider('record', 'Record.', 'EXPERIENCE · EDUCATION'), '100%', 'Experience and education', null)}
${img(await record(), '100%', 'IT Intern at ANASPS since July 2026. Analysis and Systems Development at UCB, ProUni scholarship. Azure AI Fundamentals AI-900.', 'https://linkedin.com/in/pedro-henrique-sanches-leal-a7a721278')}
</p>

<p>
${img(await divider('activity', 'Activity.', 'GENERATED DAILY · GITHUB ACTIONS'), '100%', 'Activity', null)}
<img src="https://raw.githubusercontent.com/${USER}/${USER}/output/contrib-blueprint.svg" width="100%" alt="Contribution graph of the last year">
<img src="https://github-readme-stats-six-eta.vercel.app/api?username=${USER}&show_icons=true&hide_rank=true&hide_title=true&${s}" height="150" alt="GitHub stats"><img src="https://gh-readme-stats-psi.vercel.app/api/top-langs/?username=${USER}&layout=compact&langs_count=6&hide_title=true&${s}" height="150" alt="Most used languages">
</p>

<p>
${img(await footer(), '100%', 'Pedro Henrique Sanches Leal · Brasília, Brazil · pedrohenriquesanchesleal4@gmail.com', 'mailto:pedrohenriquesanchesleal4@gmail.com')}
</p>
`;
await writeFile(new URL('README.md', ROOT), readme);

let total = 0;
for (const f of await readdir(OUT)) total += (await readFile(new URL(f, OUT))).length;
console.log(`ok · ${(await readdir(OUT)).length} sheets · ${(total / 1024).toFixed(0)} KB · izanagi v${version}`);
