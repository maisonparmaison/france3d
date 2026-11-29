// Reel 33 "trovala" (07/11): interação — "su 28.578 case una è la tua: la trovi in 10 secondi?" (cronômetro), busca no site,
// "trovata!", screenshot → story marcando @italiacasapercasa = +20 punti e casa in fiamme 24 h, domani 21:00 si vota (ogni
// punto conta), sem casa → escreve a cidade e a casa nasce, like + comentário «trovata». Casa de exemplo SEM @ real. Loop.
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

let D, mappa, citta, R, E, chaves, stampi = [], etichette = [], casa, nuova, fogoAtual = null;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
const TAGLI = () => [E.p1, E.p3, E.p5, E.p9, E.p11, E.p13, E.p16].map(x => x - 0.1);
const CITTA2 = 'Lecce';

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: 0.08 });
  const C = (l, dist, az, giu = 0.18) => ({ x: l.x, z: l.z, dist, az, giu });
  const T = TAGLI(), cut = E.ricerca + 0.3;
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.92, 0.06)),
    ...cena(T[0], T[1], paese(0.85, 0.2, 0.1), paese(0.7, 0.3, 0.1)),
    ...cena(T[1], cut, paese(0.9, -0.2, 0.1), paese(0.82, -0.05, 0.1)),
    ...cena(cut, T[2], C(casa.l, 3.0, -0.4), Q(casa, -0.2, 2.2)),
    ...cena(T[2], T[3], Q(casa, -0.1, 1.6), Q(casa, 0.4, 1.25)),
    ...cena(T[3], T[4], Q(casa, 0.6, 1.3), Q(casa, 1.1, 1.0)),
    ...cena(T[4], T[5], paese(0.95, -0.15), paese(0.85, 0.05)),
    ...cena(T[5], T[6], C(nuova.l, 3.0, -0.5), Q(nuova, -0.1, 1.3)),
    [T[6], Q(casa, 1.4, 1.6)], [R.durata - 0.7, Q(casa, 1.8, 2.4)], [R.durata - 0.01, ABRE],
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
  const imp = [E.case0, E.tua1, E.p5, E.venti, E.fiamme, E.vota, E.costruiamo, E.like];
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
function mostrar(el, t, ini, fim, sobe = 30, base = '') {
  const ent = ressalto(fase(t, ini, 0.32)), sai = fase(t, fim - 0.2, 0.2), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - sai) : '0';
  if (vis) el.style.transform = `${base} translateY(${(1 - Math.min(1, ent)) * sobe - sai * 40}px) scale(${0.85 + 0.15 * ent})`;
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
function novaEtichetta(html) { const el = document.createElement('div'); el.className = 'cartello'; el.innerHTML = html; $('#etichette').appendChild(el); return el; }

// casa em chamas a partir do "va in fiamme" (o jogo desenha as chamas pelo campo fiamme da casa)
function fogo(t) {
  const on = t >= E.fiamme - 0.1;
  if (on !== fogoAtual) { fogoAtual = on; casa.casa.fiamme = on ? 4e9 : 0; citta.ultimo = null; citta.atualizar(true); }
  citta.animar(t * 1000);
}

function quadro(t) {
  camera(t);
  fogo(t);
  const T = TAGLI();
  nuova.o.anima?.(t * 1000);
  const kN = t < E.costruiamo - 0.1 ? 0.001 : ressalto(fase(t, E.costruiamo - 0.1, 0.45));
  nuova.o.g.scale.setScalar(LOTE * Math.max(0.001, t < T[5] || t >= T[6] ? 1 : kN));
  const impactos = [E.case0, E.tua1, E.p5, E.venti, E.fiamme, E.vota, E.costruiamo, E.like];
  const scatto = E.screenshot - 0.02;
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)), t >= scatto ? 1 - fase(t, scatto, 0.3) : 0);
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? (t >= E.fiamme && t < E.fiamme + 0.3 ? '#FF8A00' : '#FFC93C') : '#FFFFFF';
  $('#brace').style.opacity = t >= E.fiamme - 0.1 && t < T[4] ? String(0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 9))) : '0';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // contador de casas
  const ct = $('#contatore');
  mostrar(ct, t, 0, T[0], 20);
  ct.querySelector('.n').textContent = num(conta(t, 0, E.case0 + 0.1, R.case, 0));
  ct.querySelector('.n').style.transform = `scale(${batida(t, E.case0 + 0.1)})`;
  // cronômetro: começa no "secondi" e para no "trovata"
  const cr = $('#crono');
  const tempo = clamp(t - E.secondi, 0, E.p5 - E.secondi);
  if (t >= E.trovi - 0.05 && t < T[3]) pulo(cr, t, E.trovi - 0.05, 'translateX(-50%)'); else cr.style.opacity = '0';
  cr.classList.toggle('ok', t >= E.p5);
  cr.querySelector('span').textContent = t >= E.p5 ? `✅ ${tempo.toFixed(1).replace('.', ',')} s` : `⏱️ ${Math.max(0, 10 - tempo).toFixed(1).replace('.', ',')}`;
  // busca
  const bu = $('#busca');
  mostrar(bu, t, T[1], E.ricerca + 0.7, 30);
  const ph = bu.querySelector('.bar b'), dig = digita(t, E.nome - 0.3, 0.55, 'il_tuo_nome');
  if (dig) { ph.className = ''; ph.innerHTML = `${esc(dig)}<span class="cur"></span>`; ph.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0'; }
  else { ph.className = 'ph'; ph.textContent = 'il_tuo_account, città…'; }
  bu.querySelector('.bar em').style.transform = `scale(${batida(t, E.ricerca - 0.05)})`;
  const ris = bu.querySelector('.ris');
  if (t >= E.ricerca + 0.05) pulo(ris, t, E.ricerca + 0.05); else ris.style.opacity = '0';
  const rr = ris.getBoundingClientRect(), re = bu.querySelector('.bar em').getBoundingClientRect();
  const tc1 = (t >= T[1] && t < E.ricerca + 0.3 && tocco(t, E.ricerca - 0.12, { x: re.left + re.width / 2, y: re.top + re.height / 2 }))
    || (t >= E.ricerca + 0.2 && t < T[2] && tocco(t, E.ricerca + 0.35, { x: rr.left + rr.width * 0.6, y: rr.top + rr.height / 2 }));
  // story
  const st = $('#storia');
  mostrar(st, t, E.screenshot + 0.12, T[3], 60);
  const tg = st.querySelector('.tag');
  if (t >= E.tag8 - 0.05) pulo(tg, t, E.tag8 - 0.05, `translateX(-50%) rotate(-4deg) scale(${batida(t, E.tag8 + 0.25)})`); else tg.style.opacity = '0';
  // +20 punti
  const pu = $('#punti');
  mostrar(pu, t, E.venti - 0.1, T[4], 30);
  pu.querySelector('.n').style.transform = `scale(${batida(t, E.venti)})`;
  // domani 21:00
  const fi = $('#fine');
  mostrar(fi, t, T[4], T[5], 40);
  fi.querySelector('.ore').style.transform = `scale(${batida(t, E.ventuno)})`;
  pulo(fi.querySelector('.t'), t, E.vota - 0.1);
  pulo(fi.querySelector('.t2'), t, E.punto - 0.1, t >= E.conta ? `scale(${batida(t, E.conta)})` : '');
  // sem casa → escreve a cidade
  const cc = $('#cmCitta');
  mostrar(cc, t, T[5] + 0.05, T[6], 30);
  cc.querySelector('.txt').textContent = digita(t, E.citta14 - 0.3, 0.6, `📍 ${CITTA2} 🏠`);
  cc.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), s = ressalto(fase(t, e.ini(t), 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s})`;
  }
  // like + «trovata»
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[6], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  const tc2 = !tc1 && t >= T[6] && t < E.trovata17 && tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  if (!tc1 && !tc2) $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${440 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  const cl = $('#cmLike');
  mostrar(cl, t, E.p17 - 0.05, R.durata - 0.35, 30);
  cl.querySelector('.txt').textContent = digita(t, E.trovata17 - 0.1, 0.7, 'Trovata! ✅🏠');
  cl.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'stamp', { vol: 0.5 }); add(0.03, 'ding', { vol: 0.45, tono: 1.0 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  for (let t = 0.05, k = 0; t < E.case0 + 0.1; t += 0.07, k++) add(t, 'tick', { vol: 0.17, tono: 0.85 + k * 0.02 });
  add(E.case0 + 0.08, 'boom', { vol: 0.7 }); add(E.case0 + 0.1, 'stamp', { vol: 0.8 });
  add(E.tua1 - 0.04, 'stamp', { vol: 0.85 }); add(E.tua1, 'scintilla', { vol: 0.45 });
  add(E.trovi - 0.05, 'pop', { vol: 0.6, tono: 1.1 });
  for (let t = E.secondi; t < E.p5; t += 0.5) add(t, 'tick', { vol: 0.32, tono: 1.4 });
  add(E.sito3, 'pop', { vol: 0.5 });
  for (let i = 0; i < 9; i++) add(E.nome - 0.3 + i * 0.065, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(E.ricerca - 0.12, 'tap', { vol: 0.8 }); add(E.ricerca + 0.05, 'pop', { vol: 0.6, tono: 1.15 }); add(E.ricerca + 0.35, 'tap', { vol: 0.7 });
  add(E.ricerca + 0.3, 'whoosh', { vol: 0.5, dur: 0.4 });
  add(E.p5 - 0.04, 'boom', { vol: 0.75 }); add(E.p5 - 0.03, 'stamp', { vol: 0.85 }); add(E.p5, 'ding', { vol: 0.55, tono: 1.3 });
  add(E.screenshot - 0.05, 'tap', { vol: 0.9 }); add(E.screenshot - 0.02, 'flap', { vol: 0.7 }); add(E.screenshot + 0.12, 'whoosh', { vol: 0.45, dur: 0.35 });
  add(E.storie, 'pop', { vol: 0.5, tono: 1.2 }); add(E.tag8 - 0.05, 'pop', { vol: 0.7, tono: 1.3 }); add(E.tag8, 'notifica', { vol: 0.55 });
  add(E.venti - 0.36, 'silenzio', { dur: 0.3 }); add(E.venti - 0.05, 'boom', { vol: 0.85 }); add(E.venti - 0.04, 'stamp', { vol: 0.9 }); add(E.punti9, 'coin', { vol: 0.6 });
  add(E.fiamme - 0.12, 'whoosh', { vol: 0.5, dur: 0.3 }); for (let i = 0; i < 6; i++) add(E.fiamme + i * 0.18, 'fuoco', { vol: 0.45 });
  add(E.ventiquattro, 'ding', { vol: 0.45, tono: 1.2 });
  add(E.domani, 'ding', { vol: 0.5, tono: 1.0 }); add(E.ventuno, 'ding', { vol: 0.5, tono: 1.25 }); add(E.vota - 0.1, 'stamp', { vol: 0.8 });
  add(E.punto - 0.1, 'pop', { vol: 0.6, tono: 1.1 }); add(E.conta, 'coin', { vol: 0.5 });
  add(E.casa13, 'pop', { vol: 0.4 });
  for (let i = 0; i < 8; i++) add(E.citta14 - 0.3 + i * 0.075, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(E.costruiamo - 0.1, 'pop', { vol: 0.8, tono: 0.8 }); add(E.costruiamo, 'scintilla', { vol: 0.55 }); add(E.noi - 0.03, 'stamp', { vol: 0.8 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  for (let i = 0; i < 9; i++) add(E.trovata17 - 0.1 + i * 0.08, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(E.vedi, 'ding', { vol: 0.45, tono: 1.3 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  const k = D.snap.cariche;
  const cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const decorati = new Set((D.decori ?? []).map(d => d.conta));
  const escolhe = (cidade, lv) => D.casas.filter(x => D.luoghi[x.luogo].nome === cidade && !cargos.has(x.conta) && !decorati.has(x.conta) && x.livello >= lv[0] && x.livello <= lv[1]).sort((a, b) => b.tot - a.tot)[0];
  // casa de exemplo (Bologna): desenho normal do jogo, chamas pelo campo fiamme
  const c1 = escolhe(R.demo_citta, [3, 5]);
  c1.fiamme = 0;
  const p1 = citta.posCasa(c1);
  casa = { casa: c1, l: D.luoghi[c1.luogo], p: p1, h: ALTURA_NIVEL[c1.livello], topo: p1.y + ALTURA_NIVEL[c1.livello] * LOTE };
  // casa nova (Lecce): grupo próprio para "nascer"
  const c2 = escolhe(CITTA2, [1, 2]);
  const l2 = D.luoghi[c2.luogo];
  citta.nascoste.add(c2.conta); citta.cache.delete(l2.id); citta.ultimo = null;
  const o = costruisci(D, citta, () => !!mappa.notte, c2, { squadra: null, extra: new Set() });
  citta.grupo.add(o.g);
  const p2 = citta.posCasa(c2);
  nuova = { casa: c2, l: l2, o, p: p2, h: ALTURA_NIVEL[c2.livello], topo: c2.y + (o.pilha + 0.3) * LOTE };
  citta.atualizar?.(true);
  $('#busca .ris small').textContent = `📍 ${R.demo_citta}`;
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  etichette.push({ el: novaEtichetta(`<div class="box"><b>🏠 LA TUA CASA</b><em>📍 ${esc(R.demo_citta).toUpperCase()}</em></div><div class="freccia"></div>`), p: casa.p, y: casa.topo + LOTE * 0.4,
    vis: t => (t >= E.p5 && t < E.screenshot) || (t >= T[3] && t < E.fiamme - 0.1), ini: t => (t < E.screenshot ? E.p5 : T[3]) });
  etichette.push({ el: novaEtichetta(`<div class="box"><b>🏠 LA TUA CASA</b><em>📍 ${CITTA2.toUpperCase()}</em></div><div class="freccia"></div>`), p: nuova.p, y: nuova.topo,
    vis: t => t >= E.costruiamo + 0.25 && t < T[6], ini: () => E.costruiamo + 0.25 });
  stampi = [
    ['👆 UNA È<br><span class="g">LA TUA</span>', 380, 130, E.p1 - 0.05, E.p2 - 0.05, -4],
    ['🔎 LA TROVI IN<br><span class="g">10 SECONDI?</span>', 330, 100, E.p2 - 0.05, T[1], 3],
    ['✅ <span class="v">TROVATA!</span>', 330, 130, E.p5 - 0.05, E.screenshot - 0.02, -4],
    ['🔥 <span class="o">IN FIAMME</span><br>PER 24 ORE', 540, 100, E.fiamme - 0.05, T[4], 3],
    ['🏗️ LA COSTRUIAMO<br><span class="g">NOI</span>', 560, 96, E.costruiamo - 0.05, T[6], -3],
  ].map(([html, top, size, ini, fim, rot]) => { const d = document.createElement('div'); d.className = 'stamp forte'; d.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; d.innerHTML = html; $('#stampi').appendChild(d); return [d, ini, fim, rot]; });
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
    for (const x of ['#stampi', '#fisso', '#crono', '#etichette', '#tocco', '#cuori', '#storia', '#punti', '#brace']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · casa ${R.demo_citta} liv ${c1.livello} · nova ${CITTA2} liv ${c2.livello}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
