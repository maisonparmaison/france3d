// Reel 51 "sorpasso" (14/11, vigilia del voto): Andrea (Cagliari) supera Giuseppe (Catanzaro) 2.196 × 2.006; Vincenzo (Villa Literno) +1.125 in poche ore → 1.635;
// domani alle 21 si vota; tutto può cambiare; scrivi «voto» e tagga = +5; manda a un amico che deve votare.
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

let D, mappa, citta, R, E, chaves, stampi = [], CZ, CA, VL;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: classifica (sorpasso) · Giuseppe 2° · il terzo (Vincenzo) · domani 21 · tutto può cambiare · chi vuoi · voto · manda
const TAGLI = () => [E.p1, E.p3, E.p5, E.p9, E.p11, E.p12, E.p13, E.p15].map(x => x - 0.1);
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
    ...cena(T[0], T[1], C(CA, 0.2, 0.3, 0.06), C(CA, 0.1, -0.15, 0.04)),
    ...cena(T[1], T[2], C(CZ, 0.14, -0.3, 0.02), C(CZ, 0.08, 0.15, 0.0)),
    ...cena(T[2], T[3], C(VL, 0.3, 0.25, 0.04), C(VL, 0.06, -0.2, 0.0)),
    ...cena(T[3], T[4], paese(0.95, -0.1, 0.12), paese(0.86, 0.1, 0.12)),
    ...cena(T[4], T[5], paese(0.9, 0.15, 0.12), paese(0.84, -0.1, 0.12)),
    ...cena(T[5], T[6], paese(0.92, 0.1, 0.12), paese(0.88, 0.0, 0.12)),
    ...cena(T[6], T[7], paese(0.9, -0.15, 0.15), paese(0.84, 0.05, 0.15)),
    [T[7], paese(0.85, 0.15, 0.15)], [R.durata - 0.01, paese(0.8, 0.0, 0.15)],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.sorpasso + 0.05, E.primo, E.n2196 + 0.5, E.secondo, E.terzo, E.mille, E.n1635 + 0.5, E.ventuno, E.manca, E.cambiare, E.voto, E.cinque, E.votare];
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
const RAZZI = Array.from({ length: 8 }, (_, i) => ({ x: 120 + ((i * 263) % 840), atraso: i * 0.12 }));
const MEDAGLIE = ['🥇', '🥈', '🥉'];

function podio(t, ini, fim) {
  const pd = $('#podio');
  mostrar(pd, t, ini, fim, 30);
  const k = suave(fase(t, E.primo - 0.2, 0.6));
  const posA = 1 - k, posG = k;
  const valA = t < E.primo ? R.a_da : conta(t, E.primo, E.n2196 - E.primo + 0.5, R.a_pts, R.a_da);
  const valG = t < E.giuseppe && !R.copertina ? R.g_da : R.g_pts;
  const valV = R.copertina ? R.v_pts : t < E.poche ? R.v_da : conta(t, E.poche, E.n1635 - E.poche + 0.4, R.v_pts, R.v_da);
  const righe = [['.a', posA, valA], ['.g', posG, valG], ['.v3', 2, valV]];
  const trema = t >= E.tutto && t < E.cambiare + 0.6;
  righe.forEach(([sel, pos, v], i) => {
    const el = pd.querySelector(sel);
    el.style.top = `${80 + pos * 150}px`;
    el.style.transform = `translateX(${trema ? Math.sin(t * 40 + i * 2) * 10 : 0}px) scale(${sel === '.a' ? batida(t, E.n2196 + 0.5) : 1})`;
    el.style.zIndex = sel === '.a' ? '2' : '1';
    el.querySelector('b').textContent = MEDAGLIE[Math.round(pos)];
    el.querySelector('.v').textContent = num(v);
  });
}

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // SORPASSO (1º quadro)
  const ve = $('#venti');
  if (t < T[0]) { ve.style.opacity = String(1 - fase(t, T[0] - 0.15, 0.15)); ve.style.transform = `scale(${t < 0.05 ? 1 : batida(t, 0.05)}) rotate(-4deg)`; ve.querySelector('span').style.transform = `translateX(${(t * 300) % 200 - 100}px)`; } else ve.style.opacity = '0';
  // classifica
  if (t >= T[0] && t < T[1]) podio(t, T[0], T[1]);
  else if (t >= T[4] && t < T[5]) podio(t, T[4], T[5]);
  else $('#podio').style.opacity = '0';
  // Giuseppe 2°
  const cg = $('#cg');
  mostrar(cg, t, T[1] + 0.05, T[2], 30);
  cg.querySelector('span').innerHTML = `🥈 ${num(R.g_pts)}<small>GIUSEPPE · CATANZARO</small>`;
  cg.querySelector('span').style.transform = `translateY(${t >= E.scende ? suave(fase(t, E.scende, 0.4)) * 30 : 0}px)`;
  // Vincenzo
  const ca = $('#ca');
  mostrar(ca, t, E.vincenzo - 0.1, T[3], 30);
  ca.querySelector('span').innerHTML = `🥉 ${num(t < E.poche ? R.v_da : conta(t, E.poche, E.n1635 - E.poche + 0.4, R.v_pts, R.v_da))}<small>VINCENZO · VILLA LITERNO</small>`;
  ca.querySelector('span').style.transform = `scale(${batida(t, E.n1635 + 0.4)})`;
  [...$('#razzi').children].forEach((el, i) => {
    const r = RAZZI[i], dt = t - E.mille + 0.3 - r.atraso, vis = dt > 0 && dt < 1.4 && t < T[3];
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${r.x}px, ${1250 - dt * 700}px) rotate(-45deg)`;
  });
  // calendário
  const cl = $('#calendario');
  mostrar(cl, t, E.domani - 0.1, T[4], 30);
  cl.style.transform += ` scale(${batida(t, E.ventuno)})`;
  // título
  const tit = $('#titolo');
  if (t >= T[5] && t < T[6]) { mostrar(tit, t, T[5], T[6], 20); tit.querySelector('.t1').innerHTML = 'CHI VUOI COME<br><span class="g">PRESIDENTE?</span> 👑'; } else tit.style.opacity = '0';
  // voto
  [['#comm1', 'voto @' + R.andrea, 0], ['#comm2', 'voto @' + R.giuseppe, 0.6], ['#comm3', 'voto @' + R.vincenzo, 1.2]].forEach(([id, txt, d]) => {
    const el = $(id), ini = E.voto - 0.25 + d;
    mostrar(el, t, ini, T[7], 30);
    const tx = digita(t, ini + 0.1, 0.7, txt);
    el.querySelector('.txt').innerHTML = esc(tx).replace(/(@\S*)/, '<span class="tag">$1</span>');
    el.querySelector('.cur').style.opacity = t < ini + 0.8 && Math.sin(t * 12) > 0 ? '1' : '0';
    const pu = el.querySelector('.piu'), tp = E.cinque - 0.15 + d * 0.25;
    if (t >= tp) pulo(pu, t, tp, `rotate(6deg) scale(${batida(t, tp + 0.2)})`); else pu.style.opacity = '0';
  });
  // share
  const ct = $('#contatti');
  mostrar(ct, t, T[7] + 0.05, R.durata - 0.3, 30);
  const rows = [...ct.querySelectorAll('.r')], evR = [T[7] + 0.35, T[7] + 0.65], evI = [E.amico, E.votare];
  let toc = false;
  rows.forEach((r, i) => {
    if (t >= evR[i]) pulo(r, t, evR[i]); else r.style.opacity = '0';
    const em = r.querySelector('em'), ok = t >= evI[i] + 0.12;
    em.textContent = ok ? 'INVIATO ✅' : 'INVIA';
    em.style.background = ok ? '#2E9B55' : '#3FA9F5';
    em.style.transform = `scale(${batida(t, evI[i] + 0.12)})`;
    const re = em.getBoundingClientRect();
    if (t >= T[7] && !toc) toc = tocco(t, evI[i], { x: re.left + re.width / 2, y: re.top + re.height / 2 });
  });
  if (!toc) $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.votare + 0.15, 0.7);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'whoosh', { vol: 0.7, dur: 0.6 }); add(0.05, 'boom', { vol: 0.7 }); add(0.07, 'stamp', { vol: 0.8 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(T[0] + 0.05, 'select', { vol: 0.5 }); add(E.primo - 0.2, 'whoosh', { vol: 0.6, dur: 0.5 }); add(E.primo + 0.35, 'ding', { vol: 0.6, tono: 1.25 });
  for (let t = E.primo, j = 0; t < E.n2196 + 0.5; t += 0.07, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 12) * 0.05 });
  add(E.n2196 + 0.5, 'coin', { vol: 0.65 }); add(E.n2196 + 0.52, 'scintilla', { vol: 0.5 });
  add(T[1] + 0.05, 'pop', { vol: 0.55 }); add(E.scende, 'pop', { vol: 0.5, tono: 0.6 }); add(E.secondo - 0.04, 'stamp', { vol: 0.7 });
  add(E.terzo - 0.04, 'stamp', { vol: 0.75 }); add(E.vincenzo - 0.1, 'pop', { vol: 0.6, tono: 1.1 });
  add(E.poche, 'riser', { dur: E.n1635 - E.poche, vol: 0.4 });
  for (let t = E.poche, j = 0; t < E.n1635 + 0.4; t += 0.07, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 14) * 0.05 });
  add(E.mille - 0.04, 'stamp', { vol: 0.75 }); add(E.mille, 'whoosh', { vol: 0.5, dur: 0.6 }); add(E.n1635 + 0.4, 'coin', { vol: 0.65 });
  add(E.domani - 0.1, 'pop', { vol: 0.6 }); add(E.ventuno, 'ding', { vol: 0.6, tono: 1.2 }); add(E.manca - 0.04, 'stamp', { vol: 0.75 });
  for (let i = 0; i < 5; i++) add(E.manca + 0.15 + i * 0.25, 'tick', { vol: 0.35, tono: 1 + (i % 2) * 0.2 });
  add(T[4] + 0.05, 'select', { vol: 0.5 }); add(E.tutto, 'rullo', { dur: 1.0, vol: 0.4 }); add(E.cambiare - 0.04, 'stamp', { vol: 0.75 });
  add(T[5], 'ding', { vol: 0.5, tono: 1.1 });
  [0, 0.6, 1.2].forEach((d, i) => { add(E.voto - 0.25 + d, 'notifica', { vol: 0.45, tono: 1 + i * 0.1 }); for (let k = 0; k < 8; k++) add(E.voto - 0.15 + d + k * 0.08, 'tasto', { vol: 0.3, tono: 1 + (k % 3) * 0.08 }); add(E.cinque - 0.15 + d * 0.25, 'coin', { vol: 0.6, tono: 1 + i * 0.1 }); });
  add(T[7] + 0.05, 'select', { vol: 0.5 }); add(T[7] + 0.35, 'pop', { vol: 0.5, tono: 1.05 }); add(T[7] + 0.65, 'pop', { vol: 0.5, tono: 1.2 });
  [E.amico, E.votare].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.12, 'ding', { vol: 0.55, tono: 1.2 + i * 0.1 }); });
  add(E.votare + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const luogo = nome => { const l = D.luoghi.find(x => x.nome === nome); if (!l) throw new Error(`${nome} não está no mapa`); return l; };
  CZ = luogo('Catanzaro'); CA = luogo('Cagliari'); VL = luogo(R.v_citta);
  $('#razzi').innerHTML = RAZZI.map(() => '<i>🚀</i>').join('');
  const T = TAGLI();
  stampi = [
    ['⬇️ <span class="g">SECONDO</span> POSTO', 800, 110, E.secondo - 0.05, T[2], -3],
    ['👀 ATTENZIONE AL <span class="g">TERZO</span>', 330, 96, E.terzo - 0.05, E.vincenzo - 0.1, 3],
    ['⚡ <span class="g">+1.125</span> IN POCHE ORE', 800, 96, E.mille - 0.05, T[3], -3],
    ['⏳ MANCA <span class="g">UN GIORNO</span>', 900, 100, E.manca - 0.05, T[4], 3],
    ['🔀 TUTTO PUÒ <span class="g">CAMBIARE</span>', 900, 96, E.cambiare - 0.05, T[5], -3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#venti', '#titolo', '#cg', '#ca', '#razzi', '#calendario', '#comm1', '#comm2', '#comm3', '#contatti', '#aereo', '#neve']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · VL ${VL.nome}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
