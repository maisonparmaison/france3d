// Reel 49 "ventipunti" (13/11): jogo — 20 punti separano Giuseppe (Catanzaro, 2.001, fermo da 2 giorni) e Andrea (Cagliari, +511 → 1.981);
// domenica alle 21 si vota (mancano 2 giorni); Nord×Sud di ieri: vince il Nord, il Centro si sveglia (+20%); scrivi «voto» e tagga = +5; share.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta } from '../js/citta.js';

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

let D, mappa, citta, R, E, chaves, stampi = [], PUNTI = {}, CEN = {}, CZ, CA;
const AREA = r => (+r <= 8 ? 'n' : +r <= 12 ? 'c' : 's');
const COR = { n: '#009246', c: '#FFFFFF', s: '#CE2B37' };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: duello · Giuseppe fermo · Andrea +511 · domenica · Nord×Sud · Centro sveglio · chi vuoi · voto · manda
const TAGLI = () => [E.p1, E.p2, E.p3, E.p5, E.p7, E.p9, E.p11, E.p12, E.p14].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const C = (c, dist, az, giu = 0.14) => ({ x: c.x, z: c.z, dist: dP * dist, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(0.98, -0.08, 0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.92, 0.05, 0.1)),
    ...cena(T[0], T[1], paese(0.9, 0.12, 0.12), paese(0.84, -0.06, 0.12)),
    ...cena(T[1], T[2], C(CZ, 0.14, -0.3, 0.02), C(CZ, 0.08, 0.15, 0.0)),
    ...cena(T[2], T[3], C(CA, 0.16, 0.3, 0.02), C(CA, 0.08, -0.15, 0.0)),
    ...cena(T[3], T[4], paese(0.95, -0.1, 0.12), paese(0.86, 0.1, 0.12)),
    ...cena(T[4], T[5], paese(0.98, 0.12, 0.1), paese(0.9, -0.05, 0.1)),
    ...cena(T[5], T[6], C(CEN.c, 0.42, -0.12, -0.02), C(CEN.c, 0.34, 0.12, -0.02)),
    ...cena(T[6], T[7], paese(0.92, 0.1, 0.12), paese(0.88, 0.0, 0.12)),
    ...cena(T[7], T[8], paese(0.9, -0.15, 0.15), paese(0.84, 0.05, 0.15)),
    [T[8], paese(0.85, 0.15, 0.15)], [R.durata - 0.01, paese(0.8, 0.0, 0.15)],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.venti1, E.separano + 0.3, E.fermo, E.n511, E.n1981 + 0.6, E.domenica, E.due6, E.vinto, E.svegliato, E.piu20, E.voto, E.cinque, E.amico];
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
  if (k <= 0 || k >= 1) return false;
  tc.style.left = `${alvo.x}px`; tc.style.top = `${alvo.y}px`;
  tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
  return true;
}
const NEVE = Array.from({ length: 16 }, (_, i) => ({ x: 40 + ((i * 263) % 1000), atraso: (i * 0.13) % 1.2, vel: 380 + ((i * 97) % 260), giro: ((i * 71) % 360) }));
const RAZZI = Array.from({ length: 8 }, (_, i) => ({ x: 120 + ((i * 263) % 840), atraso: i * 0.12 }));

function foco(t) {
  const T = TAGLI();
  if (t >= T[4] && t < T[5]) return { on: true, area: null };
  if (t >= T[5] && t < T[6]) return { on: true, area: 'c' };
  return { on: false };
}
function disegnaPunti(t) {
  const T = TAGLI(), cv = $('#punti'), g = cv.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  const f = foco(t);
  if (!f.on) return;
  const a = t < T[4] + 0.3 ? fase(t, T[4], 0.3) : t >= T[6] - 0.2 ? 1 - fase(t, T[6] - 0.2, 0.2) : 1;
  const ev = { n: [E.nord7, E.nord8, E.vinto], s: [E.sud7], c: [E.centro9, E.svegliato, E.piu20] };
  for (const ar of ['n', 'c', 's']) {
    const on = !f.area || f.area === ar;
    const pulsa = ev[ar].reduce((m, ti) => m * batida(t, ti), 1);
    g.globalAlpha = a * (on ? 0.95 : 0.15);
    g.fillStyle = COR[ar]; g.strokeStyle = 'rgba(21,32,51,.55)'; g.lineWidth = 1.2;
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
  // 20 gigante (1º quadro)
  const ve = $('#venti');
  if (t < T[0]) { ve.style.opacity = String(1 - fase(t, T[0] - 0.15, 0.15)); ve.style.transform = `scale(${t < 0.05 ? 1 : batida(t, 0.02) * batida(t, E.venti1)})`; } else ve.style.opacity = '0';
  // título curto
  const tit = $('#titolo');
  const cenas = [[E.presidente1 - 0.2, T[1], '👑 CORSA AL<br><span class="g">PRESIDENTE</span>'], [T[4] + 0.05, E.ieri - 0.1, '<span style="color:#3CCB7F">NORD</span> 🆚 <span style="color:#FF5A5F">SUD</span>'], [T[6], T[7], 'CHI VUOI COME<br><span class="g">PRESIDENTE?</span> 👑']];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').innerHTML = cn[2]; } else tit.style.opacity = '0';
  // duelo
  const du = $('#duello');
  mostrar(du, t, T[0], T[1], 30);
  const [g1, , g2] = du.children;
  if (t >= T[0]) pulo(g1, t, T[0] + 0.05); else g1.style.opacity = '0';
  if (t >= T[0] + 0.35) pulo(g2, t, T[0] + 0.35); else g2.style.opacity = '0';
  du.style.top = t >= E.presidente1 - 0.2 ? '420px' : '330px';
  const gp = $('#gap');
  mostrar(gp, t, E.separano - 0.1, T[1], 30);
  gp.style.top = '960px';
  gp.querySelector('span').style.transform = `scale(${batida(t, E.separano + 0.3)})`;
  // Giuseppe fermo
  const cg = $('#cg');
  mostrar(cg, t, T[1] + 0.05, T[2], 30);
  cg.querySelector('span').innerHTML = `🧑 2.001<small>GIUSEPPE · CATANZARO</small>`;
  cg.querySelector('span').style.transform = `translateX(${t >= E.fermo && t < E.fermo + 0.5 ? Math.sin(t * 60) * 6 : 0}px)`;
  $('#tinta').style.opacity = t >= E.fermo - 0.2 && t < T[2] ? String(fase(t, E.fermo - 0.2, 0.4) * (1 - fase(t, T[2] - 0.2, 0.2))) : '0';
  const nevica = t >= E.fermo - 0.2 && t < T[2];
  [...$('#neve').children].forEach((el, i) => {
    const n = NEVE[i], dt = (t + n.atraso) % 4;
    el.style.opacity = nevica ? '0.95' : '0';
    if (nevica) el.style.transform = `translate(${n.x + 30 * Math.sin(dt * 2 + i)}px, ${-80 + dt * n.vel}px) rotate(${n.giro + dt * 90}deg)`;
  });
  // Andrea sobe
  const ca = $('#ca');
  mostrar(ca, t, T[2] + 0.05, T[3], 30);
  ca.querySelector('span').innerHTML = `🧔 ${num(conta(t, E.recuperato, E.n1981 - E.recuperato + 0.3, R.a_pts, R.a_da))}<small>ANDREA · CAGLIARI</small>`;
  ca.querySelector('span').style.transform = `scale(${batida(t, E.n1981 + 0.3)})`;
  [...$('#razzi').children].forEach((el, i) => {
    const r = RAZZI[i], dt = t - E.n511 - r.atraso, vis = dt > 0 && dt < 1.4 && t < T[3];
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${r.x}px, ${1250 - dt * 700}px) rotate(-45deg)`;
  });
  // calendário
  const cl = $('#calendario');
  mostrar(cl, t, E.domenica - 0.1, T[4], 30);
  cl.style.transform += ` scale(${batida(t, E.ventuno)})`;
  // placar Nord×Sud (ganho de ieri)
  const pl = $('#placar');
  mostrar(pl, t, E.ieri - 0.15, T[6], 30);
  const max = R.nord;
  [['n', E.ieri - 0.1, E.vinto, R.nord], ['s', E.ieri + 0.1, E.vinto + 0.2, R.sud], ['c', E.ieri + 0.3, E.centro9, R.centro]].forEach(([k, ini, cnt, v]) => {
    const rg = pl.querySelector(`.${k}`);
    if (t >= ini) pulo(rg, t, ini, `scale(${k === 'c' ? batida(t, E.svegliato) * batida(t, E.piu20) : batida(t, cnt + 0.6)})`); else rg.style.opacity = '0';
    const val = t >= cnt ? conta(t, cnt, 0.7, v) : 0;
    rg.querySelector('.pts').textContent = '+' + num(val);
    rg.querySelector('.bar').style.width = `${Math.max(28, 100 * val / max)}%`;
  });
  const cr = pl.querySelector('.crown');
  if (t >= E.vinto - 0.05) pulo(cr, t, E.vinto - 0.05, `rotate(-18deg) scale(${batida(t, E.nord8)})`); else cr.style.opacity = '0';
  // comentários voto
  [['#comm1', 'voto @' + R.giuseppe, 0], ['#comm2', 'voto @' + R.andrea, 0.9]].forEach(([id, txt, d]) => {
    const el = $(id), ini = E.voto - 0.25 + d;
    mostrar(el, t, ini, T[8], 30);
    const tx = digita(t, ini + 0.1, 0.8, txt);
    el.querySelector('.txt').innerHTML = esc(tx).replace(/(@\S*)/, '<span class="tag">$1</span>');
    el.querySelector('.cur').style.opacity = t < ini + 0.9 && Math.sin(t * 12) > 0 ? '1' : '0';
    const pu = el.querySelector('.piu'), tp = E.cinque - 0.15 + d * 0.3;
    if (t >= tp) pulo(pu, t, tp, `rotate(6deg) scale(${batida(t, tp + 0.2)})`); else pu.style.opacity = '0';
  });
  // share
  const ct = $('#contatti');
  mostrar(ct, t, T[8] + 0.05, R.durata - 0.3, 30);
  const rows = [...ct.querySelectorAll('.r')], evR = [T[8] + 0.35, T[8] + 0.65], evI = [E.calabrese + 0.15, E.sardo + 0.3];
  let toc = false;
  rows.forEach((r, i) => {
    if (t >= evR[i]) pulo(r, t, evR[i]); else r.style.opacity = '0';
    const em = r.querySelector('em'), ok = t >= evI[i] + 0.12;
    em.textContent = ok ? 'INVIATO ✅' : 'INVIA';
    em.style.background = ok ? '#2E9B55' : '#3FA9F5';
    em.style.transform = `scale(${batida(t, evI[i] + 0.12)})`;
    const re = em.getBoundingClientRect();
    if (t >= T[8] && !toc) toc = tocco(t, evI[i], { x: re.left + re.width / 2, y: re.top + re.height / 2 });
  });
  if (!toc) $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.sardo + 0.45, 0.8);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'boom', { vol: 0.7 }); add(0.02, 'stamp', { vol: 0.8 }); add(E.venti1, 'stamp', { vol: 0.6 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(T[0] + 0.05, 'pop', { vol: 0.6, tono: 1.0 }); add(T[0] + 0.35, 'pop', { vol: 0.6, tono: 1.15 }); add(E.separano + 0.3, 'boom', { vol: 0.5 }); add(E.presidente1 - 0.2, 'ding', { vol: 0.55, tono: 1.2 });
  add(E.fermo - 0.2, 'vento', { dur: 1.8, vol: 0.45 }); add(E.fermo - 0.04, 'stamp', { vol: 0.75 });
  add(E.recuperato, 'riser', { dur: E.n1981 - E.recuperato, vol: 0.4 });
  for (let t = E.recuperato, j = 0; t < E.n1981 + 0.3; t += 0.07, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 14) * 0.05 });
  add(E.n511 - 0.04, 'stamp', { vol: 0.75 }); add(E.n511, 'whoosh', { vol: 0.5, dur: 0.6 }); add(E.n1981 + 0.3, 'coin', { vol: 0.65 });
  add(E.domenica - 0.1, 'pop', { vol: 0.6 }); add(E.ventuno, 'ding', { vol: 0.6, tono: 1.2 }); add(E.mancano - 0.04, 'stamp', { vol: 0.75 });
  for (let i = 0; i < 6; i++) add(E.mancano + 0.1 + i * 0.25, 'tick', { vol: 0.35, tono: 1 + (i % 2) * 0.2 });
  add(T[4] + 0.05, 'boom', { vol: 0.45 }); add(E.ieri - 0.15, 'select', { vol: 0.5 });
  for (let t = E.vinto, j = 0; t < E.vinto + 0.7; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.vinto - 0.05, 'ding', { vol: 0.6, tono: 1.25 }); add(E.nord8, 'scintilla', { vol: 0.5 });
  add(E.svegliato - 0.2, 'riser', { dur: 0.5, vol: 0.35 }); add(E.svegliato - 0.04, 'stamp', { vol: 0.75 }); add(E.piu20, 'coin', { vol: 0.65 }); add(E.piu20 + 0.05, 'scintilla', { vol: 0.5 });
  add(T[6], 'ding', { vol: 0.5, tono: 1.1 });
  [0, 0.9].forEach((d, i) => { add(E.voto - 0.25 + d, 'notifica', { vol: 0.45, tono: 1 + i * 0.1 }); for (let k = 0; k < 9; k++) add(E.voto - 0.15 + d + k * 0.08, 'tasto', { vol: 0.3, tono: 1 + (k % 3) * 0.08 }); add(E.cinque - 0.15 + d * 0.3, 'coin', { vol: 0.6, tono: 1 + i * 0.1 }); });
  add(T[8] + 0.05, 'select', { vol: 0.5 }); add(T[8] + 0.35, 'pop', { vol: 0.5, tono: 1.05 }); add(T[8] + 0.65, 'pop', { vol: 0.5, tono: 1.2 });
  [E.calabrese + 0.15, E.sardo + 0.3].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.12, 'ding', { vol: 0.55, tono: 1.2 + i * 0.1 }); });
  add(E.sardo + 0.45, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const luogo = nome => { const l = D.luoghi.find(x => x.nome === nome); if (!l) throw new Error(`${nome} não está no mapa`); return l; };
  CZ = luogo('Catanzaro'); CA = luogo('Cagliari');
  PUNTI = { n: [], c: [], s: [] };
  for (const c of D.comuni) PUNTI[AREA(c.reg)].push({ x: c.x, z: c.z, y: mappa.altura(c.x, c.z) + 0.02 });
  for (const k of ['n', 'c', 's']) { const l = PUNTI[k]; CEN[k] = { x: l.reduce((a, c) => a + c.x, 0) / l.length, z: l.reduce((a, c) => a + c.z, 0) / l.length }; }
  $('#neve').innerHTML = NEVE.map(() => '<i>❄️</i>').join('');
  $('#razzi').innerHTML = RAZZI.map(() => '<i>🚀</i>').join('');
  const T = TAGLI();
  stampi = [
    ['🧊 FERMO DA <span class="g">2 GIORNI</span>', 800, 100, E.fermo - 0.05, T[2], -3],
    ['🚀 <span class="g">+511</span> PUNTI', 800, 130, E.n511 - 0.05, T[3], 3],
    ['⏳ MANCANO <span class="g">2 GIORNI</span>', 900, 100, E.mancano - 0.05, T[4], -3],
    ['☀️ IL CENTRO SI È <span class="g">SVEGLIATO</span>', 820, 84, E.svegliato - 0.05, T[6], -3],
    ['<span class="g">+20%</span>', 1020, 170, E.piu20 - 0.05, T[6], 4],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#venti', '#titolo', '#gap', '#cg', '#ca', '#razzi', '#calendario', '#placar', '#comm1', '#comm2', '#contatti', '#aereo', '#neve']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · giuseppe ${D.porConta.get(R.giuseppe)?.pts_settimana ?? '?'} · andrea ${D.porConta.get(R.andrea)?.pts_settimana ?? '?'}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
