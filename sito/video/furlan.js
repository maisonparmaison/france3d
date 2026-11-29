// Reel 54 "furlan" (16/11, Collab): Vonde Monadi's, pub friulano a Trivignano Udinese (1.689 abitanti) sulla mappa 3D;
// birra, biliardo, freccette, bocce, piatti friulani; chi apre la mappa lo trova, lo tocca e gli scrive su WhatsApp; più di 1.000 persone
// al giorno; 9,90 + IVA per 30 giorni; posti pochi in ogni paese; "se passi dal Friuli fermati a giocare a freccette"; manda a chi ha un bar.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, posLote } from '../js/citta.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const conta = (t, ini, dur, v, de = 0) => de + (v - de) * (1 - Math.pow(1 - fase(t, ini, dur), 3));
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);

let D, mappa, citta, R, E, chaves, stampi = [], L, LC;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: pub sulla mappa · scheda · menu · lo trova · WhatsApp · 1.000 · prezzo · posti · Friuli · manda
const TAGLI = () => [E.p1, E.p2, E.p3, E.p4, E.p5, E.p6, E.p7, E.p8, E.p9, E.p10].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (lj, dist, daz, giu = 0.2) => ({ x: lj.p.x, z: lj.p.z, dist, az: lj.az + daz, giu });
  const C = (dist, az, giu = 0.12) => ({ x: LC.x, z: LC.z, dist: dP * dist, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const lista = [
    ...cena(0, T[0], C(0.3, -0.12, 0.1), C(0.2, 0.06, 0.1)),
    [T[0], paese(0.82, 0.05, 0.1)], [E.pub + 0.9, P(L, 2.6, -0.5, 0.12)], [T[1] - 0.01, P(L, 1.2, 0.0, 0.12)],
    ...cena(T[1], T[2], P(L, 1.7, 0.5, 0.0), P(L, 1.25, 0.85, 0.0)),
    ...cena(T[2], T[3], P(L, 1.9, -0.4, 0.0), P(L, 1.5, -0.1, 0.0)),
    [T[3], paese(0.9, -0.1, 0.1)], [E.trova + 0.3, P(L, 2.4, -0.7, 0.12)], [T[4] - 0.01, P(L, 1.3, -0.3, 0.12)],
    ...cena(T[4], T[5], P(L, 1.7, 0.3, 0.0), P(L, 1.3, 0.6, 0.0)),
    ...cena(T[5], T[6], paese(0.98, -0.12, 0.15), paese(0.86, 0.1, 0.15)),
    ...cena(T[6], T[7], P(L, 2.2, -0.9, 0.0), P(L, 1.6, -0.5, 0.0)),
    ...cena(T[7], T[8], P(L, 4.0, 0.4, 0.1), P(L, 3.0, 0.7, 0.1)),
    ...cena(T[8], T[9], C(0.24, 0.15, 0.12), C(0.17, -0.05, 0.12)),
    [T[9], paese(0.9, 0.12, 0.12)], [R.durata - 0.01, paese(0.82, 0.0, 0.12)],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.n1689 + 0.5, E.pub, E.vonde, E.birra, E.freccette, E.piatti, E.trova, E.tasto, E.n1000 + 0.5, E.prezzo + 0.2, E.pochi, E.friuli, E.freccette9, E.video];
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (p, q) => p + (q - p) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const tremor = IMPACTOS().reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  // mergulho: chega em cima do pub antes de aproximar (sem quadros só de chão verde no meio)
  const dxz = Math.hypot(B.x - A.x, B.z - A.z), fecha = B.dist < A.dist;
  const sxz = dxz > 20 ? (fecha ? suave(clamp((t - a.t) / ((b.t - a.t) * 0.45))) : suave(clamp((t - a.t - (b.t - a.t) * 0.55) / ((b.t - a.t) * 0.45)))) : s;
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = A.x + (B.x - A.x) * sxz, z = A.z + (B.z - A.z) * sxz;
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
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 700) - 350, atraso: (i * 0.05) % 0.5, sobe: 260 + ((i * 89) % 300) }));
const CUORI = Array.from({ length: 14 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // cartello stradale (já no 1º quadro) + abitanti
  const cg = $('#cartello');
  if (t < T[0]) { cg.style.opacity = String(1 - fase(t, T[0] - 0.2, 0.2)); cg.querySelector('.seg').style.transform = `rotate(${-2 + Math.sin(t * 3) * 1.5}deg) scale(${batida(t, E.friulano)})`; } else cg.style.opacity = '0';
  const ab = cg.querySelector('.ab');
  ab.innerHTML = `${num(conta(t, 0.25, E.n1689 + 0.5 - 0.25, R.abitanti))} <small>ABITANTI</small>`;
  ab.style.transform = `scale(${batida(t, E.n1689 + 0.5) * batida(t, E.abitanti)})`;
  // pin + etiqueta no pub (mergulho e "lo trova")
  const pa = projetar(L.p.x, mappa.altura(L.p.x, L.p.z) + 0.12, L.p.z), pn = $('#pin'), et = $('#etichetta');
  const jan = [[E.pub - 0.2, T[1], E.mappa1 - 0.2, `📍 ${R.citta.toUpperCase()}`], [E.trova - 0.2, T[4], E.paese4 - 0.25, '📍 NEL SUO PAESE']].find(([a, b]) => t >= a && t < b);
  if (jan && pa.ok) {
    pn.style.left = `${pa.x}px`; pn.style.top = `${pa.y}px`; pulo(pn, t, jan[0], `translateY(${Math.sin(t * 6) * 8}px)`);
    if (t >= jan[2]) {
      const k = ressalto(fase(t, jan[2], 0.35));
      et.querySelector('small').textContent = jan[3];
      et.style.opacity = String(1 - fase(t, jan[1] - 0.2, 0.2));
      et.style.transform = `translate(${clamp(pa.x, 380, 700)}px, ${clamp(pa.y - 120, 760, 1180)}px) scale(${0.4 + 0.6 * k})`;
    } else et.style.opacity = '0';
  } else { pn.style.opacity = '0'; et.style.opacity = '0'; }
  // scheda (apresentação e WhatsApp)
  const sc = $('#scheda'), [bi, bw] = sc.querySelectorAll('.bt');
  const s1 = t >= T[1] && t < T[2], s2 = t >= T[4] && t < T[5];
  if (s1) mostrar(sc, t, T[1] + 0.05, T[2], 30); else if (s2) mostrar(sc, t, T[4] + 0.05, T[5], 30); else sc.style.opacity = '0';
  sc.querySelector('img').style.transform = `scale(${batida(t, E.vonde + 0.1)})`;
  const evB = s1 ? [E.udinese, E.udinese + 0.2] : [T[4] + 0.2, E.whatsapp - 0.15];
  if (t >= evB[0]) pulo(bi, t, evB[0]); else bi.style.opacity = '0';
  if (t >= evB[1]) pulo(bw, t, evB[1], `scale(${s2 ? batida(t, E.tasto) : 1})`); else bw.style.opacity = '0';
  mostrar($('#msg'), t, E.tasto + 0.25, T[5], 30);
  // menu
  const mn = [...$('#menu').children], evM = [E.birra, E.biliardo, E.freccette, E.bocce, E.piatti];
  mn.forEach((el, i) => {
    if (t >= evM[i] - 0.1 && t < T[3]) { pulo(el, t, evM[i] - 0.1, `rotate(${i % 2 ? 2 : -2}deg)`); el.style.opacity = String(1 - fase(t, T[3] - 0.2, 0.2)); } else el.style.opacity = '0';
    el.querySelector('b').style.transform = `scale(${batida(t, evM[i] + 0.1)})`;
  });
  // 1.000 persone
  const cv = $('#cvis');
  mostrar(cv, t, T[5] + 0.05, T[6], 30);
  const n = conta(t, E.giorno, E.n1000 + 0.5 - E.giorno, 1000);
  cv.querySelector('span').innerHTML = `👀 ${num(n)}${n >= 999 ? '+' : ''}<small>PERSONE OGNI GIORNO</small>`;
  cv.querySelector('span').style.transform = `scale(${batida(t, E.n1000 + 0.5)})`;
  // prezzo
  const pr = $('#prezzo');
  if (t >= E.prezzo - 0.15 && t < T[7]) { pulo(pr, t, E.prezzo - 0.15, `scale(${batida(t, E.prezzo + 0.2)})`); pr.style.opacity = String(1 - fase(t, T[7] - 0.2, 0.2)); } else pr.style.opacity = '0';
  pr.querySelector('small').style.opacity = t >= E.iva - 0.2 ? '1' : '0';
  [...$('#monete').children].forEach((el, i) => {
    const m = MONETE[i], dt = t - E.prezzo - m.atraso, vis = dt > 0 && dt < 1.2 && t < T[7];
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${510 + m.dx * suave(fase(dt, 0, 0.8))}px, ${560 - m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // posti: 6 lojinhas
  const ps = $('#posti');
  mostrar(ps, t, T[7] + 0.05, T[8], 30);
  [...ps.querySelectorAll('i')].forEach((el, i) => { const ti = T[7] + 0.25 + i * 0.13; if (t >= ti) pulo(el, t, ti, `scale(${batida(t, E.pochi)})`); else el.style.opacity = '0'; });
  // bersaglio
  const bs = $('#bersaglio');
  mostrar(bs, t, T[8] + 0.05, T[9], 30);
  bs.querySelector('b').style.transform = `rotate(${Math.sin(t * 2) * 6}deg) scale(${batida(t, E.freccette9) * batida(t, E.fermati)})`;
  // contatti / share
  const ct = $('#contatti');
  mostrar(ct, t, T[9] + 0.05, R.durata - 0.3, 30);
  const rows = [...ct.querySelectorAll('.r')], evR = [T[9] + 0.3, T[9] + 0.55], evI = [E.bar, E.negozio10];
  let toc = false;
  rows.forEach((r, i) => {
    if (t >= evR[i]) pulo(r, t, evR[i]); else r.style.opacity = '0';
    const em = r.querySelector('em'), ok = t >= evI[i] + 0.12;
    em.textContent = ok ? 'INVIATO ✅' : 'INVIA';
    em.style.background = ok ? '#2E9B55' : '#3FA9F5';
    em.style.transform = `scale(${batida(t, evI[i] + 0.12)})`;
    const re = em.getBoundingClientRect();
    if (t >= T[9] && !toc) toc = tocco(t, evI[i], { x: re.left + re.width / 2, y: re.top + re.height / 2 });
  });
  if (!toc && s2) { const rw = bw.getBoundingClientRect(); toc = tocco(t, E.tasto - 0.12, { x: rw.left + rw.width / 2, y: rw.top + rw.height / 2 }); }
  if (!toc) $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.negozio10 + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.friuli - c.atraso, vis = dt > 0 && dt < 1.5 && t < T[9];
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${1100 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'pop', { vol: 0.6, tono: 0.8 }); add(0.02, 'vento', { dur: 1.5, vol: 0.18 }); add(E.friulano, 'ding', { vol: 0.45, tono: 1.2 });
  for (let t = 0.25, j = 0; t < E.n1689 + 0.5; t += 0.07, j++) add(t, 'tick', { vol: 0.16, tono: 0.9 + (j % 12) * 0.05 });
  add(E.n1689 + 0.5, 'coin', { vol: 0.6 }); add(E.abitanti, 'pop', { vol: 0.5, tono: 1.1 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(T[0] + 0.1, 'riser', { dur: 1.0, vol: 0.35 }); add(E.pub - 0.2, 'pop', { vol: 0.65, tono: 1.1 }); add(E.pub, 'scintilla', { vol: 0.5 }); add(E.mappa1 - 0.2, 'pop', { vol: 0.55, tono: 1.2 });
  add(T[1] + 0.05, 'select', { vol: 0.55 }); add(E.vonde, 'ding', { vol: 0.55, tono: 1.2 }); add(E.udinese, 'pop', { vol: 0.5, tono: 1.1 }); add(E.udinese + 0.2, 'pop', { vol: 0.5, tono: 1.2 });
  [E.birra, E.biliardo, E.freccette, E.bocce, E.piatti].forEach((ti, i) => { add(ti - 0.1, 'pop', { vol: 0.55, tono: 0.9 + i * 0.1 }); add(ti + 0.05, 'select', { vol: 0.3, tono: 1 + i * 0.08 }); });
  add(E.freccette + 0.05, 'stamp', { vol: 0.5 });
  add(T[3] + 0.1, 'riser', { dur: 1.0, vol: 0.35 }); add(E.trova - 0.2, 'pop', { vol: 0.6, tono: 1.1 }); add(E.paese4 - 0.25, 'pop', { vol: 0.55, tono: 1.2 });
  add(T[4] + 0.05, 'select', { vol: 0.5 }); add(E.tasto - 0.12, 'tap', { vol: 0.8 }); add(E.tasto + 0.25, 'notifica', { vol: 0.55 });
  for (let t = E.giorno, j = 0; t < E.n1000 + 0.5; t += 0.06, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n1000 + 0.5, 'coin', { vol: 0.6 });
  add(E.prezzo - 0.15, 'pop', { vol: 0.6 }); add(E.prezzo + 0.2, 'coin', { vol: 0.7 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.prezzo + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  for (let i = 0; i < 6; i++) add(T[7] + 0.25 + i * 0.13, 'pop', { vol: 0.4, tono: 0.9 + i * 0.08 });
  add(E.pochi - 0.04, 'boom', { vol: 0.75 }); add(E.pochi - 0.03, 'stamp', { vol: 0.85 });
  add(T[8] + 0.05, 'pop', { vol: 0.55 }); add(E.friuli - 0.05, 'stamp', { vol: 0.7 }); add(E.friuli + 0.1, 'scintilla', { vol: 0.45 });
  add(E.fermati, 'whoosh', { vol: 0.5, dur: 0.3 }); add(E.fermati + 0.25, 'tap', { vol: 0.7 });
  add(E.freccette9 - 0.25, 'whoosh', { vol: 0.5, dur: 0.3 }); add(E.freccette9, 'tap', { vol: 0.8 }); add(E.freccette9 + 0.05, 'ding', { vol: 0.55, tono: 1.3 });
  add(T[9] + 0.05, 'select', { vol: 0.5 }); add(T[9] + 0.3, 'pop', { vol: 0.55, tono: 1.05 }); add(T[9] + 0.55, 'pop', { vol: 0.55, tono: 1.2 });
  [E.bar, E.negozio10].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.12, 'ding', { vol: 0.55, tono: 1.2 + i * 0.1 }); });
  add(E.negozio10 + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const c = D.commerci.find(x => x.nome === R.negozio);
  if (!c) throw new Error(`${R.negozio} não está no snapshot`);
  L = { c, p: citta.posCommercio(c), az: posLote(c.lote).rot === 0 ? 0 : Math.PI };
  LC = D.luoghi.find(x => x.nome === R.citta);
  if (!LC) throw new Error(`${R.citta} não está no mapa`);
  const sc = $('#scheda');
  sc.querySelector('.n').textContent = R.nome_breve;
  sc.querySelector('.c').textContent = `📍 ${R.citta_sigla}`;
  if (c.logo) sc.querySelector('img').src = c.logo; else sc.querySelector('img').style.display = 'none';
  $('#etichetta b').textContent = R.nome_breve;
  $('#monete').innerHTML = MONETE.map(() => '<i>💶</i>').join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['🍺', '❤️', '💛', '🍻'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['🍺 UN PUB <span class="g">SULLA MAPPA</span>', 230, 104, E.pub - 0.05, T[1], -3],
    ['🏘️ IN OGNI <span class="g">PAESE</span>', 200, 104, T[7] + 0.05, E.pochi - 0.05, 3],
    ['⚠️ POCHI <span class="g">POSTI</span>', 640, 140, E.pochi - 0.05, T[8], -3],
    ['🍻 MANDI, <span class="g">FRIULI!</span>', 200, 120, E.friuli - 0.05, T[9], 3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  $('#bersaglio').style.top = '520px';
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#cartello', '#etichetta', '#scheda', '#menu', '#msg', '#cvis', '#prezzo', '#posti', '#bersaglio', '#contatti', '#aereo', '#monete']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · ${c.nome} lote ${c.lote} logo ${c.logo ? 'sim' : '-'} · ${LC.nome} ${LC.casas.length} case`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
