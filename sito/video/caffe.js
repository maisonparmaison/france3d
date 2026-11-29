// Reel 47 "caffe" (12/11): negócios — un caffè al bar 1,20 € × 40 centesimi al giorno: la tua attività sulla mappa, nella tua città
// (loja real: Ristorante Vistamare, Formia); scheda Instagram + WhatsApp; ~2.000 persone al giorno; video oltre 2 milioni di views;
// 9,90 + IVA 30 giorni; posti pochi; final: conosci chi ha un bar o un negozio? mandagli il video (share).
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

let D, mappa, citta, R, E, chaves, stampi = [], L;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: 40 cent · la tua attività (mergulho) · scheda · 2.000 · 2 milioni · prezzo · posti pochi · conosci · mandagli
const TAGLI = () => [E.p1, E.p2, E.p4, E.p7, E.p8, E.p9, E.p10, E.p11, E.p12].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (lj, dist, daz, giu = 0.2) => ({ x: lj.p.x, z: lj.p.z, dist, az: lj.az + daz, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.0, -0.1, 0.05);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.92, 0.06, 0.05)),
    ...cena(T[0], T[1], paese(0.9, 0.12, 0.1), paese(0.84, -0.05, 0.1)),
    [T[1], paese(0.75, 0.0, 0.1)], [T[1] + 1.4, P(L, 2.6, -0.5, 0.12)], [T[2] - 0.01, P(L, 1.2, 0.0, 0.12)],
    ...cena(T[2], T[3], P(L, 1.7, 0.5, 0.0), P(L, 1.25, 0.85, 0.0)),
    ...cena(T[3], T[4], paese(0.98, -0.12, 0.15), paese(0.86, 0.1, 0.15)),
    ...cena(T[4], T[5], paese(0.9, 0.18, 0.15), paese(0.8, 0.0, 0.15)),
    ...cena(T[5], T[6], P(L, 2.2, -0.9, 0.0), P(L, 1.6, -0.5, 0.0)),
    ...cena(T[6], T[7], paese(0.95, 0.15, 0.12), paese(0.86, -0.05, 0.12)),
    ...cena(T[7], T[8], paese(0.9, -0.15, 0.12), paese(0.84, 0.0, 0.12)),
    [T[8], paese(0.85, 0.15, 0.12)], [R.durata - 0.01, paese(0.8, 0.02, 0.12)],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.euro, E.n40, E.invece, E.qui, E.citta3, E.whatsapp, E.n2000 + 0.7, E.milioni, E.prezzo, E.pochi, E.video12];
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
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 700) - 350, atraso: (i * 0.05) % 0.5, sobe: 260 + ((i * 89) % 300) }));
const CUORI = Array.from({ length: 14 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  $('#scuro').style.opacity = t < T[1] ? String(1 - fase(t, T[1] - 0.2, 0.2)) : '0';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // xícara (aparece já no 1º quadro)
  const tz = $('#tazza');
  if (t < T[0]) { tz.style.opacity = String(1 - fase(t, T[0] - 0.2, 0.2)); tz.style.transform = `scale(${batida(t, E.caffe) * batida(t, E.bar0)})`; } else tz.style.opacity = '0';
  [...tz.querySelectorAll('.fumo i')].forEach((el, i) => { const c = ((t * 0.8 + i * 0.33) % 1); el.style.opacity = String(Math.sin(c * Math.PI) * 0.9); el.style.transform = `translate(${Math.sin(c * 6 + i) * 18}px, ${-c * 120}px) scaleY(${0.6 + c})`; });
  const tg = tz.querySelector('.tag');
  if (t >= E.euro - 0.15) pulo(tg, t, E.euro - 0.15, `rotate(8deg) scale(${batida(t, E.venti)})`); else tg.style.opacity = '0';
  const tit = $('#titolo');
  mostrar(tit, t, 0, T[0], 0); if (t < 0.05 && t < T[0]) { tit.style.opacity = '1'; tit.style.transform = 'none'; }
  tit.querySelector('.t1').innerHTML = 'UN CAFFÈ <span class="g">AL BAR</span>';
  // confronto
  const cf = $('#confronto');
  mostrar(cf, t, T[0], T[1], 30);
  const [ca, ne] = cf.children;
  ca.querySelector('.x').style.opacity = t >= E.invece - 0.1 ? '1' : '0';
  ca.style.opacity = t >= E.invece ? '0.6' : '1';
  ne.style.transform = `scale(${batida(t, E.n40 + 0.1) * batida(t, E.invece)})`;
  // pin + etiqueta na loja
  const pa = projetar(L.p.x, mappa.altura(L.p.x, L.p.z) + 0.12, L.p.z), pn = $('#pin');
  if (t >= E.qui - 0.2 && t < T[2] && pa.ok) { pn.style.left = `${pa.x}px`; pn.style.top = `${pa.y}px`; pulo(pn, t, E.qui - 0.2, `translateY(${Math.sin(t * 6) * 8}px)`); } else pn.style.opacity = '0';
  const et = $('#etichetta');
  if (t >= E.citta3 - 0.25 && t < T[2] && pa.ok) {
    const k = ressalto(fase(t, E.citta3 - 0.25, 0.35));
    et.style.opacity = String(1 - fase(t, T[2] - 0.2, 0.2));
    et.style.transform = `translate(${clamp(pa.x, 360, 720)}px, ${clamp(pa.y - 120, 760, 1180)}px) scale(${0.4 + 0.6 * k})`;
  } else et.style.opacity = '0';
  // scheda
  const sc = $('#scheda');
  mostrar(sc, t, T[2] + 0.05, T[3], 30);
  const [bi, bw] = sc.querySelectorAll('.bt');
  if (t >= E.instagram - 0.15) pulo(bi, t, E.instagram - 0.15, `scale(${batida(t, E.instagram + 0.1)})`); else bi.style.opacity = '0';
  if (t >= E.whatsapp - 0.15) pulo(bw, t, E.whatsapp - 0.15, `scale(${batida(t, E.tasto)})`); else bw.style.opacity = '0';
  const ms = $('#msg');
  mostrar(ms, t, E.tasto + 0.25, T[3], 30);
  // contadores
  const cv = $('#cvis');
  mostrar(cv, t, T[3] + 0.05, T[4], 30);
  cv.querySelector('span').innerHTML = `👀 ${num(conta(t, E.n2000 - 0.2, 0.9, R.visite))}<small>PERSONE OGNI GIORNO</small>`;
  cv.querySelector('span').style.transform = `scale(${batida(t, E.n2000 + 0.7)})`;
  const cw = $('#cview');
  mostrar(cw, t, T[4] + 0.05, T[5], 30);
  cw.querySelector('span').innerHTML = `▶️ ${num(conta(t, E.video8, E.milioni - E.video8 + 0.2, R.views))}<small>VISUALIZZAZIONI DEI NOSTRI VIDEO</small>`;
  cw.querySelector('span').style.transform = `scale(${batida(t, E.milioni + 0.2)})`;
  // prezzo
  const pr = $('#prezzo');
  if (t >= E.prezzo - 0.15 && t < T[6]) { pulo(pr, t, E.prezzo - 0.15, `scale(${batida(t, E.prezzo + 0.2)})`); pr.style.opacity = String(1 - fase(t, T[6] - 0.2, 0.2)); } else pr.style.opacity = '0';
  pr.querySelector('small').style.opacity = t >= E.iva - 0.2 ? '1' : '0';
  const pg = pr.querySelector('.giorno');
  if (t >= E.trenta + 0.5) pulo(pg, t, E.trenta + 0.5); else pg.style.opacity = '0';
  [...$('#monete').children].forEach((el, i) => {
    const m = MONETE[i], dt = t - E.prezzo - m.atraso, vis = dt > 0 && dt < 1.2 && t < T[6];
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${510 + m.dx * suave(fase(dt, 0, 0.8))}px, ${560 - m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // contatti / share
  const ct = $('#contatti');
  mostrar(ct, t, T[7] + 0.05, R.durata - 0.3, 30);
  const rows = [...ct.querySelectorAll('.r')], evR = [E.bar11 - 0.15, E.negozio11 - 0.15], evI = [E.video12 - 0.05, E.video12 + 0.45];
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
  if (!toc) {
    const rw = bw.getBoundingClientRect();
    if (t >= E.tasto - 0.3 && t < T[3]) toc = tocco(t, E.tasto - 0.12, { x: rw.left + rw.width / 2, y: rw.top + rw.height / 2 });
  }
  if (!toc) $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.video12 + 0.1, 0.9);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.video12 - 0.6 - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${800 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'pop', { vol: 0.6, tono: 0.8 }); add(0.02, 'vento', { dur: 1.5, vol: 0.18 }); add(E.caffe, 'ding', { vol: 0.45, tono: 1.2 });
  add(E.euro - 0.15, 'pop', { vol: 0.6 }); add(E.venti, 'coin', { vol: 0.65 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.n40, 'coin', { vol: 0.65, tono: 1.15 }); add(E.invece - 0.1, 'stamp', { vol: 0.6 }); add(E.invece, 'ding', { vol: 0.5, tono: 1.25 });
  add(T[1] + 0.1, 'riser', { dur: 1.2, vol: 0.35 }); add(E.qui - 0.2, 'pop', { vol: 0.65, tono: 1.1 }); add(E.qui, 'scintilla', { vol: 0.5 });
  add(E.citta3 - 0.25, 'pop', { vol: 0.55, tono: 1.2 });
  add(T[2] + 0.05, 'select', { vol: 0.55 }); add(E.instagram - 0.15, 'pop', { vol: 0.5, tono: 1.1 }); add(E.whatsapp - 0.15, 'pop', { vol: 0.5, tono: 1.2 });
  add(E.tasto - 0.12, 'tap', { vol: 0.8 }); add(E.tasto + 0.25, 'notifica', { vol: 0.55 });
  for (let t = E.n2000 - 0.2, j = 0; t < E.n2000 + 0.7; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n2000 + 0.7, 'coin', { vol: 0.6 });
  for (let t = E.video8, j = 0; t < E.milioni + 0.2; t += 0.06, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 12) * 0.05 });
  add(E.milioni + 0.2, 'boom', { vol: 0.5 }); add(E.milioni + 0.22, 'scintilla', { vol: 0.5 });
  add(E.prezzo - 0.15, 'pop', { vol: 0.6 }); add(E.prezzo + 0.2, 'coin', { vol: 0.7 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.prezzo + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  add(E.trenta + 0.5, 'pop', { vol: 0.5, tono: 1.2 });
  add(E.pochi - 0.04, 'boom', { vol: 0.75 }); add(E.pochi - 0.03, 'stamp', { vol: 0.85 });
  add(T[7] + 0.05, 'select', { vol: 0.5 }); add(E.bar11 - 0.15, 'pop', { vol: 0.55, tono: 1.05 }); add(E.negozio11 - 0.15, 'pop', { vol: 0.55, tono: 1.2 });
  [E.video12 - 0.05, E.video12 + 0.45].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.12, 'ding', { vol: 0.55, tono: 1.2 + i * 0.1 }); });
  add(E.video12 + 0.1, 'whoosh', { vol: 0.6, dur: 0.6 }); add(E.video12 + 0.6, 'scintilla', { vol: 0.5 });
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
  const sc = $('#scheda');
  sc.querySelector('.n').textContent = c.nome;
  sc.querySelector('.c').textContent = R.negozio_citta;
  if (c.logo) sc.querySelector('img').src = c.logo; else sc.querySelector('img').style.display = 'none';
  $('#etichetta b').textContent = c.nome;
  $('#etichetta small').textContent = '📍 NELLA SUA CITTÀ';
  $('#monete').innerHTML = MONETE.map(() => '<i>💶</i>').join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '☕', '💛', '🧡'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['📍 LA TUA <span class="g">ATTIVITÀ</span>', 300, 110, E.attivita - 0.05, T[2], -3],
    ['🚀 OLTRE 2 <span class="g">MILIONI</span>', 760, 110, E.milioni + 0.15, T[5], 3],
    ['⚠️ POCHI <span class="g">POSTI</span>', 600, 140, E.pochi - 0.05, T[7], -3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#titolo', '#confronto', '#pin', '#etichetta', '#scheda', '#msg', '#cvis', '#cview', '#prezzo', '#contatti', '#aereo', '#monete']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · ${c.nome} lote ${c.lote} logo ${c.logo ? 'sim' : '-'}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
