// Reel 31 "ierioggi" (07/11): notícias em cartões que viram de IERI (noite) para OGGI (dia) — casas 28.166 → 28.578 (+412,
// +27 cidades com alfinetes reais), Roma × Napoli 22 → 6 casas de distância, corrida: ieri Leo +25 → oggi o Presidente +290,
// pódio com @brg_marco novo, derby Torino +173 → +405 (2.756 × 2.351), domani 21:00 si vota, like + comentário. Loop.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE } from '../js/citta.js';
import { ALTURA_NIVEL } from '../js/modelli.js';
import { costruisci } from '../js/decori.js';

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

let D, mappa, citta, R, E, N, chaves, deco = [], etichette = [], stampi = [], casas = {}, pins = [], L = {}, SEG = [];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
function decorare(conta, extra) {
  const casa = D.porConta.get(conta);
  if (!casa) throw new Error(`@${conta} não está no mapa`);
  const l = D.luoghi[casa.luogo];
  citta.nascoste.add(conta); citta.cache.delete(l.id); citta.ultimo = null;
  const o = costruisci(D, citta, () => !!mappa.notte, casa, { squadra: null, extra: new Set(extra) });
  citta.grupo.add(o.g);
  deco.push(o);
  return { casa, l, o, p: citta.posCasa(casa), topo: casa.y + (o.pilha + 0.3) * LOTE, h: ALTURA_NIVEL[casa.livello] };
}
const luogoDi = nome => { const l = D.luoghi.find(x => x.nome === nome); if (!l) throw new Error(`${nome} sem casas`); return l; };
const TAGLI = () => [E.p1, E.p7, E.p8, E.p11, E.p12, E.p15, E.p17, E.p20, E.p21, E.p22].map(x => x - 0.1);

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const C = (l, dist, az, giu = 0.18) => ({ x: l.x, z: l.z, dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: o.h > 1.5 ? 0.28 : 0.08 });
  const T = TAGLI(), V = casas.vinc, P = casas.pres, M = casas.terzo;
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.1, -0.12);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.95, 0.05)),
    ...cena(T[0], T[1], paese(0.9, 0.2, 0.15), paese(0.74, 0.02, 0.15)),
    ...cena(T[1], T[2], C(L.roma, 3.2, -0.4), C(L.roma, 2.4, 0.1)),
    ...cena(T[2], T[3], C(L.napoli, 3.0, 0.5), C(L.napoli, 2.0, 1.0)),
    ...cena(T[3], T[4], { ...Q(V, -0.6, 1.6), giu: 0.1 }, Q(V, 0.2, 1.1)),
    ...cena(T[4], T[5], { ...Q(P, -0.5, 1.8), giu: 0.1 }, Q(P, 0.4, 1.2)),
    ...cena(T[5], T[6], { ...Q(M, -0.5, 1.7), giu: 0.1 }, Q(M, 0.3, 1.1)),
    ...cena(T[6], T[7], C(L.torino, 3.2, 0.6), C(L.torino, 2.0, 1.2)),
    ...cena(T[7], T[8], C(L.napoli, 2.8, -0.3), C(L.napoli, 2.2, 0.1)),
    ...cena(T[8], T[9], paese(1.0, -0.15), paese(0.9, 0.05)),
    [T[9], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (p, q) => p + (q - p) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const imp = [E.c578, E.q412, E.sei, E.d290, E.marco, E.vola, E.ventuno, E.like];
  const tremor = imp.reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

function projetar(x, y, z) { const p = new THREE.Vector3(x, y, z).project(mappa.camera); return { x: (p.x + 1) / 2 * 1080, y: (1 - p.y) / 2 * 1920, ok: p.z < 1 && p.z > -1 }; }
function novaEtichetta(html) { const el = document.createElement('div'); el.className = 'cartello'; el.innerHTML = html; $('#etichette').appendChild(el); return el; }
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
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const pinIni = i => E.c27 - 0.1 + i * Math.min(0.03, 1.0 / Math.max(1, pins.length));

function quadro(t) {
  camera(t);
  for (const o of deco) o.anima(t * 1000);
  const T = TAGLI();
  const impactos = [E.c578, E.q412, E.sei, E.d290, E.marco, E.vola, E.ventuno, E.like];
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // ieri = noite; oggi = dia
  const sg = SEG.find(x => t >= x.ini - 0.1 && t < x.fim - 0.1);
  const ehIeri = t < T[0] || (sg && t < sg.flip);
  $('#notte').style.opacity = ehIeri ? '1' : '0';
  $('#tg .ieri').classList.toggle('on', !!ehIeri);
  $('#tg .oggi').classList.toggle('on', !!sg && t >= sg.flip);
  // título de abertura
  const tit = $('#titolo');
  if (t < T[0]) { mostrar(tit, t, 0, T[0], 20); tit.querySelector('.t1').textContent = '🌙 MENTRE DORMIVI'; tit.querySelector('.t2').textContent = t >= E.cambiata - 0.3 ? "L'ITALIA È CAMBIATA" : ''; } else tit.style.opacity = '0';
  // cartão IERI → OGGI
  const ca = $('#carta'), inn = ca.querySelector('.in');
  if (sg) {
    mostrar(ca, t, sg.ini - 0.1, sg.fim - 0.1, 30);
    const kf = fase(t, sg.flip - 0.15, 0.3), oggi = kf >= 0.5;
    inn.style.transform = `scaleY(${Math.max(0.02, Math.abs(Math.cos(Math.PI * kf)))})`;
    ca.classList.toggle('oggi', oggi);
    const d = oggi ? sg.oggi : sg.ieri;
    ca.querySelector('.lbl').textContent = oggi ? '☀️ OGGI' : '🌙 IERI';
    const n = sg.conta ? (oggi ? conta(t, sg.flip + 0.3, 1.1, d.n, sg.ieri.n) : conta(t, sg.ini, 0.9, d.n, 0)) : d.n;
    ca.querySelector('.n').textContent = typeof n === 'number' ? num(n) : n;
    ca.querySelector('.n').style.transform = `scale(${batida(t, oggi ? (sg.batOggi ?? sg.flip + 0.2) : sg.ini + 0.4)})`;
    ca.querySelector('.s').textContent = d.s;
    ca.querySelector('.x').textContent = d.x ?? '';
  } else ca.style.opacity = '0';
  // +412 / +27 città
  const b1 = $('#b1'), b2 = $('#b2');
  if (t >= E.q412 - 0.05 && t < T[1]) pulo(b1, t, E.q412 - 0.05, `scale(${batida(t, E.q412)})`); else b1.style.opacity = '0';
  if (t >= E.c27 - 0.05 && t < T[1]) pulo(b2, t, E.c27 - 0.05, `scale(${batida(t, E.c27)})`); else b2.style.opacity = '0';
  pins.forEach((pn, i) => {
    const vis = t >= pinIni(i) && t < T[1];
    if (!vis) { pn.el.style.opacity = '0'; return; }
    const p = projetar(pn.x, pn.y, pn.z), k = ressalto(fase(t, pinIni(i), 0.3));
    pn.el.style.opacity = p.ok ? '1' : '0';
    pn.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(-45deg) scale(${0.3 + 0.7 * k})`;
  });
  // pódio
  const po = $('#podio'), rr = po.querySelectorAll('.r');
  mostrar(po, t, T[5], T[6], 20);
  pulo(rr[0], t, E.p15); pulo(rr[1], t, E.p15 + 0.25); pulo(rr[2], t, E.marco - 0.05, t >= E.marco ? `scale(${batida(t, E.marco + 0.1)})` : '');
  // derby
  const dz = $('#derby');
  mostrar(dz, t, E.t2756 - 0.1, T[8]);
  const nd = dz.querySelectorAll('.n');
  nd[0].textContent = num(conta(t, E.t2756 - 0.1, 0.8, N.torino, 0)); nd[1].textContent = t >= E.n2351 - 0.2 ? num(conta(t, E.n2351 - 0.2, 0.8, N.napoliD, 0)) : '?';
  dz.querySelector('.a').style.boxShadow = t >= E.n2351 + 0.6 ? 'inset 0 0 0 10px #FFC93C' : '';
  // domani
  const vo = $('#voto');
  mostrar(vo, t, T[8], T[9], 40);
  vo.querySelector('.ore').style.transform = `scale(${batida(t, E.ventuno)})`;
  pulo(vo.querySelector('.t'), t, E.vota - 0.05);
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), k = ressalto(fase(t, e.ini, 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${k})`;
  }
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[9], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) * (1 + 0.04 * Math.sin((t - E.like) * 8)) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[9] && t < E.commenti) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${450 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  const cm = $('#comm');
  mostrar(cm, t, E.p23 - 0.05, R.durata - 0.35);
  cm.querySelector('.txt').textContent = digita(t, E.commenti, 0.9, 'Vince Termoli! 🔥👑');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'vento', { vol: 0.3, dur: 1.4 }); add(0.05, 'ding', { vol: 0.4, tono: 0.9 }); add(E.cambiata, 'ding', { vol: 0.45, tono: 1.3 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.32, tono: 0.7 }); });
  // viradas IERI → OGGI
  SEG.forEach(sg => { add(sg.flip - 0.15, 'flap', { vol: 0.7 }); add(sg.flip + 0.05, 'whoosh', { vol: 0.35, dur: 0.25 }); add(sg.flip + 0.15, 'scintilla', { vol: 0.45 }); });
  for (let t = E.p1, k = 0; t < E.p1 + 0.9; t += 0.07, k++) add(t, 'tick', { vol: 0.17, tono: 0.85 + k * 0.04 });
  for (let t = E.p3 + 0.15, k = 0; t < E.p3 + 1.4; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.95 + k * 0.03 });
  add(E.c578, 'stamp', { vol: 0.75 });
  add(E.q412 - 0.04, 'boom', { vol: 0.7 }); add(E.q412 - 0.03, 'stamp', { vol: 0.85 }); add(E.q412, 'coin', { vol: 0.5 });
  add(E.c27 - 0.04, 'stamp', { vol: 0.8 }); pins.forEach((_, i) => { if (i % 2 === 0) add(pinIni(i), 'pop', { vol: 0.2, tono: 0.95 + (i % 8) * 0.05 }); });
  add(E.ventidue, 'coin', { vol: 0.45 });
  add(E.sei - 0.36, 'silenzio', { dur: 0.3 }); add(E.sei - 0.04, 'boom', { vol: 0.85 }); add(E.sei - 0.03, 'stamp', { vol: 0.9 });
  add(E.grande, 'scintilla', { vol: 0.45 });
  add(E.leo, 'ding', { vol: 0.45, tono: 1.2 }); add(E.superato, 'whoosh', { vol: 0.35, dur: 0.35 });
  add(E.risposto - 0.3, 'riser', { dur: 0.3, vol: 0.45 }); add(E.risposto, 'stamp', { vol: 0.8 });
  for (let t = E.d290 - 0.4, k = 0; t < E.d290; t += 0.06, k++) add(t, 'tick', { vol: 0.2, tono: 0.85 + k * 0.05 });
  add(E.d290 - 0.04, 'boom', { vol: 0.85 }); add(E.d290 - 0.03, 'stamp', { vol: 0.9 }); add(E.d290 + 0.05, 'coin', { vol: 0.55 });
  add(E.p15, 'pop', { vol: 0.6, tono: 1.0 }); add(E.p15 + 0.25, 'pop', { vol: 0.6, tono: 1.15 });
  add(E.marco - 0.05, 'boom', { vol: 0.7 }); add(E.marco - 0.04, 'stamp', { vol: 0.85 }); add(E.marco + 0.1, 'scintilla', { vol: 0.5 });
  add(E.derby, 'fischio', { vol: 0.35, dur: 0.4 });
  add(E.vola - 0.3, 'riser', { dur: 0.3, vol: 0.45 }); add(E.vola, 'whoosh', { vol: 0.5, dur: 0.5 });
  for (let t = E.t2756 - 0.1, k = 0; t < E.t2756 + 0.7; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  add(E.t2756 + 0.7, 'coin', { vol: 0.5 });
  for (let t = E.n2351 - 0.2, k = 0; t < E.n2351 + 0.6; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  add(E.n2351 + 0.6, 'flap', { vol: 0.5 }); add(E.bastati, 'stamp', { vol: 0.6 });
  add(E.domani, 'ding', { vol: 0.5, tono: 1.0 }); add(E.ventuno, 'ding', { vol: 0.5, tono: 1.25 }); add(E.vota - 0.04, 'stamp', { vol: 0.8 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  for (let i = 0; i < 10; i++) add(E.commenti + i * 0.09, 'tasto', { vol: 0.42, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi; N = R.num;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  const pres = D.snap.cariche.presidente.conta;
  casas.vinc = decorare(R.sfidante, R.premio);
  casas.pres = decorare(pres, []);
  casas.terzo = decorare(R.terzo, []);
  citta.atualizar?.(true);
  L = { roma: luogoDi('Roma'), napoli: luogoDi('Napoli'), torino: luogoDi('Torino') };
  SEG = [
    { ini: E.p1, flip: E.p3, fim: E.p7, conta: true, batOggi: E.c578 + 1.0, ieri: { n: N.case_ieri, s: '🏠 case sulla mappa' }, oggi: { n: N.case_oggi, s: '🏠 case sulla mappa' } },
    { ini: E.p7, flip: E.p8, fim: E.p11, batOggi: E.sei, ieri: { n: N.gap_ieri, s: 'case tra Roma e Napoli', x: '🏛️ Roma davanti' }, oggi: { n: N.gap_oggi, s: 'case tra Roma e Napoli', x: `🏛️ Roma ${N.roma} · 🌋 Napoli ${N.napoli}` } },
    { ini: E.p11, flip: E.p12, fim: E.p15, batOggi: E.d290, ieri: { n: `+${N.sfid_ieri}`, s: '😎 Leo davanti', x: 'al Presidente' }, oggi: { n: `+${N.pres_oggi}`, s: '👑 il Presidente risponde', x: 'torna primo' } },
    { ini: E.p17, flip: E.vola - 0.05, fim: E.p21, ieri: { n: `+${N.derby_ieri}`, s: '🐂 Torino avanti', x: 'nel derby con Napoli' }, oggi: { n: `+${N.torino - N.napoliD}`, s: '🐂 Torino vola', x: 'nel derby con Napoli' } },
  ];
  $('#b1 span').textContent = `+${N.nuove} CASE`;
  $('#b2 span').textContent = `📍 +${N.citta} CITTÀ NUOVE`;
  const rr = $('#podio').querySelectorAll('.r'), nomeL = c => esc(c.l.nome);
  rr[0].querySelector('b').innerHTML = `@${esc(pres)}<small>📍 ${nomeL(casas.pres)} · 👑 Presidente</small>`; rr[0].querySelector('em').textContent = num(N.presidente);
  rr[1].querySelector('b').innerHTML = `@${esc(R.sfidante)}<small>📍 ${nomeL(casas.vinc)}</small>`; rr[1].querySelector('em').textContent = num(N.sfidante);
  rr[2].querySelector('b').innerHTML = `@${esc(R.terzo)}<span class="tag">NUOVO</span><small>📍 ${nomeL(casas.terzo)}</small>`; rr[2].querySelector('em').textContent = num(N.terzo);
  const novas = D.luoghi.filter(l => l.fondatore_ts > Date.parse(R.desde));
  pins = novas.map(l => { const el = document.createElement('div'); $('#pins').appendChild(el); return { x: l.x, y: mappa.altura(l.x, l.z) + 0.02, z: l.z, el }; });
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [['🌋 NAPOLI<br><span class="g">QUASI PRIMA</span>', 900, 104, E.napoli10 - 0.05, T[3], -3]]
    .map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  etichette.push({ el: novaEtichetta(`<div class="box oro"><b>😎 @${esc(R.sfidante)}</b><em>📍 ${nomeL(casas.vinc).toUpperCase()}</em></div><div class="freccia"></div>`), p: casas.vinc.p, y: casas.vinc.topo, vis: t => t >= E.leo - 0.1 && t < T[4], ini: E.leo - 0.1 });
  etichette.push({ el: novaEtichetta(`<div class="box oro"><b>👑 @${esc(pres)}</b><em>📍 ${nomeL(casas.pres).toUpperCase()}</em></div><div class="freccia"></div>`), p: casas.pres.p, y: casas.pres.topo, vis: t => t >= E.andrea - 0.1 && t < T[5], ini: E.andrea - 0.1 });
  etichette.push({ el: novaEtichetta(`<div class="box"><b>🥉 @${esc(R.terzo)}</b><em>📍 ${nomeL(casas.terzo).toUpperCase()}</em></div><div class="freccia"></div>`), p: casas.terzo.p, y: casas.terzo.topo, vis: t => t >= E.marco + 0.2 && t < T[6], ini: E.marco + 0.2 });
  montarChaves();
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const el = document.createElement('div');
      el.className = 'forte';
      el.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      el.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(el);
    }
    for (const x of ['#stampi', '#fisso', '#titolo', '#etichette', '#carta', '#b1', '#b2', '#podio', '#derby', '#tocco', '#cuori', '#notte', '#pins']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · pres @${pres} (${casas.pres.l.nome}, liv ${casas.pres.casa.livello}) · ${R.sfidante} liv ${casas.vinc.casa.livello} · ${R.terzo} (${casas.terzo.l.nome}, liv ${casas.terzo.casa.livello}) · cidades novas ${novas.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
