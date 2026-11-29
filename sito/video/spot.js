// Reel 29 "spot" (06/11): negócios — "questo video è una pubblicità… la loro": spots de 4 lojas reais do mapa (Cochita,
// Nauroz Tex-Mex, Vistamare, Uelman) com cartão + barra de propaganda, alfinetes de todas as lojas, "da oggi appare nei nostri
// reel in date dedicate" (telefone com o reel), quase 2 milhões de views, 2.893 aberturas ontem, 9,90 + IVA, 3 passos,
// like + comentário com a loja preferida, "lo invitiamo noi". O fim volta à primeira cena (loop).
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
const EMOJI = { bar: '☕', ristorante: '🍽️', abbigliamento: '👕', servizi: '🛠️', altro: '🏪' };

let D, mappa, citta, R, E, chaves, stampi = [], lojas = [], pins = [];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cenas: [início, fim) de cada loja
const SPOT = () => [[E.p3, E.p4], [E.p4, E.p5], [E.p5, E.p6], [E.p6, E.p7]];
const TAGLI = () => [E.p3, E.p4, E.p5, E.p6, E.p7, E.p8, E.p11, E.p12, E.p13, E.p14, E.p17].map(x => x - 0.1);

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (lj, dist, daz, giu = 0.08) => ({ x: lj.p.x, z: lj.p.z, dist, az: lj.az + daz, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.9, 0.08)),
    ...SPOT().flatMap(([a, z], i) => cena(a - 0.1, z - 0.1, P(lojas[i], 2.2, -0.9 + i * 0.3, 0.12), P(lojas[i], 0.75, -0.3 + i * 0.25, 0.1))),
    ...cena(T[4], T[5], paese(1.0, -0.12, 0.1), paese(0.92, 0.06, 0.1)),
    ...cena(T[5], T[6], paese(0.8, 0.25, 0.15), paese(0.7, 0.1, 0.15)),
    ...cena(T[6], T[7], paese(1.1, -0.2, 0.1), paese(0.95, 0.0, 0.1)),
    ...cena(T[7], T[8], paese(0.8, 0.3, 0.15), paese(0.72, 0.15, 0.15)),
    ...cena(T[8], T[9], P(lojas[1], 1.4, 0.9, 0.12), P(lojas[1], 1.0, 1.4, 0.12)),
    ...cena(T[9], T[10], paese(0.85, 0.2, 0.15), paese(0.78, 0.05, 0.15)),
    [T[10], P(lojas[3], 2.2, -1.1, 0.16)], [R.durata - 0.7, P(lojas[3], 3.2, -0.8, 0.14)], [R.durata - 0.01, ABRE],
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
  const imp = [E.pubblicita, E.loro, E.veri, E.milioni, E.visite, E.prezzo, E.like];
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
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const digita = (t, ini, dur, txt) => [...txt].slice(0, Math.floor(clamp((t - ini) / dur) * [...txt].length)).join('');
const curto = (s, n = 64) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);
const pinIni = i => E.veri - 0.2 + i * 0.04;
let ultimaLoja = -1;

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const impactos = [E.pubblicita, E.loro, E.veri, E.milioni, E.visite, E.prezzo, E.like];
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  // "televisão" ligada só durante os spots
  $('#tv').style.opacity = t < T[4] ? '1' : '0';
  $('#onda').style.opacity = t < T[4] ? '1' : '0';
  $('#onda i').style.opacity = String(Math.sin(t * 6) > 0 ? 1 : 0.25);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  const tit = $('#titolo');
  const cenas = [
    [0, E.p1 - 0.05, ['📺 QUESTO VIDEO', t >= E.pubblicita - 0.05 ? 'È UNA PUBBLICITÀ' : '']],
    [T[4], T[5], ['🏪 NEGOZI VERI', 'DENTRO LA MAPPA']],
    [T[5], E.p10 - 0.05, ['🎬 CHI ENTRA NEL GIOCO', t >= E.appare - 0.05 ? 'APPARE NEI NOSTRI REEL' : '']],
  ];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  // spots das lojas
  const sc = $('#scheda'), iS = SPOT().findIndex(([a, z]) => t >= a - 0.1 && t < z - 0.1);
  if (iS >= 0) {
    const [a, z] = SPOT()[iS], lj = lojas[iS];
    if (iS !== ultimaLoja) {
      ultimaLoja = iS;
      sc.querySelector('.testa').style.background = lj.c.colore || '#3FA9F5';
      sc.querySelector('.testa b').textContent = lj.c.nome;
      const lg = sc.querySelector('.logo');
      if (lj.c.logo) { lg.style.backgroundImage = `url('${lj.c.logo}')`; lg.textContent = ''; } else { lg.style.backgroundImage = 'none'; lg.textContent = lj.em; }
      sc.querySelector('.r1').textContent = curto(lj.c.descrizione || '');
      sc.querySelector('.r2').textContent = `📍 ${lj.c.luogo.nome}`;
    }
    mostrar(sc, t, a - 0.05, z - 0.1, 30);
    sc.querySelector('.barra i').style.width = `${100 * fase(t, a, z - a - 0.15)}%`;
  } else sc.style.opacity = '0';
  // alfinetes de todas as lojas
  pins.forEach((pn, i) => {
    const vis = t >= pinIni(i) && t < T[5];
    if (!vis) { pn.el.style.opacity = '0'; return; }
    const p = projetar(pn.x, pn.y, pn.z), k = ressalto(fase(t, pinIni(i), 0.3));
    pn.el.style.opacity = p.ok ? '1' : '0';
    pn.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(-45deg) scale(${0.3 + 0.7 * k})`;
  });
  // telefone com o reel + datas dedicadas
  const tel = $('#tel');
  mostrar(tel, t, E.appare - 0.1, T[6], 60);
  tel.querySelector('.card').style.transform = `scale(${batida(t, E.reel)})`;
  const cal = $('#cal');
  if (t >= E.date - 0.05 && t < T[6]) pulo(cal, t, E.date - 0.05); else cal.style.opacity = '0';
  // contadores
  const ct = $('#contatore');
  mostrar(ct, t, T[6], T[8], 20);
  if (t < T[7]) {
    ct.querySelector('.ic').textContent = '👀';
    ct.querySelector('.n').textContent = num(conta(t, T[6] + 0.1, E.milioni - T[6] - 0.1, R.views, 0));
    ct.querySelector('.s').innerHTML = t >= E.visual - 0.05 ? 'VISUALIZZAZIONI<br><span class="g">DEL PROFILO</span>' : '';
    ct.querySelector('.n').style.transform = `scale(${batida(t, E.milioni)})`;
  } else {
    ct.querySelector('.ic').textContent = '🌐';
    ct.querySelector('.n').textContent = num(conta(t, E.visite - 0.6, 0.7, R.visite, 0));
    ct.querySelector('.s').innerHTML = 'APERTURE DEL SITO<br><span class="g">SOLO IERI</span>';
    ct.querySelector('.n').style.transform = `scale(${batida(t, E.visite + 0.1)})`;
  }
  // preço
  const pr = $('#prezzo');
  mostrar(pr, t, T[8] + 0.05, T[9]);
  pulo(pr.querySelector('.p'), t, T[8] + 0.25, t >= E.prezzo - 0.05 ? `scale(${batida(t, E.prezzo - 0.05)})` : '');
  pulo(pr.querySelector('.d'), t, E.trenta - 0.05);
  // passos
  const pa = $('#passi');
  mostrar(pa, t, T[9], T[10], 30);
  const ps = pa.querySelectorAll('.p');
  pulo(ps[0], t, E.sito14 - 0.05); pulo(ps[1], t, E.negozio15 - 0.05); pulo(ps[2], t, E.scegli - 0.05);
  ps[1].classList.toggle('lampo', t >= E.negozio15 && t < E.scegli);
  const r1 = ps[1].getBoundingClientRect();
  const tc1 = t >= T[9] && t < T[10] && tocco(t, E.negozio15 - 0.05, { x: r1.left + r1.width * 0.75, y: r1.top + r1.height / 2 });
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[10], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  const tc2 = !tc1 && t >= T[10] && t < E.scrivi + 0.5 && tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  if (!tc1 && !tc2) $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${420 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  const cm = $('#comm');
  mostrar(cm, t, E.scrivi - 0.05, R.durata - 0.35);
  cm.querySelector('.txt').innerHTML = `${esc(digita(t, E.sotto, 0.5, 'Il mio preferito? '))}<span class="v">${esc(digita(t, E.nome, 0.9, '@la_pasticceria_sotto_casa'))}</span>${esc(digita(t, E.preferito + 0.3, 0.3, ' 🥐'))}`;
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'stamp', { vol: 0.5 }); add(0.03, 'ding', { vol: 0.45, tono: 1.0 }); add(0.25, 'ding', { vol: 0.4, tono: 1.25 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.pubblicita - 0.04, 'boom', { vol: 0.7 }); add(E.pubblicita - 0.03, 'stamp', { vol: 0.85 });
  add(E.nostra - 0.05, 'flap', { vol: 0.5 }); add(E.loro - 0.04, 'boom', { vol: 0.75 }); add(E.loro - 0.03, 'stamp', { vol: 0.9 });
  SPOT().forEach(([a], i) => { add(a - 0.05, 'ding', { vol: 0.5, tono: 1.0 + i * 0.12 }); add(a + 0.05, 'pop', { vol: 0.55, tono: 1.1 }); });
  add(E.giussano, 'coin', { vol: 0.4 }); add(E.chiavari, 'coin', { vol: 0.4 }); add(E.formia, 'coin', { vol: 0.4 }); add(E.pavia, 'coin', { vol: 0.4 });
  pins.forEach((_, i) => { if (i % 2 === 0) add(pinIni(i), 'pop', { vol: 0.22, tono: 0.95 + (i % 8) * 0.05 }); });
  add(E.veri - 0.03, 'stamp', { vol: 0.8 });
  add(E.appare - 0.1, 'whoosh', { vol: 0.45, dur: 0.4 }); add(E.reel, 'notifica', { vol: 0.6 }); add(E.date - 0.05, 'pop', { vol: 0.6, tono: 1.15 }); add(E.dedicate, 'ding', { vol: 0.45, tono: 1.3 });
  for (let t = E.quasi - 0.2, k = 0; t < E.quasi + 0.9; t += 0.06, k++) add(t, 'tick', { vol: 0.17, tono: 0.85 + k * 0.03 });
  add(E.milioni - 0.4, 'silenzio', { dur: 0.3 }); add(E.milioni - 0.04, 'boom', { vol: 0.85 }); add(E.milioni - 0.03, 'stamp', { vol: 0.9 }); add(E.visual, 'scintilla', { vol: 0.45 });
  for (let t = E.visite - 0.6, k = 0; t < E.visite + 0.1; t += 0.06, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  add(E.visite + 0.08, 'boom', { vol: 0.75 }); add(E.visite + 0.1, 'stamp', { vol: 0.85 });
  add(E.prezzo - 0.36, 'silenzio', { dur: 0.3 }); add(E.prezzo - 0.06, 'boom', { vol: 0.8 }); add(E.prezzo - 0.05, 'stamp', { vol: 0.9 }); add(E.prezzo + 0.05, 'coin', { vol: 0.6 });
  add(E.trenta - 0.05, 'pop', { vol: 0.55, tono: 1.1 });
  add(E.sito14 - 0.05, 'tasto', { vol: 0.6 }); add(E.sito14, 'pop', { vol: 0.45 }); add(E.negozio15 - 0.05, 'tap', { vol: 0.8 }); add(E.negozio15, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.scegli - 0.05, 'tasto', { vol: 0.6, tono: 1.2 }); add(E.scegli, 'pop', { vol: 0.45, tono: 1.2 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  for (let i = 0; i < 10; i++) add(E.sotto + i * 0.12, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(E.invitiamo - 0.05, 'notifica', { vol: 0.6 }); add(E.noi - 0.03, 'stamp', { vol: 0.85 }); add(E.noi, 'scintilla', { vol: 0.5 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  lojas = R.negozi.map(nome => {
    const c = D.commerci.find(x => x.nome === nome);
    if (!c) throw new Error(`${nome} não está no mapa`);
    return { c, p: citta.posCommercio(c), az: posLote(c.lote).rot === 0 ? 0 : Math.PI, em: EMOJI[c.tipo] ?? '🏪' };
  });
  pins = D.commerci.map(c => {
    const el = document.createElement('div'); el.innerHTML = `<span>${c.prodotto === 'cartellone' ? '📢' : (EMOJI[c.tipo] ?? '🏪')}</span>`; $('#pins').appendChild(el);
    const l = c.luogo; return { x: l.x, y: mappa.altura(l.x, l.z) + 0.02, z: l.z, el };
  });
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['❌ MA NON<br><span class="g">NOSTRA</span>', 620, 120, E.nostra - 0.1, E.loro - 0.1, -4],
    ['👇 LA<br><span class="g">LORO</span>', 620, 150, E.loro - 0.05, T[0], 3],
    ['💌 LO INVITIAMO<br><span class="g">NOI</span>', 1000, 92, E.invitiamo - 0.05, R.durata - 0.35, -3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  montarChaves();
  // logos: pré-carrega para já aparecerem no 1º quadro de cada spot
  await Promise.all(lojas.filter(l => l.c.logo).map(l => new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = l.c.logo; })));
  await new Promise(ok => setTimeout(ok, 1500));
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const el = document.createElement('div');
      el.className = 'forte';
      el.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      el.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(el);
    }
    for (const x of ['#stampi', '#fisso', '#titolo', '#tocco', '#scheda', '#onda']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · lojas ${lojas.map(l => `${l.c.nome}/${l.c.tipo}/${l.c.luogo.nome}`).join(' | ')} · pins ${pins.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
