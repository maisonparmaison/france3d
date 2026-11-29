// Reel 42 "indovina" (10/11): interação — quiz "indovina la città" com 3 indizi (Liguria sul mare · vicinissima alle Cinque Terre
// ma non è una di loro · grotta di Byron), ieri sera la prima casa + fondatore, scrivi nei commenti senza guardare gli altri,
// soluzione domani nel prossimo reel, puoi essere tu il primo, like + risposta. A resposta (Portovenere) NUNCA aparece escrita.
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
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);
const digita = (t, ini, dur, txt) => [...txt].slice(0, Math.floor(clamp((t - ini) / dur) * [...txt].length)).join('');

let D, mappa, citta, R, E, chaves, stampi = [], LIG = [], LIGc, CT5, PV, CASA, terre = [], stelle = [];
const INDIZI = [['🌊', 'È in <span class="g">Liguria</span>,<br>sul mare'], ['🏞️', 'Vicinissima alle<br><span class="g">Cinque Terre</span>…<br>ma non è una di loro!'],
  ['✒️', 'Ha una <span class="g">grotta</span><br>dedicata al poeta<br>inglese <span class="g">Byron</span>']];
const ALTRI = [['🧑', '@giulia_rm', 'È sicuramente…'], ['👩', '@marco.88', 'Facile, è…'], ['🧔', '@sara_pz', 'Ci sono stata! È…']];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: indizio 1 · indizio 2 · indizio 3 · ieri sera · hai capito · soluzione domani · puoi essere tu · like
const TAGLI = () => [E.p3, E.p4, E.p6, E.p7, E.p9, E.p12, E.p13, E.p15].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const Q = (o, az, perto = 1, giu = 0.2) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu });
  const C = (c, dist, az, giu = 0.14) => ({ x: c.x, z: c.z, dist: dP * dist, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.9, 0.08)),
    ...cena(T[0], T[1], C(LIGc, 0.3, -0.2, 0.0), C(LIGc, 0.22, 0.1, 0.0)),
    ...cena(T[1], T[2], C(CT5, 0.07, -0.3, 0.02), C(CT5, 0.04, 0.1, 0.02)),
    ...cena(T[2], T[3], C(PV, 0.11, 0.4, -0.02), C(PV, 0.07, 0.8, -0.02)),
    ...cena(T[3], T[4], Q(CASA, -0.5, 3.2), Q(CASA, 0.2, 2.0)),
    ...cena(T[4], T[5], paese(0.95, -0.12, 0.15), paese(0.86, 0.1, 0.15)),
    ...cena(T[5], T[6], paese(0.9, 0.2, 0.15), paese(0.82, 0.05, 0.15)),
    ...cena(T[6], T[7], paese(0.98, -0.1, 0.15), paese(0.85, 0.12, 0.15)),
    [T[7], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.tre, E.bravi, E.liguria, E.cinque, E.non5, E.byron, E.prima7, E.fondatore, E.guardare, E.domani, E.tu, E.like];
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
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function disegnaPunti(t) {
  const T = TAGLI(), cv = $('#punti'), g = cv.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  if (t < E.liguria - 0.15 || t >= T[1]) return;
  g.globalAlpha = fase(t, E.liguria - 0.15, 0.3) * (1 - fase(t, T[1] - 0.2, 0.2));
  const pulsa = 1 + 0.35 * Math.max(0, Math.sin((t - E.liguria) * 6));
  g.fillStyle = '#FFC93C';
  for (const c of LIG) {
    const p = projetar(c.x, c.y, c.z);
    if (!p.ok || p.x < -10 || p.x > 1090 || p.y < -10 || p.y > 1930) continue;
    g.beginPath(); g.arc(p.x, p.y, 6 * pulsa, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // título
  const tit = $('#titolo');
  const cenas = [[0.05, T[0], ['INDOVINA', 'LA CITTÀ 🔍']], [T[4], E.scrivilo - 0.1, ['🤔 HAI', 'CAPITO?']], [T[6], T[7], ['⭐ IL PRIMO', 'PUOI ESSERE TU']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  tit.querySelector('.t1').style.transform = `scale(${batida(t, E.citta0) * batida(t, E.capito)})`;
  // 3 cartas viradas
  [...$('#carte').children].forEach((el, i) => {
    const ini = E.tre - 0.15 + i * 0.12;
    if (t >= ini && t < T[0]) { pulo(el, t, ini, `rotate(${(i - 1) * 5}deg) scale(${batida(t, E.bravi + i * 0.08)})`); el.style.opacity = String(1 - fase(t, T[0] - 0.2, 0.2)); } else el.style.opacity = '0';
  });
  // carta grande do indício (vira)
  const gr = $('#grande'), ci = [[T[0], T[1]], [T[1], T[2]], [T[2], T[3]]].findIndex(([a, b]) => t >= a && t < b);
  if (ci >= 0) {
    const ini = [T[0], T[1], T[2]][ci], fim = [T[1], T[2], T[3]][ci], k = suave(fase(t, ini + 0.05, 0.4));
    gr.style.opacity = String(1 - fase(t, fim - 0.15, 0.15));
    gr.style.transform = `perspective(1400px) rotateY(${(1 - k) * 90}deg) scale(${0.9 + 0.1 * k})`;
    gr.querySelector('.h').textContent = `INDIZIO ${ci + 1}/3`;
    gr.querySelector('.e').textContent = INDIZI[ci][0];
    gr.querySelector('.x').innerHTML = INDIZI[ci][1];
    gr.querySelector('.e').style.transform = `scale(${batida(t, [E.mare, E.terre, E.byron][ci])})`;
  } else gr.style.opacity = '0';
  disegnaPunti(t);
  // Cinque Terre: chips → ❌
  terre.forEach((tr, i) => {
    const ini = E.cinque - 0.1 + i * 0.15;
    if (t < ini || t >= T[2]) { tr.el.style.opacity = '0'; return; }
    const no = t >= E.non5 - 0.05 + i * 0.1;
    tr.el.querySelector('.box').innerHTML = `${no ? '<span class="no">❌</span> ' : '📍 '}${esc(tr.nome)}`;
    tr.el.className = no ? 'x' : '';
    pulo(tr.el, t, ini, `scale(${batida(t, E.non5 - 0.05 + i * 0.1)})`);
    tr.el.style.opacity = String(1 - fase(t, T[2] - 0.2, 0.2));
  });
  // ieri sera: etiqueta do fondatore (sem nome da cidade)
  const et = $('#etichetta');
  if (t >= E.fondatore - 0.4 && t < T[4]) {
    const p = projetar(CASA.p.x, CASA.topo, CASA.p.z), k = ressalto(fase(t, E.fondatore - 0.4, 0.35));
    et.style.opacity = p.ok ? String(1 - fase(t, T[4] - 0.2, 0.2)) : '0';
    et.style.transform = `translate(${clamp(p.x, 330, 750)}px, ${clamp(p.y - 30, 900, 1250)}px) scale(${(0.4 + 0.6 * k) * batida(t, E.fondatore)})`;
  } else et.style.opacity = '0';
  const lu = $('#luna');
  if (t >= T[3] && t < T[4]) { pulo(lu, t, T[3] + 0.05, `rotate(${Math.sin(t * 2) * 8}deg)`); lu.style.opacity = String(1 - fase(t, T[4] - 0.2, 0.2)); } else lu.style.opacity = '0';
  // seu comentário + os dos outros (borrados)
  const cm = $('#comm');
  const fasiC = [[E.scrivilo - 0.1, T[5], E.commenti10 - 0.1, 0.6, '🤫 Ce l\'ho!'], [E.scrivi16 - 0.1, R.durata - 0.35, E.risposta - 0.5, 0.8, 'Facile! È ███████ 🤫']];
  const fc = fasiC.find(([a, b]) => t >= a && t < b);
  if (fc) { mostrar(cm, t, fc[0], fc[1], 30); cm.querySelector('.txt').textContent = digita(t, fc[2], fc[3], fc[4]); cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0'; } else cm.style.opacity = '0';
  cm.style.top = t >= T[7] ? '820px' : '420px';
  [...$('#altri').children].forEach((el, i) => {
    const ini = E.senza - 0.1 + i * 0.12;
    if (t >= ini && t < T[5]) { pulo(el, t, ini); el.style.opacity = String(1 - fase(t, T[5] - 0.2, 0.2)); } else el.style.opacity = '0';
  });
  // domani
  const dm = $('#domani');
  mostrar(dm, t, T[5] + 0.05, T[6], 30);
  dm.querySelector('.e').style.transform = `scale(${batida(t, E.domani)}) rotate(${t >= E.domani && t < E.domani + 0.4 ? Math.sin(t * 60) * 8 : 0}deg)`;
  // estrelas (cidades fundadas recentemente)
  stelle.forEach((s, i) => {
    const ini = T[6] + 0.15 + i * 0.04;
    if (t < ini || t >= T[7]) { s.el.style.opacity = '0'; return; }
    const p = projetar(s.x, mappa.altura(s.x, s.z) + 0.02, s.z), k = ressalto(fase(t, ini, 0.3));
    s.el.style.opacity = p.ok ? String(1 - fase(t, T[7] - 0.2, 0.2)) : '0';
    s.el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${0.3 + 0.7 * k})`;
  });
  // like
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[7], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[7] && t < E.scrivi16) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${400 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'whoosh', { vol: 0.4, dur: 0.5 }); add(0.05, 'pop', { vol: 0.5, tono: 0.8 }); add(E.citta0, 'ding', { vol: 0.5, tono: 1.1 });
  [0, 1, 2].forEach(i => add(E.tre - 0.15 + i * 0.12, 'flap', { vol: 0.45 }));
  add(E.bravi - 0.04, 'stamp', { vol: 0.75 }); add(E.bravi, 'scintilla', { vol: 0.45 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  [T[0], T[1], T[2]].forEach((tc, i) => { add(tc + 0.05, 'flap', { vol: 0.6 }); add(tc + 0.4, 'select', { vol: 0.45, tono: 1 + i * 0.1 }); });
  add(E.liguria - 0.15, 'scintilla', { vol: 0.5 }); add(E.mare, 'bolla', { vol: 0.5 });
  [0, 1, 2].forEach(i => add(E.cinque - 0.1 + i * 0.15, 'pop', { vol: 0.5, tono: 1 + i * 0.08 }));
  [0, 1, 2].forEach(i => add(E.non5 - 0.05 + i * 0.1, 'stamp', { vol: 0.55 }));
  add(E.byron - 0.03, 'ding', { vol: 0.5, tono: 1.2 }); add(E.grotta, 'vento', { dur: 1.4, vol: 0.35 });
  add(T[3] + 0.05, 'scintilla', { vol: 0.4, tono: 0.8 });
  add(E.prima7 - 0.04, 'stamp', { vol: 0.8 }); add(E.fondatore - 0.4, 'pop', { vol: 0.55, tono: 1.1 }); add(E.fondatore, 'ding', { vol: 0.5, tono: 1.2 });
  add(E.capito - 0.1, 'riser', { dur: 0.5, vol: 0.3 }); add(E.capito + 0.3, 'pop', { vol: 0.5, tono: 1.2 });
  add(E.scrivilo - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 8; i++) add(E.commenti10 - 0.1 + i * 0.075, 'tasto', { vol: 0.38, tono: 1 + (i % 3) * 0.08 });
  [0, 1, 2].forEach(i => add(E.senza - 0.1 + i * 0.12, 'bolla', { vol: 0.4, tono: 0.9 + i * 0.1 }));
  add(E.guardare - 0.04, 'boom', { vol: 0.7 }); add(E.guardare - 0.03, 'stamp', { vol: 0.8 });
  add(T[5] + 0.05, 'flap', { vol: 0.5 }); add(E.domani, 'tick', { vol: 0.4 }); add(E.domani + 0.1, 'tick', { vol: 0.4, tono: 0.8 }); add(E.reel, 'ding', { vol: 0.45, tono: 1.0 });
  stelle.forEach((_, i) => { if (i % 2 === 0) add(T[6] + 0.15 + i * 0.04, 'pop', { vol: 0.22, tono: 1 + (i % 8) * 0.05 }); });
  add(E.tu - 0.04, 'boom', { vol: 0.75 }); add(E.tu - 0.03, 'stamp', { vol: 0.85 }); add(E.primo14, 'scintilla', { vol: 0.5 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.scrivi16 - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 10; i++) add(E.risposta - 0.5 + i * 0.08, 'tasto', { vol: 0.38, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const l = D.luoghi.find(x => x.nome === R.citta);
  if (!l) throw new Error(`${R.citta} sem casas`);
  const casa = D.porConta.get(l.fondatore);
  if (!casa) throw new Error('casa do fondatore não encontrada');
  const pc = citta.posCasa(casa);
  CASA = { casa, p: pc, h: ALTURA_NIVEL[casa.livello], topo: mappa.altura(pc.x, pc.z) + 0.08 };
  PV = { x: l.x, z: l.z };
  LIG = D.comuni.filter(c => c.reg === '07').map(c => ({ x: c.x, z: c.z, y: mappa.altura(c.x, c.z) + 0.02 }));
  LIGc = { x: LIG.reduce((a, c) => a + c.x, 0) / LIG.length, z: LIG.reduce((a, c) => a + c.z, 0) / LIG.length };
  const cs = R.terre.map(n => { const c = D.comuni.find(x => x.nome === n); if (!c) throw new Error(n); return c; });
  CT5 = { x: cs.reduce((a, c) => a + c.x, 0) / cs.length, z: cs.reduce((a, c) => a + c.z, 0) / cs.length };
  terre = cs.map(c => { const el = document.createElement('div'); el.innerHTML = '<div class="box"></div>'; $('#terre').appendChild(el); return { x: c.x, z: c.z, nome: c.nome.replace(' al Mare', ''), el }; });
  const novas = [...D.luoghi].filter(x => x.fondatore_ts).sort((a, b) => b.fondatore_ts - a.fondatore_ts).slice(0, 29);
  stelle = novas.map(x => { const el = document.createElement('div'); el.textContent = '⭐'; $('#pins').appendChild(el); return { x: x.x, z: x.z, el }; });
  $('#etichetta b').textContent = `⭐ @${l.fondatore}`;
  $('#altri').innerHTML = ALTRI.map(([av, n, tx], i) => `<div class="c"><div class="av" style="background:${['#FFB4C8', '#B8E1FF', '#C9F2C0'][i]}">${av}</div><div class="t"><small>${esc(n)}</small><span>${esc(tx)} ████████</span></div></div>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['🧠 SOLO I PIÙ<br><span class="g">BRAVI</span>', 960, 110, E.bravi - 0.05, T[0], -3],
    ['🏠 LA PRIMA<br><span class="g">CASA</span>', 230, 120, E.prima7 - 0.05, T[4], -3],
    ['🙈 NON <span class="g">SBIRCIARE!</span>', 1190, 96, E.guardare - 0.05, T[5], 3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#titolo', '#grande', '#altri', '#domani', '#comm', '#like', '#etichetta', '#luna', '#terre']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · ${l.nome} @${l.fondatore} liv ${casa.livello} · liguria ${LIG.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
