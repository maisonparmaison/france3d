// Reel 40 "meteo" (10/11): notícias em formato previsão do tempo — ícones de tempo nas regiões, ALLERTA ROSSA Calabria (6º→2º,
// Lombardia trema), ciclone de Catanzaro (Giuseppe 1º na corsa, 1.376 pts), Andrea riparte da 20 (neve), Sicilia si scalda (Palermo
// supera Catania 182×147), sereno: +345 case, 25 città (Portovenere, Domus de Maria 6 case), previsioni: la tua città? like + regione.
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

let D, mappa, citta, R, E, chaves, stampi = [], icone = [], stelle = [], dubbi = [], CAL = [], CZ, SIC, PA, CT, GIU, AND, PORTO, DOMUS, CALc;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: calabria · catanzaro · andrea · sicilia · sereno · portovenere · domus · previsioni · like
const TAGLI = () => [E.p2, E.p5, E.p8, E.p9, E.p12, E.p14, E.domus, E.p16, E.p18].map(x => x - 0.1);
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
    ...cena(0, T[0], ABRE, paese(0.9, 0.06)),
    ...cena(T[0], T[1], C(CALc, 0.4, -0.25, 0.08), C(CALc, 0.3, 0.1, 0.08)),
    ...cena(T[1], E.giuseppe - 0.1, C(CZ, 0.2, -0.3, 0.22), C(CZ, 0.09, 0.1, 0.22)),
    ...cena(E.giuseppe - 0.1, T[2], Q(GIU, -0.5, 3.0), Q(GIU, 0.3, 1.8)),
    ...cena(T[2], T[3], Q(AND, 0.6, 3.0), Q(AND, 1.1, 1.9)),
    ...cena(T[3], T[4], C(SIC, 0.3, -0.2, 0.0), C(SIC, 0.24, 0.1, 0.0)),
    ...cena(T[4], T[5], paese(1.0, -0.12, 0.15), paese(0.88, 0.08, 0.15)),
    ...cena(T[5], T[6], Q(PORTO, -0.5, 3.2), Q(PORTO, 0.2, 2.0)),
    ...cena(T[6], T[7], Q(DOMUS, 0.4, 3.4), Q(DOMUS, 0.9, 2.3)),
    ...cena(T[7], T[8], paese(0.95, -0.12, 0.15), paese(0.84, 0.12, 0.15)),
    [T[8], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.allerta, E.secondo, E.trema, E.ciclone, E.c1376, E.zero, E.superato, E.c182, E.sereno, E.c345, E.sei, E.prossima, E.like];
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
// elemento projetado sobre um ponto do mapa
function sobre(el, t, ini, fim, x, z, dy = 0.02, base = '') {
  if (t < ini || t >= fim) { el.style.opacity = '0'; return; }
  const p = projetar(x, mappa.altura(x, z) + dy, z), k = ressalto(fase(t, ini, 0.3));
  el.style.opacity = p.ok ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
  el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${0.3 + 0.7 * k}) ${base}`;
}
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const NEVE = Array.from({ length: 16 }, (_, i) => ({ x: 40 + ((i * 263) % 1000), atraso: (i * 0.13) % 1.2, vel: 380 + ((i * 97) % 260), giro: ((i * 71) % 360) }));

function disegnaPunti(t) {
  const T = TAGLI(), cv = $('#punti'), g = cv.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  if (t < T[0] || t >= T[1]) return;
  const vis = fase(t, T[0], 0.3) * (1 - fase(t, T[1] - 0.2, 0.2)), on = t >= E.allerta - 0.1;
  const pulsa = on ? 1 + 0.4 * Math.max(0, Math.sin((t - E.allerta) * 7)) : 1;
  g.globalAlpha = vis;
  for (const c of CAL) {
    const p = projetar(c.x, c.y, c.z);
    if (!p.ok || p.x < -10 || p.x > 1090 || p.y < -10 || p.y > 1930) continue;
    g.fillStyle = on ? '#E0473C' : 'rgba(255,255,255,.85)';
    g.beginPath(); g.arc(p.x, p.y, (on ? 6 : 4) * pulsa, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  const vermelho = t >= E.allerta - 0.05 && t < E.allerta + 0.3;
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = vermelho ? '#E0473C' : IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // título
  const tit = $('#titolo');
  const cenas = [[0.15, T[0], ['IL METEO', 'DELLA MAPPA']], [T[1], E.giuseppe - 0.1, ['🌀 CICLONE', 'DA CATANZARO']], [E.giuseppe - 0.1, T[2], ['GIUSEPPE', '1° NELLA CORSA 👑']],
    [T[2], T[3], ['👑 ANDREA', 'RIPARTE DA 20']], [T[3], T[4], ['🌡️ SICILIA', 'SI SCALDA']], [T[7], T[8], ['📅 DOMANI', 'PREVISIONI']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  tit.querySelector('.t1').style.transform = `scale(${batida(t, E.meteo) * batida(t, E.giuseppe)})`;
  mostrar($('#data'), t, 0.6, T[0], 20);
  // ícones de tempo nas regiões (cena 1 e "sereno")
  const solTodos = t >= E.sereno - 0.05;
  icone.forEach((ic, i) => {
    const ini = (t < T[4] ? 0.3 : E.sereno - 0.1) + i * 0.05, fim = t < T[4] ? T[0] : E.c25 - 0.05;
    ic.el.textContent = solTodos ? '☀️' : ic.e;
    sobre(ic.el, t, ini, fim, ic.x, ic.z, 0.05, `scale(${1 + 0.05 * Math.sin(t * 3 + i)})`);
  });
  // ALLERTA + classifica
  const al = $('#allerta');
  if (t >= E.allerta - 0.1 && t < T[1]) { pulo(al, t, E.allerta - 0.1, `scale(${1 + 0.03 * Math.sin(t * 14)})`); al.style.opacity = String((1 - fase(t, T[1] - 0.2, 0.2)) * (0.8 + 0.2 * Math.sin(t * 14))); } else al.style.opacity = '0';
  disegnaPunti(t);
  const cl = $('#classifica');
  mostrar(cl, t, E.allerta + 0.4, T[1], 30);
  const subir = suave(fase(t, E.secondo - 0.15, 0.55));
  [...cl.querySelectorAll('.row')].forEach((el, i) => {
    let slot = i;
    if (i === 5) slot = 5 - 4 * subir; else if (i >= 1) slot = i + subir;
    const treme = i === 0 && t >= E.trema - 0.05 && t < E.trema + 0.6 ? Math.sin(t * 80) * 6 : 0;
    el.style.top = `${6 + slot * 80}px`;
    el.style.transform = `translateX(${treme}px) scale(${i === 5 ? batida(t, E.sesto) * batida(t, E.secondo + 0.4) : 1})`;
    el.style.zIndex = i === 5 ? 2 : 1;
    el.querySelector('i').style.opacity = t >= E.lombardia - 0.1 && (i === 0 || i === 5) ? '1' : '0';
  });
  cl.querySelector('.row.lom span').textContent = t >= E.trema - 0.05 ? 'Lombardia 😰' : 'Lombardia';
  // ciclone
  const ci = $('#ciclone');
  if (t >= T[1] + 0.05 && t < E.giuseppe - 0.1) {
    const p = projetar(CZ.x, mappa.altura(CZ.x, CZ.z) + 0.1, CZ.z), k = ressalto(fase(t, T[1] + 0.05, 0.4));
    ci.style.opacity = p.ok ? String(1 - fase(t, E.giuseppe - 0.3, 0.2)) : '0';
    ci.style.transform = `translate(${clamp(p.x, 200, 880)}px, ${clamp(p.y - 120, 600, 1150)}px) rotate(${-t * 420}deg) scale(${(0.3 + 0.7 * k) * batida(t, E.catanzaro)})`;
  } else ci.style.opacity = '0';
  // etiqueta sobre a casa / cidade
  const et = $('#etichetta');
  const cenaE = [[E.giuseppe - 0.1, T[2], GIU, 'Giuseppe', '📍 CATANZARO'], [T[2] + 0.2, T[3], AND, 'Andrea', '👑 PRESIDENTE'],
    [T[5] + 0.2, T[6], PORTO, R.porto, '⭐ CITTÀ NUOVA'], [T[6] + 0.2, T[7], DOMUS, R.domus, `🏠 ${R.domus_case} CASE IN 1 GIORNO`]].find(([a, b]) => t >= a && t < b);
  if (cenaE) {
    const [ini, fim, o, nome, sub] = cenaE, p = projetar(o.p.x, o.topo, o.p.z), k = ressalto(fase(t, ini, 0.35));
    et.querySelector('b').textContent = nome; et.querySelector('small').textContent = sub;
    et.style.opacity = p.ok ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
    et.style.transform = `translate(${clamp(p.x, 330, 750)}px, ${clamp(p.y - 30, 880, 1250)}px) scale(${(0.4 + 0.6 * k) * batida(t, E.sei)})`;
  } else et.style.opacity = '0';
  // contador de pontos (Giuseppe / Andrea)
  const cp = $('#cpunti'), sp = cp.querySelector('span');
  if (t >= E.c1376 - 0.15 && t < T[2]) { mostrar(cp, t, E.c1376 - 0.15, T[2], 30); sp.innerHTML = `${num(conta(t, E.c1376 - 0.1, 0.8, R.pts_giuseppe))} <small>PUNTI</small>`; sp.style.transform = `scale(${batida(t, E.c1376 + 0.7)})`; }
  else if (t >= E.venti - 0.15 && t < T[3]) { mostrar(cp, t, E.venti - 0.15, T[3], 30); sp.innerHTML = `${num(conta(t, E.venti - 0.1, 0.4, R.pts_andrea))} <small>PUNTI ❄️</small>`; sp.style.transform = `scale(${batida(t, E.venti + 0.3)})`; }
  else cp.style.opacity = '0';
  // neve sobre Andrea
  [...$('#neve').children].forEach((el, i) => {
    const n = NEVE[i], dt = t - (T[2] + 0.2) - n.atraso, vis = dt > 0 && t < T[3];
    el.style.opacity = vis ? String(Math.min(1, dt * 3) * (1 - fase(t, T[3] - 0.25, 0.25))) : '0';
    if (vis) el.style.transform = `translate(${n.x + 30 * Math.sin(dt * 2 + i)}px, ${-80 + (dt * n.vel) % 2000}px) rotate(${n.giro + dt * 90}deg)`;
  });
  // derby de Sicília
  const dy = $('#derby');
  mostrar(dy, t, E.palermo - 0.2, T[4], 30);
  const [vp, vc] = dy.querySelectorAll('.v');
  vp.textContent = num(t >= E.superato ? conta(t, E.superato, 0.9, R.palermo, 14) : 14);
  vc.textContent = num(t >= E.c147 - 0.1 ? conta(t, E.c147 - 0.1, 0.5, R.catania, 23) : 23);
  vp.style.display = vc.style.display = 'block';
  vp.style.transform = `scale(${batida(t, E.c182)})`; vc.style.transform = `scale(${batida(t, E.c147 + 0.3)})`;
  const [fu, ac] = $('#pins').children;
  sobre(fu, t, E.palermo - 0.1, T[4], PA.x, PA.z, 0.05, `scale(${1 + 0.08 * Math.sin(t * 9)})`);
  sobre(ac, t, E.catania - 0.1, T[4], CT.x, CT.z, 0.05);
  // sereno
  const so = $('#sole');
  if (t >= E.sereno - 0.1 && t < T[5]) { pulo(so, t, E.sereno - 0.1, `rotate(${t * 40}deg)`); so.style.opacity = String(1 - fase(t, T[5] - 0.2, 0.2)); } else so.style.opacity = '0';
  const k1 = $('#c345'), k2 = $('#c25');
  mostrar(k1, t, E.c345 - 0.2, T[5], 30); mostrar(k2, t, E.c25 - 0.15, T[5], 30);
  k1.querySelector('span').innerHTML = `+${num(conta(t, E.c345 - 0.2, 0.7, R.case_nuove))} <small>CASE</small>`;
  k2.querySelector('span').innerHTML = `⭐ ${num(conta(t, E.c25 - 0.15, 0.5, R.citta_nuove))} <small>CITTÀ NUOVE</small>`;
  k1.querySelector('span').style.transform = `scale(${batida(t, E.c345 + 0.5)})`; k2.querySelector('span').style.transform = `scale(${batida(t, E.c25 + 0.35)})`;
  stelle.forEach((s, i) => sobre(s.el, t, E.c25 - 0.1 + i * 0.04, T[5], s.x, s.z));
  // previsioni: ❓ nas cidades ainda vazias
  dubbi.forEach((s, i) => sobre(s.el, t, T[7] + 0.15 + i * 0.06, T[8], s.x, s.z, 0.02, `scale(${batida(t, E.prossima + i * 0.03)})`));
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[8], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[8] && t < E.scrivi) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  const cm = $('#comm');
  mostrar(cm, t, E.scrivi - 0.1, R.durata - 0.35, 30);
  cm.querySelector('.txt').textContent = digita(t, E.regione - 0.4, 0.6, 'Puglia ☀️');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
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
  add(0, 'whoosh', { vol: 0.4, dur: 0.5 }); add(0.05, 'vento', { dur: 2.6, vol: 0.35 }); add(0.15, 'pop', { vol: 0.5, tono: 0.8 });
  add(E.meteo - 0.03, 'ding', { vol: 0.5, tono: 1.0 }); add(E.meteo + 0.1, 'ding', { vol: 0.4, tono: 1.25 });
  icone.forEach((_, i) => { if (i % 2 === 0) add(0.3 + i * 0.05, 'pop', { vol: 0.25, tono: 0.95 + (i % 8) * 0.05 }); });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.allerta - 0.1, 'boom', { vol: 0.8 }); add(E.allerta - 0.08, 'stamp', { vol: 0.8 });
  add(E.allerta, 'fischio', { vol: 0.35, dur: 0.5 }); add(E.calabria, 'fischio', { vol: 0.3, dur: 0.5 });
  add(E.allerta + 0.4, 'flap', { vol: 0.5 });
  add(E.sesto, 'pop', { vol: 0.5, tono: 0.9 }); add(E.secondo - 0.15, 'riser', { dur: 0.5, vol: 0.35 }); add(E.secondo + 0.4, 'coin', { vol: 0.6 });
  add(E.trema - 0.05, 'boom', { vol: 0.6 }); for (let i = 0; i < 6; i++) add(E.trema + i * 0.08, 'tick', { vol: 0.2, tono: 0.6 });
  add(T[1] + 0.05, 'vento', { dur: 2.2, vol: 0.6 }); add(E.ciclone, 'whoosh', { vol: 0.6, dur: 0.9 }); add(E.catanzaro, 'boom', { vol: 0.6 });
  add(E.giuseppe - 0.1, 'scintilla', { vol: 0.5 }); add(E.primo, 'ding', { vol: 0.5, tono: 1.2 });
  for (let t = E.c1376 - 0.1, j = 0; t < E.c1376 + 0.7; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.c1376 + 0.7, 'coin', { vol: 0.6 }); add(E.zero - 0.04, 'boom', { vol: 0.75 }); add(E.zero - 0.03, 'stamp', { vol: 0.85 });
  add(T[2] + 0.2, 'scintilla', { vol: 0.4, tono: 1.3 }); add(E.andrea, 'pop', { vol: 0.5, tono: 1.0 });
  for (let t = E.venti - 0.1, j = 0; t < E.venti + 0.3; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 1.2 });
  add(E.venti + 0.3, 'ding', { vol: 0.4, tono: 0.8 });
  add(E.palermo - 0.2, 'flap', { vol: 0.5 }); add(E.palermo - 0.1, 'fuoco', { vol: 0.5 }); add(E.catania - 0.1, 'bolla', { vol: 0.5 });
  add(E.temperatura, 'riser', { dur: 0.7, vol: 0.3 });
  for (let t = E.superato, j = 0; t < E.superato + 0.9; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.superato + 0.05, 'stamp', { vol: 0.8 }); add(E.c182, 'coin', { vol: 0.6 }); add(E.c147 + 0.3, 'pop', { vol: 0.5, tono: 0.85 });
  add(E.sereno - 0.1, 'scintilla', { vol: 0.6 }); add(E.sereno, 'ding', { vol: 0.5, tono: 1.3 });
  icone.forEach((_, i) => { if (i % 3 === 0) add(E.sereno - 0.1 + i * 0.05, 'pop', { vol: 0.2, tono: 1.1 + (i % 6) * 0.05 }); });
  for (let t = E.c345 - 0.2, j = 0; t < E.c345 + 0.5; t += 0.06, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 10) * 0.05 });
  add(E.c345 + 0.5, 'coin', { vol: 0.55 });
  stelle.forEach((_, i) => { if (i % 2 === 0) add(E.c25 - 0.1 + i * 0.04, 'pop', { vol: 0.22, tono: 1 + (i % 8) * 0.05 }); });
  add(E.c25 + 0.35, 'ding', { vol: 0.45, tono: 1.1 });
  add(T[5] + 0.2, 'scintilla', { vol: 0.45 }); add(T[6] + 0.2, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.sei - 0.04, 'stamp', { vol: 0.75 }); add(E.sei, 'coin', { vol: 0.5 });
  dubbi.forEach((_, i) => { if (i % 2 === 0) add(T[7] + 0.15 + i * 0.06, 'bolla', { vol: 0.3, tono: 0.9 + (i % 5) * 0.08 }); });
  add(E.prossima - 0.04, 'boom', { vol: 0.75 }); add(E.prossima - 0.03, 'stamp', { vol: 0.85 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.scrivi - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 7; i++) add(E.regione - 0.4 + i * 0.085, 'tasto', { vol: 0.38, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const casaDe = conta => {
    const casa = D.porConta.get(conta);
    if (!casa) throw new Error(`casa de ${conta} não encontrada`);
    const p = citta.posCasa(casa);
    return { casa, p, h: ALTURA_NIVEL[casa.livello], topo: mappa.altura(p.x, p.z) + 0.08 };
  };
  const luogo = nome => { const l = D.luoghi.find(x => x.nome === nome); if (!l) throw new Error(`${nome} não está no mapa`); return l; };
  GIU = casaDe(R.giuseppe); AND = casaDe(R.andrea);
  PORTO = casaDe(luogo(R.porto).fondatore); DOMUS = casaDe(luogo(R.domus).fondatore);
  const com = nome => D.comuni.find(c => c.nome === nome);
  CZ = com('Catanzaro'); PA = com('Palermo'); CT = com('Catania');
  SIC = { x: (PA.x + CT.x) / 2, z: (PA.z + CT.z) / 2 };
  CAL = D.comuni.filter(c => c.reg === '18').map(c => ({ x: c.x, z: c.z, y: mappa.altura(c.x, c.z) + 0.02 }));
  CALc = { x: CAL.reduce((a, c) => a + c.x, 0) / CAL.length, z: CAL.reduce((a, c) => a + c.z, 0) / CAL.length };
  // ícones de tempo por região (centro = média das comunas)
  const TEMPO = { '18': '⛈️', '19': '🌡️', '03': '☀️', '05': '🌤️', '15': '⛅', '01': '🌤️' };
  const ciclo = ['⛅', '🌤️', '☁️', '☀️', '🌦️'];
  icone = D.regioni.map((r, i) => {
    const cs = D.comuni.filter(c => c.reg === r.cod);
    const el = document.createElement('div'); $('#icone').appendChild(el);
    return { e: TEMPO[r.cod] ?? ciclo[i % ciclo.length], x: cs.reduce((a, c) => a + c.x, 0) / cs.length, z: cs.reduce((a, c) => a + c.z, 0) / cs.length, el };
  });
  $('#pins').innerHTML = '<div>🔥</div><div>💧</div>';
  const novas = [...D.luoghi].filter(x => x.fondatore_ts).sort((a, b) => b.fondatore_ts - a.fondatore_ts).slice(0, R.citta_nuove);
  stelle = novas.map(x => { const el = document.createElement('div'); el.textContent = '⭐'; $('#pins').appendChild(el); return { x: x.x, z: x.z, el }; });
  // ❓ nas maiores comunas ainda vazias, espalhadas
  const vazias = D.comuni.filter(c => !c.luogo).sort((a, b) => (b.pop ?? 0) - (a.pop ?? 0)), esc1 = [];
  for (const c of vazias) { if (esc1.every(o => Math.hypot(o.x - c.x, o.z - c.z) > 70)) esc1.push(c); if (esc1.length >= 14) break; }
  dubbi = esc1.map(c => { const el = document.createElement('div'); el.textContent = '❓'; $('#pins').appendChild(el); return { x: c.x, z: c.z, el }; });
  $('#classifica').innerHTML = [1, 2, 3, 4, 5, 6].map((n, i) => `<div class="n" style="top:${i * 80}px">${n}°</div>`).join('') +
    R.prima.map((n, i) => `<div class="row ${i === 5 ? 'cal' : i === 0 ? 'lom' : ''}"><span>${i === 5 ? '🌀 ' : ''}${esc(n)}</span><i>${i === 0 ? num(R.pts_lomb) : i === 5 ? num(R.pts_cal) : ''}</i></div>`).join('');
  $('#neve').innerHTML = NEVE.map(() => '<i>❄️</i>').join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['🚀 DA <span class="g">ZERO</span>', 640, 120, E.zero - 0.05, T[2], -3],
    ['🔥 <span class="g">SORPASSO!</span>', 830, 120, E.superato - 0.05, T[4], 3],
    ['🏠 × <span class="g">6</span>', 330, 150, E.sei - 0.05, T[7], -3],
    ['LA TUA CITTÀ?<br><span class="g">LA PROSSIMA</span>', 560, 110, E.prossima - 0.05, T[8], -3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#titolo', '#data', '#allerta', '#classifica', '#cpunti', '#derby', '#sole', '#c345', '#c25', '#comm', '#like', '#etichetta', '#neve']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · giuseppe liv ${GIU.casa.livello} · andrea liv ${AND.casa.livello} · porto @${PORTO.casa.conta} · domus @${DOMUS.casa.conta} · calabria ${CAL.length} comuni · ❓ ${dubbi.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
