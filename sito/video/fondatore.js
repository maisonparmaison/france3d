// Reel 39 "fondatore" (09/11): interação — 29 cidades fundadas em um dia (estrelas no mapa + 4 nomes), a etiqueta ★ FONDATORE
// sobre Tremezzina, "per sempre", o atto di fondazione, 7.904 comuni × 2.774 ainda vazios (pontos no mapa), busca do seu paese
// → vazio → comenta "paese, regione", chi arriva primo vince, tagga amico +25, corsa al Presidente da zero, like + paese.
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

let D, mappa, citta, R, E, chaves, stampi = [], pins = [], DEMO, VUOTO, VUOTO2, PUNTI = [];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
const TAGLI = () => [E.p2, E.p7, E.p8, E.p10, E.p11, E.p14, E.p15, E.p17, E.p18].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: 0.16 });
  const C = (c, dist, az, giu = 0.14) => ({ x: c.x, z: c.z, dist: dP * dist, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.92, 0.06)),
    ...cena(T[0], T[1], Q(DEMO, -0.6, 3.0), Q(DEMO, 0.2, 1.6)),
    ...cena(T[1], T[2], Q(DEMO, 0.3, 2.0), Q(DEMO, 0.7, 2.6)),
    ...cena(T[2], T[3], paese(1.02, -0.12), paese(0.92, 0.05)),
    ...cena(T[3], T[4], paese(0.9, 0.06), paese(0.8, 0.15)),
    ...cena(T[4], T[5], C(VUOTO, 0.3, -0.3), C(VUOTO, 0.16, 0.1)),
    ...cena(T[5], T[6], C(VUOTO, 0.12, 0.1), C(VUOTO, 0.06, 0.5)),
    ...cena(T[6], T[7], paese(0.85, 0.25, 0.15), paese(0.76, 0.1, 0.15)),
    ...cena(T[7], T[8], paese(0.95, -0.1, 0.15), paese(0.85, 0.1, 0.15)),
    [T[8], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.c29, E.fondatore4, E.sempre, E.atto, E.c7904, E.c2774, E.vuoto, E.vince, E.p25, E.zero, E.like];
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
const pinIni = i => E.c29 - 0.2 + i * 0.045;
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function disegnaPunti(t) {
  const T = TAGLI(), cv = $('#punti'), g = cv.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  if (t < E.c7904 - 0.8 || t >= T[4]) return;
  const vis = fase(t, E.c7904 - 0.8, 0.8) * (1 - fase(t, T[4] - 0.25, 0.25)), rosso = t >= E.mancano - 0.1;
  const pulsa = rosso ? 1 + 0.35 * Math.max(0, Math.sin((t - E.mancano) * 6)) : 1;
  g.globalAlpha = vis;
  for (const c of PUNTI) {
    const p = projetar(c.x, c.y, c.z);
    if (!p.ok || p.x < -10 || p.x > 1090 || p.y < -10 || p.y > 1930) continue;
    if (c.vuoto && rosso) { g.fillStyle = '#E0473C'; g.beginPath(); g.arc(p.x, p.y, 4.2 * pulsa, 0, 6.283); g.fill(); }
    else { g.fillStyle = c.vuoto ? 'rgba(255,255,255,.9)' : 'rgba(255,201,60,.95)'; g.beginPath(); g.arc(p.x, p.y, 3.2, 0, 6.283); g.fill(); }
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
  const cenas = [[E.c29 - 0.15, T[0], [String(R.fondate), 'CITTÀ NUOVE']], [T[7], T[8], ['👑 PRESIDENTE', 'CORSA RIPARTITA']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  tit.querySelector('.t1').style.transform = `scale(${batida(t, E.c29)})`;
  // 29 estrelas
  pins.forEach((pn, i) => {
    const vis = t >= pinIni(i) && t < T[0];
    if (!vis) { pn.el.style.opacity = '0'; return; }
    const p = projetar(pn.x, pn.y, pn.z), k = ressalto(fase(t, pinIni(i), 0.3));
    pn.el.style.opacity = p.ok ? String(1 - fase(t, T[0] - 0.2, 0.2)) : '0';
    pn.el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${0.3 + 0.7 * k})`;
  });
  // nomes
  [...$('#nomi').children].forEach((el, i) => { if (t >= [E.n1, E.n2, E.n3, E.n4][i] - 0.1 && t < T[0]) pulo(el, t, [E.n1, E.n2, E.n3, E.n4][i] - 0.1); else el.style.opacity = '0'; });
  // etiqueta ★ FONDATORE sobre a casa
  const et = $('#etichetta');
  if (t >= E.fondatore2 - 0.1 && t < T[1]) {
    const p = projetar(DEMO.p.x, DEMO.topo, DEMO.p.z), k = ressalto(fase(t, E.fondatore2 - 0.1, 0.35));
    et.style.opacity = p.ok ? String(1 - fase(t, T[1] - 0.2, 0.2)) : '0';
    et.style.transform = `translate(${clamp(p.x, 320, 760)}px, ${clamp(p.y - 30, 700, 1250)}px) scale(${(0.4 + 0.6 * k) * batida(t, E.fondatore4)})`;
    et.querySelector('.stella').style.transform = `scale(${batida(t, E.stella) * batida(t, E.sempre)}) rotate(${t >= E.stella ? (t - E.stella) * 200 % 360 * (t < E.stella + 0.6 ? 1 : 0) : 0}deg)`;
  } else et.style.opacity = '0';
  // alfinete na comuna vazia
  const vp = $('#vuotopin');
  if (t >= T[4] + 0.2 && t < T[6]) {
    const p = projetar(VUOTO.x, mappa.altura(VUOTO.x, VUOTO.z) + 0.02, VUOTO.z), k = ressalto(fase(t, T[4] + 0.2, 0.35));
    vp.style.opacity = p.ok ? String(1 - fase(t, T[6] - 0.2, 0.2)) : '0';
    vp.style.transform = `translate(${clamp(p.x, 300, 780)}px, ${clamp(p.y, 1000, 1280)}px) scale(${(0.4 + 0.6 * k) * (1 + 0.06 * Math.sin(t * 8))})`;
  } else vp.style.opacity = '0';
  // atto di fondazione
  const at = $('#atto');
  if (t >= T[1] && t < T[2]) {
    const k = ressalto(fase(t, T[1], 0.4)), sai = fase(t, T[2] - 0.2, 0.2);
    at.style.opacity = String(1 - sai);
    at.style.transform = `translateY(${(1 - Math.min(1, k)) * -120}px) rotate(${-2 * (2 - Math.min(1, k))}deg) scale(${0.6 + 0.4 * k})`;
  } else at.style.opacity = '0';
  const cd = $('#condividi');
  if (t >= E.condividere - 0.1 && t < T[2]) pulo(cd, t, E.condividere - 0.1, `scale(${batida(t, E.condividere + 0.3)})`); else cd.style.opacity = '0';
  // 7.904 × 2.774
  disegnaPunti(t);
  const k1 = $('#c7904'), k2 = $('#c2774');
  mostrar(k1, t, T[2], T[4], 30); mostrar(k2, t, E.mancano - 0.1, T[4], 30);
  k1.querySelector('span').innerHTML = `${num(conta(t, T[2], E.c7904 - T[2] + 0.2, R.comuni, 0))} <small>COMUNI</small>`;
  k2.querySelector('span').innerHTML = `${num(t >= E.mancano ? conta(t, E.mancano, E.c2774 - E.mancano + 0.2, R.vuoti, 0) : 0)} <small>ANCORA VUOTI</small>`;
  k1.querySelector('span').style.transform = `scale(${batida(t, E.c7904 + 0.2)})`; k2.querySelector('span').style.transform = `scale(${batida(t, E.c2774 + 0.2)})`;
  // busca → vazio → comentário
  const ce = $('#cerca');
  mostrar(ce, t, T[4], T[5], 30);
  ce.querySelector('.barra span').textContent = digita(t, E.cerca, E.sito11 - E.cerca, VUOTO.nome);
  ce.querySelector('.barra i').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  const ri = ce.querySelector('.ris');
  if (t >= E.vuoto - 0.15) pulo(ri, t, E.vuoto - 0.15, `scale(${batida(t, E.vuoto + 0.2)})`); else ri.style.opacity = '0';
  const cm = $('#comm');
  const fasiC = [[E.scrivi13 - 0.1, T[5], E.nome13 - 0.2, 1.0, `${VUOTO.nome}, ${VUOTO.reg}`], [E.taggalo - 0.6, T[7], E.taggalo - 0.45, 0.6, '@amico mettiti sulla mappa! 👋'],
    [E.scrivi18 - 0.1, R.durata - 0.35, E.paese18 - 0.2, 0.7, `${VUOTO2.nome}, ${VUOTO2.reg}`]];
  const fc = fasiC.find(([a, b]) => t >= a && t < b);
  if (fc) {
    mostrar(cm, t, fc[0], fc[1], 30);
    const tx = digita(t, fc[2], fc[3], fc[4]);
    cm.querySelector('.txt').innerHTML = tx.startsWith('@amico') ? `<span class="v">@amico</span>${esc(tx.slice(6))}` : esc(tx);
    cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  } else cm.style.opacity = '0';
  cm.style.top = t >= T[8] ? '820px' : t >= T[6] ? '560px' : '760px';
  // +25
  const p25 = $('#piu25');
  if (t >= E.p25 - 0.15 && t < T[7]) pulo(p25, t, E.p25 - 0.15, `scale(${batida(t, E.p25 + 0.2)})`); else p25.style.opacity = '0';
  // like
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[8], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[8] && t < E.scrivi18) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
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
  add(0, 'whoosh', { vol: 0.4, dur: 0.5 }); add(0.05, 'pop', { vol: 0.5, tono: 0.8 });
  add(E.c29 - 0.04, 'boom', { vol: 0.7 }); add(E.c29 - 0.03, 'stamp', { vol: 0.75 });
  pins.forEach((_, i) => { if (i % 2 === 0) add(pinIni(i), 'pop', { vol: 0.22, tono: 0.95 + (i % 8) * 0.05 }); });
  [E.n1, E.n2, E.n3, E.n4].forEach((n, i) => add(n - 0.1, 'pop', { vol: 0.5, tono: 1 + i * 0.08 }));
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.fondatore2 - 0.1, 'scintilla', { vol: 0.5 }); add(E.casa3, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.fondatore4 - 0.03, 'stamp', { vol: 0.8 }); add(E.fondatore4, 'ding', { vol: 0.5, tono: 1.2 });
  add(E.sempre - 0.04, 'boom', { vol: 0.75 }); add(E.sempre - 0.03, 'stamp', { vol: 0.85 }); add(E.stella, 'scintilla', { vol: 0.6 });
  add(T[1], 'flap', { vol: 0.75 }); add(E.atto, 'ding', { vol: 0.5, tono: 1.0 }); add(E.condividere - 0.1, 'notifica', { vol: 0.5 });
  for (let t = T[2] + 0.1, j = 0; t < E.c7904 + 0.2; t += 0.07, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 10) * 0.04 });
  add(E.c7904 + 0.2, 'coin', { vol: 0.55 });
  add(E.mancano - 0.1, 'riser', { dur: 0.6, vol: 0.3 });
  for (let t = E.mancano, j = 0; t < E.c2774 + 0.2; t += 0.07, j++) add(t, 'tick', { vol: 0.18, tono: 1.3 - (j % 10) * 0.03 });
  add(E.c2774 + 0.2, 'boom', { vol: 0.75 }); add(E.c2774 + 0.21, 'stamp', { vol: 0.8 });
  add(E.tuo10 - 0.05, 'stamp', { vol: 0.8 });
  VUOTO.nome.split('').forEach((_, i) => add(E.cerca + i * (E.sito11 - E.cerca) / VUOTO.nome.length, 'tasto', { vol: 0.35, tono: 1 + (i % 3) * 0.08 }));
  add(E.vuoto - 0.15, 'bolla', { vol: 0.6 }); add(E.vuoto + 0.2, 'scintilla', { vol: 0.5 });
  add(E.scrivi13 - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 10; i++) add(E.nome13 - 0.2 + i * 0.1, 'tasto', { vol: 0.38, tono: 1 + (i % 3) * 0.08 });
  add(E.primo, 'fischio', { vol: 0.4, dur: 0.4 }); add(E.vince - 0.04, 'boom', { vol: 0.8 }); add(E.vince - 0.03, 'stamp', { vol: 0.85 });
  add(E.taggalo - 0.6, 'notifica', { vol: 0.5 }); for (let i = 0; i < 8; i++) add(E.taggalo - 0.45 + i * 0.075, 'tasto', { vol: 0.38, tono: 1 + (i % 3) * 0.08 });
  add(E.p25 - 0.15, 'pop', { vol: 0.6, tono: 1.1 }); add(E.p25 + 0.2, 'coin', { vol: 0.65 });
  add(E.corsa, 'fischio', { vol: 0.35, dur: 0.4 }); add(E.zero - 0.04, 'boom', { vol: 0.75 }); add(E.zero - 0.03, 'stamp', { vol: 0.85 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.scrivi18 - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 8; i++) add(E.paese18 - 0.2 + i * 0.085, 'tasto', { vol: 0.38, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const l = D.luoghi.find(x => x.nome === R.citta_demo);
  if (!l) throw new Error(`${R.citta_demo} sem casas`);
  const casa = D.porConta.get(l.fondatore) ?? D.casas.find(c => D.luoghi[c.luogo] === l);
  if (!casa) throw new Error(`casa do fondatore de ${l.nome} não encontrada`);
  const h = ALTURA_NIVEL[casa.livello];
  const pc = citta.posCasa(casa);
  DEMO = { l, casa, h, p: pc, topo: mappa.altura(pc.x, pc.z) + 0.08 };
  const regN = c => D.regPorCod.get(c.reg)?.nome ?? '';
  const vuoti = D.comuni.filter(c => !c.luogo && c.nome.length <= 12 && !/[\/-]/.test(c.nome)).sort((a, b) => (b.pop ?? 0) - (a.pop ?? 0));
  VUOTO = { ...vuoti[0], reg: regN(vuoti[0]) };
  VUOTO2 = { ...vuoti[3], reg: regN(vuoti[3]) };
  PUNTI = D.comuni.map(c => ({ x: c.x, z: c.z, y: mappa.altura(c.x, c.z) + 0.02, vuoto: !c.luogo }));
  const novas = [...D.luoghi].filter(x => x.fondatore_ts).sort((a, b) => b.fondatore_ts - a.fondatore_ts).slice(0, R.fondate);
  pins = novas.map(x => { const el = document.createElement('div'); el.textContent = '⭐'; $('#pins').appendChild(el); return { x: x.x, y: mappa.altura(x.x, x.z) + 0.02, z: x.z, el }; });
  $('#nomi').innerHTML = R.nomi.map(n => `<div><b>⭐</b> ${esc(n)}</div>`).join('');
  $('#etichetta b').textContent = `@${l.fondatore}`;
  $('#vuotopin b').textContent = `📍 ${VUOTO.nome}`;
  const quando = new Date(l.fondatore_ts).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', year: 'numeric' });
  $('#atto .citta').textContent = l.nome;
  $('#atto p').textContent = `Il ${quando} è stata costruita la prima casa di ${l.nome}: da oggi la città ha un fondatore.`;
  $('#atto .sig').textContent = `★ @${l.fondatore}`;
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['🏠 LA PRIMA<br><span class="g">CASA</span>', 260, 120, E.casa3 - 0.05, E.fondatore4 - 0.1, -3],
    ['⭐ PER<br><span class="g">SEMPRE</span>', 260, 140, E.sempre - 0.05, T[1], 3],
    ['📍 FORSE ANCHE<br><span class="g">IL TUO?</span>', 640, 110, E.tuo10 - 0.05, T[4], -3],
    ['🏁 CHI ARRIVA<br><span class="g">PRIMO VINCE</span>', 300, 112, E.primo - 0.1, T[6], -3],
    ['🔄 DA <span class="g">ZERO</span>', 520, 130, E.zero - 0.05, T[8], 3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#nomi', '#atto', '#condividi', '#c7904', '#c2774', '#cerca', '#comm', '#piu25', '#like', '#titolo']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · demo ${l.nome} @${l.fondatore} liv ${casa.livello} · vuoti ${D.comuni.filter(c => !c.luogo).length} · esempio ${VUOTO.nome} (${VUOTO.reg}, pop ${VUOTO.pop}) / ${VUOTO2.nome} (${VUOTO2.reg})`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
