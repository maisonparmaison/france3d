// Gera os dados geográficos do mapa da França (metropolitana + Córsega):
//   sito/data/geo.json      -> projeção, 13 regiões, départements, enquadramento
//   sito/data/comuni.json   -> todas as communes (INSEE, geo.api.gouv.fr) com posição e população
//                              (mesmo formato da Itália: istat = código INSEE, sigla = nº do département)
//   sito/data/rilievo.bin   -> grade de altitude (Uint16, metros) para a malha 3D
//   sito/data/terreno.png   -> textura do mapa (relevo sombreado + divisas de regiões e départements)
//   strumenti/dati/codes-postaux.json -> CEP -> códigos INSEE (para o resolvedor; não vai para o site)
// Uso: node strumenti/build-geo.mjs
import fs from 'node:fs';
import path from 'node:path';
import { proj, desproj, PROJ, BBOX } from './geo-comum.mjs';
import { lerPNG, gravarPNG } from './png.mjs';

const RAIZ = path.resolve(import.meta.dirname, '..');
const GREZZI = path.join(RAIZ, 'dati-grezzi');
const SAIDA = path.join(RAIZ, 'sito', 'data');
fs.mkdirSync(path.join(GREZZI, 'terrarium'), { recursive: true });
fs.mkdirSync(SAIDA, { recursive: true });

const FG = 'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master';
const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const FONTES = {
  regioni: `${FG}/regions.geojson`,
  dipartimenti: `${FG}/departements.geojson`,
  vicini: `${NE}/ne_10m_admin_0_map_units.geojson`,
  laghi: `${NE}/ne_10m_lakes.geojson`,
  laghiEuropa: `${NE}/ne_10m_lakes_europe.geojson`,
  // communes, départements e regiões: já baixados em dati-grezzi (geo.api.gouv.fr, Licence Ouverte)
  terrarium: (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,
};

// rótulo curto no mapa (o nome inteiro fica em "nome")
const SIGLE = {
  11: 'ÎLE-DE-FRANCE', 24: 'CENTRE-VAL DE LOIRE', 27: 'BOURGOGNE-F.-C.', 28: 'NORMANDIE', 32: 'HAUTS-DE-FRANCE',
  44: 'GRAND EST', 52: 'PAYS DE LA LOIRE', 53: 'BRETAGNE', 75: 'NOUVELLE-AQUITAINE', 76: 'OCCITANIE',
  84: 'AUVERGNE-RHÔNE-A.', 93: 'PACA', 94: 'CORSE',
};
const METRO = new Set(Object.keys(SIGLE));

async function baixar(url, arq) {
  if (fs.existsSync(arq)) return fs.readFileSync(arq);
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
      const b = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(arq, b);
      return b;
    } catch (e) {
      if (t >= 3) throw e;
      await new Promise(ok => setTimeout(ok, 1000 * (t + 1)));
    }
  }
}

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------- 1. fontes ----------
log('baixando fontes…');
const regioniGeo = JSON.parse(await baixar(FONTES.regioni, path.join(GREZZI, 'regions.geojson')));
const dipGeo = JSON.parse(await baixar(FONTES.dipartimenti, path.join(GREZZI, 'departements.geojson')));
const viciniGeo = JSON.parse(await baixar(FONTES.vicini, path.join(GREZZI, 'ne_units.geojson')));
const laghiGeo = [
  ...JSON.parse(await baixar(FONTES.laghi, path.join(GREZZI, 'ne_lakes.geojson'))).features,
  ...JSON.parse(await baixar(FONTES.laghiEuropa, path.join(GREZZI, 'ne_lakes_europe.geojson'))).features,
];
const communesLista = JSON.parse(fs.readFileSync(path.join(GREZZI, 'communes.json'), 'utf8'));
const dipLista = JSON.parse(fs.readFileSync(path.join(GREZZI, 'departements.json'), 'utf8'));
const regLista = JSON.parse(fs.readFileSync(path.join(GREZZI, 'regions.json'), 'utf8'));

// ---------- 2. raster: grade da textura ----------
const RES = 0.5; // km por pixel
const W = Math.round((BBOX.x1 - BBOX.x0) / RES), H = Math.round((BBOX.z1 - BBOX.z0) / RES);
log(`textura ${W}x${H}`);

const aneisExternos = geom => (geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates).map(p => p[0]);

// preenche um anel (em coordenadas de pixel) com scanline
function preencher(anel, raster, valor) {
  let ymin = Infinity, ymax = -Infinity;
  for (const [, y] of anel) { if (y < ymin) ymin = y; if (y > ymax) ymax = y; }
  const y0 = Math.max(0, Math.floor(ymin)), y1 = Math.min(H - 1, Math.ceil(ymax));
  const xs = [];
  for (let y = y0; y <= y1; y++) {
    const cy = y + 0.5;
    xs.length = 0;
    for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
      const [xi, yi] = anel[i], [xj, yj] = anel[j];
      if ((yi > cy) !== (yj > cy)) xs.push(xi + (cy - yi) / (yj - yi) * (xj - xi));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
      for (let x = a; x <= b; x++) raster[y * W + x] = valor;
    }
  }
}
const paraPixel = ([lon, lat]) => { const [x, z] = proj(lon, lat); return [(x - BBOX.x0) / RES, (z - BBOX.z0) / RES]; };
const pintar = (geom, raster, valor) => { for (const anel of aneisExternos(geom)) preencher(anel.map(paraPixel), raster, valor); };

const nomeReg = new Map(regLista.map(r => [r.code, r.nom]));
const regioes = regioniGeo.features.filter(f => METRO.has(String(f.properties.code)))
  .map(f => ({ cod: String(f.properties.code), nome: nomeReg.get(String(f.properties.code)) ?? f.properties.nom, geom: f.geometry }))
  .sort((a, b) => a.cod.localeCompare(b.cod));
log(`${regioes.length} regiões`);
if (regioes.length !== 13) throw new Error('esperava 13 regiões metropolitanas');

// terra vizinha (sem casas): todo o resto da Europa que aparece no quadro
const vicino = new Uint8Array(W * H);
for (const f of viciniGeo.features) if (f.properties.ADM0_A3 !== 'FRA') pintar(f.geometry, vicino, 1);
const idRegiao = new Uint8Array(W * H); // 0 = mar ou terra vizinha
regioes.forEach((r, i) => pintar(r.geom, idRegiao, i + 1));
for (let i = 0; i < W * H; i++) if (idRegiao[i]) vicino[i] = 0;
// fresta de "mar" entre a França (IGN) e o vizinho (Natural Earth) nas fronteiras terrestres: vira terra vizinha
{
  const perto = (arr, x, y, r, teste) => {
    for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) {
      const xx = x + ox, yy = y + oy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && teste(arr[yy * W + xx])) return true;
    }
    return false;
  };
  const novos = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (idRegiao[i] || vicino[i]) continue;
    if (perto(vicino, x, y, 3, v => v) && perto(idRegiao, x, y, 3, v => v)) novos.push(i);
  }
  for (const i of novos) vicino[i] = 1;
  log(`fronteira: ${novos.length} pixels de fresta preenchidos`);
}
// lagos (Léman, Bourget, Serre-Ponçon…): água dentro da terra, sem divisa branca em volta
const lago = new Uint8Array(W * H);
for (const f of laghiGeo) pintar(f.geometry, lago, 1);
let nLago = 0;
for (let i = 0; i < W * H; i++) if (lago[i] && (idRegiao[i] || vicino[i])) nLago++; else lago[i] = 0;
log(`lagos: ${nLago} pixels`);

const dips = dipGeo.features.map(f => ({ cod: String(f.properties.code), nome: f.properties.nom, geom: f.geometry }))
  .filter(d => d.cod.length === 2);
const idDip = new Uint8Array(W * H);
dips.forEach((d, i) => pintar(d.geom, idDip, i + 1));
log(`${dips.length} départements`);

// ---------- 3. altitude (terrarium z8) ----------
const Z = 8, N = 2 ** Z;
const gx = lon => (lon + 180) / 360 * N * 256;
const gy = lat => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * N * 256; };
// a sinusoidal é curva: os extremos de longitude ficam nos cantos de baixo (lat menor)
let lonMin = Infinity, lonMax = -Infinity, latMin = Infinity, latMax = -Infinity;
for (const [x, z] of [[BBOX.x0, BBOX.z0], [BBOX.x1, BBOX.z0], [BBOX.x0, BBOX.z1], [BBOX.x1, BBOX.z1]]) {
  const [lon, lat] = desproj(x, z);
  lonMin = Math.min(lonMin, lon); lonMax = Math.max(lonMax, lon); latMin = Math.min(latMin, lat); latMax = Math.max(latMax, lat);
}
const tx0 = Math.floor(gx(lonMin) / 256), tx1 = Math.floor(gx(lonMax) / 256);
const ty0 = Math.floor(gy(latMax) / 256), ty1 = Math.floor(gy(latMin) / 256);
const MW = (tx1 - tx0 + 1) * 256, MH = (ty1 - ty0 + 1) * 256;
const mosaico = new Float32Array(MW * MH);
const tiles = [];
for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) tiles.push([x, y]);
log(`baixando ${tiles.length} tiles de relevo…`);
let feitos = 0;
async function trabalhador() {
  while (tiles.length) {
    const [x, y] = tiles.pop();
    const png = lerPNG(await baixar(FONTES.terrarium(Z, x, y), path.join(GREZZI, 'terrarium', `${Z}_${x}_${y}.png`)));
    for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) {
      const o = (py * 256 + px) * png.bpp;
      mosaico[((y - ty0) * 256 + py) * MW + (x - tx0) * 256 + px] = png.px[o] * 256 + png.px[o + 1] + png.px[o + 2] / 256 - 32768;
    }
    if (++feitos % 20 === 0) log(`  ${feitos} tiles`);
  }
}
await Promise.all(Array.from({ length: 8 }, trabalhador));

function altitude(lon, lat) {
  const fx = gx(lon) - tx0 * 256 - 0.5, fy = gy(lat) - ty0 * 256 - 0.5;
  const x = Math.max(0, Math.min(MW - 2, Math.floor(fx))), y = Math.max(0, Math.min(MH - 2, Math.floor(fy)));
  const ax = fx - x, ay = fy - y, i = y * MW + x;
  return (mosaico[i] * (1 - ax) + mosaico[i + 1] * ax) * (1 - ay) + (mosaico[i + MW] * (1 - ax) + mosaico[i + MW + 1] * ax) * ay;
}

const alt = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x;
  if (!idRegiao[i] && !vicino[i]) continue;
  const [lon, lat] = desproj(BBOX.x0 + (x + 0.5) * RES, BBOX.z0 + (y + 0.5) * RES);
  alt[i] = Math.max(1, altitude(lon, lat));
}
log('altitude amostrada');

// ---------- 4. textura ----------
// paleta francesa: bocage/campos verdes nas planícies, colinas mais secas, Massif Central/Pyrénées/Alpes em rocha e neve
const PALETA = [
  [0, [166, 207, 124]], [150, [154, 199, 113]], [400, [141, 187, 104]], [800, [128, 171, 95]],
  [1200, [150, 163, 104]], [1700, [176, 160, 126]], [2300, [198, 189, 175]], [2800, [236, 236, 234]], [4900, [252, 252, 252]],
];
function corAlt(h) {
  for (let k = 1; k < PALETA.length; k++) if (h <= PALETA[k][0]) {
    const [h0, c0] = PALETA[k - 1], [h1, c1] = PALETA[k], t = (h - h0) / (h1 - h0);
    return [c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t];
  }
  return PALETA[PALETA.length - 1][1];
}

// halo de água rasa perto da costa: máscara borrada
let halo = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) halo[i] = idRegiao[i] || vicino[i] ? 1 : 0;
function borrar(src, r) {
  const tmp = new Float32Array(W * H), dst = new Float32Array(W * H), k = 1 / (2 * r + 1);
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * W + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { tmp[y * W + x] = s * k; s += src[y * W + Math.min(W - 1, x + r + 1)] - src[y * W + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { dst[y * W + x] = s * k; s += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } }
  return dst;
}
halo = borrar(borrar(halo, 7), 7);

// 28/11: terra vizinha some no mar perto da borda do quadro (antes acabava num retângulo reto, visível nos reels);
// relevo do vizinho também desce até 0 nessa faixa. A França (idRegiao) não é tocada.
const BANDA = 50 / RES;   // 50 km
const bordaQ = i => { const x = i % W, y = (i / W) | 0, d = Math.min(x, W - 1 - x, y, H - 1 - y) / BANDA; return d >= 1 ? 1 : d * d * (3 - 2 * d); };
// 29/11: mesmo com a faixa acima, Inglaterra/Espanha/Suíça/Itália ainda acabavam em LINHA RETA na borda do quadro
// (no site, de longe, aparecia um retângulo). Agora a terra vizinha (e a água rasa dela) some conforme se afasta
// da França: inteira até VIZ_PERTO km da fronteira/costa francesa, vira mar em VIZ_LONGE km, curva suave no meio.
// Distância = transformada de chanfro (2 passadas, pesos 1 e √2) a partir dos pixels da França.
const VIZ_PERTO = 40 / RES, VIZ_LONGE = 110 / RES;
const distFr = new Float32Array(W * H).fill(1e9);
for (let i = 0; i < W * H; i++) if (idRegiao[i]) distFr[i] = 0;
{
  const D = Math.SQRT2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; let d = distFr[i];
    if (x > 0) d = Math.min(d, distFr[i - 1] + 1);
    if (y > 0) { d = Math.min(d, distFr[i - W] + 1); if (x > 0) d = Math.min(d, distFr[i - W - 1] + D); if (x < W - 1) d = Math.min(d, distFr[i - W + 1] + D); }
    distFr[i] = d;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x; let d = distFr[i];
    if (x < W - 1) d = Math.min(d, distFr[i + 1] + 1);
    if (y < H - 1) { d = Math.min(d, distFr[i + W] + 1); if (x < W - 1) d = Math.min(d, distFr[i + W + 1] + D); if (x > 0) d = Math.min(d, distFr[i + W - 1] + D); }
    distFr[i] = d;
  }
}
const longeF = i => { const t = (distFr[i] - VIZ_PERTO) / (VIZ_LONGE - VIZ_PERTO); if (t <= 0) return 1; if (t >= 1) return 0; const s = 1 - t; return s * s * (3 - 2 * s); };
const bordaF = i => Math.min(bordaQ(i), longeF(i));
for (let i = 0; i < W * H; i++) if (!idRegiao[i]) { const f = bordaF(i); if (f < 1) { alt[i] *= f; halo[i] *= f; } }

// mesma cor de COR_MAR em sito/js/mappa.js (#8EBFD2)
const MAR = [142, 191, 210], RASO = [170, 211, 225];
const ALT_SOL = 50 * Math.PI / 180, ZF = 2.2, PLANO = Math.sin(ALT_SOL);
const L = [-Math.cos(ALT_SOL) * Math.SQRT1_2, -Math.cos(ALT_SOL) * Math.SQRT1_2, Math.sin(ALT_SOL)]; // luz do noroeste
const rgb = Buffer.alloc(W * H * 3);
const A = (x, y) => alt[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
const R = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : idRegiao[y * W + x]);
const Dp = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : idDip[y * W + x]);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x;
  let c;
  if (lago[i]) {
    c = vicino[i] ? [176, 196, 204] : RASO;
  } else if (!idRegiao[i] && !vicino[i]) {
    const t = Math.min(1, halo[i] * 2.4);
    c = [MAR[0] + (RASO[0] - MAR[0]) * t, MAR[1] + (RASO[1] - MAR[1]) * t, MAR[2] + (RASO[2] - MAR[2]) * t];
  } else {
    const dx = (A(x + 1, y) - A(x - 1, y)) / (2 * RES * 1000) * ZF;
    const dy = (A(x, y + 1) - A(x, y - 1)) / (2 * RES * 1000) * ZF;
    const n = 1 / Math.hypot(dx, dy, 1);
    const luz = Math.max(0, (-dx * L[0] - dy * L[1] + L[2]) * n);
    const m = Math.min(1.28, Math.max(0.58, 1 + (luz - PLANO) * 0.9));
    if (vicino[i]) {
      // terra vizinha: cinza-areia apagado, só com o relevo
      c = [206, 204, 194].map(v => v * (0.82 + (m - 1) * 0.6 + 0.18));
    } else {
      c = corAlt(alt[i]).map(v => v * m);
      const r = idRegiao[i];
      // divisa entre regiões e com o estrangeiro: branca e grossa
      let forte = false;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
        const xx = x + ox, yy = y + oy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx;
        if ((idRegiao[j] && idRegiao[j] !== r) || vicino[j]) { forte = true; break; }
      }
      if (forte) c = c.map(v => v * 0.25 + 255 * 0.75);
      // divisa entre départements da mesma região: fina e discreta
      else {
        const k = idDip[i];
        if (k && [[1, 0], [0, 1]].some(([ox, oy]) => { const o = Dp(x + ox, y + oy); return o && o !== k && R(x + ox, y + oy) === r; })) c = c.map(v => v * 0.72 + 255 * 0.28);
      }
    }
  }
  if (!idRegiao[i]) { const f = bordaF(i); if (f < 1) c = c.map((v, k) => v * f + MAR[k] * (1 - f)); }
  rgb[i * 3] = Math.min(255, c[0]); rgb[i * 3 + 1] = Math.min(255, c[1]); rgb[i * 3 + 2] = Math.min(255, c[2]);
}
gravarPNG(path.join(SAIDA, 'terreno.png'), W, H, rgb);
log(`terreno.png ${(fs.statSync(path.join(SAIDA, 'terreno.png')).size / 1e6).toFixed(1)} MB`);
// 29/11: a CDN da Hostinger guarda PNG por 24 h e IGNORA "?v=" → mapa novo não chegava. O site carrega uma cópia com
// nome pelo conteúdo (terreno-<hash>.png), escrito em sito/js/terreno-versao.js (JS não fica na CDN).
// terreno.png continua (gravadores de reels).
{
  const { createHash } = await import('node:crypto');
  const buf = fs.readFileSync(path.join(SAIDA, 'terreno.png'));
  const nome = `terreno-${createHash('md5').update(buf).digest('hex').slice(0, 10)}.png`;
  for (const f of fs.readdirSync(SAIDA)) if (/^terreno-[0-9a-f]+\.png$/.test(f) && f !== nome) fs.unlinkSync(path.join(SAIDA, f));
  fs.writeFileSync(path.join(SAIDA, nome), buf);
  fs.writeFileSync(path.join(RAIZ, 'sito', 'js', 'terreno-versao.js'), `// gerado por strumenti/build-geo.mjs: nome da textura pelo conteúdo (a CDN ignora ?v=)\nexport const TERRENO = '${nome}';\n`);
  log(`site usa ${nome}`);
}

// ---------- 5. grade de altitude para a malha ----------
const GW = Math.round((BBOX.x1 - BBOX.x0) / 2.5) + 1, GH = Math.round((BBOX.z1 - BBOX.z0) / 2.5) + 1;
const grade = new Uint16Array(GW * GH);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const cx = i / (GW - 1) * W, cy = j / (GH - 1) * H;
  let s = 0, n = 0;
  for (let y = Math.round(cy) - 2; y <= Math.round(cy) + 2; y++) for (let x = Math.round(cx) - 2; x <= Math.round(cx) + 2; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    s += alt[y * W + x]; n++;
  }
  grade[j * GW + i] = Math.round(n ? s / n : 0);
}
fs.writeFileSync(path.join(SAIDA, 'rilievo.bin'), Buffer.from(grade.buffer));
log(`rilievo.bin ${GW}x${GH}`);

// ---------- 6. communes ----------
const comuni = [], cp = {};
let semCoord = 0, fora = 0;
for (const c of communesLista) {
  if (!METRO.has(c.codeRegion)) { fora++; continue; }   // DOM-TOM fora no 1º momento
  const ll = c.centre?.coordinates;
  if (!ll) { semCoord++; continue; }
  const [x, z] = proj(ll[0], ll[1]);
  comuni.push([c.code, c.nom, c.codeDepartement, c.codeRegion, +x.toFixed(2), +z.toFixed(2), c.population || 0]);
  for (const p of c.codesPostaux ?? []) (cp[p] ??= []).push(c.code);
}
log(`${comuni.length} communes (${semCoord} sem coordenada, ${fora} DOM-TOM fora)`);
fs.writeFileSync(path.join(SAIDA, 'comuni.json'), JSON.stringify({ campi: ['istat', 'nome', 'sigla', 'regione', 'x', 'z', 'pop'], dados: comuni }));
fs.mkdirSync(path.join(RAIZ, 'strumenti', 'dati'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'strumenti', 'dati', 'codes-postaux.json'), JSON.stringify(cp));
log(`${Object.keys(cp).length} codes postaux`);

// ---------- 7. regiões: ponto do rótulo (polo de inacessibilidade aproximado) ----------
function pontoRotulo(idx) {
  let melhor = null, dist = -1;
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) {
    if (idRegiao[y * W + x] !== idx + 1) continue;
    let d = 0;
    busca: for (d = 1; d < 120; d++) {
      for (const [ox, oy] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) {
        const xx = x + ox, yy = y + oy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H || idRegiao[yy * W + xx] !== idx + 1) break busca;
      }
    }
    if (d > dist) { dist = d; melhor = [x, y]; }
  }
  return [+(BBOX.x0 + melhor[0] * RES).toFixed(1), +(BBOX.z0 + melhor[1] * RES).toFixed(1)];
}
const popReg = new Map(), nReg = new Map();
for (const c of comuni) { popReg.set(c[3], (popReg.get(c[3]) || 0) + c[6]); nReg.set(c[3], (nReg.get(c[3]) || 0) + 1); }
const regioni = regioes.map((r, i) => {
  const [lx, lz] = pontoRotulo(i);
  return { cod: r.cod, nome: r.nome, sigla: SIGLE[r.cod], lx, lz, pop: popReg.get(r.cod) || 0, comuni: nReg.get(r.cod) || 0 };
});

// enquadramento da câmera: só a França (com a Córsega), sem sobrar Europa em volta
let vx0 = Infinity, vx1 = -Infinity, vz0 = Infinity, vz1 = -Infinity;
for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (idRegiao[y * W + x]) {
  const kx = BBOX.x0 + x * RES, kz = BBOX.z0 + y * RES;
  vx0 = Math.min(vx0, kx); vx1 = Math.max(vx1, kx); vz0 = Math.min(vz0, kz); vz1 = Math.max(vz1, kz);
}
const vista = { x0: Math.round(vx0 - 15), x1: Math.round(vx1 + 15), z0: Math.round(vz0 - 15), z1: Math.round(vz1 + 15) };

const dipartimenti = Object.fromEntries(dipLista.filter(d => d.code.length === 2).map(d => [d.code, d.nom]));
fs.writeFileSync(path.join(SAIDA, 'geo.json'), JSON.stringify({
  proj: PROJ, bbox: BBOX, vista,
  terreno: { arquivo: 'terreno.png', w: W, h: H },
  rilievo: { arquivo: 'rilievo.bin', w: GW, h: GH },
  regioni,
  dipartimenti,
}, null, 1));
log('geo.json — pronto', vista);
