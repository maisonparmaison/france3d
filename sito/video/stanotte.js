// Reel 28 "stanotte" (06/11): notícias em contagem regressiva "5 cose successe stanotte" — N°5 +312 casas e +27 cidades
// (alfinetes reais), N°4 Roma 608 × Napoli 586, N°3 derby Torino × Napoli, N°2 @andrea_nannotti nível 12,
// N°1 o sorpasso do garoto de Termoli (1.694 × 1.669) e a casa d'oro do prêmio, domingo 21h, like e "scrivi la tua città".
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

// início de cada cena (corte seco)
const S = () => ({ n5: E.p1, citta: E.p3, n4: E.p4, n3: E.p8, n2: E.p13, n1: E.p15, sorp: E.p17, oro: E.p19, dom: E.p20, like: E.p21, comm: E.p22 });
const TAGLI = () => Object.values(S()).map(x => x - 0.1);
// contagem: [início do "Numero X", fim do selo grande, número, rótulo]
const RANK = () => [[E.p1, E.p2, 5], [E.p4, E.p5, 4], [E.p8, E.p9, 3], [E.p13, E.p14, 2], [E.p15, E.p16, 1]];

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const C = (l, dist, az, giu = 0.18) => ({ x: l.x, z: l.z, dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: o.h > 1.5 ? 0.28 : 0.08 });
  const s = S(), L = luoghiN, V = casas.vinc, A = casas.liv, Nw = casas.nuova;
  const cena = (ini, fim, a, c) => [[ini - 0.1, a], [fim - 0.11, c]];
  const ABRE = paese(1.1, -0.12);
  const lista = [
    [0, ABRE], [s.n5 - 0.11, paese(0.95, 0.05)],
    ...cena(s.n5, s.citta, paese(0.82, 0.2, 0.15), paese(0.74, 0.06, 0.15)),
    ...cena(s.citta, s.n4, paese(1.02, -0.1, 0.1), paese(1.08, 0.04, 0.1)),
    [s.n4 - 0.1, C(L.roma, 3.4, -0.4)], [E.p6 - 0.12, C(L.roma, 2.4, 0.1)], [E.p6 - 0.1, C(L.napoli, 3.0, 0.5)], [s.n3 - 0.11, C(L.napoli, 2.2, 0.9)],
    ...cena(s.n3, s.n2, C(L.torino, 3.2, 0.6), C(L.torino, 2.0, 1.2)),
    ...cena(s.n2, s.n1, { ...Q(A, -0.7, 1.7), giu: 0.1 }, Q(A, 0.2, 1.0)),
    ...cena(s.n1, s.sorp, C(V.l, 3.0, -0.3, 0.1), C(V.l, 1.6, 0.1, 0.1)),
    ...cena(s.sorp, s.oro, { ...Q(V, -0.6, 1.6), giu: 0.1 }, Q(V, 0.2, 1.1)),
    ...cena(s.oro, s.dom, Q(V, 0.5, 0.8), Q(V, 1.1, 0.7)),
    ...cena(s.dom, s.like, paese(1.0, -0.15), paese(0.9, 0.05)),
    ...cena(s.like, s.comm, paese(0.85, 0.2, 0.15), paese(0.8, 0.05, 0.15)),
    [s.comm - 0.1, Q(Nw, -0.5, 1.2)], [R.durata - 1.1, Q(Nw, 0.4, 0.95)],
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
  const imp = [E.case2, E.citta3, E.ventidue, E.scappando, E.dodici, E.l1694, E.oro, E.like];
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
const fr = x => x - Math.floor(x);
const CASE = Array.from({ length: 30 }, (_, i) => ({ x: 70 + fr(i * 0.618034 + 0.13) * 900, y: 700 + fr(i * 0.381966 + fr(i * 0.7548) * 0.5) * 560, atraso: i * 0.045 }));
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const pinIni = i => E.citta3 - 0.1 + i * Math.min(0.03, 1.0 / Math.max(1, pins.length));

function quadro(t) {
  camera(t);
  const s = S();
  for (const o of deco) o.anima(t * 1000);
  const kN = t < E.citta22 - 0.1 ? 0.001 : ressalto(fase(t, E.citta22 - 0.1, 0.45));
  casas.nuova.o.g.scale.setScalar(LOTE * Math.max(0.001, t < s.comm - 0.1 ? 1 : kN));
  const impactos = [E.case2, E.citta3, E.ventidue, E.scappando, E.dodici, E.l1694, E.oro, E.like];
  const fl = Math.max(...TAGLI().map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // faixa com o número atual
  const rk = RANK().filter(r => t >= r[0] - 0.1).pop();
  const tg = rk && t < s.dom - 0.1 ? `<b>N°${rk[2]}</b>STANOTTE SULLA MAPPA` : '🌙 STANOTTE SULLA MAPPA';
  if ($('#tg div').innerHTML !== tg) $('#tg div').innerHTML = tg;
  // selo grande do número
  const rn = $('#rank'), ra = RANK().find(r => t >= r[0] - 0.1 && t < r[1] - 0.1);
  if (ra) { mostrar(rn, t, ra[0] - 0.1, ra[1] - 0.1, 20); rn.querySelector('.n').textContent = ra[2]; rn.querySelector('.n').style.transform = `scale(${batida(t, [E.cinque, E.quattro, E.tre, E.due, E.uno][5 - ra[2]])}) rotate(${(ra[2] % 2 ? -1 : 1) * 4}deg)`; rn.querySelector('.s').innerHTML = 'NUMERO'; } else rn.style.opacity = '0';
  // títulos
  const tit = $('#titolo');
  const cenas = [[0, s.n5 - 0.1, ['🌙 5 COSE', 'SUCCESSE STANOTTE']], [E.p9 - 0.05, E.p10 - 0.1, ['⚔️ IL DERBY', 'DELLA SETTIMANA']],
    [E.livello - 0.05, s.n1 - 0.1, ['⬆️ LIVELLO 12', `@${R.liv_conta}`]], [E.p16 - 0.05, s.sorp - 0.1, ['🚨 SORPASSO', 'NELLA NOTTE']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  // N°5: contadores
  const ct = $('#contatore');
  mostrar(ct, t, E.p2 - 0.05, s.n4 - 0.1, 20);
  if (t < s.citta - 0.1) { ct.querySelector('.n').textContent = `+${num(conta(t, E.case2 - 0.1, 0.6, N.case, 0))}`; ct.querySelector('.s').innerHTML = '🏠 CASE <span class="g">IN 12 ORE</span>'; ct.querySelector('.n').style.transform = `scale(${batida(t, E.case2 + 0.5)})`; }
  else { ct.querySelector('.n').textContent = `+${num(conta(t, E.citta3 - 0.1, 0.6, N.citta, 0))}`; ct.querySelector('.s').innerHTML = '📍 CITTÀ <span class="g">NUOVE</span>'; ct.querySelector('.n').style.transform = `scale(${batida(t, E.citta3 + 0.5)})`; }
  [...$('#case').children].forEach((el, i) => {
    const c = CASE[i], ini = E.case2 + c.atraso, vis = t >= ini && t < s.citta - 0.1;
    el.style.opacity = vis ? '1' : '0';
    if (vis) el.style.transform = `translate(${c.x}px, ${c.y}px) scale(${ressalto(fase(t, ini, 0.3))})`;
  });
  pins.forEach((pn, i) => {
    const vis = t >= pinIni(i) && t < s.n4 - 0.1;
    if (!vis) { pn.el.style.opacity = '0'; return; }
    const p = projetar(pn.x, pn.y, pn.z), k = ressalto(fase(t, pinIni(i), 0.3));
    pn.el.style.opacity = p.ok ? '1' : '0';
    pn.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(-45deg) scale(${0.3 + 0.7 * k})`;
  });
  // N°4: Roma × Napoli
  const c2 = $('#citta2');
  mostrar(c2, t, E.p5 - 0.05, s.n3 - 0.1);
  const n2 = c2.querySelectorAll('.n');
  n2[0].textContent = num(conta(t, E.p5, 0.7, N.roma, 0)); n2[1].textContent = num(conta(t, E.p6 - 0.1, 0.8, N.napoli, 0));
  n2[0].style.transform = `scale(${batida(t, E.r608)})`; n2[1].style.transform = `scale(${batida(t, E.n586)})`;
  pulo(c2.querySelector('.diff'), t, E.ventidue - 0.05);
  // N°3: derby
  const dz = $('#derby');
  mostrar(dz, t, E.p10 - 0.05, s.n2 - 0.1);
  const nd = dz.querySelectorAll('.n');
  nd[0].textContent = num(conta(t, E.p10, 0.9, R.derby.torino, 0)); nd[1].textContent = num(conta(t, E.p11 - 0.1, 0.9, R.derby.napoli, 0));
  dz.querySelector('.a').style.boxShadow = t >= E.scappando - 0.05 ? 'inset 0 0 0 10px #FFC93C' : '';
  pulo(dz.querySelector('.diff'), t, E.scappando - 0.05);
  // N°1: sorpasso
  const sf = $('#sfida');
  mostrar(sf, t, E.p18 - 0.05, s.oro - 0.1);
  const ns = sf.querySelectorAll('.n');
  ns[0].textContent = num(conta(t, E.l1694 - 0.1, 0.9, N.sfidante, 0)); ns[1].textContent = num(conta(t, E.p1669 - 0.3, 0.6, N.presidente, 0));
  sf.querySelector('.a').style.boxShadow = t >= E.p1669 + 0.3 ? 'inset 0 0 0 10px #FFC93C' : '';
  pulo(sf.querySelector('.diff'), t, E.p1669 + 0.3);
  // domingo
  const vo = $('#voto');
  mostrar(vo, t, s.dom - 0.1, s.like - 0.1, 40);
  vo.querySelector('.ore').style.transform = `scale(${batida(t, E.domenica)})`;
  pulo(vo.querySelector('.t'), t, E.vota - 0.05);
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), k = ressalto(fase(t, e.ini, 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${k})`;
  }
  // like
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, s.like - 0.1, s.comm - 0.1, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) * (1 + 0.04 * Math.sin((t - E.like) * 8)) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= s.like - 0.1 && t < s.comm - 0.1) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5 && t < s.comm - 0.1;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${450 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  // comentário com a cidade e a casa nova
  const cm = $('#comm');
  mostrar(cm, t, s.comm - 0.05, R.durata - 0.35);
  const frase = `📍 ${R.demo_citta} 🏠`, k = Math.floor(clamp((t - E.commenti) / 0.6) * [...frase].length);
  cm.querySelector('.txt').textContent = [...frase].slice(0, k).join('');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI(), sc = S();
  add(0, 'vento', { vol: 0.3, dur: 1.4 }); add(0.05, 'ding', { vol: 0.45, tono: 1.0 }); add(0.3, 'ding', { vol: 0.4, tono: 1.25 }); add(0.55, 'ding', { vol: 0.4, tono: 1.5 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.32, tono: 0.7 }); });
  // cada número da contagem: rufar curto + carimbo
  [E.cinque, E.quattro, E.tre, E.due, E.uno].forEach((ti, i) => {
    for (let t = ti - 0.35, k = 0; t < ti; t += 0.05, k++) add(t, 'tick', { vol: 0.2, tono: 0.8 + k * 0.05 });
    add(ti - 0.03, 'boom', { vol: 0.6 + i * 0.05 }); add(ti, 'stamp', { vol: 0.8 });
  });
  CASE.forEach((c, i) => add(E.case2 + c.atraso, 'pop', { vol: 0.2, tono: 0.9 + (i % 6) * 0.07 }));
  add(E.case2 + 0.48, 'stamp', { vol: 0.75 });
  pins.forEach((_, i) => { if (i % 2 === 0) add(pinIni(i), 'pop', { vol: 0.2, tono: 0.95 + (i % 8) * 0.05 }); });
  add(E.citta3 + 0.48, 'stamp', { vol: 0.75 }); add(E.prima, 'scintilla', { vol: 0.45 });
  add(E.r608, 'coin', { vol: 0.5 }); add(E.p6 - 0.12, 'whoosh', { vol: 0.4, dur: 0.35 }); add(E.n586, 'coin', { vol: 0.5 });
  add(E.ventidue - 0.4, 'silenzio', { dur: 0.35 }); add(E.ventidue - 0.38, 'riser', { dur: 0.33, vol: 0.45 }); add(E.ventidue - 0.04, 'boom', { vol: 0.8 }); add(E.ventidue - 0.03, 'stamp', { vol: 0.9 });
  add(E.derby, 'fischio', { vol: 0.35, dur: 0.4 });
  for (let t = E.p10, k = 0; t < E.p10 + 0.9; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  for (let t = E.p11 - 0.1, k = 0; t < E.p11 + 0.8; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  add(E.scappando - 0.04, 'boom', { vol: 0.7 }); add(E.scappando - 0.03, 'stamp', { vol: 0.85 }); add(E.scappando + 0.1, 'whoosh', { vol: 0.35, dur: 0.4 });
  add(E.andrea, 'ding', { vol: 0.45, tono: 1.2 }); add(E.livello - 0.05, 'riser', { dur: 0.3, vol: 0.4 }); add(E.dodici - 0.03, 'stamp', { vol: 0.85 }); add(E.dodici, 'scintilla', { vol: 0.5 });
  add(E.sorpasso - 0.4, 'silenzio', { dur: 0.35 }); add(E.sorpasso - 0.38, 'riser', { dur: 0.35, vol: 0.5 }); add(E.sorpasso - 0.04, 'boom', { vol: 0.85 }); add(E.sorpasso - 0.03, 'stamp', { vol: 0.9 });
  add(E.termoli, 'ding', { vol: 0.45, tono: 1.25 }); add(E.passa, 'whoosh', { vol: 0.4, dur: 0.4 });
  for (let t = E.l1694 - 0.1, k = 0; t < E.l1694 + 0.8; t += 0.07, k++) add(t, 'tick', { vol: 0.2, tono: 0.9 + k * 0.05 });
  add(E.p1669 - 0.3, 'tick', { vol: 0.3 }); add(E.p1669 + 0.26, 'boom', { vol: 0.85 }); add(E.p1669 + 0.28, 'stamp', { vol: 0.95 }); add(E.p1669 + 0.3, 'coin', { vol: 0.55 });
  add(E.oro - 0.05, 'scintilla', { vol: 0.6 }); add(E.oro, 'coin', { vol: 0.6 }); add(E.oro + 0.05, 'stamp', { vol: 0.7 });
  add(E.domenica, 'ding', { vol: 0.5, tono: 1.0 }); add(E.ventuno, 'ding', { vol: 0.5, tono: 1.25 }); add(E.vota - 0.04, 'stamp', { vol: 0.8 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  for (let i = 0; i < 6; i++) add(E.commenti + i * 0.1, 'tasto', { vol: 0.45, tono: 1 + (i % 3) * 0.08 });
  add(E.citta22 - 0.1, 'pop', { vol: 0.8, tono: 0.8 }); add(E.citta22, 'scintilla', { vol: 0.5 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi; N = R.num;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  const k = D.snap.cariche;
  casas.vinc = decorare(R.sfidante, R.premio);
  casas.liv = decorare(R.liv_conta, []);
  const cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const c = D.casas.filter(x => D.luoghi[x.luogo].nome === R.demo_citta && !cargos.has(x.conta) && x.livello >= 2 && x.livello <= 4).sort((a, b) => b.tot - a.tot)[0];
  if (!c) throw new Error(`sem casa de exemplo em ${R.demo_citta}`);
  casas.nuova = decorare(c.conta, []);
  citta.atualizar?.(true);
  luoghiN = { roma: luogoDi('Roma'), napoli: luogoDi('Napoli'), torino: luogoDi('Torino') };
  const d = D.snap.derby;
  const nomeIstat = i => D.comunePorIstat.get(i)?.nome;
  R.derby = { torino: nomeIstat(d.a) === 'Torino' ? d.pts_a : d.pts_b, napoli: nomeIstat(d.a) === 'Napoli' ? d.pts_a : d.pts_b };
  $('#derby .diff').innerHTML = `<small>TORINO SCAPPA</small>+${R.derby.torino - R.derby.napoli}`;
  const novas = D.luoghi.filter(l => l.fondatore_ts > Date.parse(R.desde));
  pins = novas.map(l => { const el = document.createElement('div'); $('#pins').appendChild(el); return { x: l.x, y: mappa.altura(l.x, l.z) + 0.02, z: l.z, el }; });
  $('#case').innerHTML = CASE.map(() => '<i>🏠</i>').join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const s = S();
  stampi = [['✨ CASA<br><span class="g">D’ORO</span>', 330, 130, E.oro - 0.05, s.dom - 0.1, -3], ['📍 SCRIVI LA<br><span class="g">TUA CITTÀ</span>', 600, 96, E.citta22 + 0.1, R.durata - 0.35, 3]]
    .map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  etichette.push({ el: novaEtichetta(`<div class="box"><b>⬆️ @${esc(R.liv_conta)}</b><em>📍 ${esc(casas.liv.l.nome).toUpperCase()}</em></div><div class="freccia"></div>`), p: casas.liv.p, y: casas.liv.topo, vis: t => t >= E.andrea && t < E.livello - 0.05, ini: E.andrea });
  etichette.push({ el: novaEtichetta(`<div class="box oro"><b>😎 @${esc(R.sfidante)}</b><em>📍 TERMOLI</em></div><div class="freccia"></div>`), p: casas.vinc.p, y: casas.vinc.topo, vis: t => t >= E.termoli - 0.1 && t < E.p18 - 0.05, ini: E.termoli - 0.1 });
  etichette.push({ el: novaEtichetta(`<div class="box"><b>🏠 LA TUA CASA</b><em>📍 ${esc(R.demo_citta).toUpperCase()}</em></div><div class="freccia"></div>`), p: casas.nuova.p, y: casas.nuova.topo, vis: t => t >= E.citta22 + 0.25 && t < R.durata - 0.9, ini: E.citta22 + 0.25 });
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
    for (const x of ['#stampi', '#fisso', '#titolo', '#etichette', '#contatore', '#case', '#tocco', '#cuori', '#rank', '#sfida', '#tg']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · case ${D.snap.case.length} · cidades novas desde ${R.desde}: ${novas.length} · derby T ${R.derby.torino} × N ${R.derby.napoli} · demo @${c.conta} · ${R.liv_conta} liv ${casas.liv.casa.livello} (${casas.liv.l.nome}) · sfidante liv ${casas.vinc.casa.livello}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
