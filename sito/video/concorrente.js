// Reel 41 "concorrente" (10/11): negócios — "il tuo concorrente è già sulla mappa?": tour rápido por lojas reais por categoria
// (ristoranti Gardone/Chiavari/Formia, bar Giussano, vestiti Cesate/Rapallo, agenzie/stampa 3D/librerie/multiservizi até Roma),
// scheda vetrina 3D + WhatsApp, 3.158 persone ieri, posti pochi → chi arriva prima, 9,90 € + IVA, sito → Negozio → città, like.
// KAIROS nunca aparece (nem pin).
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
const digita = (t, ini, dur, txt) => [...txt].slice(0, Math.floor(clamp((t - ini) / dur) * [...txt].length)).join('');

let D, mappa, citta, R, E, chaves, stampi = [], L = {}, pins = [];
const ICONA = { ristorante: '🍝', bar: '☕', abbigliamento: '👗', servizi: '💼' };
const LISTA = [['💼 Agenzie', 'Monza'], ['🖨️ Stampa 3D', 'Genova'], ['📚 Librerie', 'La Spezia'], ['🛠️ Multiservizi', 'Pavia'], ['📍 …fino a', 'Roma']];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: gardone · chiavari · formia · bar · cesate · rapallo · e poi · vetrina · ieri · posti · prezzo · sito · like
const TAGLI = () => [E.p1, E.chiavari, E.formia, E.p4, E.p5, E.rapallo, E.p6, E.p7, E.p10, E.p11, E.p13, E.p15, E.p18].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }
const nomeCurto = c => c.nome.split(' | ')[0];

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (lj, dist, daz, giu = 0.2) => ({ x: lj.p.x, z: lj.p.z, dist, az: lj.az + daz, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.9, 0.08)),
    ...cena(T[0], T[1], P(L.r0, 2.4, -0.6), P(L.r0, 1.1, -0.1)),
    ...cena(T[1], T[2], P(L.r1, 2.4, 0.5), P(L.r1, 1.1, 0.1)),
    ...cena(T[2], T[3], P(L.r2, 2.4, -0.5), P(L.r2, 0.95, 0.2)),
    ...cena(T[3], T[4], P(L.bar, 2.4, 0.6), P(L.bar, 1.0, 0.1)),
    ...cena(T[4], T[5], P(L.v0, 2.4, -0.7), P(L.v0, 1.1, -0.2)),
    ...cena(T[5], T[6], P(L.v1, 2.4, 0.5), P(L.v1, 1.1, 0.1)),
    ...cena(T[6], T[7], paese(0.98, -0.12, 0.15), paese(0.86, 0.1, 0.15)),
    ...cena(T[7], T[8], P(L.vet, 2.6, -0.6, 0.24), P(L.vet, 1.2, 0.2, 0.24)),
    ...cena(T[8], T[9], paese(0.9, 0.15, -0.06), paese(0.78, -0.05, -0.06)),
    ...cena(T[9], T[10], P(L.bar, 3.4, 0.9, 0.22), P(L.bar, 2.2, 1.3, 0.22)),
    ...cena(T[10], T[11], P(L.r0, 3.4, 0.7, 0.22), P(L.r0, 2.2, 1.1, 0.22)),
    ...cena(T[11], T[12], paese(0.85, 0.25, 0.15), paese(0.76, 0.1, 0.15)),
    [T[12], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.concorrente, E.posto, E.whatsapp, E.q3158, E.pochi, E.prende, E.euro9, E.like];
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

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // título de abertura
  const tit = $('#titolo');
  if (t >= 0.15 && t < T[0]) { mostrar(tit, t, 0.15, T[0], 20); tit.querySelector('.t2').style.transform = `scale(${batida(t, E.mappa0)})`; } else tit.style.opacity = '0';
  // pins das lojas (abertura e "e poi…")
  const vPins = (t >= 0.3 && t < T[0]) ? [0.3, T[0]] : (t >= T[6] && t < T[7]) ? [T[6] + 0.1, T[7]] : null;
  pins.forEach((pn, i) => {
    if (!vPins) { pn.el.style.opacity = '0'; return; }
    const ini = vPins[0] + (vPins[0] < 1 ? E.concorrente + 0.2 : 0) + i * 0.06;
    if (t < ini) { pn.el.style.opacity = '0'; return; }
    const p = projetar(pn.x, mappa.altura(pn.x, pn.z) + 0.03, pn.z), k = ressalto(fase(t, ini, 0.3));
    const real = ['Pavia', 'Roma'].includes(pn.citta) && t >= E[pn.citta.toLowerCase()] - 0.1 && vPins[0] > 1;
    pn.el.style.opacity = p.ok ? String(1 - fase(t, vPins[1] - 0.2, 0.2)) : '0';
    pn.el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${(0.3 + 0.7 * k) * (real ? 1.35 * batida(t, E[pn.citta.toLowerCase()]) : 1)})`;
  });
  // categoria
  const ct = $('#cat'), cats = [[T[0], T[3], '🍝 RISTORANTI', E.ristoranti], [T[3], T[4], '☕ BAR', E.bar], [T[4], T[6], '👗 VESTITI', E.vestiti]];
  const cc = cats.find(([a, b]) => t >= a && t < b);
  if (cc) { mostrar(ct, t, cc[0], cc[1], 20); ct.querySelector('span').textContent = cc[2]; ct.querySelector('span').style.transform = `scale(${batida(t, cc[3])})`; } else ct.style.opacity = '0';
  // etiqueta da loja real
  const el = $('#loja'), cenaL = [[T[0], T[1], L.r0], [T[1], T[2], L.r1], [T[2], T[3], L.r2], [T[3], T[4], L.bar], [T[4], T[5], L.v0], [T[5], T[6], L.v1], [T[7], T[8], L.vet]]
    .find(([a, b]) => t >= a + 0.2 && t < b);
  if (cenaL) {
    const [ini, fim, lj] = cenaL, p = projetar(lj.p.x, mappa.altura(lj.p.x, lj.p.z) + 0.12, lj.p.z), k = ressalto(fase(t, ini + 0.2, 0.35));
    el.querySelector('b').textContent = nomeCurto(lj.c); el.querySelector('small').textContent = `📍 ${lj.c.luogo.nome} · già sulla mappa`;
    el.style.opacity = p.ok ? String(1 - fase(t, fim - 0.15, 0.15)) : '0';
    el.style.transform = `translate(${clamp(p.x, 330, 750)}px, ${clamp(p.y, 1000, 1280)}px) scale(${0.4 + 0.6 * k})`;
  } else el.style.opacity = '0';
  // lista "e poi…"
  const ev = [E.agenzie, E.stampa, E.librerie, E.multi, E.roma];
  [...$('#lista').children].forEach((x, i) => {
    if (t >= ev[i] - 0.15 && t < T[7]) { pulo(x, t, ev[i] - 0.15, `scale(${i === 3 ? batida(t, E.pavia) : 1})`); x.style.opacity = String(1 - fase(t, T[7] - 0.2, 0.2)); } else x.style.opacity = '0';
  });
  // scheda vetrina
  const sc = $('#scheda');
  mostrar(sc, t, T[7] + 0.1, T[8], 30);
  const [b3, bw] = sc.querySelectorAll('.bt');
  if (t >= E.vetrina - 0.1) pulo(b3, t, E.vetrina - 0.1, `scale(${batida(t, E.tred)})`); else b3.style.opacity = '0';
  if (t >= E.tasto - 0.1) pulo(bw, t, E.tasto - 0.1, `scale(${batida(t, E.whatsapp)})`); else bw.style.opacity = '0';
  const rw = bw.getBoundingClientRect();
  // 3.158
  const k3 = $('#c3158');
  mostrar(k3, t, E.ieri - 0.2, T[9], 30);
  k3.querySelector('span').innerHTML = `👀 ${num(conta(t, E.q3158 - 0.1, 0.9, R.visite))}<small>PERSONE IERI SULLA MAPPA</small>`;
  k3.querySelector('span').style.transform = `scale(${batida(t, E.q3158 + 0.8)})`;
  // posti
  const po = $('#posti');
  mostrar(po, t, T[9] + 0.05, T[10], 30);
  [...po.querySelectorAll('i')].forEach((x, i) => {
    if (i === 2) { const preso = t >= E.prende - 0.05; x.textContent = preso ? '🔒' : t >= E.prima - 0.1 ? '🏃' : '❓'; x.className = preso ? '' : 'vuoto'; x.style.transform = `scale(${batida(t, E.prende) * batida(t, E.prima)})`; }
    if (i === 3) x.style.transform = `scale(${batida(t, E.pochi + 0.1)})`;
  });
  // prezzo
  const pr = $('#prezzo');
  if (t >= E.euro9 - 0.15 && t < T[11]) { pulo(pr, t, E.euro9 - 0.15, `scale(${batida(t, E.euro9 + 0.2)})`); pr.style.opacity = String(1 - fase(t, T[11] - 0.2, 0.2)); } else pr.style.opacity = '0';
  pr.querySelector('small').style.opacity = t >= E.trenta - 0.6 ? '1' : '0';
  // browser
  const br = $('#browser');
  mostrar(br, t, T[11], T[12], 30);
  br.querySelector('.url span').textContent = digita(t, E.sito - 0.3, 1.0, 'italiacasapercasa.com');
  br.querySelector('.url i').style.opacity = t < E.negozio16 && Math.sin(t * 12) > 0 ? '1' : '0';
  const bn = br.querySelector('.bt'), ce = br.querySelector('.cerca');
  if (t >= E.negozio16 - 0.2) pulo(bn, t, E.negozio16 - 0.2, `scale(${batida(t, E.negozio16 + 0.2)})`); else bn.style.opacity = '0';
  if (t >= E.cerca - 0.1) pulo(ce, t, E.cerca - 0.1); else ce.style.opacity = '0';
  ce.querySelector('span').textContent = digita(t, E.cerca + 0.1, 0.7, 'La tua città…');
  ce.querySelector('i').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  const rb = bn.getBoundingClientRect();
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[12], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[12] && t < E.scrivi) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  else if (t >= E.whatsapp - 0.1 && t < E.whatsapp + 0.5) tocco(t, E.whatsapp, { x: rw.left + rw.width / 2, y: rw.top + rw.height / 2 });
  else if (t >= E.negozio16 && t < E.negozio16 + 0.5) tocco(t, E.negozio16 + 0.05, { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 });
  else $('#tocco').style.opacity = '0';
  const cm = $('#comm');
  mostrar(cm, t, E.scrivi - 0.1, R.durata - 0.35, 30);
  cm.querySelector('.txt').textContent = digita(t, E.attivita - 0.3, 1.0, 'Parrucchiera, Lecce 💇');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  [...$('#cuori').children].forEach((x, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    x.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) x.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${420 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'whoosh', { vol: 0.4, dur: 0.5 }); add(0.15, 'pop', { vol: 0.5, tono: 0.8 });
  add(E.concorrente - 0.05, 'boom', { vol: 0.6 }); add(E.concorrente, 'fischio', { vol: 0.3, dur: 0.4 });
  pins.forEach((_, i) => { if (i % 2 === 0) add(E.concorrente + 0.5 + i * 0.06, 'pop', { vol: 0.25, tono: 0.95 + (i % 8) * 0.05 }); });
  add(E.mappa0, 'ding', { vol: 0.45, tono: 1.1 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  [T[0], T[1], T[2], T[3], T[4], T[5], T[7]].forEach((tc, i) => add(tc + 0.4, 'select', { vol: 0.35, tono: 1 + (i % 4) * 0.06 }));
  [E.ristoranti, E.bar, E.vestiti].forEach(x => add(x - 0.05, 'stamp', { vol: 0.6 }));
  add(E.posto - 0.04, 'stamp', { vol: 0.8 }); add(E.posto, 'ding', { vol: 0.5, tono: 1.2 });
  [E.agenzie, E.stampa, E.librerie, E.multi, E.roma].forEach((x, i) => add(x - 0.15, 'pop', { vol: 0.5, tono: 1 + i * 0.07 }));
  add(E.pavia, 'coin', { vol: 0.4 }); add(E.roma, 'coin', { vol: 0.45 });
  add(T[7] + 0.1, 'flap', { vol: 0.5 }); add(E.vetrina - 0.1, 'pop', { vol: 0.55, tono: 1.1 }); add(E.tred, 'scintilla', { vol: 0.45 });
  add(E.tasto - 0.1, 'pop', { vol: 0.55, tono: 1.2 }); add(E.whatsapp, 'tap', { vol: 0.7 }); add(E.whatsapp + 0.05, 'notifica', { vol: 0.55 });
  for (let t = E.q3158 - 0.1, j = 0; t < E.q3158 + 0.8; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.q3158 + 0.8, 'coin', { vol: 0.6 });
  add(T[9] + 0.05, 'flap', { vol: 0.5 }); add(E.pochi - 0.04, 'boom', { vol: 0.7 }); add(E.pochi - 0.03, 'stamp', { vol: 0.8 });
  add(E.prima - 0.1, 'whoosh', { vol: 0.5, dur: 0.4 }); add(E.prende - 0.05, 'stamp', { vol: 0.85 }); add(E.prende, 'ding', { vol: 0.45, tono: 0.9 });
  add(E.prezzo - 0.3, 'silenzio', { dur: 0.3 }); add(E.prezzo, 'riser', { dur: 0.6, vol: 0.35 });
  add(E.euro9 - 0.04, 'boom', { vol: 0.8 }); add(E.euro9 - 0.03, 'stamp', { vol: 0.85 }); add(E.euro9 + 0.1, 'coin', { vol: 0.65 });
  add(E.trenta - 0.6, 'pop', { vol: 0.45, tono: 1.1 });
  for (let i = 0; i < 21; i++) add(E.sito - 0.3 + i * 0.048, 'tasto', { vol: 0.3, tono: 1 + (i % 3) * 0.08 });
  add(E.negozio16 - 0.2, 'pop', { vol: 0.5, tono: 1.1 }); add(E.negozio16 + 0.05, 'tap', { vol: 0.7 });
  for (let i = 0; i < 10; i++) add(E.cerca + 0.1 + i * 0.07, 'tasto', { vol: 0.3, tono: 1 + (i % 3) * 0.08 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.scrivi - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 12; i++) add(E.attivita - 0.3 + i * 0.085, 'tasto', { vol: 0.38, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const loja = nome => {
    const c = D.commerci.find(x => x.nome === nome);
    if (!c) throw new Error(`${nome} não está no mapa`);
    return { c, p: citta.posCommercio(c), az: posLote(c.lote).rot === 0 ? 0 : Math.PI };
  };
  [L.r0, L.r1, L.r2] = R.ristoranti.map(loja); L.bar = loja(R.bar); [L.v0, L.v1] = R.vestiti.map(loja); L.vet = loja(R.vetrina);
  const vistos = new Set();
  pins = D.commerci.filter(c => !/kairos/i.test(c.nome)).filter(c => { const k = c.nome + c.li; if (vistos.has(k)) return false; vistos.add(k); return true; }).map(c => {
    const p = citta.posCommercio(c), el = document.createElement('div');
    el.textContent = ICONA[c.tipo ?? c.prodotto] ?? '🏪'; $('#pins').appendChild(el);
    return { x: p.x, z: p.z, el, citta: c.luogo.nome };
  });
  $('#titolo .t1').textContent = 'IL TUO CONCORRENTE';
  $('#titolo .t2').textContent = 'È GIÀ QUI? 👀';
  $('#lista').innerHTML = LISTA.map(([a, b]) => `<div>${esc(a)} <small>· ${esc(b)}</small></div>`).join('');
  $('#scheda .n').textContent = nomeCurto(L.vet.c);
  $('#scheda .c').textContent = `📍 ${L.vet.c.luogo.nome} · sulla mappa 3D`;
  $('#posti .sl').innerHTML = ['🍕', '☕', '', ''].map(e => `<i class="${e ? '' : 'vuoto'}">${e || '❓'}</i>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['✅ POSTO<br><span class="g">PRESO</span>', 400, 130, E.posto - 0.05, T[3], -3],
    ['⚠️ POCHI <span class="g">POSTI</span>', 540, 110, E.pochi - 0.05, T[10], 3],
    ['🏃 CHI ARRIVA<br><span class="g">PRIMA</span>', 720, 110, E.prima - 0.05, T[10], -3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#titolo', '#cat', '#lista', '#scheda', '#c3158', '#posti', '#prezzo', '#browser', '#comm', '#like', '#loja']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · lojas ${Object.values(L).map(l => `${nomeCurto(l.c)} (${l.c.luogo.nome})`).join(' | ')} · pins ${pins.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
