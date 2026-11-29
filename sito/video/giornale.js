// Reel 34 "giornale" (08/11): notícias em "Edizione straordinaria" — o jornal gira e para com a manchete: NAPOLI SUPERA ROMA
// (708 × 636), DERBY: NAPOLI RIBALTA TUTTO (ieri −405 → oggi +1.038; 4.149 × 3.111, "i rinforzi sono arrivati"), +739 CASE
// e +48 città (alfinetes reais), STASERA SI VOTA (4 candidatos em menos de 200 pontos), like + comentário. Loop.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta } from '../js/citta.js';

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

let D, mappa, citta, R, E, N, chaves, stampi = [], pins = [], L = {}, PAG = [];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
const luogoDi = nome => { const l = D.luoghi.find(x => x.nome === nome); if (!l) throw new Error(`${nome} sem casas`); return l; };
const TAGLI = () => [E.p4, E.p5, E.p6, E.p10, E.p12, E.p13, E.p18].map(x => x - 0.1);

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const C = (l, dist, az, giu = 0.18) => ({ x: l.x, z: l.z, dist, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = C(L.napoli, 3.6, -0.3);
  const lista = [
    ...cena(0, T[0], ABRE, C(L.napoli, 2.6, 0.1)),
    ...cena(T[0], T[1], C(L.napoli, 2.4, 0.6), C(L.napoli, 1.8, 1.0)),
    ...cena(T[1], T[2], C(L.roma, 2.8, -0.4), C(L.roma, 2.1, 0.0)),
    ...cena(T[2], T[3], C(L.torino, 3.2, 0.5), C(L.torino, 2.3, 0.9)),
    ...cena(T[3], T[4], C(L.napoli, 3.0, 1.2), C(L.napoli, 2.0, 1.6)),
    ...cena(T[4], T[5], paese(1.0, -0.15, 0.06), paese(0.92, 0.05, 0.06)),
    ...cena(T[5], T[6], paese(0.85, 0.2, 0.15), paese(0.76, 0.05, 0.15)),
    [T[6], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.95, -0.1, 0.15)], [R.durata - 0.01, ABRE],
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
  const imp = [E.straordinaria, E.n708, E.r636, E.ribaltato, E.mille, E.rinforzi, E.c739, E.ventuno, E.duecento, E.like];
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
  if (k <= 0 || k >= 1) { tc.style.opacity = '0'; return; }
  tc.style.left = `${alvo.x}px`; tc.style.top = `${alvo.y}px`;
  tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
}
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const pinIni = i => E.c48 - 0.15 + i * Math.min(0.025, 1.0 / Math.max(1, pins.length));
let pagAtual = -1;

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const impactos = [E.straordinaria, E.n708, E.r636, E.ribaltato, E.mille, E.rinforzi, E.c739, E.ventuno, E.duecento, E.like];
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  $('#onda i').style.opacity = String(Math.sin(t * 6) > 0 ? 1 : 0.25);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // jornal girando
  const gi = $('#giornale'), ip = PAG.findIndex(p => t >= p.ini && t < p.fim);
  if (ip >= 0) {
    const p = PAG[ip];
    if (ip !== pagAtual) { pagAtual = ip; gi.querySelector('h1').textContent = p.h; gi.querySelector('.tit p').textContent = p.s; gi.querySelector('.foto').textContent = p.f; }
    const k = suave(fase(t, p.ini, 0.6)), sai = fase(t, p.fim - 0.2, 0.2);
    gi.style.opacity = String(Math.min(1, k * 3) * (1 - sai));
    gi.style.transform = `rotate(${(1 - k) * 720}deg) scale(${(0.1 + 0.9 * k) * batida(t, p.ini + 0.6)})`;
  } else { gi.style.opacity = '0'; pagAtual = -1; }
  // ieri −405 / oggi +1.038
  const ie = $('#ieri'), og = $('#oggi');
  if (t >= E.q405 - 0.05 && t < T[3]) pulo(ie, t, E.q405 - 0.05, `rotate(-3deg) scale(${batida(t, E.q405)})`); else ie.style.opacity = '0';
  if (t >= E.mille - 0.05 && t < T[3]) pulo(og, t, E.mille - 0.05, `rotate(2deg) scale(${batida(t, E.mille)})`); else og.style.opacity = '0';
  // Napoli × Roma
  const c2 = $('#citta2');
  mostrar(c2, t, T[0], T[2]);
  const n2 = c2.querySelectorAll('.n');
  n2[0].textContent = num(conta(t, E.n708 - 0.4, 0.6, N.napoli, 0)); n2[1].textContent = t >= E.r636 - 0.4 ? num(conta(t, E.r636 - 0.4, 0.6, N.roma, 0)) : '?';
  n2[0].style.transform = `scale(${batida(t, E.n708 + 0.2)})`; n2[1].style.transform = `scale(${batida(t, E.r636 + 0.2)})`;
  const re = c2.querySelector('.re'); if (t >= E.r636 + 0.3) pulo(re, t, E.r636 + 0.3, 'rotate(-12deg)'); else re.style.opacity = '0';
  // derby
  const dz = $('#derby');
  mostrar(dz, t, T[3], T[4]);
  const nd = dz.querySelectorAll('.n');
  nd[0].textContent = num(conta(t, E.n4149 - 0.1, 0.8, N.derby_n, 0)); nd[1].textContent = t >= E.t3111 - 0.3 ? num(conta(t, E.t3111 - 0.3, 0.7, N.derby_t, 0)) : '?';
  dz.querySelector('.a').style.boxShadow = t >= E.rinforzi - 0.1 ? 'inset 0 0 0 10px #FFC93C' : '';
  // alfinetes das cidades novas
  pins.forEach((pn, i) => {
    const vis = t >= pinIni(i) && t < T[5];
    if (!vis) { pn.el.style.opacity = '0'; return; }
    const p = projetar(pn.x, pn.y, pn.z), k = ressalto(fase(t, pinIni(i), 0.3));
    pn.el.style.opacity = p.ok ? '1' : '0';
    pn.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(-45deg) scale(${0.3 + 0.7 * k})`;
  });
  // candidatos
  const ca = $('#cand').children, quando = [E.p15, E.p16, E.marco, E.leo];
  [...ca].forEach((el, i) => { if (t >= quando[i] - 0.05 && t < T[6]) pulo(el, t, quando[i] - 0.05); else el.style.opacity = '0'; });
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[6], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[6] && t < E.commenti - 0.3) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${440 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  const cm = $('#comm');
  mostrar(cm, t, E.p19 + 0.2, R.durata - 0.35);
  cm.querySelector('.txt').textContent = digita(t, E.p19 + 0.4, 1.2, 'Secondo me vince… 👀🔥');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  // cada página: giro (whoosh longo) + batida do jornal parando
  PAG.forEach(p => { add(p.ini, 'whoosh', { vol: 0.55, dur: 0.55 }); add(p.ini + 0.58, 'boom', { vol: 0.7 }); add(p.ini + 0.6, 'stamp', { vol: 0.85 }); add(p.ini + 0.62, 'flap', { vol: 0.5 }); });
  add(E.straordinaria, 'ding', { vol: 0.5, tono: 1.3 }); add(E.superato, 'scintilla', { vol: 0.45 });
  for (let t = E.n708 - 0.4, k = 0; t < E.n708 + 0.2; t += 0.06, k++) add(t, 'tick', { vol: 0.2, tono: 0.9 + k * 0.05 });
  add(E.n708 + 0.2, 'coin', { vol: 0.55 });
  for (let t = E.r636 - 0.4, k = 0; t < E.r636 + 0.2; t += 0.06, k++) add(t, 'tick', { vol: 0.2, tono: 0.9 + k * 0.05 });
  add(E.r636 + 0.2, 'flap', { vol: 0.5 }); add(E.r636 + 0.3, 'stamp', { vol: 0.8 }); add(E.r636 + 0.32, 'scintilla', { vol: 0.5 });
  add(E.derby, 'fischio', { vol: 0.35, dur: 0.4 });
  add(E.q405 - 0.05, 'stamp', { vol: 0.75 }); add(E.mille - 0.36, 'silenzio', { dur: 0.3 }); add(E.mille - 0.05, 'boom', { vol: 0.85 }); add(E.mille - 0.04, 'stamp', { vol: 0.9 }); add(E.mille, 'coin', { vol: 0.55 });
  for (let t = E.n4149 - 0.1, k = 0; t < E.n4149 + 0.7; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  for (let t = E.t3111 - 0.3, k = 0; t < E.t3111 + 0.4; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  add(E.rinforzi - 0.3, 'riser', { dur: 0.28, vol: 0.45 }); add(E.rinforzi - 0.04, 'boom', { vol: 0.85 }); add(E.rinforzi - 0.03, 'stamp', { vol: 0.9 });
  pins.forEach((_, i) => { if (i % 2 === 0) add(pinIni(i), 'pop', { vol: 0.2, tono: 0.95 + (i % 8) * 0.05 }); });
  add(E.c739, 'coin', { vol: 0.5 }); add(E.c48, 'ding', { vol: 0.45, tono: 1.25 });
  add(E.ventuno, 'ding', { vol: 0.5, tono: 1.25 }); add(E.pres13, 'scintilla', { vol: 0.45 });
  [E.p15, E.p16, E.marco, E.leo].forEach((ti, i) => add(ti - 0.05, 'pop', { vol: 0.6, tono: 0.95 + i * 0.1 }));
  add(E.duecento - 0.04, 'stamp', { vol: 0.85 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  for (let i = 0; i < 10; i++) add(E.p19 + 0.4 + i * 0.12, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi; N = R.num;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  L = { napoli: luogoDi('Napoli'), roma: luogoDi('Roma'), torino: luogoDi('Torino') };
  const T = TAGLI();
  PAG = [
    { ini: 0, fim: T[0], h: 'Napoli supera Roma!', s: 'Per la prima volta la capitale non è la città più grande della mappa', f: '🌋' },
    { ini: T[2], fim: T[3], h: 'Derby: Napoli ribalta tutto', s: `Ieri sotto di ${N.ieri_diff}, oggi avanti di ${num(N.derby_n - N.derby_t)}`, f: '⚔️' },
    { ini: T[4], fim: T[5], h: `+${N.case} case in un giorno`, s: `E ${N.citta} città nuove sulla mappa d'Italia`, f: '🏠' },
    { ini: T[5], fim: T[6], h: 'Stasera si vota', s: 'Ore 21:00 · elezione del Presidente', f: '🗳️' },
  ];
  $('#ieri span').textContent = `IERI −${N.ieri_diff}`;
  $('#oggi span').textContent = `OGGI +${num(N.derby_n - N.derby_t)}`;
  const EM = ['👑', '🔥', '⭐', '😎'], NOMI = ['Andrea', 'Vincenzo', 'Marco', 'Leo'];
  $('#cand').innerHTML = R.candidati.map(([c, p], i) => `<div><i>${EM[i]}</i><b>${NOMI[i]}</b><small>${num(p)}</small></div>`).join('');
  const novas = D.luoghi.filter(l => l.fondatore_ts > Date.parse(R.desde));
  pins = novas.map(l => { const el = document.createElement('div'); $('#pins').appendChild(el); return { x: l.x, y: mappa.altura(l.x, l.z) + 0.02, z: l.z, el }; });
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  stampi = [
    ['🌋 I RINFORZI<br><span class="g">SONO ARRIVATI</span>', 900, 100, E.rinforzi - 0.05, T[4], -3],
    ['⚖️ MENO DI<br><span class="g">200 PUNTI</span>', 1030, 96, E.duecento - 0.05, T[6], 3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#ieri', '#oggi', '#citta2', '#derby', '#cand', '#pins']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · cidades novas desde ${R.desde}: ${novas.length} · case ${D.snap.case.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
