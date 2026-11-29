// Reel 50 "sudbatte" (14/11): A — ieri il Sud ha battuto il Nord (6.369 × 5.494); ogni casa è una persona vera; la Campania dal 5° al 2° posto
// in un giorno, davanti solo la Lombardia; scrivi la tua regione; manda il video a un amico del Nord.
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

let D, mappa, citta, R, E, chaves, stampi = [], PUNTI = {}, CAMP = [], CEN = {}, NAP, DEMO;
const AREA = r => (+r <= 8 ? 'n' : +r <= 12 ? 'c' : 's');
const COR = { n: '#009246', c: '#FFFFFF', s: '#CE2B37' };
const NOMI = { '01': 'Piemonte', '03': 'Lombardia', '05': 'Veneto', '12': 'Lazio', '15': 'Campania', '16': 'Puglia', '18': 'Calabria' };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: ogni casa (Napoli) · punti di ieri · Campania · classifica 5→2 · Lombardia × Campania · scrivi regione · manda
const TAGLI = () => [E.p1, E.p2, E.p4, E.p5, E.p6, E.p7, E.p9].map(x => x - 0.1);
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
    ...cena(T[0], T[1], Q(DEMO, -0.45, 7, 0.15), Q(DEMO, 0.3, 3.6, 0.15)),
    ...cena(T[1], T[2], paese(0.98, 0.12, 0.1), paese(0.9, -0.05, 0.1)),
    ...cena(T[2], T[3], C(CEN.camp, 0.3, -0.2, 0.0), C(CEN.camp, 0.2, 0.15, 0.0)),
    ...cena(T[3], T[4], paese(0.95, -0.1, 0.12), paese(0.88, 0.08, 0.12)),
    ...cena(T[4], T[5], paese(0.92, 0.12, 0.12), paese(0.86, -0.05, 0.12)),
    ...cena(T[5], T[6], paese(0.9, -0.15, 0.15), paese(0.84, 0.05, 0.15)),
    [T[6], paese(0.85, 0.15, 0.15)], [R.durata - 0.01, paese(0.8, 0.0, 0.15)],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.battuto, E.nord0, E.persona, E.n6369 + 0.7, E.nord3, E.campania, E.secondo, E.giorno5, E.lombardia, E.vince, E.amico];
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
const CUORI = Array.from({ length: 14 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function foco(t) {
  const T = TAGLI();
  if (t < T[0]) return { alfa: 1, area: 's' };
  if (t < T[1]) return { alfa: 0 };
  if (t < T[2]) return { alfa: 1, area: null };
  if (t < T[3]) return { alfa: 1, area: 'camp' };
  if (t < T[5]) return { alfa: 0 };
  return { alfa: 0.9, area: null };
}
function disegnaPunti(t) {
  const T = TAGLI(), cv = $('#punti'), g = cv.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  const f = foco(t);
  let a = f.alfa;
  if (t >= T[0] - 0.25 && t < T[0]) a = 1 - fase(t, T[0] - 0.25, 0.25);
  if (t >= T[1] && t < T[1] + 0.3) a = fase(t, T[1], 0.3);
  if (t >= T[3] - 0.2 && t < T[3]) a = 1 - fase(t, T[3] - 0.2, 0.2);
  // canvas 2D só apagado não é reapresentado no Chrome headless: esconde o elemento
  cv.style.visibility = a > 0.01 ? 'visible' : 'hidden';
  if (a <= 0.01) return;
  const disegna = (lista, cor, on, r, bordo) => {
    g.globalAlpha = a * (on ? 0.95 : 0.15); g.fillStyle = cor; g.strokeStyle = 'rgba(21,32,51,.55)'; g.lineWidth = 1.2;
    for (const c of lista) { const p = projetar(c.x, c.y, c.z); if (!p.ok || p.x < -10 || p.x > 1090 || p.y < -10 || p.y > 1930) continue; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill(); if (bordo) g.stroke(); }
  };
  const ps = [E.sud0, E.battuto, E.sud2, E.n6369 + 0.7].reduce((m, ti) => m * batida(t, ti), 1);
  if (f.area === 'camp') {
    for (const ar of ['n', 'c', 's']) disegna(PUNTI[ar], COR[ar], false, 4, ar === 'c');
    disegna(CAMP, '#CE2B37', true, 6 * batida(t, E.campania), false);
  } else for (const ar of ['n', 'c', 's']) disegna(PUNTI[ar], COR[ar], !f.area || f.area === ar, (f.area === ar ? 5.4 * ps : 4.2), ar === 'c');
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
  // título (1º quadro)
  const tit = $('#titolo');
  if (t < T[0]) {
    tit.style.opacity = String(1 - fase(t, T[0] - 0.2, 0.2)); tit.style.transform = 'none';
    tit.querySelector('.t1').innerHTML = 'IL <span class="r">SUD</span> BATTE';
    tit.querySelector('.t1').style.fontSize = '130px';
    tit.querySelector('.t2').innerHTML = 'IL <span class="v">NORD</span> ⚔️';
    tit.querySelector('.t1').style.transform = `scale(${batida(t, E.battuto)})`;
    tit.querySelector('.t2').style.transform = `scale(${batida(t, E.nord0)})`;
  } else tit.style.opacity = '0';
  // punti di ieri
  const pl = $('#placar');
  mostrar(pl, t, T[1], T[2], 30);
  [['s', T[1] + 0.05, E.n6369 - 0.1, R.sud], ['n', E.contro ?? E.n5494 - 0.6, E.n5494 - 0.1, R.nord]].forEach(([k, ini, cnt, v]) => {
    const rg = pl.querySelector(`.${k}`);
    if (t >= ini) pulo(rg, t, ini, `scale(${batida(t, cnt + 0.8)})`); else rg.style.opacity = '0';
    const val = t >= cnt ? conta(t, cnt, 0.8, v) : 0;
    rg.querySelector('.pts').textContent = '+' + num(val);
    rg.querySelector('.bar').style.width = `${Math.max(28, 100 * val / R.sud)}%`;
  });
  pl.querySelector('.c').style.display = 'none';
  const cr = pl.querySelector('.crown');
  if (t >= E.nord3) pulo(cr, t, E.nord3, `rotate(-18deg) scale(${batida(t, E.nord3 + 0.2)})`); else cr.style.opacity = '0';
  // classifica
  const cl = $('#classifica');
  mostrar(cl, t, T[3], T[4], 30);
  const k = suave(fase(t, E.secondo - 0.3, 0.7));
  [...cl.querySelectorAll('.rg')].forEach(el => {
    const cod = el.dataset.cod, i0 = R.prima.indexOf(cod), i1 = R.dopo.indexOf(cod);
    const a0 = i0 < 0 ? 6 : i0, a1 = i1 < 0 ? 6 : i1, pos = a0 + (a1 - a0) * k;
    el.style.top = `${90 + pos * 124}px`;
    el.style.opacity = pos > 5.5 ? String(clamp(6 - pos, 0, 1) * 2) : '1';
    el.querySelector('b').textContent = `${Math.round(pos) + 1}°`;
    if (cod === '15') { el.querySelector('.su').style.opacity = t >= E.secondo + 0.3 ? '1' : '0'; el.style.transform = `scale(${1.04 * batida(t, E.giorno5)})`; }
  });
  // Lombardia × Campania
  const du = $('#duo');
  mostrar(du, t, T[4], T[5], 30);
  du.querySelector('.l').style.transform = `scale(${batida(t, E.lombardia)})`;
  // commenti
  [['#comm1', '@ciro.na', 'CAMPANIA 🔥🔥', 0], ['#comm2', '@giulia.mi', 'LOMBARDIA 💪', 0.45], ['#comm3', '@salvo.pa', 'SICILIA, ci siamo!', 0.9]].forEach(([id, us, txt, d]) => {
    const el = $(id), ini = T[5] + 0.05 + d;
    el.querySelector('small').textContent = us;
    mostrar(el, t, ini, T[6], 30);
    el.querySelector('.txt').textContent = digita(t, ini + 0.1, 0.5, txt);
    el.querySelector('.cur').style.opacity = t < ini + 0.6 && Math.sin(t * 12) > 0 ? '1' : '0';
    const pu = el.querySelector('.piu'), tp = E.commenti - 0.1 + d * 0.4;
    if (t >= tp) pulo(pu, t, tp, `rotate(6deg) scale(${batida(t, tp + 0.2)})`); else pu.style.opacity = '0';
  });
  // share
  const sh = $('#share');
  mostrar(sh, t, T[6], R.durata - 0.3, 30);
  const bt = sh.querySelector('.bt'), inv = t >= E.nord9 + 0.1;
  bt.textContent = inv ? 'INVIATO ✅' : 'INVIA ✈️';
  bt.style.background = inv ? '#2E9B55' : '#3FA9F5';
  bt.style.transform = `scale(${batida(t, E.nord9 + 0.1)})`;
  sh.querySelector('.chi b').style.transform = `scale(${batida(t, E.amico)})`;
  const rb = bt.getBoundingClientRect();
  if (t >= T[6]) tocco(t, E.nord9 - 0.05, { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 }); else $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.nord9 + 0.1, 0.8);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.nord9 - 0.1 - c.atraso, vis = dt > 0 && dt < 1.5;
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
  add(0, 'boom', { vol: 0.6 }); add(0.02, 'stamp', { vol: 0.7 }); add(E.battuto - 0.02, 'stamp', { vol: 0.8 }); add(E.nord0, 'boom', { vol: 0.5 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.persona - 0.04, 'stamp', { vol: 0.75 }); add(E.persona, 'scintilla', { vol: 0.45 });
  add(T[1] + 0.05, 'pop', { vol: 0.55, tono: 1.1 });
  for (let t = E.n6369 - 0.1, j = 0; t < E.n6369 + 0.7; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n6369 + 0.7, 'coin', { vol: 0.6 });
  add(E.n5494 - 0.6, 'pop', { vol: 0.5, tono: 0.9 });
  for (let t = E.n5494 - 0.1, j = 0; t < E.n5494 + 0.7; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.85 + (j % 10) * 0.05 });
  add(E.nord3, 'ding', { vol: 0.6, tono: 1.25 }); add(E.nord3 + 0.05, 'scintilla', { vol: 0.5 });
  add(E.campania - 0.04, 'stamp', { vol: 0.75 }); add(E.campania, 'scintilla', { vol: 0.45 });
  add(E.secondo - 0.3, 'riser', { dur: 0.7, vol: 0.4 }); add(E.secondo + 0.4, 'ding', { vol: 0.6, tono: 1.3 }); add(E.giorno5, 'boom', { vol: 0.45 });
  add(T[4] + 0.05, 'pop', { vol: 0.55 }); add(E.lombardia, 'ding', { vol: 0.5, tono: 1.1 });
  [0, 0.45, 0.9].forEach((d, i) => { add(T[5] + 0.05 + d, 'notifica', { vol: 0.4, tono: 1 + i * 0.1 }); for (let k = 0; k < 6; k++) add(T[5] + 0.15 + d + k * 0.08, 'tasto', { vol: 0.3, tono: 1 + (k % 3) * 0.08 }); add(E.commenti - 0.1 + d * 0.4, 'coin', { vol: 0.55, tono: 1 + i * 0.1 }); });
  add(E.vince - 0.04, 'stamp', { vol: 0.7 });
  add(T[6], 'select', { vol: 0.5 }); add(E.amico, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.nord9 - 0.05, 'tap', { vol: 0.8 }); add(E.nord9 + 0.1, 'whoosh', { vol: 0.6, dur: 0.6 }); add(E.nord9 + 0.15, 'ding', { vol: 0.6, tono: 1.3 }); add(E.nord9 + 0.2, 'scintilla', { vol: 0.5 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  NAP = D.luoghi.find(x => x.nome === R.demo_citta);
  { const casa = D.porConta.get(NAP.fondatore), p = citta.posCasa(casa); DEMO = { casa, p, h: ALTURA_NIVEL[casa.livello] }; }
  PUNTI = { n: [], c: [], s: [] }; CAMP = [];
  for (const c of D.comuni) { const o = { x: c.x, z: c.z, y: mappa.altura(c.x, c.z) + 0.02 }; PUNTI[AREA(c.reg)].push(o); if (+c.reg === 15) CAMP.push(o); }
  CEN.camp = { x: CAMP.reduce((a, c) => a + c.x, 0) / CAMP.length, z: CAMP.reduce((a, c) => a + c.z, 0) / CAMP.length };
  const cods = [...new Set([...R.prima, ...R.dopo])];
  $('#classifica').insertAdjacentHTML('beforeend', cods.map(c => `<div class="rg${c === '15' ? ' camp' : ''}" data-cod="${c}"><b></b>${NOMI[c]}<span class="su">⬆️ +3</span></div>`).join(''));
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💚', '🤍'][i % 3]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['🏠 = 👤 UNA <span class="g">PERSONA</span>', 330, 100, E.persona - 0.05, T[1], -3],
    ['🔥 <span class="g">CAMPANIA</span>', 330, 140, E.campania - 0.05, T[3], -3],
    ['🗳️ OGGI CHI <span class="g">VINCE?</span>', 990, 90, E.vince - 0.05, T[6], 3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#titolo', '#ccase', '#placar', '#classifica', '#duo', '#squadre', '#comm1', '#comm2', '#comm3', '#share', '#aereo']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · campania ${CAMP.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
