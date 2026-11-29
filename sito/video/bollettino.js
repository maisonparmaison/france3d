// Reel 25 "bollettino" (05/11): o telejornal do mapa — +675 casas e +46 cidades em 36 h (alfinetes reais das cidades novas),
// Roma 600 × Napoli 581, derby Torino × Napoli, o garoto de Termoli a 39 pontos do Presidente, domingo às 21,
// "metti mi piace" (coração) e "scrivi la tua città" (casa nova). O fim volta à primeira cena (loop).
// Números falados ficam fixos no roteiro (R.num); o resto vem do snapshot. window.preparar/quadro/suoni.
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

let D, mappa, citta, R, E, N, chaves, deco = [], etichette = [], stampi = [], casas = {}, pins = [], luoghiN = {};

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

// cortes secos: início de cada cena
const TAGLI = () => [E.p1, E.p2, E.p3, E.p6, E.p8, E.p10, E.p11, E.p12].map(x => x - 0.1);

// ---------- câmera ----------
function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const C = (l, dist, az, giu = 0.18) => ({ x: l.x, z: l.z, dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: o.h > 1.5 ? 0.28 : 0.08 });
  const [T1, T2, T3, T4, T5, T6, T7, T8] = TAGLI(), L = luoghiN, V = casas.vinc, Nw = casas.nuova;
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.1, -0.12);
  const lista = [
    ...cena(0, T1, ABRE, paese(0.95, 0.05)),
    ...cena(T1, T2, paese(0.82, 0.2, 0.15), paese(0.74, 0.06, 0.15)),
    ...cena(T2, T3, paese(1.02, -0.1, 0.1), paese(1.08, 0.04, 0.1)),
    // Roma → Napoli no "ma Napoli"
    [T3, C(L.roma, 3.2, -0.4)], [E.p5 - 0.12, C(L.roma, 2.4, 0.1)], [E.p5 - 0.1, C(L.napoli, 3.0, 0.5)], [T4 - 0.01, C(L.napoli, 2.3, 0.9)],
    ...cena(T4, T5, C(L.torino, 3.0, 0.6), C(L.torino, 2.2, 1.1)),
    ...cena(T5, T6, { ...Q(V, -0.6, 1.6), giu: 0.1 }, Q(V, 0.3, 0.95)),
    ...cena(T6, T7, paese(1.0, -0.15), paese(0.9, 0.05)),
    ...cena(T7, T8, paese(0.85, 0.2, 0.15), paese(0.8, 0.05, 0.15)),
    [T8, Q(Nw, -0.5, 1.2)], [R.durata - 1.1, Q(Nw, 0.4, 0.95)],
    [R.durata - 0.01, ABRE],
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
  const imp = [E.case1, E.citta2, E.seicento, E.diciannove, E.torino, E.trentanove, E.domenica, E.piace];
  const tremor = imp.reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

// ---------- textos ----------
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
const fr = x => x - Math.floor(x);
const CASE = Array.from({ length: 30 }, (_, i) => ({ x: 70 + fr(i * 0.618034 + 0.13) * 900, y: 700 + fr(i * 0.381966 + fr(i * 0.7548) * 0.5) * 560, atraso: i * 0.045 }));
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const pinIni = i => E.citta2 - 0.1 + i * Math.min(0.03, 1.0 / Math.max(1, pins.length));

function quadro(t) {
  camera(t);
  const [T1, T2, T3, T4, T5, T6, T7, T8] = TAGLI();
  for (const o of deco) o.anima(t * 1000);
  const kN = t < E.domani - 0.1 ? 0.001 : ressalto(fase(t, E.domani - 0.1, 0.45));
  casas.nuova.o.g.scale.setScalar(LOTE * Math.max(0.001, t < T8 ? 1 : kN));
  const impactos = [E.case1, E.citta2, E.diciannove, E.trentanove, E.piace];
  const fl = Math.max(...TAGLI().map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  $('#tg i').style.opacity = String(0.4 + 0.6 * (Math.sin(t * 6) > 0 ? 1 : 0));
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // 0. título
  const tit = $('#titolo');
  const cenas = [[0, T1, ['📰 ULTIME', '36 ORE']], [T5, E.p9 - 0.05, ['⚡ COLPO', 'DI SCENA']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  // 1-2. contadores
  const ct = $('#contatore');
  mostrar(ct, t, T1, T3, 20);
  if (t < T2) { ct.querySelector('.n').textContent = `+${num(conta(t, E.case1 - 0.6, 0.6, N.case, 0))}`; ct.querySelector('.s').innerHTML = '🏠 CASE <span class="g">NUOVE</span>'; ct.querySelector('.n').style.transform = `scale(${batida(t, E.case1)})`; }
  else { ct.querySelector('.n').textContent = `+${num(conta(t, E.citta2 - 0.6, 0.6, N.citta, 0))}`; ct.querySelector('.s').innerHTML = '📍 CITTÀ <span class="g">NUOVE</span>'; ct.querySelector('.n').style.transform = `scale(${batida(t, E.citta2)})`; }
  [...$('#case').children].forEach((el, i) => {
    const c = CASE[i], ini = E.p1 + c.atraso, vis = t >= ini && t < T2;
    el.style.opacity = vis ? '1' : '0';
    if (vis) el.style.transform = `translate(${c.x}px, ${c.y}px) scale(${ressalto(fase(t, ini, 0.3))})`;
  });
  pins.forEach((pn, i) => {
    const vis = t >= pinIni(i) && t < T3;
    if (!vis) { pn.el.style.opacity = '0'; return; }
    const p = projetar(pn.x, pn.y, pn.z), k = ressalto(fase(t, pinIni(i), 0.3));
    pn.el.style.opacity = p.ok ? '1' : '0';
    pn.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(-45deg) scale(${0.3 + 0.7 * k})`;
  });
  // 3. Roma × Napoli
  const c2 = $('#citta2');
  mostrar(c2, t, T3 + 0.05, T4);
  const n2 = c2.querySelectorAll('.n');
  n2[0].textContent = num(conta(t, T3 + 0.1, 0.8, N.roma, 0)); n2[1].textContent = num(conta(t, E.p5 - 0.1, 0.8, N.napoli, 0));
  n2[0].style.transform = `scale(${batida(t, E.seicento)})`;
  pulo(c2.querySelector('.diff'), t, E.diciannove - 0.05);
  // 4. derby
  const dz = $('#derby');
  mostrar(dz, t, T4 + 0.05, T5);
  const nd = dz.querySelectorAll('.n');
  nd[0].textContent = num(conta(t, E.torino - 0.2, 0.8, R.derby.torino, 0)); nd[1].textContent = num(conta(t, E.torino - 0.2, 0.8, R.derby.napoli, 0));
  dz.querySelector('.a').style.boxShadow = t >= E.avanti - 0.05 ? 'inset 0 0 0 10px #FFC93C' : '';
  // 5. desafiante
  const sf = $('#sfida');
  mostrar(sf, t, E.p9 - 0.05, T6);
  const ns = sf.querySelectorAll('.n');
  ns[0].textContent = num(conta(t, E.p9, 0.9, N.sfidante, 0)); ns[1].textContent = num(conta(t, E.p9, 0.9, N.presidente, 0));
  pulo(sf.querySelector('.diff'), t, E.trentanove - 0.05);
  // 6. domingo
  const vo = $('#voto');
  mostrar(vo, t, T6, T7, 40);
  vo.querySelector('.ore').style.transform = `scale(${batida(t, E.domenica)})`;
  pulo(vo.querySelector('.t'), t, E.vota - 0.05);
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), s = ressalto(fase(t, e.ini, 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s})`;
  }
  // 7. coração
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T7, T8, 30);
  cu.textContent = t >= E.piace ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.piace ? batida(t, E.piace) * (1 + 0.04 * Math.sin((t - E.piace) * 8)) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T7 && t < T8) tocco(t, E.piace - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.piace - c.atraso, vis = dt > 0 && dt < 1.5 && t < T8;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${450 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  // 8. comentário com a cidade (digitando) e a casa nova
  const cm = $('#comm');
  mostrar(cm, t, T8 + 0.05, R.durata - 0.35);
  const frase = `📍 ${R.demo_citta} 🏠`, k = Math.floor(clamp((t - E.citta12) / 0.6) * [...frase].length);
  cm.querySelector('.txt').textContent = [...frase].slice(0, k).join('');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

// efeitos sonoros: um por acontecimento na tela; impactos com silêncio antes
function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'stamp', { vol: 0.55 }); add(0.03, 'ding', { vol: 0.45, tono: 1.0 }); add(0.25, 'ding', { vol: 0.4, tono: 1.25 }); add(0.5, 'ding', { vol: 0.4, tono: 1.5 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  CASE.forEach((c, i) => add(E.p1 + c.atraso, 'pop', { vol: 0.2, tono: 0.9 + (i % 6) * 0.07 }));
  for (let t = E.case1 - 0.6, k = 0; t < E.case1; t += 0.06, k++) add(t, 'tick', { vol: 0.16, tono: 0.9 + k * 0.05 });
  add(E.case1 - 0.02, 'boom', { vol: 0.75 }); add(E.case1, 'stamp', { vol: 0.85 });
  pins.forEach((_, i) => { if (i % 2 === 0) add(pinIni(i), 'pop', { vol: 0.2, tono: 0.95 + (i % 8) * 0.05 }); });
  add(E.citta2 - 0.02, 'boom', { vol: 0.75 }); add(E.citta2, 'stamp', { vol: 0.85 }); add(E.prima, 'scintilla', { vol: 0.45 });
  add(T[2] + 0.05, 'vento', { vol: 0.3, dur: 0.9 }); add(E.seicento, 'coin', { vol: 0.55 }); add(E.grande, 'ding', { vol: 0.45, tono: 1.2 });
  add(E.p5 - 0.12, 'whoosh', { vol: 0.4, dur: 0.35 });
  add(E.diciannove - 0.4, 'silenzio', { dur: 0.35 }); add(E.diciannove - 0.38, 'riser', { dur: 0.33, vol: 0.45 }); add(E.diciannove - 0.04, 'boom', { vol: 0.8 }); add(E.diciannove - 0.03, 'stamp', { vol: 0.9 });
  add(E.derby, 'fischio', { vol: 0.35, dur: 0.4 }); for (let t = E.torino - 0.2, k = 0; t < E.torino + 0.6; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 }); add(E.avanti, 'coin', { vol: 0.55 });
  add(T[4] + 0.02, 'riser', { dur: 0.3, vol: 0.4 }); add(E.scena, 'boom', { vol: 0.7 }); add(E.scena + 0.02, 'stamp', { vol: 0.8 });
  for (let t = E.p9, k = 0; t < E.p9 + 0.9; t += 0.07, k++) add(t, 'tick', { vol: 0.2, tono: 0.9 + k * 0.05 });
  add(E.trentanove - 0.4, 'silenzio', { dur: 0.35 }); add(E.trentanove - 0.38, 'riser', { dur: 0.33, vol: 0.5 }); add(E.trentanove - 0.04, 'boom', { vol: 0.85 }); add(E.trentanove - 0.03, 'stamp', { vol: 0.95 }); add(E.pres9, 'flap', { vol: 0.45 });
  add(E.domenica, 'ding', { vol: 0.5, tono: 1.0 }); add(E.ventuno, 'ding', { vol: 0.5, tono: 1.25 }); add(E.vota - 0.04, 'stamp', { vol: 0.8 });
  add(E.piace - 0.12, 'tap', { vol: 0.8 }); add(E.piace, 'pop', { vol: 0.8, tono: 1.2 }); add(E.piace + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.piace + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.giorno11, 'ding', { vol: 0.4, tono: 1.3 });
  for (let i = 0; i < 6; i++) add(E.citta12 + i * 0.1, 'tasto', { vol: 0.45, tono: 1 + (i % 3) * 0.08 });
  add(E.domani - 0.1, 'pop', { vol: 0.8, tono: 0.8 }); add(E.domani, 'scintilla', { vol: 0.5 }); add(E.tu, 'stamp', { vol: 0.8 }); add(E.tu + 0.05, 'coin', { vol: 0.5 });
  add(R.durata - 0.8, 'riser', { dur: 0.75, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi; N = R.num;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  const k = D.snap.cariche;
  casas.vinc = decorare(R.sfidante, []);
  const cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const c = D.casas.filter(x => D.luoghi[x.luogo].nome === R.demo_citta && !cargos.has(x.conta) && x.livello >= 2 && x.livello <= 4).sort((a, b) => b.tot - a.tot)[0];
  if (!c) throw new Error(`sem casa de exemplo em ${R.demo_citta}`);
  casas.nuova = decorare(c.conta, []);
  citta.atualizar?.(true);
  luoghiN = { roma: luogoDi('Roma'), napoli: luogoDi('Napoli'), torino: luogoDi('Torino') };
  const d = D.snap.derby;
  const nomeIstat = i => D.comunePorIstat.get(i)?.nome;
  R.derby = { torino: nomeIstat(d.a) === 'Torino' ? d.pts_a : d.pts_b, napoli: nomeIstat(d.a) === 'Napoli' ? d.pts_a : d.pts_b };
  // alfinetes nas cidades fundadas depois do corte
  const novas = D.luoghi.filter(l => l.fondatore_ts > Date.parse(R.desde));
  pins = novas.map(l => { const el = document.createElement('div'); $('#pins').appendChild(el); return { x: l.x, y: mappa.altura(l.x, l.z) + 0.02, z: l.z, el }; });
  $('#case').innerHTML = CASE.map(() => '<i>🏠</i>').join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [['👑 LA PIÙ<br><span class="g">GRANDE</span>', 900, 100, E.grande - 0.05, E.p5 - 0.1, -3], ['📍 DOMANI<br><span class="g">CI SEI TU</span>', 560, 100, E.domani - 0.05, R.durata - 0.35, 3]]
    .map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  $('#domani').remove();
  etichette.push({ el: novaEtichetta(`<div class="box oro"><b>😎 @${esc(R.sfidante)}</b><em>📍 TERMOLI</em></div><div class="freccia"></div>`), p: casas.vinc.p, y: casas.vinc.topo, vis: t => t >= T[4] + 0.2 && t < E.p9 - 0.05, ini: T[4] + 0.2 });
  etichette.push({ el: novaEtichetta(`<div class="box"><b>🏠 LA TUA CASA</b><em>📍 ${esc(R.demo_citta).toUpperCase()}</em></div><div class="freccia"></div>`), p: casas.nuova.p, y: casas.nuova.topo, vis: t => t >= E.domani + 0.25 && t < R.durata - 0.9, ini: E.domani + 0.25 });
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
    for (const s of ['#stampi', '#fisso', '#titolo', '#etichette', '#contatore', '#case', '#tocco', '#cuori']) $(s).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · case ${D.snap.case.length} · cidades novas desde ${R.desde}: ${novas.length} · derby T ${R.derby.torino} × N ${R.derby.napoli} · demo @${c.conta} (${R.demo_citta}) · sfidante liv ${casas.vinc.casa.livello}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
