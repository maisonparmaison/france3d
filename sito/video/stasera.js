// Reel 35 "stasera" (08/11): negócios — POV da noite da eleição: "stasera alle 21 migliaia di persone apriranno questa mappa",
// procuram a cidade (busca), descem até as ruas, "e se lì ci fosse la tua attività?" (placa ❓ no lote de uma loja real),
// 3.641 aberturas ontem + quase 2 mi de views, reel em datas dedicadas, 9,90 € / 30 giorni, toque → cartão → WhatsApp,
// 3 passos, posti pochi, like + comentário. KAIROS VAPE NUNCA aparece. Loop.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, posLote } from '../js/citta.js';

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
const curto = (s, n = 60) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);
const EMOJI = { bar: '☕', ristorante: '🌮', abbigliamento: '👕', servizi: '🛠️', altro: '🏪' };
const VIETATI = new Set(['KAIROS VAPE']);

let D, mappa, citta, R, E, chaves, stampi = [], lj, etichette = [];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
const TAGLI = () => [E.p2, E.p5, E.p8, E.p10, E.p13, E.p16, E.p17].map(x => x - 0.1);

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (dist, daz, giu = 0.08) => ({ x: lj.p.x, z: lj.p.z, dist, az: lj.az + daz, giu });
  const l = lj.c.luogo, C = (dist, az, giu = 0.18) => ({ x: l.x, z: l.z, dist, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.9, 0.08)),
    [T[0], C(3.4, -0.3)], [E.p3, C(2.0, 0.0)], [E.p4, P(1.2, 0.2)], [T[1] - 0.01, P(0.8, 0.5)],
    ...cena(T[1], T[2], paese(1.0, -0.15, 0.1), paese(0.9, 0.05, 0.1)),
    ...cena(T[2], T[3], paese(0.8, 0.25, 0.15), paese(0.72, 0.1, 0.15)),
    ...cena(T[3], T[4], P(1.8, -0.6, 0.12), P(0.9, -0.1, 0.1)),
    ...cena(T[4], T[5], paese(0.85, 0.2, 0.15), paese(0.78, 0.05, 0.15)),
    ...cena(T[5], T[6], C(2.6, 0.4), C(2.0, 0.8)),
    [T[6], P(2.2, -1.1, 0.16)], [R.durata - 0.7, P(3.2, -0.8, 0.14)], [R.durata - 0.01, ABRE],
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
  const imp = [E.ventuno, E.presidente, E.li, E.q3641, E.milioni, E.prezzo, E.whatsapp, E.pochi, E.like];
  const tremor = imp.reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

function projetar(x, y, z) { const p = new THREE.Vector3(x, y, z).project(mappa.camera); return { x: (p.x + 1) / 2 * 1080, y: (1 - p.y) / 2 * 1920, ok: p.z < 1 && p.z > -1 }; }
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
const fr = x => x - Math.floor(x);
const FOLLA = Array.from({ length: 34 }, (_, i) => ({ x: 50 + fr(i * 0.618034 + 0.11) * 930, y: 520 + fr(i * 0.381966 + fr(i * 0.7548) * 0.5) * 720, atraso: i * 0.07, em: ['👤', '📱', '👀', '🙋', '👩', '👨'][i % 6] }));
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const impactos = [E.ventuno, E.presidente, E.li, E.q3641, E.milioni, E.prezzo, E.whatsapp, E.pochi, E.like];
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  $('#sera').style.opacity = t < T[1] ? '1' : '0';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  const tit = $('#titolo');
  if (t < T[0]) {
    mostrar(tit, t, 0, T[0], 20);
    tit.querySelector('.t1').textContent = '🕘 STASERA ALLE 21';
    tit.querySelector('.t2').textContent = t >= E.presidente - 0.2 ? '👑 CHI SARÀ PRESIDENTE?' : t >= E.persone - 0.1 ? 'MIGLIAIA DI PERSONE' : '';
  } else tit.style.opacity = '0';
  [...$('#folla').children].forEach((el, i) => {
    const c = FOLLA[i], ini = E.migliaia - 0.1 + c.atraso, vis = t >= ini && t < T[0];
    el.style.opacity = vis ? '1' : '0';
    if (vis) el.style.transform = `translate(${c.x}px, ${c.y + 10 * Math.sin((t - ini) * 4 + i)}px) scale(${ressalto(fase(t, ini, 0.3))})`;
  });
  // busca da cidade
  const bu = $('#busca');
  mostrar(bu, t, T[0], E.p3 + 0.3, 30);
  const dg = digita(t, E.cercheranno + 0.2, 0.7, lj.c.luogo.nome);
  bu.querySelector('.bar b').innerHTML = `${esc(dg)}<span class="cur"></span>`;
  bu.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  // contadores
  const ct = $('#contatore');
  mostrar(ct, t, T[1], T[2], 20);
  if (t < E.p7 - 0.05) {
    ct.querySelector('.ic').textContent = '🌐';
    ct.querySelector('.n').textContent = num(conta(t, T[1] + 0.1, E.q3641 + 0.4 - T[1] - 0.1, R.visite, 0));
    ct.querySelector('.s').innerHTML = t >= E.sito6 - 0.1 ? 'APERTURE DEL SITO<br><span class="g">SOLO IERI</span>' : '<span class="g">SOLO IERI</span>';
    ct.querySelector('.n').style.transform = `scale(${batida(t, E.q3641 + 0.4)})`;
  } else {
    ct.querySelector('.ic').textContent = '👀';
    ct.querySelector('.n').textContent = num(conta(t, E.p7, E.milioni - E.p7, R.views, 0));
    ct.querySelector('.s').innerHTML = t >= E.visual - 0.05 ? 'VISUALIZZAZIONI<br><span class="g">DEL PROFILO</span>' : '';
    ct.querySelector('.n').style.transform = `scale(${batida(t, E.milioni)})`;
  }
  // reel em datas dedicadas
  const tr = $('#telReel');
  mostrar(tr, t, T[2] + 0.05, T[3], 60);
  tr.querySelector('.card').style.transform = `scale(${batida(t, E.reel)})`;
  const cal = $('#cal');
  if (t >= E.date - 0.05 && t < T[3]) pulo(cal, t, E.date - 0.05); else cal.style.opacity = '0';
  // preço → toque → cartão → WhatsApp
  const pr = $('#prezzo');
  mostrar(pr, t, T[3] + 0.05, E.p11 - 0.05);
  pulo(pr.querySelector('.p'), t, E.prezzo - 0.05, t >= E.prezzo ? `scale(${batida(t, E.prezzo)})` : '');
  pulo(pr.querySelector('.d'), t, E.trenta - 0.05);
  const pj = projetar(lj.p.x, lj.p.y + LOTE * 0.4, lj.p.z);
  const tc1 = t >= T[3] && t < T[4] && tocco(t, E.toccano - 0.05, pj);
  const sc = $('#scheda');
  mostrar(sc, t, E.toccano + 0.1, T[4], 30);
  sc.querySelector('.wa').style.transform = `scale(${batida(t, E.whatsapp - 0.1)})`;
  mostrar($('#chat'), t, E.whatsapp - 0.05, T[4], 40);
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), s = ressalto(fase(t, e.ini(t), 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s * (e.pulsa ? 1 + 0.05 * Math.sin(t * 8) : 1)})`;
  }
  // passos
  const pa = $('#passi');
  mostrar(pa, t, T[4], T[5], 30);
  const ps = pa.querySelectorAll('.p');
  pulo(ps[0], t, E.sito13 - 0.05); pulo(ps[1], t, E.negozio14 - 0.05); pulo(ps[2], t, E.scegli - 0.05);
  ps[1].classList.toggle('lampo', t >= E.negozio14 && t < E.scegli);
  const r1 = ps[1].getBoundingClientRect();
  const tc2 = !tc1 && t >= T[4] && t < T[5] && tocco(t, E.negozio14 - 0.05, { x: r1.left + r1.width * 0.75, y: r1.top + r1.height / 2 });
  // posti pochi
  const po = $('#posti');
  po.style.opacity = t >= T[5] && t < T[6] ? String(1 - fase(t, T[6] - 0.2, 0.2)) : '0';
  [...po.children].forEach((el, i) => { if (t >= T[5] && t < T[6]) pulo(el, t, T[5] + 0.1 + i * 0.12, i >= 4 && t >= E.pochi ? `scale(${batida(t, E.pochi + (i - 4) * 0.1)})` : ''); else el.style.opacity = '0'; });
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[6], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  const tc3 = !tc1 && !tc2 && t >= T[6] && t < E.scrivi + 0.5 && tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  if (!tc1 && !tc2 && !tc3) $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${420 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  const cm = $('#comm');
  mostrar(cm, t, E.scrivi - 0.05, R.durata - 0.35);
  cm.querySelector('.txt').textContent = digita(t, E.commenti, 1.1, 'Ho un bar a Genova! ☕');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'vento', { vol: 0.3, dur: 1.2 }); add(0.05, 'ding', { vol: 0.45, tono: 0.9 });
  for (let i = 0; i < 9; i++) add(E.ventuno - 0.4 + i * 0.05, 'tick', { vol: 0.2, tono: 0.8 + i * 0.05 });
  add(E.ventuno, 'ding', { vol: 0.55, tono: 1.3 }); add(E.ventuno + 0.02, 'stamp', { vol: 0.6 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  FOLLA.forEach((c, i) => { if (i % 2 === 0) add(E.migliaia - 0.1 + c.atraso, 'pop', { vol: 0.2, tono: 0.9 + (i % 7) * 0.06 }); });
  add(E.presidente - 0.2, 'stamp', { vol: 0.7 }); add(E.presidente, 'scintilla', { vol: 0.45 });
  for (let i = 0; i < 8; i++) add(E.cercheranno + 0.2 + i * 0.09, 'tasto', { vol: 0.42, tono: 1 + (i % 3) * 0.08 });
  add(E.zoomeranno, 'whoosh', { vol: 0.55, dur: 0.9 });
  add(E.li - 0.36, 'silenzio', { dur: 0.3 }); add(E.li - 0.05, 'boom', { vol: 0.75 }); add(E.li - 0.04, 'stamp', { vol: 0.85 }); add(E.attivita4, 'ding', { vol: 0.5, tono: 1.3 });
  for (let t = T[1] + 0.1, k = 0; t < E.q3641 + 0.4; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.04 });
  add(E.q3641 + 0.38, 'boom', { vol: 0.7 }); add(E.q3641 + 0.4, 'stamp', { vol: 0.8 });
  for (let t = E.p7, k = 0; t < E.milioni; t += 0.07, k++) add(t, 'tick', { vol: 0.17, tono: 0.85 + k * 0.03 });
  add(E.milioni - 0.04, 'boom', { vol: 0.85 }); add(E.milioni - 0.03, 'stamp', { vol: 0.9 }); add(E.visual, 'scintilla', { vol: 0.45 });
  add(T[2] + 0.05, 'whoosh', { vol: 0.45, dur: 0.4 }); add(E.reel, 'notifica', { vol: 0.6 }); add(E.date - 0.05, 'pop', { vol: 0.6, tono: 1.15 }); add(E.dedicate, 'ding', { vol: 0.45, tono: 1.3 });
  add(E.prezzo - 0.36, 'silenzio', { dur: 0.3 }); add(E.prezzo - 0.06, 'boom', { vol: 0.8 }); add(E.prezzo - 0.05, 'stamp', { vol: 0.9 }); add(E.prezzo + 0.05, 'coin', { vol: 0.6 });
  add(E.trenta - 0.05, 'pop', { vol: 0.55, tono: 1.1 });
  add(E.toccano - 0.05, 'tap', { vol: 0.8 }); add(E.toccano + 0.1, 'pop', { vol: 0.6, tono: 1.1 });
  add(E.whatsapp - 0.05, 'notifica', { vol: 0.7 }); add(E.whatsapp + 0.1, 'coin', { vol: 0.45 });
  add(E.sito13 - 0.05, 'tasto', { vol: 0.6 }); add(E.sito13, 'pop', { vol: 0.45 }); add(E.negozio14 - 0.05, 'tap', { vol: 0.8 }); add(E.negozio14, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.scegli - 0.05, 'tasto', { vol: 0.6, tono: 1.2 }); add(E.scegli, 'pop', { vol: 0.45, tono: 1.2 });
  for (let i = 0; i < 6; i++) add(T[5] + 0.1 + i * 0.12, 'pop', { vol: 0.4, tono: 0.9 + i * 0.07 });
  add(E.pochi - 0.04, 'stamp', { vol: 0.85 }); add(E.pochi, 'ding', { vol: 0.45, tono: 1.4 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  for (let i = 0; i < 10; i++) add(E.commenti + i * 0.11, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  if (VIETATI.has(R.negozio)) throw new Error('loja vetada em reels');
  const c = D.commerci.find(x => x.nome === R.negozio && (x.prodotto ?? 'negozio') === 'negozio');
  if (!c) throw new Error(`${R.negozio} não está no mapa`);
  lj = { c, p: citta.posCommercio(c), az: posLote(c.lote).rot === 0 ? 0 : Math.PI, em: EMOJI[c.tipo] ?? '🏪' };
  const sc = $('#scheda');
  sc.querySelector('.testa').style.background = c.colore || '#3FA9F5';
  sc.querySelector('.testa b').textContent = c.nome;
  const lg = sc.querySelector('.logo');
  if (c.logo) lg.style.backgroundImage = `url('${c.logo}')`; else lg.textContent = lj.em;
  sc.querySelector('.r1').textContent = curto(c.descrizione || '');
  sc.querySelector('.r2').textContent = `📍 ${c.luogo.nome}`;
  $('#folla').innerHTML = FOLLA.map(f => `<i>${f.em}</i>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  const q = document.createElement('div'); q.className = 'cartello';
  q.innerHTML = `<div class="box q"><b>❓ LA TUA ATTIVITÀ?</b></div><div class="freccia"></div>`; $('#etichette').appendChild(q);
  etichette.push({ el: q, p: lj.p, y: lj.p.y + LOTE * 1.3, vis: t => t >= E.li - 0.05 && t < T[1], ini: () => E.li - 0.05, pulsa: true });
  const n = document.createElement('div'); n.className = 'cartello';
  n.innerHTML = `<div class="box"><b>${lj.em} ${esc(c.nome)}</b><em>📍 ${esc(c.luogo.nome).toUpperCase()}</em></div><div class="freccia"></div>`; $('#etichette').appendChild(n);
  etichette.push({ el: n, p: lj.p, y: lj.p.y + LOTE * 1.3, vis: t => t >= E.prezzo + 0.3 && t < E.toccano - 0.1, ini: () => E.prezzo + 0.3 });
  stampi = [
    ['🤔 E SE CI FOSSE<br><span class="g">LA TUA?</span>', 330, 100, E.li - 0.05, T[1], -3],
    ['⚠️ POSTI<br><span class="g">LIMITATI</span>', 330, 120, E.pochi - 0.05, T[6], 3],
  ].map(([html, top, size, ini, fim, rot]) => { const d = document.createElement('div'); d.className = 'stamp forte'; d.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; d.innerHTML = html; $('#stampi').appendChild(d); return [d, ini, fim, rot]; });
  montarChaves();
  if (c.logo) await new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = c.logo; });
  await new Promise(ok => setTimeout(ok, 1500));
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const d = document.createElement('div');
      d.className = 'forte';
      d.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      d.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(d);
    }
    for (const x of ['#stampi', '#fisso', '#titolo', '#tocco', '#scheda', '#chat', '#folla', '#busca', '#prezzo']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · loja ${c.nome}/${c.tipo}/${c.luogo.nome} · logo ${c.logo || '-'}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
