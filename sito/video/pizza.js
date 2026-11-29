// Reel 48 "pizza" (13/11): A + venda — Napoli città con più case (787), città della pizza… ma 0 pizzerie sulla mappa; ricerca "pizzeria" → nessun risultato;
// 1.500+ persone al giorno; la prima pizzeria di Napoli (pin QUI?); chi sarà? un posto, 9,90 + IVA al mese; commenti con pizzerie; mandale il video.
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

let D, mappa, citta, R, E, chaves, stampi = [], NAP, DEMO;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: 787 · città della pizza · eppure (ricerca) · zero · 1.500 · la prima (pin) · chi sarà · prezzo · commenti · mandale
const TAGLI = () => [E.p1, E.p2, E.p3, E.p4, E.p5, E.p6, E.p7, E.p9, E.p10, E.p11].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const C = (c, dist, az, giu = 0.14) => ({ x: c.x, z: c.z, dist: dP * dist, az, giu });
  const Q = (o, az, perto = 1, giu = 0.2) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const lista = [
    ...cena(0, T[0], Q(DEMO, -0.5, 5.5, 0.1), Q(DEMO, 0.15, 3.4, 0.1)),
    ...cena(T[0], T[1], Q(DEMO, 0.2, 7, 0.1), Q(DEMO, 0.6, 13, 0.1)),
    ...cena(T[1], T[2], C(NAP, 0.08, -0.3, 0.04), C(NAP, 0.06, 0.1, 0.04)),
    ...cena(T[2], T[3], Q(DEMO, 0.6, 4.5, 0.12), Q(DEMO, 1.0, 3.6, 0.12)),
    ...cena(T[3], T[4], C(NAP, 0.07, -0.2, 0.02), C(NAP, 0.065, -0.1, 0.02)),
    ...cena(T[4], T[5], paese(0.95, -0.1, 0.12), paese(0.85, 0.1, 0.12)),
    ...cena(T[5], T[6], C(NAP, 0.12, -0.4, 0.0), C(NAP, 0.05, 0.1, 0.0)),
    ...cena(T[6], T[7], C(NAP, 0.06, 0.3, 0.04), C(NAP, 0.05, 0.6, 0.04)),
    ...cena(T[7], T[8], Q(DEMO, -0.8, 4.0, 0.15), Q(DEMO, -0.4, 3.0, 0.15)),
    ...cena(T[8], T[9], C(NAP, 0.1, 0.2, 0.15), C(NAP, 0.08, -0.1, 0.15)),
    [T[9], C(NAP, 0.12, -0.2, 0.15)], [R.durata - 0.01, C(NAP, 0.1, 0.1, 0.15)],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.napoli0, E.n787 + 0.6, E.pizza, E.nemmeno, E.zero, E.n1500 + 0.6, E.tutti, E.sara, E.prezzo, E.buona, E.video];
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
const OCCHI = Array.from({ length: 10 }, (_, i) => ({ x: 80 + ((i * 263) % 900), y: 700 + ((i * 157) % 500), atraso: i * 0.08 }));
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 700) - 350, atraso: (i * 0.05) % 0.5, sobe: 260 + ((i * 89) % 300) }));
const CUORI = Array.from({ length: 14 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti && ti > 0.1 ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3 && ti > 0.1) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // título (já no 1º quadro)
  const tit = $('#titolo');
  if (t < T[0]) { tit.style.opacity = String(1 - fase(t, T[0] - 0.2, 0.2)); tit.style.transform = `scale(${batida(t, 0.05)})`; tit.querySelector('.t2').style.opacity = t >= E.case0 - 0.2 ? '1' : '0'; } else tit.style.opacity = '0';
  const cc = $('#ccase');
  mostrar(cc, t, T[0], T[1], 30);
  cc.querySelector('span').innerHTML = `🏠 ${num(conta(t, T[0], 0.7, R.case))}<small>CASE · PRIMA IN ITALIA 🥇</small>`;
  cc.querySelector('span').style.transform = `scale(${batida(t, E.n787 + 0.6)})`;
  // pizza gigante
  const pz = $('#pizzone');
  if (t >= T[1] && t < T[2]) { pz.style.opacity = String(1 - fase(t, T[2] - 0.2, 0.2)); pz.style.transform = `rotate(${(t - T[1]) * 90}deg) scale(${ressalto(fase(t, T[1], 0.35)) * batida(t, E.pizza)})`; } else pz.style.opacity = '0';
  // ricerca
  const ce = $('#cerca');
  mostrar(ce, t, T[2] + 0.05, T[3], 30);
  ce.querySelector('span').textContent = digita(t, T[2] + 0.2, 0.9, 'pizzeria · Napoli');
  ce.querySelector('i').style.opacity = t < E.nemmeno && Math.sin(t * 12) > 0 ? '1' : '0';
  const rr = ce.querySelector('.r');
  if (t >= E.nemmeno - 0.1) pulo(rr, t, E.nemmeno - 0.1, `translateX(${t < E.nemmeno + 0.5 ? Math.sin(t * 60) * 8 : 0}px)`); else rr.style.opacity = '0';
  // zero
  const vt = $('#vietato');
  if (t >= T[3] && t < T[4]) { vt.style.opacity = '1'; vt.style.transform = `scale(${ressalto(fase(t, T[3], 0.3)) * batida(t, E.zero + 0.2)})`; } else vt.style.opacity = '0';
  // 1.500 persone
  const cv = $('#cvis');
  mostrar(cv, t, T[4] + 0.05, T[5], 30);
  cv.querySelector('span').innerHTML = `👀 ${num(conta(t, E.n1500 - 0.2, 0.8, R.visite))}+<small>PERSONE OGNI GIORNO</small>`;
  cv.querySelector('span').style.transform = `scale(${batida(t, E.n1500 + 0.6)})`;
  // pin "la prima pizzeria"
  const pa = projetar(NAP.x, mappa.altura(NAP.x, NAP.z) + 0.1, NAP.z), pn = $('#pin'), et = $('#etichetta');
  if (t >= E.prima - 0.15 && t < T[7] && pa.ok) { pn.style.left = `${pa.x}px`; pn.style.top = `${pa.y}px`; pulo(pn, t, E.prima - 0.15, `translateY(${Math.sin(t * 6) * 10}px)`); pn.textContent = t >= T[6] ? '❓' : '📍'; } else pn.style.opacity = '0';
  if (t >= E.pizzeria6 - 0.1 && t < T[6] && pa.ok) {
    const k = ressalto(fase(t, E.pizzeria6 - 0.1, 0.35));
    et.style.opacity = String(1 - fase(t, T[6] - 0.2, 0.2));
    et.style.transform = `translate(${clamp(pa.x, 380, 700)}px, ${clamp(pa.y - 170, 520, 1100)}px) scale(${(0.4 + 0.6 * k) * batida(t, E.napoli6)})`;
  } else et.style.opacity = '0';
  [...$('#occhi').children].forEach((el, i) => {
    const o = OCCHI[i], ini = E.tutti - 0.3 + o.atraso;
    if (t >= ini && t < T[6]) { pulo(el, t, ini); el.style.left = `${o.x}px`; el.style.top = `${o.y}px`; el.style.opacity = String(1 - fase(t, T[6] - 0.2, 0.2)); } else el.style.opacity = '0';
  });
  // prezzo
  const pr = $('#prezzo');
  if (t >= E.prezzo - 0.15 && t < T[8]) { pulo(pr, t, E.prezzo - 0.15, `scale(${batida(t, E.prezzo + 0.2)})`); pr.style.opacity = String(1 - fase(t, T[8] - 0.2, 0.2)); } else pr.style.opacity = '0';
  pr.querySelector('small').style.opacity = t >= E.mese - 0.3 ? '1' : '0';
  [...$('#monete').children].forEach((el, i) => {
    const m = MONETE[i], dt = t - E.prezzo - m.atraso, vis = dt > 0 && dt < 1.2 && t < T[8];
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${510 + m.dx * suave(fase(dt, 0, 0.8))}px, ${560 - m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // comentários
  [['#comm1', 'Quella sotto casa mia 🍕', 0], ['#comm2', 'La pizzeria di mio zio! 🔥', 0.8], ['#comm3', 'Da Gennaro, la migliore 😍', 1.6]].forEach(([id, txt, d]) => {
    const el = $(id), ini = T[8] + 0.05 + d;
    mostrar(el, t, ini, T[9], 30);
    el.querySelector('.txt').textContent = digita(t, ini + 0.1, 0.6, txt);
    el.querySelector('.cur').style.opacity = t < ini + 0.7 && Math.sin(t * 12) > 0 ? '1' : '0';
  });
  // share
  const sh = $('#share');
  mostrar(sh, t, T[9], R.durata - 0.3, 30);
  const bt = sh.querySelector('.bt'), inv = t >= E.video + 0.15;
  bt.textContent = inv ? 'INVIATO ✅' : 'INVIA ✈️';
  bt.style.background = inv ? '#2E9B55' : '#3FA9F5';
  bt.style.transform = `scale(${batida(t, E.video + 0.15)})`;
  const rb = bt.getBoundingClientRect();
  if (t >= T[9]) tocco(t, E.video, { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 }); else $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.video + 0.15, 0.8);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.video - 0.15 - c.atraso, vis = dt > 0 && dt < 1.5;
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
  add(0, 'boom', { vol: 0.6 }); add(0.02, 'stamp', { vol: 0.7 }); add(E.case0 - 0.2, 'pop', { vol: 0.5, tono: 1.1 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  for (let t = T[0], j = 0; t < T[0] + 0.6; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n787 + 0.6, 'coin', { vol: 0.6 }); add(E.n787 + 0.62, 'scintilla', { vol: 0.45 });
  add(T[1] + 0.05, 'whoosh', { vol: 0.5, dur: 0.6 }); add(E.pizza, 'ding', { vol: 0.6, tono: 1.2 });
  for (let i = 0; i < 12; i++) add(T[2] + 0.2 + i * 0.075, 'tasto', { vol: 0.32, tono: 1 + (i % 3) * 0.08 });
  add(E.nemmeno - 0.1, 'pop', { vol: 0.6, tono: 0.6 }); add(E.pizzeria3, 'boom', { vol: 0.35 });
  add(T[3] - 0.02, 'stamp', { vol: 0.9 }); add(T[3], 'boom', { vol: 0.7 });
  for (let t = E.n1500 - 0.2, j = 0; t < E.n1500 + 0.6; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n1500 + 0.6, 'coin', { vol: 0.6 });
  add(E.prima - 0.15, 'pop', { vol: 0.65, tono: 1.1 }); add(E.pizzeria6 - 0.1, 'select', { vol: 0.5 }); add(E.tutti - 0.3, 'riser', { dur: 0.6, vol: 0.35 }); add(E.tutti, 'scintilla', { vol: 0.55 });
  add(E.sara - 0.04, 'stamp', { vol: 0.8 }); add(E.posto - 0.04, 'stamp', { vol: 0.7 });
  add(E.prezzo - 0.15, 'pop', { vol: 0.6 }); add(E.prezzo + 0.2, 'coin', { vol: 0.7 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.prezzo + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  [0, 0.8, 1.6].forEach((d, i) => { add(T[8] + 0.05 + d, 'notifica', { vol: 0.4, tono: 1 + i * 0.1 }); for (let k = 0; k < 7; k++) add(T[8] + 0.15 + d + k * 0.08, 'tasto', { vol: 0.3, tono: 1 + (k % 3) * 0.08 }); });
  add(T[9], 'select', { vol: 0.5 }); add(E.video, 'tap', { vol: 0.8 }); add(E.video + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 }); add(E.video + 0.2, 'ding', { vol: 0.6, tono: 1.3 }); add(E.video + 0.25, 'scintilla', { vol: 0.5 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  NAP = D.luoghi.find(x => x.nome === R.citta);
  if (!NAP) throw new Error('Napoli não está no mapa');
  { const casa = D.porConta.get(NAP.fondatore), p = citta.posCasa(casa); DEMO = { casa, p, h: ALTURA_NIVEL[casa.livello] }; }
  const pizzerie = D.commerci.filter(c => c.luogo === NAP || /pizz/i.test(c.nome) && c.luogo?.nome === R.citta).length;
  $('#occhi').innerHTML = OCCHI.map(() => '<i>👀</i>').join('');
  $('#monete').innerHTML = MONETE.map(() => '<i>💶</i>').join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['🍕', '❤️', '💛'][i % 3]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['🍕 LA CITTÀ DELLA <span class="g">PIZZA</span>', 860, 90, E.pizza - 0.3, T[2], -3],
    ['0 <span class="g">PIZZERIE</span>', 870, 150, T[3], T[4], 4],
    ['LA VEDRANNO <span class="g">TUTTI</span> 👀', 330, 100, E.tutti - 0.05, T[6], -3],
    ['🤔 CHI <span class="g">SARÀ?</span>', 330, 150, E.chi - 0.05, T[7], 3],
    ['☝️ BASTA UN <span class="g">POSTO</span>', 600, 100, E.posto - 0.05, T[7], -3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#titolo', '#ccase', '#pizzone', '#cerca', '#cvis', '#occhi', '#pin', '#etichetta', '#prezzo', '#monete', '#comm1', '#comm2', '#comm3', '#share', '#aereo']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · Napoli case ${NAP.case?.length ?? '?'} · pizzerie ${pizzerie}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
