// Reel 66 "sostegno" (2:27): mappa vuota → 32.000 case, grazie (giocatori, visite, commenti) → la casa nuova con 5 stanze
// (giro 360°, cammini dentro, quadri su ogni parete) → fuori decorata di notte → passeggiata a piedi/bici/Vespa/auto → strada
// per la città vicina → caccia al tesoro → Torre di Pisa → castello → il sogno ("Roblox italiano", città/piazze/paesi) → area
// genitori (in lavorazione) → Natale → costi (server, sviluppo, ore) → "abbiamo voi" → ricarica (prima = doppio) → 4,99 € = 1.000 💰
// = la tua casa → crediti ≠ punti/voti → minorenni → gratis → ringraziamento nel reel (checkbox) → link in bio → manda a un amico.
// Case di esempio SENZA @ (solo la classifica della settimana mostra i @ veri). Niente KAIROS VAPE. Tutto dipende solo da t.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, QW, QH } from '../js/citta.js';
import { costruisci, animaAcc } from '../js/personaggio.js';
import { costruisciVeicolo, SEDUTO } from '../js/veicoli.js';
import { forziere } from '../js/tesori.js';
import { Interni } from '../js/interni.js';
import { $, $$, clamp, suave, ressalto, fase, batida, esc, num, legenda, mostrar, pulo, carimbo, criaCarimbi, velo, toque, centro, ceu, decorare, copertina } from './kit.js';

const H = LOTE * 0.3;
const PG = { c: 'uomo', pelle: 1, capelli: 'ciuffo', colCap: 1, maglia: 0, pant: 0, gonna: false, acc: ['occhiali'] };
let D, mappa, citta, R, E, L, IT, omino, mezzi = {}, baule, chaves = [], scene = [], stampi = [], TAGLI = [], IMP = [], toques = [], BASE = {}, LUOGHI = {}, DEC = [], CAST, MURO = [];
const p = i => E[`p${i}`];
const v3 = new THREE.Vector3();
const projetar = (x, y, z) => { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}

// ---------- que cena em cada instante ----------
const CASA = () => [[p(7), p(13)], [p(33), p(36)]];
const RUA = () => [[p(14), p(15)], [p(16), p(17)], [p(39), p(41)]];
const tipoDi = t => (CASA().some(([a, b]) => t >= a && t < b) ? 'casa' : RUA().some(([a, b]) => t >= a && t < b) ? 'rua' : 'map');
const notteIn = t => (t >= p(13) && t < p(14)) || (t >= p(19) && t < p(20)) || (t >= p(25) && t < p(26)) || (t >= p(29) && t < p(30));

// ---------- câmera do mapa (chaves) ----------
function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist = 1, az = 0) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu: 0 });
  const LU = (l, dist, az, giu = 0.04) => ({ x: l.x, z: l.z, dist, az, giu });
  const Q = (o, az, perto, giu = 0.1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu });
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const { Roma, Firenze, Bologna, Modena, Pisa, paesino } = LUOGHI, A = DEC[0];
  const lista = [
    ...cena(0, p(2), paese(1.15, 0.05), paese(0.92, -0.04)),
    ...cena(p(2), p(3), LU(Roma, 1.6, -0.3), LU(Roma, 1.1, 0.1)),
    ...cena(p(3), p(7), paese(0.85, 0.12), paese(1.0, -0.08)),
    ...cena(p(13), p(14), Q(A, 1.2, 0.85), Q(A, 2.2, 0.68)),
    ...cena(p(15), p(16), LU(Bologna, dP * 0.075, -0.5, 0), LU(Modena, dP * 0.065, -0.3, 0)),
    ...cena(p(17), p(18), LU(Pisa, 1.4, 0.4), LU(Pisa, 1.15, 0.7)),
    ...cena(p(18), p(19), Q(CAST, -0.4, 1.25, 0.14), Q(CAST, 0.5, 1.05, 0.14)),
    ...cena(p(19), p(20), paese(0.95, -0.1), paese(1.1, 0.1)),
    ...cena(p(20), E.citta21, paese(1.0, 0.1), paese(0.85, -0.05)),
    ...cena(E.citta21, E.piazze, LU(Roma, 1.3, 0.6), LU(Roma, 1.05, 0.9)),
    ...cena(E.piazze, E.paesi, LU(Firenze, 1.3, -0.5), LU(Firenze, 1.05, -0.2)),
    ...cena(E.paesi, p(22), LU(paesino, 0.9, 0.3), LU(paesino, 0.75, 0.6)),
    ...cena(p(22), p(25), paese(0.9, -0.05), paese(1.0, 0.08)),
    ...cena(p(25), p(26), paese(1.0, 0.1), paese(0.9, -0.05)),
    ...cena(p(26), p(29), paese(0.95, -0.1), paese(1.05, 0.05)),
    ...cena(p(29), p(30), paese(1.15, 0.05), paese(0.95, -0.05)),
    ...cena(p(30), p(33), paese(1.0, 0.1), paese(0.9, -0.05)),
    ...cena(p(36), p(39), paese(0.9, -0.1), paese(1.0, 0.05)),
    ...cena(p(41), R.durata, paese(1.0, 0.08), paese(0.86, -0.08)),
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function cameraMappa(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (x, y) => x + (y - x) * s;
  const c = mappa.camera; c.fov = BASE.fov; c.near = BASE.near; c.far = BASE.far; c.updateProjectionMatrix();
  mappa.scene.fog.near = BASE.fogN; mappa.scene.fog.far = BASE.fogF; mappa.mar.visible = true; ultimoAgg = null;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const tremor = [[E.trentadue, 0.4], [E.grazie, 0.35], [E.castello, 0.35], [E.voi29, 0.4], [E.insieme, 0.35]]
    .reduce((v, [ti, d]) => v + (t >= ti && t < ti + d ? 0.012 * (1 - (t - ti) / d) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist; mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

// ---------- rua (passeio, veículos, baú) ----------
let ultimoAgg = null;
function aggiorna(x, z) {
  if (ultimoAgg && Math.hypot(ultimoAgg.x - x, ultimoAgg.z - z) < 0.25) return;
  ultimoAgg = { x, z }; mappa.alvo.set(x, L.hc, z); mappa.dist = 0.45; citta.atualizar(true);
}
function cameraRua(t) {
  const sc = scene.find(s => t >= s.t0 && t < s.t1) ?? scene[scene.length - 1];
  const kt = clamp((t - sc.t0) / (sc.t1 - sc.t0)), k = sc.ferma ? suave(clamp(kt / sc.ferma)) : kt;
  const x = sc.A.x + (sc.B.x - sc.A.x) * k, z = sc.A.z + (sc.B.z - sc.A.z) * k;
  aggiorna(x, z);
  const c = mappa.camera;
  c.fov = 58; c.near = 0.0015; c.far = 9; mappa.mar.visible = false; mappa.scene.fog.near = 0.35; mappa.scene.fog.far = 2.6;
  const dir = Math.atan2(sc.B.x - sc.A.x, sc.B.z - sc.A.z), andou = Math.hypot(sc.B.x - sc.A.x, sc.B.z - sc.A.z) * k, fermo = sc.ferma && kt >= sc.ferma;
  const mz = sc.mezzo ? sc.mezzo(t) : '';
  Object.entries(mezzi).forEach(([id, m]) => { m.visible = id === mz; });
  const a = omino.userData, sed = SEDUTO[mz];
  omino.visible = !mz || !!sed;
  if (mz) {
    const m = mezzi[mz]; m.position.set(x, L.hc + 0.0009, z); m.rotation.y = dir;
    for (const r of m.userData.ruote) r.rotation.x = andou / m.userData.raggio;
    if (sed) {
      omino.position.set(x + Math.sin(dir) * sed.z * H, L.hc + 0.0009 + sed.y * H, z + Math.cos(dir) * sed.z * H); omino.rotation.y = dir;
      const ped = sed.gambe === 'pedala' ? Math.sin(andou / (H * 0.4) * Math.PI) * 0.5 : 0;
      a.pe.rotation.x = -1.25 + ped; a.pd.rotation.x = -1.25 - ped; a.be.rotation.x = -1.1; a.bd.rotation.x = -1.1;
    }
  } else {
    const fa = fermo ? 0 : andou / (H * 0.55), sw = Math.sin(fa * Math.PI) * 0.7;
    omino.position.set(x, L.hc + 0.0009 + (fermo ? 0 : Math.abs(Math.sin(fa * Math.PI)) * H * 0.04), z);
    omino.rotation.y = sc.olha != null && fermo ? sc.olha : dir;
    a.pe.rotation.x = sw; a.pd.rotation.x = -sw; a.be.rotation.x = -sw * 0.8; a.bd.rotation.x = sw * 0.8;
  }
  animaAcc(omino, t * 1000);
  const yaw = sc.yaw + (t - sc.t0) * (sc.giro ?? 0), d = LOTE * (sc.d ?? 1.6), al = LOTE * (sc.alt ?? 1.1);
  c.position.set(x + Math.sin(yaw) * d, L.hc + al, z + Math.cos(yaw) * d);
  c.lookAt(x - Math.sin(yaw) * LOTE * 0.4, L.hc + H * 0.6, z - Math.cos(yaw) * LOTE * 0.4);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
}

// ---------- casa por dentro (o mesmo js/interni.js do site, desenhado no renderer do mapa) ----------
const ST = id => IT.constructor.STANZE ?? null;
function vistaCasa(t) {
  const it = IT, roomCam = (s, yaw) => ({ tx: s.x + s.w / 2 - 7, tz: s.z + s.d / 2 - 5, dist: it.distPer(Math.max(s.w, s.d)) * 1.05, yaw, pitch: 1.0, fov: 42 });
  const tutta = (yaw, k = 0.92) => ({ tx: 1.6, tz: 1.6, yaw, pitch: 1.0, dist: it.distPer(14) * k, fov: 42 });
  let cam, dentro = false;
  if (t < p(9)) cam = tutta(0.4 + (t - p(7)) * 0.08, t < p(8) ? 1.05 : 0.92);
  else if (t < p(10)) {
    const ord = [['soggiorno', E.soggiorno], ['cucina', E.cucina], ['camera', E.camera], ['bagno', E.bagno], ['studio', E.studio]];
    let s = ord[0][0]; for (const [id, ti] of ord) if (t >= ti - 0.05) s = id;
    cam = roomCam(STANZA[s], 0.75 + (t - p(9)) * 0.1);
  } else if (t < p(11)) cam = tutta(0.75 + suave(fase(t, p(10), p(11) - p(10))) * Math.PI * 2, 0.95);
  else if (t < p(12)) {   // caminha do soggiorno para a cucina pela passagem
    dentro = true;
    const P = [[3.2, 8.2], [6.8, 6.9], [10.2, 7.2]], k = fase(t, p(11), p(12) - p(11) + 0.3) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)), f = k - i;
    const gx = P[i][0] + (P[i + 1][0] - P[i][0]) * f, gz = P[i][1] + (P[i + 1][1] - P[i][1]) * f, dir = Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    cam = { ex: gx - 7, ez: gz - 5, lyaw: dir + Math.PI, lpitch: -0.1, fov: 72 };
  } else if (t < p(13)) cam = roomCam(STANZA.soggiorno, 1.1 + (t - p(12)) * 0.12);
  else cam = tutta(0.6 + (t - p(33)) * 0.1, 0.95);
  // decorações de parede aparecem nas palavras
  MURO.forEach(([o, ti]) => { const k = t >= p(12) - 0.05 && t < p(13) ? (t < ti ? 0 : ressalto(fase(t, ti, 0.3))) : 1; o.m.scale.setScalar(Math.max(0.001, k)); });
  it.vista = dentro ? 'dentro' : 'alto';
  Object.assign(it.des, cam); it.cur = { ...it.des };
  it.aperto = true; it._t = performance.now(); it.loop(it._t); cancelAnimationFrame(it._raf); it.aperto = false;
}
let STANZA = {};

// ---------- textos ----------
const COMM = ['💬 Napoli!', '💬 Roma', '💬 Milano 🔥', '💬 Palermo', '💬 Torino', '💬 Bari', '💬 Firenze', '💬 Genova', '💬 Bologna', '💬 Catania'].map((tx, i) => ({ tx, x: 60 + ((i * 337) % 640), y0: 1250 + ((i * 131) % 200), atraso: i * 0.22 }));
const CORI = Array.from({ length: 16 }, (_, i) => ({ dx: ((i * 173) % 760) - 380, atraso: (i * 0.05) % 0.6, sobe: 380 + ((i * 89) % 420), em: ['🎉', '✨', '💛', '🙏'][i % 4] }));
const NEVE = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % 1080, v: 180 + (i * 53) % 220, f: (i * 0.37) % 1, s: 0.6 + ((i * 13) % 10) / 10 }));
const GRAZIE = [['💛 Grazie', '@il_tuo_nome'], ['💛 Grazie', '@la_tua_amica'], ['💛 Grazie', '@chi_ci_crede']];

function finestra(el, t, ini, fim, sobe = 30) { if (t >= ini && t < fim && !R.copertina) return mostrar(el, t, ini, fim, sobe); el.style.opacity = '0'; return false; }
function figli(box, t, tempi, base = (ti) => `scale(${batida(t, ti + 0.15)})`) { [...box.children].forEach((c, i) => { const ti = tempi[i]; if (ti != null && t >= ti - 0.05) pulo(c, t, ti - 0.05, base(ti)); else c.style.opacity = '0'; }); }
function chips(sel, t, ini, fim, tempi, attivo = null) {
  const box = $(sel), vis = t >= ini && t < fim && !R.copertina;
  box.style.opacity = vis ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
  if (!vis) { [...box.children].forEach(c => { c.style.opacity = '0'; }); return; }
  figli(box, t, tempi);
  if (attivo != null) [...box.children].forEach((c, i) => c.classList.toggle('on', i === attivo(t)));
}

function quadro(t) {
  const tipo = tipoDi(t);
  omino.visible = false; Object.values(mezzi).forEach(m => { m.visible = false; }); baule.visible = false;
  const kn = notteIn(t) ? 1 : 0;
  if (tipo === 'map') { ceu(mappa, citta, kn); cameraMappa(t); }
  else if (tipo === 'rua') { ceu(mappa, citta, 0); cameraRua(t); }
  $('#vignetta').style.opacity = kn && tipo === 'map' && !R.copertina ? '1' : '0';
  // casa decorada (luci → corona → fuochi) e castelo
  const qual = t < E.luci - 0.03 ? 0 : t < E.corona - 0.03 ? 1 : t < E.fuochi - 0.03 ? 2 : 3;
  DEC.forEach((v, i) => { v.o.g.visible = i === qual; v.o.anima(t * 1000); });
  CAST.o.anima(t * 1000);
  // véu escuro nos cartões sobre o mapa
  const buio = [[p(22), p(25)], [p(26), p(29)], [p(30), p(33)], [p(36), p(39)], [p(41), p(44)]].some(([a, b]) => t >= a && t < b);
  $('#buio').style.opacity = buio && !R.copertina ? '1' : '0';
  velo(t, TAGLI, IMP, R.copertina);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // 1. contador de casas
  const ct = $('#contatore');
  if (finestra(ct, t, 0.05, p(2) - 0.05)) ct.querySelector('.n').textContent = num(32744 * Math.pow(fase(t, E.trentadue - 1.2, 1.4), 2.2));
  // 2. grazie: números e comentários subindo
  const stt = $('#stats'); if (finestra(stt, t, E.trecento - 0.15, p(6))) figli(stt, t, [E.trecento - 0.1, E.mille5 - 0.1]);
  $$('#commenti i').forEach((el, i) => {
    const c = COMM[i], dt = t - p(6) - c.atraso, vis = dt > 0 && t < p(7) && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 1.4, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${c.x}px, ${c.y0 - 700 * suave(fase(dt, 0, 1.8))}px) scale(${0.5 + 0.5 * ressalto(fase(dt, 0, 0.3))})`;
  });
  // 3. cômodos, paredes, decoração, veículos
  chips('#stanze', t, E.soggiorno - 0.1, p(10), [E.soggiorno, E.cucina, E.camera, E.bagno, E.studio], tt => [E.soggiorno, E.cucina, E.camera, E.bagno, E.studio].filter(x => tt >= x - 0.05).length - 1);
  chips('#muro', t, E.quadri - 0.1, p(13), [E.quadri, E.specchi, E.mensole]);
  chips('#deco', t, E.luci - 0.1, p(14), [E.luci, E.corona, E.fuochi]);
  chips('#mezzi', t, p(14) + 0.1, p(15), [p(14) + 0.15, E.bici, E.vespa, E.macchina], tt => (tt >= E.macchina - 0.05 ? 3 : tt >= E.vespa - 0.05 ? 2 : tt >= E.bici - 0.05 ? 1 : 0));
  // baú
  const bauIni = t >= p(39) ? p(39) : p(16), bauOpen = t >= p(39) ? E.gratis40 : E.gratis16;
  if (tipo === 'rua' && ((t >= p(16) && t < p(17)) || t >= p(39))) {
    baule.visible = true; baule.position.copy(t >= p(39) ? BAU2 : BAU1);
    const k = suave(fase(t, bauOpen - 0.15, 0.4)); baule.userData.coperchio.rotation.x = -1.9 * k; baule.userData.raggio.material.opacity = 0.25 + 0.15 * Math.sin(t * 6);
    const pi = $('#piu');
    if (t >= bauOpen && !R.copertina) {
      const q = projetar(baule.position.x, L.hc + H * 0.6, baule.position.z), dt = t - bauOpen;
      pi.style.opacity = String(1 - fase(dt, 1.4, 0.4)); pi.style.left = `${q.x}px`; pi.style.top = `${q.y - 300 * suave(fase(dt, 0, 0.9))}px`; pi.style.transform = `translate(-50%, -100%) scale(${0.4 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
    } else pi.style.opacity = '0';
    void bauIni;
  } else $('#piu').style.opacity = '0';
  // torre di Pisa: andares empilhando
  const tr = $('#torre');
  if (finestra(tr, t, p(17), p(18), 0)) {
    const n = Math.min(8, Math.floor(fase(t, E.piano17 - 0.3, E.piano17b - E.piano17 + 0.6) * 8.99));
    [...tr.querySelectorAll('i')].forEach((el, i) => { const vis = i < n; el.style.opacity = vis ? '1' : '0'; el.style.bottom = `${i * 92}px`; el.style.transform = `translateX(${i * 6}px)`; });
    tr.style.transform = `rotate(${4 * fase(t, E.piano17b, 0.6)}deg)`; tr.querySelector('.n').textContent = n ? `${n}°` : ''; tr.querySelector('.n').style.bottom = `${n * 92}px`;
  }
  // castelo: rótulo
  let tag = '';
  if (tipo === 'map' && t >= p(18) && t < p(19) && !R.copertina) { const q = projetar(CAST.p.x, CAST.topo + LOTE * 0.35, CAST.p.z); if (q.ok) tag = `<div class="tg" style="left:${clamp(q.x, 260, 820).toFixed(0)}px;top:${clamp(q.y, 380, 1150).toFixed(0)}px">🏰 1 PER REGIONE</div>`; }
  // estrada para a cidade vizinha: Bologna → Modena com trilha pontilhada e o carrinho
  if (tipo === 'map' && t >= p(15) && t < p(16) && !R.copertina) {
    const pr = l => projetar(l.x, mappa.altura(l.x, l.z) + 0.004, l.z), a = pr(LUOGHI.Bologna), b = pr(LUOGHI.Modena), k = suave(fase(t, p(15) + 0.25, p(16) - p(15) - 0.5));
    const pts = Array.from({ length: 16 }, (_, i) => i / 15).filter(f => f <= k + 0.001).map(f => `<i style="position:absolute;left:${(a.x + (b.x - a.x) * f - 9).toFixed(0)}px;top:${(a.y + (b.y - a.y) * f - 9).toFixed(0)}px;width:18px;height:18px;border-radius:50%;background:#FFC93C;border:4px solid #152033"></i>`).join('');
    tag = pts + `<div class="tg" style="left:${clamp(a.x, 170, 910).toFixed(0)}px;top:${(a.y - 20).toFixed(0)}px;background:#fff">📍 Bologna</div><div class="tg" style="left:${clamp(b.x, 170, 910).toFixed(0)}px;top:${(b.y - 20).toFixed(0)}px;background:#fff">📍 Modena</div>`
      + `<div style="position:absolute;left:${(a.x + (b.x - a.x) * k - 50).toFixed(0)}px;top:${(a.y + (b.y - a.y) * k - 70).toFixed(0)}px;font-size:100px">🚗</div>`;
  }
  if ($('#tags').innerHTML !== tag) $('#tags').innerHTML = tag;
  // área dos pais
  const gn = $('#genitori');
  if (finestra(gn, t, E.genitori - 0.15, p(25))) { [...gn.querySelectorAll('.r')].forEach((r, i) => { const ti = [E.figli, E.tempo, E.spendono][i] - 0.1; if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0'; r.querySelector('em').classList.toggle('on', t >= ti + 0.25); }); }
  // neve de Natal
  $$('#neve i').forEach((el, i) => { const f = NEVE[i], vis = t >= p(25) && t < p(26) && !R.copertina; el.style.opacity = vis ? '0.9' : '0'; if (vis) el.style.transform = `translate(${f.x + Math.sin(t * 2 + i) * 30}px, ${((f.f * 1920 + (t - p(25)) * f.v) % 1920)}px) scale(${f.s})`; });
  // custos
  const cs = $('#costi'); if (finestra(cs, t, E.costi - 0.15, p(29))) figli(cs, t, [E.server, E.sviluppo, E.ore]);
  const az = $('#azienda'); if (finestra(az, t, E.azienda - 0.1, p(29))) { const em = az.querySelector('em'), k = ressalto(fase(t, E.azienda + 0.35, 0.3)); em.style.opacity = t >= E.azienda + 0.35 ? '1' : '0'; em.style.transform = `scale(${1.8 - 0.8 * Math.min(1, k)}) rotate(-8deg)`; }
  // recarga
  const rc = $('#ricarica');
  if (finestra(rc, t, p(30) + 0.05, p(33))) { const p10 = rc.querySelectorAll('.p')[1]; p10.classList.toggle('su', t >= E.ricarica31); p10.style.transform = `scale(${batida(t, E.ricarica31)})`; }
  // bônus: 4,99 € = 500 → +500 → = 1.000 → = la tua casa
  const bn = $('#bonus'); if (finestra(bn, t, p(33) + 0.05, p(36))) figli(bn, t, [E.quattro - 0.2, E.doppio + 0.3, E.mille34, E.casa35]);
  // classifica + não compra pontos/votos
  const cl = $('#classifica'); finestra(cl, t, p(36) + 0.05, p(38));
  const no = $('#no'); if (finestra(no, t, E.punti - 0.1, p(38))) figli(no, t, [E.punti, E.voti]);
  // agradecimentos (cartões que passam)
  $$('#grazie i').forEach((el, i) => {
    const ti = p(41) + 0.1 + i * ((p(42) - p(41) - 0.4) / GRAZIE.length), dt = t - ti, vis = dt > 0 && t < p(42) && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 1.6, 0.3)) : '0';
    if (vis) el.style.transform = `translate(${220}px, ${460 + i * 240 - 40 * suave(fase(dt, 0, 1.9))}px) rotate(${[-3, 2, -2][i]}deg) scale(${0.5 + 0.5 * ressalto(fase(dt, 0, 0.3))})`;
  });
  $$('#coriandoli i').forEach((el, i) => {
    const m = CORI[i], dt = t - E.nome - m.atraso, vis = dt > 0 && dt < 1.4 && t < p(42) && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${500 + m.dx * suave(fase(dt, 0, 0.8))}px, ${1150 - m.sobe * Math.sin(Math.min(1, dt / 1.2) * Math.PI)}px)`;
  });
  // quadradinho do agradecimento
  const ck = $('#check'); if (finestra(ck, t, p(42) + 0.05, p(43))) { const em = ck.querySelector('em'), on = t >= E.spunta + 0.35; em.classList.toggle('on', on); em.style.transform = `scale(${batida(t, E.spunta + 0.35)})`; }
  // bio
  const bio = $('#bio'); if (finestra(bio, t, p(43) + 0.05, p(44))) { const lk = bio.querySelector('.lk'); lk.style.transform = `scale(${batida(t, E.link + 0.2)})`; lk.style.background = t >= E.link + 0.2 ? '#CFE2FF' : ''; }
  // contatos
  const cn = $('#contatti');
  if (finestra(cn, t, p(44) + 0.05, E.insieme - 0.1)) {
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(44) + 0.2 + i * 0.2, evI = [E.manda + 0.1, E.amico + 0.1][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.08;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.08)})`;
    });
  }
  const ae = $('#aereo'), ka = fase(t, E.amico + 0.35, 0.55);
  ae.style.opacity = ka > 0 && ka < 1 && !R.copertina ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t, toques);
  legenda(R, t);
  if (tipo === 'casa') vistaCasa(t);
  else mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.5, tono: 0.85 });
  for (let k = 0; k < 16; k++) add(E.trentadue - 1.2 + k * 0.09, 'tick', { vol: 0.22, tono: 1 + k * 0.03 });
  add(E.trentadue + 0.2, 'stamp', { vol: 0.6 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.35, dur: 0.3 }); add(tc, 'pop', { vol: 0.25, tono: 0.7 }); });
  IMP.forEach(ti => add(ti, 'ding', { vol: 0.55, tono: 1.25 }));
  stampi.forEach(([, ini]) => add(ini, 'stamp', { vol: 0.5 }));
  [E.trecento, E.mille5].forEach((ti, i) => add(ti - 0.1, 'pop', { vol: 0.5, tono: 1 + i * 0.12 }));
  COMM.forEach((c, i) => { if (i % 2 === 0) add(p(6) + c.atraso, 'notifica', { vol: 0.25 }); });
  [E.soggiorno, E.cucina, E.camera, E.bagno, E.studio].forEach((ti, i) => { add(ti - 0.05, 'pop', { vol: 0.45, tono: 0.95 + i * 0.07 }); add(ti - 0.08, 'whoosh', { vol: 0.25, dur: 0.25 }); });
  add(p(10), 'riser', { vol: 0.3, dur: p(11) - p(10) });
  for (let x = p(11) + 0.1; x < p(12) - 0.05; x += 0.42) add(x, 'tap', { vol: 0.18, tono: 0.75 });
  [E.quadri, E.specchi, E.mensole].forEach((ti, i) => add(ti, 'pop', { vol: 0.5, tono: 1 + i * 0.1 }));
  add(E.luci - 0.05, 'scintilla', { vol: 0.55 }); add(E.corona - 0.05, 'ding', { vol: 0.55, tono: 1.3 });
  for (let x = E.fuochi; x < p(14) - 0.2; x += 0.62) add(x, 'fuoco', { vol: x === E.fuochi ? 0.55 : 0.28 });
  for (let x = p(14) + 0.1; x < E.bici - 0.05; x += 0.27) add(x, 'tap', { vol: 0.16, tono: 0.78 });
  [E.bici, E.vespa, E.macchina].forEach((ti, i) => add(ti - 0.05, 'select', { vol: 0.45, tono: 1 + i * 0.1 }));
  add(E.vespa, 'vento', { vol: 0.2, dur: 1.2 }); add(p(15), 'whoosh', { vol: 0.45, dur: 0.9 });
  [E.gratis16, E.gratis40].forEach(ti => { add(ti - 0.15, 'select', { vol: 0.45 }); add(ti, 'coin', { vol: 0.75 }); add(ti + 0.1, 'scintilla', { vol: 0.45 }); });
  for (let k = 0; k < 8; k++) add(E.piano17 - 0.3 + k * (E.piano17b - E.piano17 + 0.6) / 8, 'pop', { vol: 0.4, tono: 0.9 + k * 0.06 });
  add(E.castello, 'stamp', { vol: 0.6 }); add(E.roblox, 'riser', { vol: 0.35, dur: 1.0 });
  [E.figli, E.tempo, E.spendono].forEach((ti, i) => add(ti + 0.15, 'tasto', { vol: 0.5, tono: 1 + i * 0.1 }));
  add(p(25), 'scintilla', { vol: 0.4 });
  [E.server, E.sviluppo, E.ore].forEach((ti, i) => add(ti - 0.05, 'pop', { vol: 0.5, tono: 0.9 + i * 0.1 }));
  add(E.azienda + 0.35, 'boom', { vol: 0.45 });
  add(E.ricarica31, 'tap', { vol: 0.7 }); add(E.ricarica31 + 0.05, 'select', { vol: 0.4 });
  [E.quattro - 0.2, E.doppio + 0.3, E.mille34, E.casa35].forEach((ti, i) => add(ti - 0.05, i === 2 ? 'coin' : 'pop', { vol: 0.55, tono: 1 + i * 0.08 }));
  [E.punti, E.voti].forEach(ti => add(ti - 0.05, 'boom', { vol: 0.4 }));
  GRAZIE.forEach((_, i) => add(p(41) + 0.1 + i * ((p(42) - p(41) - 0.4) / GRAZIE.length), 'ding', { vol: 0.45, tono: 1.1 + i * 0.1 }));
  CORI.forEach((m, i) => { if (i % 4 === 0) add(E.nome + m.atraso, 'pop', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  add(E.spunta + 0.35, 'tap', { vol: 0.75 }); add(E.spunta + 0.4, 'ding', { vol: 0.5, tono: 1.3 });
  add(E.link + 0.15, 'tap', { vol: 0.75 });
  [E.manda + 0.1, E.amico + 0.1].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.08, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.amico + 0.35, 'whoosh', { vol: 0.6, dur: 0.5 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

let BAU1, BAU2;
async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  const luogo = nome => D.luoghi.find(l => l.nome === nome);
  for (const n of ['Roma', 'Firenze', 'Bologna', 'Modena', 'Pisa', 'Napoli']) { LUOGHI[n] = luogo(n); if (!LUOGHI[n]) throw new Error(`sem ${n}`); }
  LUOGHI.paesino = D.luoghi.filter(l => l.casas.length >= 6 && l.casas.length <= 12 && l.regione?.nome?.startsWith('Toscana')).sort((a, b) => b.casas.length - a.casas.length)[0] ?? LUOGHI.Pisa;
  L = LUOGHI.Bologna; L.hc = citta.dadosCidade(L).hc;
  const c = mappa.camera; BASE = { fov: c.fov, near: c.near, far: c.far, fogN: mappa.scene.fog.near, fogF: mappa.scene.fog.far };
  // casas de exemplo (sem @): Roma decorada, Napoli com castelo
  const k = D.snap.cariche ?? {}, cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const media = nome => D.casas.filter(x => D.luoghi[x.luogo].nome === nome && !cargos.has(x.conta) && x.livello >= 2 && x.livello <= 4 && !x.carica).sort((a, b) => b.tot - a.tot)[0];
  const cr = media('Roma'), cn = media('Napoli');
  DEC = [[], ['neon'], ['neon', 'corona'], ['neon', 'corona', 'fuochi']].map(ex => decorare(D, citta, mappa, cr, ex));
  CAST = decorare(D, citta, mappa, cn, ['castello', 'tricolore']);
  citta.atualizar?.(true);
  // boneco, veículos, baú
  omino = costruisci(PG, H); omino.visible = false; mappa.scene.add(omino);
  for (const id of ['bici', 'vespa', 'auto']) { mezzi[id] = costruisciVeicolo(id, H); mezzi[id].visible = false; mappa.scene.add(mezzi[id]); }
  baule = forziere(); baule.rotation.y = -Math.PI / 2; baule.visible = false; mappa.scene.add(baule);
  const zR = L.z - 1.5 * QH, zT = L.z - 0.5 * QH, xT = L.x - 0.15 * QW;
  BAU1 = new THREE.Vector3(xT + LOTE * 0.3, L.hc + 0.0009, zT); BAU2 = BAU1.clone();
  const mz = t => (t >= E.macchina - 0.05 ? 'auto' : t >= E.vespa - 0.05 ? 'vespa' : t >= E.bici - 0.05 ? 'bici' : '');
  scene = [
    { t0: p(14), t1: p(15), A: { x: L.x - 0.95 * QW, z: zR }, B: { x: L.x + 0.75 * QW, z: zR }, mezzo: mz, yaw: Math.PI / 2 - 0.22, d: 1.8, alt: 1.15, giro: -0.04 },
    { t0: p(16), t1: p(17), A: { x: L.x - 0.65 * QW, z: zT }, B: { x: xT, z: zT }, yaw: -Math.PI / 2 + 0.7, d: 1.5, alt: 1.0, ferma: clamp((E.gratis16 - 0.3 - p(16)) / (p(17) - p(16)), 0.2, 0.95), olha: Math.PI / 2, giro: 0.15 },
    { t0: p(39), t1: p(41), A: { x: L.x - 0.65 * QW, z: zT }, B: { x: xT, z: zT }, yaw: -Math.PI / 2 + 0.9, d: 1.5, alt: 1.0, ferma: clamp((E.gratis40 - 0.3 - p(39)) / (p(41) - p(39)), 0.2, 0.95), olha: Math.PI / 2, giro: 0.12 },
  ];
  // casa por dentro: o mesmo módulo do site, sem DOM, no renderer do mapa
  const cfg = await (await fetch('data/crediti.json')).json();
  const it = IT = Object.create(Interni.prototype);
  Object.assign(it, { D, ui: { conto: { cfg } }, elenco: new Set(), W: 14, Dd: 10, edita: false, conta: 'demo', r: mappa.renderer, cam: new THREE.PerspectiveCamera(42, 1080 / 1920, 0.05, 200), ray: new THREE.Raycaster(), tasti: new Set(), vel: 0, sel: null, passo: null, vista: 'alto', pareti: 'auto' });
  it.dati = it.normalizza(null); it.des = null;
  it.montarCena();
  it.modificato = () => {};
  const { STANZE } = await import('../js/interni.js');
  STANZA = Object.fromEntries(STANZE.map(s => [s.id, s]));
  const por = { soggiorno: ['tappeto', 'tv', 'poltrona', 'tavolino', 'lampada', 'camino', 'libreria'], cucina: ['cucina', 'frigo', 'pianta'], camera: ['armadio', 'comodino', 'tappeto'], bagno: ['vasca'], studio: ['scrivania', 'libreria', 'chitarra', 'pianoforte'] };
  for (const [st, l] of Object.entries(por)) for (const t of l) { const q = it.postoLibero(t, st); if (q) it.ogg.push(it.nuovo(t, ...q)); }
  for (const [t, st] of [['quadro', 'camera'], ['specchio', 'bagno'], ['mensola', 'studio'], ['quadro', 'cucina']]) { const q = it.postoMuro(t, st); if (q) it.ogg.push(it.nuovo(t, ...q)); }
  // as 3 do soggiorno aparecem nas palavras (quadri, specchi, mensole)
  MURO = [['quadro', E.quadri], ['specchio', E.specchi], ['mensola', E.mensole]].map(([t, ti]) => { const q = it.postoMuro(t, 'soggiorno'); const o = it.nuovo(t, ...q); it.ogg.push(o); return [o, ti]; });
  mappa.renderer.setSize(1080, 1920, false);
  montarChaves();
  // classifica da semana (dados reais)
  const corsa = [...D.casas].sort((a, b) => b.sett - a.sett).slice(0, 3);
  $('#classifica .righe').innerHTML = corsa.map((x, i) => `<div class="riga"><i>${['🥇', '🥈', '🥉'][i]}</i><div><b>@${esc(x.conta)}</b><small>📍 ${esc(D.luoghi[x.luogo].nome)}</small></div><span>${num(x.sett)}</span></div>`).join('');
  $('#torre').innerHTML = Array.from({ length: 8 }, () => '<i></i>').join('') + '<span class="n"></span>';
  $('#commenti').innerHTML = COMM.map(c => `<i>${c.tx}</i>`).join('');
  $('#coriandoli').innerHTML = CORI.map(m => `<i>${m.em}</i>`).join('');
  $('#neve').innerHTML = NEVE.map(() => '<i>❄</i>').join('');
  $('#grazie').innerHTML = GRAZIE.map(([a, b]) => `<i><b>${a}</b><span>${b}</span></i>`).join('');
  TAGLI = [p(2), p(3), p(7), E.soggiorno, E.cucina, E.camera, E.bagno, E.studio, p(10), p(11), p(12), p(13), p(14), p(15), p(16), p(17), p(18), p(19), p(20), E.citta21, E.piazze, E.paesi, p(22), p(25), p(26), p(29), p(30), p(33), p(36), p(38), p(39), p(41), p(42), p(43), p(44)];
  IMP = [E.trentadue + 0.2, E.voi29, E.mille34, E.insieme];
  stampi = criaCarimbi([
    ['💛 <span class="g">GRAZIE</span>', 1040, 150, E.grazie - 0.05, E.trecento - 0.2, -3],
    ['🔄 TUTTO <span class="g">NUOVO</span>', 300, 120, E.cambiato - 0.05, p(8), 3],
    ['🏠 5 <span class="g">STANZE</span>', 300, 140, E.cinque8 - 0.05, p(9), -3],
    ['🔄 <span class="g">360°</span>', 300, 170, E.gradi - 0.4, p(11), 3],
    ['🚶 ENTRI E <span class="g">CAMMINI</span>', 280, 110, E.entri - 0.05, p(12), -3],
    ['🗺️ VERSO <span class="g">LA CITTÀ VICINA</span>', 300, 96, E.strada - 0.05, p(16), 3],
    ['🧭 CACCIA AL <span class="g">TESORO</span>', 280, 112, E.caccia - 0.05, p(17), -3],
    ['🏛️ TORRE <span class="g">DI PISA</span>', 1135, 104, E.torre - 0.05, p(18), 3],
    ['🏰 CHI ARRIVA <span class="g">PRIMA</span>', 1040, 106, E.prima18 - 0.05, p(19), -3],
    ['🚀 IL NOSTRO <span class="g">SOGNO</span>', 300, 120, E.sogno - 0.05, E.roblox - 0.05, 3],
    ['🛡️ SICURO PER I <span class="g">PIÙ PICCOLI</span>', 300, 100, E.sicuro - 0.05, E.genitori - 0.15, -3],
    ['⭐ IL <span class="g">ROBLOX</span><br>ITALIANO', 520, 130, E.roblox - 0.05, E.citta21, -3],
    ['🎄 NOVITÀ FINO <span class="g">A NATALE</span>', 300, 100, E.natale - 0.05, p(26), 3],
    ['🤝 CON <span class="g">SINCERITÀ</span>', 300, 120, E.sincerita - 0.4, E.costi - 0.15, -3],
    ['💛 ABBIAMO <span class="g">VOI</span>', 600, 150, E.voi29 - 0.05, p(30), 3],
    ['🙌 CI DAI <span class="g">UNA MANO?</span>', 1080, 100, E.mano - 0.3, p(30) + 0.2, -3],
    ['⚖️ GIUSTI <span class="g">PER TUTTI</span>', 1080, 104, E.giusti - 0.05, p(38), 3],
    ['👪 MINORENNE?<br>CHIEDI A UN <span class="g">GENITORE</span>', 520, 96, E.minorenne - 0.05, p(39), -3],
    ['🎁 IL GIOCO RESTA <span class="g">GRATIS</span>', 280, 100, E.spendere - 0.05, p(41), 3],
    ['🙏 GRAZIE <span class="g">UNO PER UNO</span>', 260, 100, E.nome - 0.05, p(42), -3],
    ['🏠 INSIEME,<br><span class="g">CASA PER CASA</span>', 560, 130, E.insieme - 0.05, R.durata, 3],
  ]);
  toques = [[E.ricarica31, () => centro($$('#ricarica .p')[1])], [E.spunta + 0.35, () => centro($('#check em'))], [E.link + 0.15, () => centro($('#bio .lk'))], [E.manda + 0.1, () => centro($('#contatti .r em'))], [E.amico + 0.1, () => centro($$('#contatti .r em')[1])]];
  copertina(R, ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#coriandoli', '#contatore', '#stats', '#commenti', '.chips', '#torre', '#genitori', '#costi', '#azienda', '#ricarica', '#bonus', '#classifica', '#no', '#grazie', '#check', '#bio', '#neve', '#tags']);
  console.log(`dati ${D.snap.dati_fino} · Roma lote ${cr.lote} · Napoli lote ${cn.lote} · paesino ${LUOGHI.paesino.nome} · corsa ${corsa.map(x => x.conta).join('/')}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
