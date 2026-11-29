// Reel 30 "rinforzi" (06/11): interação — derby Torino × Napoli: "Napoli, ti stanno battendo", placar real, Torino a 49 da
// quota 2.000, "napoletani, torinesi: chiamate i rinforzi" (casas chovendo), o que dá pontos, fluxo de comentários
// "Napoli"/"Torino", a casa nova que aparece em Napoli, tagga un amico, domingo 21:00, like. O fim volta ao início (loop).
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

let D, mappa, citta, R, E, chaves, deco = [], etichette = [], stampi = [], casas = {}, L = {}, CM = [];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
function decorare(conta, extra) {
  const casa = D.porConta.get(conta);
  const l = D.luoghi[casa.luogo];
  citta.nascoste.add(conta); citta.cache.delete(l.id); citta.ultimo = null;
  const o = costruisci(D, citta, () => !!mappa.notte, casa, { squadra: null, extra: new Set(extra) });
  citta.grupo.add(o.g);
  deco.push(o);
  return { casa, l, o, p: citta.posCasa(casa), topo: casa.y + (o.pilha + 0.3) * LOTE, h: ALTURA_NIVEL[casa.livello] };
}
const luogoDi = nome => { const l = D.luoghi.find(x => x.nome === nome); if (!l) throw new Error(`${nome} sem casas`); return l; };
const TAGLI = () => [E.p1, E.p2, E.p3, E.p4, E.p6, E.p8, E.p10, E.p12, E.p13, E.p14].map(x => x - 0.1);

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const C = (l, dist, az, giu = 0.18) => ({ x: l.x, z: l.z, dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: o.h > 1.5 ? 0.28 : 0.08 });
  const T = TAGLI(), Nw = casas.nuova;
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = C(L.napoli, 3.4, -0.3);
  const lista = [
    ...cena(0, T[0], ABRE, C(L.napoli, 2.2, 0.2)),
    ...cena(T[0], T[1], C(L.torino, 3.0, 0.5), C(L.torino, 2.3, 0.9)),
    ...cena(T[1], T[2], C(L.napoli, 2.8, 0.6), C(L.napoli, 2.2, 1.0)),
    ...cena(T[2], T[3], C(L.torino, 2.4, 1.2), C(L.torino, 1.8, 1.7)),
    [T[3], C(L.napoli, 3.2, -0.6)], [E.torinesi - 0.12, C(L.napoli, 2.6, -0.3)], [E.torinesi - 0.1, C(L.torino, 3.0, 0.3)], [E.p5 - 0.12, C(L.torino, 2.5, 0.6)],
    [E.p5 - 0.1, paese(0.95, -0.1, 0.12)], [T[4] - 0.01, paese(0.85, 0.08, 0.12)],
    ...cena(T[4], T[5], paese(0.82, 0.25, 0.15), paese(0.74, 0.08, 0.15)),
    ...cena(T[5], T[6], C(L.napoli, 2.6, 0.9), C(L.napoli, 1.9, 1.3)),
    [T[6], Q(Nw, -0.5, 1.3)], [T[7] - 0.01, Q(Nw, 0.5, 0.95)],
    ...cena(T[7], T[8], C(L.torino, 2.8, -0.4), C(L.torino, 2.0, 0.1)),
    ...cena(T[8], T[9], paese(1.0, -0.15), paese(0.9, 0.05)),
    [T[9], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.78, 0.05, 0.15)], [R.durata - 0.01, ABRE],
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
  const imp = [E.battendo, E.t1951, E.n1778, E.q49, E.rinforzi, E.citta7, E.compare, E.ventuno, E.like];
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
const CASE = Array.from({ length: 26 }, (_, i) => ({ x: 60 + fr(i * 0.618034 + 0.21) * 900, y: 560 + fr(i * 0.381966 + fr(i * 0.7548) * 0.5) * 640, atraso: i * 0.05 }));
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function quadro(t) {
  camera(t);
  const T = TAGLI();
  for (const o of deco) o.anima(t * 1000);
  const kN = t < E.compare - 0.1 ? 0.001 : ressalto(fase(t, E.compare - 0.1, 0.45));
  casas.nuova.o.g.scale.setScalar(LOTE * Math.max(0.001, t < T[6] || t >= T[7] ? 1 : kN));
  const impactos = [E.battendo, E.q49, E.rinforzi, E.citta7, E.compare, E.like];
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  // alarme vermelho pulsando no começo
  $('#allarme').style.opacity = t < T[2] ? String(0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 7))) : '0';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  const tit = $('#titolo');
  const cenas = [[0, T[0], ['🚨 NAPOLI', t >= E.battendo - 0.3 ? 'TI STANNO BATTENDO' : '']], [T[5], E.napoli9 - 0.1, ['💬 SCRIVI', 'QUI SOTTO 👇']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  // placar
  const dz = $('#derby');
  mostrar(dz, t, T[0], T[2]);
  const nd = dz.querySelectorAll('.n');
  nd[0].textContent = num(conta(t, E.p1, 0.7, R.derby.torino, 0)); nd[1].textContent = t >= E.p2 - 0.1 ? num(conta(t, E.p2 - 0.1, 0.8, R.derby.napoli, 0)) : '?';
  nd[0].style.transform = `scale(${batida(t, E.t1951)})`; nd[1].style.transform = `scale(${batida(t, E.n1778)})`;
  dz.querySelector('.a').style.boxShadow = t >= E.n1778 + 0.4 ? 'inset 0 0 0 10px #FFC93C' : '';
  // quota 2.000
  const qt = $('#quota');
  mostrar(qt, t, T[2], T[3]);
  qt.querySelector('.barra i').style.width = `${100 * conta(t, E.p3 + 0.1, 1.2, R.derby.torino / 2000, 0)}%`;
  qt.querySelector('.diff').innerHTML = `<small>MANCANO</small>${2000 - R.derby.torino}`;
  pulo(qt.querySelector('.diff'), t, E.q49 - 0.05, t >= E.q49 ? `scale(${batida(t, E.q49)})` : '');
  qt.querySelector('.barra b').style.transform = `translateY(-50%) scale(${batida(t, E.duemila)})`;
  // torcidas + casas chovendo
  const tf = $('#tifo').children;
  if (t >= T[3] && t < E.p5 - 0.1) { pulo(tf[0], t, E.napoletani - 0.05); pulo(tf[1], t, E.torinesi - 0.05); } else { tf[0].style.opacity = '0'; tf[1].style.opacity = '0'; }
  [...$('#case').children].forEach((el, i) => {
    const c = CASE[i], ini = E.rinforzi - 0.1 + c.atraso, vis = t >= ini && t < T[4];
    el.style.opacity = vis ? '1' : '0';
    if (vis) { const k = fase(t, ini, 0.35); el.style.transform = `translate(${c.x}px, ${c.y - 500 * (1 - suave(k))}px) scale(${0.6 + 0.4 * ressalto(k)})`; el.textContent = i % 2 ? '🏠' : (i % 4 ? '🔴' : '🔵'); }
  });
  // regras
  const rg = $('#regole');
  mostrar(rg, t, T[4], T[5]);
  const rr = rg.querySelectorAll('.r');
  pulo(rr[0], t, E.commento - 0.05); pulo(rr[1], t, E.casa6 - 0.05);
  rr[0].querySelector('em').style.transform = `scale(${batida(t, E.punti7)})`; rr[1].querySelector('em').style.transform = `scale(${batida(t, E.punti7 + 0.1)})`;
  pulo(rg.querySelector('.tot'), t, E.citta7 - 0.1);
  // comentários
  CM.forEach(c => {
    const vis = t >= c.ini && t < c.fim;
    if (!vis) { c.el.style.opacity = '0'; return; }
    const k = ressalto(fase(t, c.ini, 0.3)), sai = fase(t, c.fim - 0.2, 0.2);
    c.el.style.opacity = String(1 - sai);
    c.el.style.transform = `translateY(${c.top + (1 - Math.min(1, k)) * 60}px) scale(${0.85 + 0.15 * k})`;
    c.el.querySelector('.txt').innerHTML = c.txt(t);
    const cur = c.el.querySelector('.cur'); if (cur) cur.style.opacity = c.scrive && Math.sin(t * 12) > 0 ? '1' : '0';
  });
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), s = ressalto(fase(t, e.ini, 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s})`;
  }
  // domingo
  const fi = $('#fine');
  mostrar(fi, t, T[8], T[9], 40);
  fi.querySelector('.ore').style.transform = `scale(${batida(t, E.domenica)})`;
  pulo(fi.querySelector('.t'), t, E.chiude - 0.05);
  // like
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[9], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) * (1 + 0.04 * Math.sin((t - E.like) * 8)) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[9]) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${450 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'fischio', { vol: 0.45, dur: 0.5 }); add(0.02, 'boom', { vol: 0.5 });
  for (let t = 0.1; t < T[2]; t += 0.9) add(t, 'riser', { dur: 0.25, vol: 0.12 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.battendo - 0.04, 'boom', { vol: 0.8 }); add(E.battendo - 0.03, 'stamp', { vol: 0.85 });
  for (let t = E.p1, k = 0; t < E.p1 + 0.7; t += 0.07, k++) add(t, 'tick', { vol: 0.2, tono: 0.9 + k * 0.05 });
  add(E.t1951, 'coin', { vol: 0.5 });
  for (let t = E.p2 - 0.1, k = 0; t < E.p2 + 0.7; t += 0.07, k++) add(t, 'tick', { vol: 0.2, tono: 0.9 + k * 0.05 });
  add(E.n1778, 'flap', { vol: 0.5 });
  for (let t = E.p3 + 0.1, k = 0; t < E.p3 + 1.3; t += 0.08, k++) add(t, 'tick', { vol: 0.17, tono: 0.85 + k * 0.04 });
  add(E.q49 - 0.4, 'silenzio', { dur: 0.35 }); add(E.q49 - 0.38, 'riser', { dur: 0.33, vol: 0.5 }); add(E.q49 - 0.04, 'boom', { vol: 0.85 }); add(E.q49 - 0.03, 'stamp', { vol: 0.95 });
  add(E.duemila, 'ding', { vol: 0.5, tono: 1.3 });
  add(E.napoletani - 0.05, 'pop', { vol: 0.65, tono: 1.0 }); add(E.torinesi - 0.05, 'pop', { vol: 0.65, tono: 1.2 });
  add(E.rinforzi - 0.3, 'riser', { dur: 0.28, vol: 0.45 }); add(E.rinforzi - 0.04, 'boom', { vol: 0.85 }); add(E.rinforzi - 0.03, 'stamp', { vol: 0.9 });
  CASE.forEach((c, i) => { if (i % 2 === 0) add(E.rinforzi - 0.1 + c.atraso + 0.3, 'pop', { vol: 0.22, tono: 0.9 + (i % 6) * 0.07 }); });
  add(E.commento - 0.05, 'pop', { vol: 0.6, tono: 1.1 }); add(E.casa6 - 0.05, 'pop', { vol: 0.6, tono: 1.25 });
  add(E.punti7, 'coin', { vol: 0.55 }); add(E.punti7 + 0.1, 'coin', { vol: 0.45 }); add(E.citta7 - 0.1, 'stamp', { vol: 0.8 });
  CM.forEach(c => { add(c.ini, 'notifica', { vol: 0.5 }); if (c.scrive) for (let i = 0; i < 7; i++) add(c.digIni + i * 0.1, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 }); });
  add(E.compare - 0.1, 'pop', { vol: 0.8, tono: 0.8 }); add(E.compare, 'scintilla', { vol: 0.55 }); add(E.mappa11, 'ding', { vol: 0.45, tono: 1.3 });
  add(E.domenica, 'ding', { vol: 0.5, tono: 1.0 }); add(E.ventuno, 'ding', { vol: 0.5, tono: 1.25 }); add(E.chiude - 0.04, 'stamp', { vol: 0.8 }); add(E.derby, 'fischio', { vol: 0.35, dur: 0.4 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.napoli15, 'ding', { vol: 0.4, tono: 1.1 }); add(E.torino15, 'ding', { vol: 0.4, tono: 1.35 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  L = { napoli: luogoDi('Napoli'), torino: luogoDi('Torino') };
  const k = D.snap.cariche;
  const cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const c = D.casas.filter(x => D.luoghi[x.luogo].nome === R.demo_citta && !cargos.has(x.conta) && x.livello >= 2 && x.livello <= 4).sort((a, b) => b.tot - a.tot)[0];
  casas.nuova = decorare(c.conta, []);
  citta.atualizar?.(true);
  const d = D.snap.derby, nomeIstat = i => D.comunePorIstat.get(i)?.nome;
  R.derby = { torino: nomeIstat(d.a) === 'Torino' ? d.pts_a : d.pts_b, napoli: nomeIstat(d.a) === 'Napoli' ? d.pts_a : d.pts_b };
  $('#case').innerHTML = CASE.map(() => '<i>🏠</i>').join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  // comentários: [início, fim, topo, avatar, cor, conta, texto(t), digitando?]
  const fixo = s => () => esc(s);
  const defs = [
    { ini: E.sotto8 - 0.05, fim: T[6], top: 0, av: '😎', cor: '#3FA9F5', u: '@tu', scrive: true, digIni: E.napoli9 - 0.1, txt: t => esc(digita(t, E.napoli9 - 0.1, 0.5, '📍 Napoli 🌋')) },
    { ini: E.torino9 - 0.05, fim: T[6], top: 175, av: '🐂', cor: '#8E1F2F', u: '@giulia.to', txt: fixo('📍 Torino 🐂 forza!') },
    { ini: E.torino9 + 0.35, fim: T[6], top: 350, av: '🍕', cor: '#3FA9F5', u: '@ciro_nap', txt: fixo('📍 Napoli 💙 non molliamo') },
    { ini: E.torino9 + 0.7, fim: T[6], top: 525, av: '⚽', cor: '#8E1F2F', u: '@marco_tt', txt: fixo('📍 Torino 🔴') },
    { ini: E.p12 - 0.05, fim: T[8], top: 0, av: '😎', cor: '#3FA9F5', u: '@tu', scrive: true, digIni: E.tagga, txt: t => `<span class="v">${esc(digita(t, E.tagga, 0.6, '@il_tuo_amico'))}</span>${esc(digita(t, E.amico + 0.2, 0.7, ' vieni a giocare! 🏠'))}` },
  ];
  CM = defs.map(df => {
    const el = document.createElement('div'); el.className = 'cm';
    el.innerHTML = `<div class="av" style="background:${df.cor}">${df.av}</div><div class="tx"><small>${esc(df.u)}</small><span class="txt"></span>${df.scrive ? '<span class="cur"></span>' : ''}</div>`;
    $('#flusso').appendChild(el); return { ...df, el };
  });
  stampi = [['📣 CHIAMATE I<br><span class="g">RINFORZI</span>', 330, 116, E.rinforzi - 0.05, T[4], -3]]
    .map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  etichette.push({ el: novaEtichetta(`<div class="box"><b>🏠 LA TUA CASA</b><em>📍 ${esc(R.demo_citta).toUpperCase()}</em></div><div class="freccia"></div>`), p: casas.nuova.p, y: casas.nuova.topo, vis: t => t >= E.compare + 0.25 && t < T[7], ini: E.compare + 0.25 });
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
    for (const x of ['#stampi', '#fisso', '#titolo', '#etichette', '#case', '#tocco', '#cuori', '#derby', '#allarme']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · derby T ${R.derby.torino} × N ${R.derby.napoli} · demo @${c.conta} (${R.demo_citta}, liv ${c.livello})`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
