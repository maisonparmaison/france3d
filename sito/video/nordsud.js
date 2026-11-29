// Reel 46 "nordsud" (12/11): gancho p/ quem não joga — Itália pintada em tricolor por área (Nord verde · Centro branco · Sud e Isole vermelho);
// ogni casa è una persona vera (31.072); classifica settimana Nord 33.838 · Sud 29.877 · Centro 12.015; "Centro, dove siete?" 💤;
// scrivi NORD/CENTRO/SUD, ogni commento porta punti; final: manda il video a un amico dell'altra squadra (share sheet).
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta } from '../js/citta.js';
import { ALTURA_NIVEL } from '../js/modelli.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const conta = (t, ini, dur, v, de = 0) => de + (v - de) * (1 - Math.pow(1 - fase(t, ini, dur), 3));
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);
const digita = (t, ini, dur, txt) => [...txt].slice(0, Math.floor(clamp((t - ini) / dur) * [...txt].length)).join('');

let D, mappa, citta, R, E, chaves, stampi = [], PUNTI = [], CEN = {}, NAP, ROMA, DEMO;
const AREA = r => (+r <= 8 ? 'n' : +r <= 12 ? 'c' : 's');
const COR = { n: '#009246', c: '#FFFFFF', s: '#CE2B37' };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: chi costruisce · ogni casa (Napoli) · 31.000 · Nord · Sud · Centro · dove siete · scrivi · ogni commento · manda
const TAGLI = () => [E.p1, E.p2, E.p3, E.p4, E.p6, E.p7, E.p9, E.p10, E.p11, E.p12].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const C = (c, dist, az, giu = 0.14) => ({ x: c.x, z: c.z, dist: dP * dist, az, giu });
  const Q = (o, az, perto = 1, giu = 0.2) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(0.98, -0.08, 0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.9, 0.06, 0.1)),
    ...cena(T[0], T[1], paese(0.88, 0.12, 0.1), paese(0.82, -0.06, 0.1)),
    ...cena(T[1], T[2], Q(DEMO, -0.45, 7, 0.15), Q(DEMO, 0.3, 3.6, 0.15)),
    ...cena(T[2], T[3], Q(DEMO, 0.3, 9, 0.15), paese(0.95, 0.0, 0.12)),
    ...cena(T[3], T[4], C(CEN.n, 0.5, -0.2, -0.02), C(CEN.n, 0.42, 0.12, -0.02)),
    ...cena(T[4], T[5], C(CEN.s, 0.62, 0.15, -0.02), C(CEN.s, 0.52, -0.08, -0.02)),
    ...cena(T[5], T[6], C(CEN.c, 0.42, -0.12, -0.02), C(CEN.c, 0.34, 0.12, -0.02)),
    ...cena(T[6], T[7], C(ROMA, 0.12, 0.25, 0.02), C(ROMA, 0.075, -0.1, 0.0)),
    ...cena(T[7], T[8], paese(0.95, -0.12, 0.15), paese(0.86, 0.1, 0.15)),
    ...cena(T[8], T[9], paese(0.9, 0.15, 0.15), paese(0.82, 0.0, 0.15)),
    [T[9], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.sud0, E.persona, E.n31 + 0.6, E.vince, E.n33 + 0.6, E.n29 + 0.6, E.n12 + 0.4, E.dove, E.nord10, E.centro10, E.sud10, E.squadra11, E.altra];
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (p, q) => p + (q - p) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const tremor = IMPACTOS().reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}
function legenda(t) {
  const f = R.frasi.find(x => t >= x.ini && t < x.fim);
  const html = f && !R.copertina ? f.linee.map(l => l.filter(w => t >= w[1] && w[0]).map(w => w[2] ? `<span class="g">${esc(w[0])}</span>` : esc(w[0])).join(' ')).filter(Boolean).join('<br>') : '';
  const el = $('#sott'); if (el.innerHTML !== html) el.innerHTML = html;
}
function mostrar(el, t, ini, fim, sobe = 30) {
  const ent = ressalto(fase(t, ini, 0.32)), sai = fase(t, fim - 0.2, 0.2), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - sai) : '0';
  if (vis) el.style.transform = `translateY(${(1 - Math.min(1, ent)) * sobe - sai * 40}px) scale(${0.85 + 0.15 * ent})`;
}
function pulo(el, t, ini, base = '') {
  const k = ressalto(fase(t, ini, 0.3));
  el.style.opacity = t >= ini ? '1' : '0';
  el.style.transform = `${base} translateY(${(1 - Math.min(1, k)) * 40}px) scale(${0.4 + 0.6 * k})`;
}
function carimbo(el, t, ini, fim, rot = -4) {
  const k = ressalto(fase(t, ini, 0.3)), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
  if (vis) el.style.transform = `scale(${t < ini + 0.1 ? 1.6 - 0.6 * k : 1 + 0.035 * Math.sin((t - ini) * 10)}) rotate(${rot}deg)`;
}
function tocco(t, ini, alvo) {
  const tc = $('#tocco'), k = fase(t, ini, 0.45);
  if (k <= 0 || k >= 1) { tc.style.opacity = '0'; return; }
  tc.style.left = `${alvo.x}px`; tc.style.top = `${alvo.y}px`;
  tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
}
const ZZZ = Array.from({ length: 6 }, (_, i) => ({ x: 380 + ((i * 137) % 320), atraso: i * 0.25 }));
const CUORI = Array.from({ length: 14 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

// foco por cena: qual área fica acesa
function foco(t) {
  const T = TAGLI();
  if (t < T[1]) return { alfa: 1, area: null };
  if (t < T[3]) return { alfa: 0, area: null };
  if (t < T[4]) return { alfa: 1, area: 'n' };
  if (t < T[5]) return { alfa: 1, area: 's' };
  if (t < T[7]) return { alfa: 1, area: 'c' };
  return { alfa: 0.9, area: null };
}
function disegnaPunti(t) {
  const T = TAGLI(), cv = $('#punti'), g = cv.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  const f = foco(t);
  let a = f.alfa;
  if (t >= T[1] - 0.25 && t < T[1]) a = 1 - fase(t, T[1] - 0.25, 0.25);
  if (t >= T[3] && t < T[3] + 0.3) a = fase(t, T[3], 0.3);
  if (a <= 0) return;
  const ev = { n: [E.nord0, E.nord4, E.nord10], s: [E.sud0, E.sud6, E.sud10], c: [E.centro7, E.dove, E.centro10] };
  for (const ar of ['n', 'c', 's']) {
    const on = !f.area || f.area === ar;
    const pulsa = ev[ar].reduce((m, ti) => m * batida(t, ti), 1);
    g.globalAlpha = a * (on ? 0.95 : 0.15);
    g.fillStyle = COR[ar];
    g.strokeStyle = 'rgba(21,32,51,.55)'; g.lineWidth = 1.2;
    const r = (on && f.area ? 5.2 : 4.2) * pulsa;
    for (const c of PUNTI[ar]) {
      const p = projetar(c.x, c.y, c.z);
      if (!p.ok || p.x < -10 || p.x > 1090 || p.y < -10 || p.y > 1930) continue;
      g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill(); if (ar === 'c') g.stroke();
    }
  }
  g.globalAlpha = 1;
}

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  disegnaPunti(t);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // título
  const tit = $('#titolo');
  const cenas = [[0, T[0], ['<span class="v">NORD</span> 🆚 <span class="r">SUD</span>', '']], [T[0], T[1], ['CHI COSTRUISCE', "DI PIÙ L'ITALIA?"]]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) {
    if (t < 0.05) { tit.style.opacity = '1'; tit.style.transform = 'none'; } else mostrar(tit, t, cn[0], cn[1], 20);
    tit.querySelector('.t1').innerHTML = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1];
    tit.querySelector('.t1').style.fontSize = cn[0] === 0 ? '150px' : '104px';
    tit.querySelector('.t1').style.transform = `scale(${batida(t, E.sud0)})`;
    tit.querySelector('.t2').style.transform = `scale(${batida(t, E.italia)})`;
  } else tit.style.opacity = '0';
  // 31.000 case
  const cc = $('#ccase');
  mostrar(cc, t, E.n31 - 0.3, T[3], 30);
  cc.querySelector('span').innerHTML = `🏠 ${num(conta(t, E.n31 - 0.3, 0.9, R.case))}<small>CASE · PERSONE VERE</small>`;
  cc.querySelector('span').style.transform = `scale(${batida(t, E.n31 + 0.6)})`;
  // placar
  const pl = $('#placar');
  mostrar(pl, t, E.nord4 - 0.25, T[7], 30);
  const righe = [['n', E.nord4 - 0.2, E.n33 - 0.1, R.nord], ['s', E.sud6 - 0.2, E.n29 - 0.3, R.sud], ['c', E.centro7 - 0.2, E.n12 - 0.2, R.centro]];
  righe.forEach(([k, ini, cnt, v]) => {
    const rg = pl.querySelector(`.${k}`);
    if (t >= ini) pulo(rg, t, ini, `scale(${batida(t, cnt + 0.8)})`); else rg.style.opacity = '0';
    const val = t >= cnt ? conta(t, cnt, 0.9, v) : 0;
    rg.querySelector('.pts').textContent = num(val);
    rg.querySelector('.bar').style.width = `${Math.max(28, 100 * val / R.nord)}%`;
    rg.style.filter = foco(t).area && foco(t).area !== k && t < T[7] ? 'saturate(.5) opacity(.75)' : 'none';
  });
  const cr = pl.querySelector('.crown');
  if (t >= E.vince - 0.1) pulo(cr, t, E.vince - 0.1, `rotate(-18deg) scale(${batida(t, E.vince + 0.2)})`); else cr.style.opacity = '0';
  // zzz (Centro dorme)
  [...$('#zzz').children].forEach((el, i) => {
    const z = ZZZ[i], dt = (t - E.centro7 - z.atraso), vis = t >= E.centro7 && t < T[7] && dt > 0;
    const c = dt % 1.5;
    el.style.opacity = vis ? String(1 - c / 1.5) : '0';
    if (vis) el.style.transform = `translate(${z.x + 40 * Math.sin(c * 3)}px, ${1180 - c * 260}px) scale(${0.6 + c * 0.4})`;
  });
  // squadre
  const sq = [...$('#squadre').children], evs = [E.nord10, E.centro10, E.sud10];
  sq.forEach((el, i) => { if (t >= evs[i] - 0.12 && t < T[8]) { pulo(el, t, evs[i] - 0.12, `scale(${batida(t, evs[i] + 0.15)})`); el.style.opacity = String(1 - fase(t, T[8] - 0.2, 0.2)); } else el.style.opacity = '0'; });
  // comentários com +5
  const cms = [['#comm1', 'NORD 💪💪', 0], ['#comm2', 'SUD 🔥🔥🔥', 0.45], ['#comm3', 'CENTRO, ci siamo!', 0.9]];
  cms.forEach(([id, txt, d]) => {
    const el = $(id), ini = T[8] + 0.05 + d;
    mostrar(el, t, ini, T[9], 30);
    el.querySelector('.txt').textContent = digita(t, ini + 0.1, 0.5, txt);
    el.querySelector('.cur').style.opacity = t < ini + 0.6 && Math.sin(t * 12) > 0 ? '1' : '0';
    const pu = el.querySelector('.piu'), tp = E.punti11 - 0.1 + d * 0.4;
    if (t >= tp) pulo(pu, t, tp, `rotate(6deg) scale(${batida(t, tp + 0.2)})`); else pu.style.opacity = '0';
  });
  // share
  const sh = $('#share');
  mostrar(sh, t, T[9], R.durata - 0.3, 30);
  const bt = sh.querySelector('.bt'), inv = t >= E.altra + 0.15;
  bt.textContent = inv ? 'INVIATO ✅' : 'INVIA ✈️';
  bt.style.background = inv ? '#2E9B55' : '#3FA9F5';
  bt.style.transform = `scale(${batida(t, E.altra + 0.15)})`;
  sh.querySelector('.chi b').style.transform = `scale(${batida(t, E.amico12)})`;
  const rb = bt.getBoundingClientRect();
  if (t >= T[9]) tocco(t, E.altra, { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 }); else $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.altra + 0.15, 0.9);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.altra - 0.15 - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${700 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'boom', { vol: 0.6 }); add(0.02, 'stamp', { vol: 0.7 }); add(E.sud0 - 0.02, 'stamp', { vol: 0.8 }); add(E.sud0, 'boom', { vol: 0.5 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.italia, 'ding', { vol: 0.5, tono: 1.1 });
  add(E.casa2, 'pop', { vol: 0.5, tono: 1.1 }); add(E.persona - 0.04, 'stamp', { vol: 0.75 }); add(E.persona, 'scintilla', { vol: 0.45 });
  for (let t = E.n31 - 0.3, j = 0; t < E.n31 + 0.6; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n31 + 0.6, 'coin', { vol: 0.6 });
  add(E.nord4 - 0.2, 'pop', { vol: 0.55 }); add(E.vince - 0.1, 'ding', { vol: 0.6, tono: 1.25 }); add(E.vince, 'scintilla', { vol: 0.5 });
  [[E.n33 - 0.1], [E.n29 - 0.3], [E.n12 - 0.2]].forEach(([ti], k) => { for (let t = ti, j = 0; t < ti + 0.8; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 }); add(ti + 0.8, k === 2 ? 'pop' : 'coin', { vol: 0.6, tono: k === 2 ? 0.6 : 1 }); });
  add(E.sud6 - 0.2, 'pop', { vol: 0.55, tono: 1.1 }); add(E.centro7 - 0.2, 'pop', { vol: 0.5, tono: 0.8 });
  add(E.dove - 0.04, 'stamp', { vol: 0.8 }); add(E.dove + 0.1, 'vento', { dur: 1.2, vol: 0.35 });
  [E.nord10, E.centro10, E.sud10].forEach((ti, i) => { add(ti - 0.12, 'pop', { vol: 0.65, tono: 1 + i * 0.12 }); add(ti, 'boom', { vol: 0.25 }); });
  [0, 0.45, 0.9].forEach((d, i) => { add(T[8] + 0.05 + d, 'notifica', { vol: 0.4, tono: 1 + i * 0.1 }); for (let k = 0; k < 6; k++) add(T[8] + 0.15 + d + k * 0.08, 'tasto', { vol: 0.3, tono: 1 + (k % 3) * 0.08 }); add(E.punti11 - 0.1 + d * 0.4, 'coin', { vol: 0.55, tono: 1 + i * 0.1 }); });
  add(E.squadra11 - 0.04, 'stamp', { vol: 0.7 });
  add(T[9], 'select', { vol: 0.5 }); add(E.amico12, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.altra, 'tap', { vol: 0.8 }); add(E.altra + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 }); add(E.altra + 0.2, 'ding', { vol: 0.6, tono: 1.3 }); add(E.altra + 0.25, 'scintilla', { vol: 0.5 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const luogo = nome => { const l = D.luoghi.find(x => x.nome === nome); if (!l) throw new Error(`${nome} não está no mapa`); return l; };
  NAP = luogo('Napoli'); ROMA = luogo('Roma');
  { const casa = D.porConta.get(NAP.fondatore), p = citta.posCasa(casa); DEMO = { casa, p, h: ALTURA_NIVEL[casa.livello] }; }
  PUNTI = { n: [], c: [], s: [] };
  for (const c of D.comuni) PUNTI[AREA(c.reg)].push({ x: c.x, z: c.z, y: mappa.altura(c.x, c.z) + 0.02 });
  for (const k of ['n', 'c', 's']) { const l = PUNTI[k]; CEN[k] = { x: l.reduce((a, c) => a + c.x, 0) / l.length, z: l.reduce((a, c) => a + c.z, 0) / l.length }; }
  $('#zzz').innerHTML = ZZZ.map(() => '<i>💤</i>').join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['💚', '🤍', '❤️'][i % 3]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['🏠 = 👤 UNA <span class="g">PERSONA</span>', 330, 100, E.persona - 0.05, T[2], -3],
    ['😴 CENTRO,<br>DOVE <span class="g">SIETE?</span>', 700, 130, E.dove - 0.05, T[7], 3],
    ['💪 PUNTI ALLA TUA <span class="g">SQUADRA</span>', 990, 80, E.squadra11 - 0.05, T[9], -3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  montarChaves();
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const d = document.createElement('div');
      d.className = 'forte';
      d.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      d.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(d);
    }
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#titolo', '#ccase', '#placar', '#zzz', '#squadre', '#comm1', '#comm2', '#comm3', '#share', '#aereo']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · punti n ${PUNTI.n.length} c ${PUNTI.c.length} s ${PUNTI.s.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
