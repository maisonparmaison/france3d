// Reel 43 "soluzione" (11/11): notícias — só 37 em 1.214 comentários acertaram; carta vira → PORTOVENERE (sul mare, Cinque Terre, Byron);
// o mais rápido Stefano (Savona, 4 min); stanotte 2ª casa em Portovenere (Victor fondatore → Marco); Monterosso prima casa; corsa: Giuseppe
// 1.376→1.988, Andrea (Cagliari) supera Camillo (Bologna); sorpresa Valle d'Aosta +631 in 1 giorno; Sardegna 8°→5°; derby Palermo 289×198;
// +306 case, 23 città; l'avevi indovinata? commenti + like.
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

let D, mappa, citta, R, E, chaves, stampi = [], stelle = [], PV, VIC, MAR, STE, MO, GIU, AND, PEN, VDA, SAR, SIC, PA, CT;
const BOLLE = [['🔥🔥', 0], ['La Spezia? ❌', 0], ['🔥', 0], ['Portovenere ✅', 1], ['Camogli ❌', 0], ['🔥🔥🔥', 0], ['Porto Venere ✅', 1]];
const POS_B = [[90, 700], [560, 640], [180, 860], [420, 980], [90, 1110], [650, 830], [520, 1180]];
// guerra delle regioni: ordem de ontem (Sardegna 8ª) → hoje 5ª
const REG = [['Lombardia', 8096], ['Calabria', 5877], ['Veneto', 5526], ['Campania', 4209], ['Piemonte', 4008], ['Emilia-Romagna', 3815], ['Puglia', 3792], ['Sardegna', 4047]];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: rivelazione · indizi · stefano · portovenere stanotte · monterosso · giuseppe · corsa · sorpresa · saint-christophe · sardegna · derby · case · finale
const TAGLI = () => [E.p1, E.p2, E.p3, E.p4, E.p6, E.p7, E.p8, E.p9, E.p10, E.p11, E.p12, E.p13, E.p14].map(x => x - 0.1);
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
    ...cena(0, T[0], ABRE, paese(0.92, 0.06)),
    ...cena(T[0], T[1], C(PV, 0.32, -0.25, 0.04), C(PV, 0.1, 0.15, 0.0)),
    ...cena(T[1], T[2], C(PV, 0.08, 0.3, -0.02), C(PV, 0.055, 0.8, -0.02)),
    ...cena(T[2], T[3], Q(STE, -0.5, 3.2), Q(STE, 0.2, 2.0)),
    ...cena(T[3], T[4], Q(MAR, -0.4, 3.4), Q(MAR, 0.3, 2.2)),
    ...cena(T[4], T[5], Q(MO, 0.5, 3.4), Q(MO, 1.0, 2.3)),
    ...cena(T[5], T[6], Q(GIU, -0.5, 3.0), Q(GIU, 0.3, 1.8)),
    ...cena(T[6], T[7], Q(AND, 0.6, 3.4), Q(AND, 1.1, 2.4)),
    ...cena(T[7], T[8], C(VDA, 0.32, -0.2, 0.06), C(VDA, 0.22, 0.15, 0.06)),
    ...cena(T[8], T[9], Q(PEN, -0.5, 3.2), Q(PEN, 0.3, 2.0)),
    ...cena(T[9], T[10], C(SAR, 0.4, -0.2, 0.02), C(SAR, 0.3, 0.12, 0.02)),
    ...cena(T[10], T[11], C(SIC, 0.3, -0.2, 0.0), C(SIC, 0.24, 0.1, 0.0)),
    ...cena(T[11], T[12], paese(1.0, -0.12, 0.15), paese(0.88, 0.08, 0.15)),
    [T[12], paese(0.92, 0.2, 0.15)], [R.durata - 0.8, paese(0.82, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.trentasette, E.porto, E.byron, E.quattro, E.seconda, E.prima6, E.n1988, E.supera, E.sorpresa, E.n631, E.quinto, E.scappa, E.n306, E.like];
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
function sobre(el, t, ini, fim, x, z, dy = 0.02, base = '') {
  if (t < ini || t >= fim) { el.style.opacity = '0'; return; }
  const p = projetar(x, mappa.altura(x, z) + dy, z), k = ressalto(fase(t, ini, 0.3));
  el.style.opacity = p.ok ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
  el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${0.3 + 0.7 * k}) ${base}`;
}
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const CORI = Array.from({ length: 22 }, (_, i) => ({ x: 40 + ((i * 263) % 1000), atraso: (i * 0.04) % 0.5, vel: 700 + ((i * 97) % 500), giro: ((i * 71) % 360), e: ['🎉', '✨', '🎊', '⭐'][i % 4] }));

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  const verde = t >= E.porto - 0.05 && t < E.porto + 0.3;
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = verde ? '#2E9B55' : IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // título
  const tit = $('#titolo');
  const cenas = [[0.05, T[0], [`SOLO ${Math.round(conta(t, E.trentasette - 0.1, 0.6, R.giusti))}`, 'CI SONO ARRIVATI 🧠']], [T[5], E.giuseppe - 0.1, ['👑 CORSA AL', 'PRESIDENTE']],
    [T[12], E.scrivilo - 0.1, ["L'AVEVI", 'INDOVINATA? 🤔']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  tit.querySelector('.t1').style.transform = `scale(${batida(t, E.trentasette + 0.5) * batida(t, E.indovinata)})`;
  // comentários de ontem
  const nc = $('#ncomm');
  mostrar(nc, t, E.commenti0 - 0.3, T[0], 20);
  nc.querySelector('span').textContent = `💬 ${num(conta(t, E.commenti0 - 0.3, 0.6, R.commenti))} COMMENTI`;
  [...$('#bolle').children].forEach((el, i) => {
    const ini = 0.4 + i * 0.45;
    if (t >= ini && t < T[0]) { pulo(el, t, ini, `scale(${BOLLE[i][1] ? batida(t, E.arrivate + i * 0.04) : 1})`); el.style.opacity = String((BOLLE[i][1] || t < E.arrivate ? 1 : 0.35) * (1 - fase(t, T[0] - 0.2, 0.2))); } else el.style.opacity = '0';
  });
  // carta: ? → PORTOVENERE
  const ca = $('#carta');
  if (t >= T[0] && t < T[1]) {
    const riv = t >= E.porto - 0.05, k = riv ? suave(fase(t, E.porto - 0.25, 0.3)) : 0;
    ca.classList.toggle('rivelata', riv);
    ca.querySelector('.h').textContent = riv ? '✅ LA RISPOSTA' : '🔍 LA CITTÀ DI IERI';
    ca.querySelector('.x').innerHTML = riv ? '<span style="color:#2E9B55">PORTOVENERE</span>' : '❓❓❓';
    const giro = riv ? 0 : Math.max(0, fase(t, E.porto - 0.35, 0.3)) * 90;
    ca.style.opacity = String(fase(t, T[0], 0.2) * (1 - fase(t, T[1] - 0.15, 0.15)));
    ca.style.transform = `perspective(1400px) rotateY(${riv ? (1 - k) * -90 + 0 : giro}deg) scale(${(riv ? batida(t, E.porto + 0.1) : 1 + 0.02 * Math.sin(t * 30))})`;
  } else ca.style.opacity = '0';
  [...$('#coriandoli').children].forEach((el, i) => {
    const c = CORI[i], dt = t - E.porto - c.atraso, vis = dt > 0 && dt < 2.2;
    el.textContent = c.e;
    el.style.opacity = vis ? String(1 - fase(dt, 1.6, 0.6)) : '0';
    if (vis) el.style.transform = `translate(${c.x + 40 * Math.sin(dt * 3 + i)}px, ${-100 + dt * c.vel}px) rotate(${c.giro + dt * 200}deg)`;
  });
  // indizi confermati
  [...$('#indizi').children].forEach((el, i) => {
    const ini = [E.mare, E.terre, E.byron][i] - 0.15;
    if (t >= ini && t < T[2]) { pulo(el, t, ini); el.style.opacity = String(1 - fase(t, T[2] - 0.2, 0.2)); } else el.style.opacity = '0';
  });
  // etiqueta sobre a casa
  const et = $('#etichetta');
  const cenaE = [[T[2] + 0.2, T[3], STE, `@${R.veloce}`, `⚡ IL PIÙ VELOCE · ${R.veloce_citta.toUpperCase()}`],
    [T[3] + 0.2, E.marco - 0.1, VIC, `@${VIC.casa.conta}`, '⭐ FONDATORE'], [E.marco - 0.1, T[4], MAR, `@${R.secondo}`, '🏠 2ª CASA · STANOTTE 🌙'],
    [T[4] + 0.2, T[5], MO, 'Monterosso al Mare', '🏠 PRIMA CASA'], [E.giuseppe - 0.1, T[6], GIU, 'Giuseppe', '📍 CATANZARO · 1°'],
    [T[8] + 0.2, T[9], PEN, `@${R.sorpresa}`, '📍 SAINT-CHRISTOPHE']].find(([a, b]) => t >= a && t < b);
  if (cenaE) {
    const [ini, fim, o, nome, sub] = cenaE, p = projetar(o.p.x, o.topo, o.p.z), k = ressalto(fase(t, ini, 0.35));
    et.querySelector('b').textContent = nome; et.querySelector('small').textContent = sub;
    et.style.opacity = p.ok ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
    et.style.transform = `translate(${clamp(p.x, 360, 720)}px, ${clamp(p.y - 30, 900, 1250)}px) scale(${(0.4 + 0.6 * k) * batida(t, E.marco) * batida(t, E.prima6)})`;
  } else et.style.opacity = '0';
  const lu = $('#luna');
  if (t >= E.stanotte - 0.1 && t < T[4]) { pulo(lu, t, E.stanotte - 0.1, `rotate(${Math.sin(t * 2) * 8}deg)`); lu.style.opacity = String(1 - fase(t, T[4] - 0.2, 0.2)); } else lu.style.opacity = '0';
  // contador (minutos / pontos)
  const cp = $('#cpunti'), sp = cp.querySelector('span');
  if (t >= E.quattro - 0.4 && t < T[3]) { mostrar(cp, t, E.quattro - 0.4, T[3], 30); sp.innerHTML = `⏱️ ${Math.floor(conta(t, E.quattro - 0.4, 0.6, 4))} <small>MINUTI</small>`; sp.style.transform = `scale(${batida(t, E.minuti)})`; }
  else if (t >= E.quasi7 - 0.15 && t < T[6]) { mostrar(cp, t, E.quasi7 - 0.15, T[6], 30); sp.innerHTML = `${num(t < E.n1988 - 0.1 ? conta(t, E.quasi7 - 0.1, 1.2, 1900, R.g_da) : conta(t, E.n1988 - 0.1, 0.5, R.g_a, 1900))} <small>PUNTI</small>`; sp.style.transform = `scale(${batida(t, E.n1988 + 0.4)})`; }
  else if (t >= E.n631 - 0.2 && t < T[9]) { mostrar(cp, t, E.n631 - 0.2, T[9], 30); sp.innerHTML = `+${num(conta(t, E.n631 - 0.15, 0.6, R.sorpresa_pts))} <small>PUNTI</small>`; sp.style.transform = `scale(${batida(t, E.n631 + 0.5)})`; }
  else cp.style.opacity = '0';
  // corsa al presidente: Andrea passa Camillo
  const co = $('#corsa');
  mostrar(co, t, T[6] + 0.05, T[7], 30);
  const sw = suave(fase(t, E.supera - 0.1, 0.5));
  [...co.querySelectorAll('.row')].forEach((el, i) => {
    const slot = i === 0 ? 0 : i === 1 ? 1 + sw : 2 - sw;   // 1 Giuseppe, 2 Camillo→3, 3 Andrea→2
    el.style.top = `${86 + slot * 92}px`;
    el.classList.toggle('su', i === 2 && t >= E.supera);
    el.style.transform = `scale(${i === 2 ? batida(t, E.andrea) * batida(t, E.supera + 0.4) : 1})`;
    el.style.zIndex = i === 2 ? 2 : 1;
  });
  // guerra delle regioni: Sardegna 8ª → 5ª
  const rg = $('#regioni');
  mostrar(rg, t, T[9] + 0.05, T[10], 30);
  const sa = suave(fase(t, E.salta - 0.1, 0.7));
  [...rg.querySelectorAll('.row')].forEach((el, i) => {
    const slot = i === 7 ? 7 - 3 * sa : i >= 4 ? i + sa : i;
    el.style.top = `${84 + slot * 68 + 5}px`;
    el.classList.toggle('su', i === 7);
    el.style.transform = `scale(${i === 7 ? batida(t, E.sardegna) * batida(t, E.quinto) : 1})`;
    el.style.zIndex = i === 7 ? 2 : 1;
  });
  // derby
  const dy = $('#derby');
  mostrar(dy, t, E.derby - 0.2, T[11], 30);
  const [vp, vc] = dy.querySelectorAll('.v');
  vp.textContent = num(t >= E.n289 - 0.1 ? conta(t, E.n289 - 0.1, 0.7, R.palermo, 182) : 182);
  vc.textContent = num(t >= E.n198 - 0.1 ? conta(t, E.n198 - 0.1, 0.5, R.catania, 147) : 147);
  vp.style.transform = `scale(${batida(t, E.n289 + 0.5)})`; vc.style.transform = `scale(${batida(t, E.n198 + 0.35)})`;
  const [fu, ac] = $('#pins').children;
  sobre(fu, t, E.palermo - 0.1, T[11], PA.x, PA.z, 0.05, `scale(${1 + 0.08 * Math.sin(t * 9)})`);
  sobre(ac, t, E.catania - 0.1, T[11], CT.x, CT.z, 0.05);
  // case + città
  const k1 = $('#c306'), k2 = $('#c23');
  mostrar(k1, t, E.n306 - 0.2, T[12], 30); mostrar(k2, t, E.n23 - 0.15, T[12], 30);
  k1.querySelector('span').innerHTML = `+${num(conta(t, E.n306 - 0.2, 0.7, R.case_nuove))} <small>CASE</small>`;
  k2.querySelector('span').innerHTML = `⭐ ${num(conta(t, E.n23 - 0.15, 0.5, R.citta_nuove))} <small>CITTÀ NUOVE</small>`;
  k1.querySelector('span').style.transform = `scale(${batida(t, E.n306 + 0.5)})`; k2.querySelector('span').style.transform = `scale(${batida(t, E.n23 + 0.35)})`;
  stelle.forEach((s, i) => sobre(s.el, t, E.n23 - 0.1 + i * 0.04, T[12], s.x, s.z));
  // comentário + like
  const cm = $('#comm');
  mostrar(cm, t, E.scrivilo - 0.1, R.durata - 0.35, 30);
  cm.querySelector('.txt').textContent = digita(t, E.scrivilo + 0.1, 0.9, 'Portovenere! Lo sapevo 😎');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, E.scrivilo - 0.1, R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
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
  for (let t = E.trentasette - 0.1, j = 0; t < E.trentasette + 0.5; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.trentasette + 0.5, 'stamp', { vol: 0.7 });
  BOLLE.forEach((b, i) => add(0.4 + i * 0.45, b[1] ? 'ding' : 'bolla', { vol: 0.4, tono: 0.9 + i * 0.05 }));
  add(E.commenti0 - 0.3, 'notifica', { vol: 0.45 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(T[0] + 0.1, 'rullo', { dur: Math.max(0.4, E.porto - T[0] - 0.2), vol: 0.5 });
  add(E.porto - 0.05, 'boom', { vol: 0.8 }); add(E.porto - 0.03, 'stamp', { vol: 0.7 }); add(E.porto, 'scintilla', { vol: 0.6 }); add(E.porto + 0.05, 'ding', { vol: 0.55, tono: 1.25 });
  CORI.forEach((c, i) => { if (i % 4 === 0) add(E.porto + c.atraso, 'pop', { vol: 0.22, tono: 1.1 + (i % 5) * 0.06 }); });
  [E.mare, E.terre, E.byron].forEach((ti, i) => add(ti - 0.15, 'select', { vol: 0.5, tono: 1 + i * 0.1 }));
  add(E.mare, 'bolla', { vol: 0.4 }); add(E.grotta, 'vento', { dur: 1.0, vol: 0.3 });
  add(T[2] + 0.2, 'pop', { vol: 0.55, tono: 1.1 }); add(E.veloce, 'whoosh', { vol: 0.5, dur: 0.4 });
  for (let i = 0; i < 6; i++) add(E.quattro - 0.4 + i * 0.1, 'tick', { vol: 0.25, tono: 1.1 });
  add(E.minuti, 'ding', { vol: 0.5, tono: 1.2 });
  add(E.stanotte - 0.1, 'scintilla', { vol: 0.35, tono: 0.8 }); add(T[3] + 0.2, 'pop', { vol: 0.5 }); add(E.marco - 0.1, 'pop', { vol: 0.6, tono: 1.15 });
  add(E.seconda - 0.04, 'stamp', { vol: 0.75 }); add(E.seconda, 'coin', { vol: 0.5 });
  add(T[4] + 0.2, 'pop', { vol: 0.5, tono: 1.05 }); add(E.prima6 - 0.04, 'stamp', { vol: 0.8 }); add(E.prima6, 'scintilla', { vol: 0.5 });
  add(E.giuseppe - 0.1, 'scintilla', { vol: 0.5 });
  for (let t = E.quasi7 - 0.1, j = 0; t < E.n1988 + 0.4; t += 0.07, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n1988 + 0.4, 'coin', { vol: 0.6 });
  add(T[6] + 0.05, 'flap', { vol: 0.5 }); add(E.supera - 0.1, 'riser', { dur: 0.5, vol: 0.35 }); add(E.supera + 0.4, 'coin', { vol: 0.6 });
  add(E.sorpresa - 0.04, 'boom', { vol: 0.75 }); add(E.sorpresa - 0.03, 'stamp', { vol: 0.85 }); add(E.valle, 'vento', { dur: 1.2, vol: 0.4 });
  add(T[8] + 0.2, 'pop', { vol: 0.55, tono: 1.1 });
  for (let t = E.n631 - 0.15, j = 0; t < E.n631 + 0.5; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n631 + 0.5, 'coin', { vol: 0.6 }); add(E.giorno10 - 0.04, 'stamp', { vol: 0.8 }); add(E.giorno10, 'scintilla', { vol: 0.45 });
  add(T[9] + 0.05, 'flap', { vol: 0.5 }); add(E.salta - 0.1, 'riser', { dur: 0.7, vol: 0.35 }); add(E.quinto, 'coin', { vol: 0.6 });
  add(E.derby - 0.2, 'flap', { vol: 0.5 }); add(E.palermo - 0.1, 'fuoco', { vol: 0.45 });
  for (let t = E.n289 - 0.1, j = 0; t < E.n289 + 0.6; t += 0.06, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 10) * 0.05 });
  add(E.scappa - 0.04, 'stamp', { vol: 0.75 }); add(E.n289 + 0.5, 'coin', { vol: 0.55 }); add(E.n198 + 0.35, 'pop', { vol: 0.5, tono: 0.85 });
  for (let t = E.n306 - 0.2, j = 0; t < E.n306 + 0.5; t += 0.06, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n306 + 0.5, 'coin', { vol: 0.55 });
  stelle.forEach((_, i) => { if (i % 2 === 0) add(E.n23 - 0.1 + i * 0.04, 'pop', { vol: 0.22, tono: 1 + (i % 8) * 0.05 }); });
  add(E.indovinata - 0.1, 'riser', { dur: 0.4, vol: 0.3 }); add(E.indovinata + 0.3, 'pop', { vol: 0.5, tono: 1.2 });
  add(E.scrivilo - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 11; i++) add(E.scrivilo + 0.1 + i * 0.08, 'tasto', { vol: 0.36, tono: 1 + (i % 3) * 0.08 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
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
  const lpv = luogo(R.citta);
  PV = { x: lpv.x, z: lpv.z }; VIC = casaDe(lpv.fondatore); MAR = casaDe(R.secondo); STE = casaDe(R.veloce);
  MO = casaDe(luogo(R.monterosso).fondatore); GIU = casaDe(R.giuseppe); AND = casaDe(R.andrea); PEN = casaDe(R.sorpresa);
  const centro = cod => { const cs = D.comuni.filter(c => c.reg === cod); return { x: cs.reduce((a, c) => a + c.x, 0) / cs.length, z: cs.reduce((a, c) => a + c.z, 0) / cs.length }; };
  VDA = centro('02'); SAR = centro('20');
  const com = nome => D.comuni.find(c => c.nome === nome);
  PA = com('Palermo'); CT = com('Catania'); SIC = { x: (PA.x + CT.x) / 2, z: (PA.z + CT.z) / 2 };
  $('#pins').innerHTML = '<div>🔥</div><div>💧</div>';
  const novas = [...D.luoghi].filter(x => x.fondatore_ts).sort((a, b) => b.fondatore_ts - a.fondatore_ts).slice(0, R.citta_nuove);
  stelle = novas.map(x => { const el = document.createElement('div'); el.textContent = '⭐'; $('#pins').appendChild(el); return { x: x.x, z: x.z, el }; });
  $('#bolle').innerHTML = BOLLE.map(([tx, ok], i) => `<div class="${ok ? 'ok' : ''}" style="left:${POS_B[i][0]}px;top:${POS_B[i][1]}px">${['🧑', '👩', '🧔', '👱', '🧑‍🦱', '👧', '🧓'][i]} ${esc(tx)}</div>`).join('');
  $('#indizi').innerHTML = ['✅ 🌊 SUL MARE', '✅ 🏞️ CINQUE TERRE', '✅ ✒️ GROTTA DI BYRON'].map(x => `<div>${x}</div>`).join('');
  $('#corsa').innerHTML = '<div class="hd">👑 CORSA AL PRESIDENTE</div>' + [1, 2, 3].map((n, i) => `<div class="n" style="top:${86 + i * 92}px">${n}°</div>`).join('') +
    [['Giuseppe · Catanzaro', R.g_a], ['Camillo · Bologna', R.camillo_pts], ['Andrea · Cagliari', R.andrea_pts]].map(([n, p]) => `<div class="row"><span>${esc(n)}</span><i>${num(p)}</i></div>`).join('');
  $('#regioni').innerHTML = '<div class="hd">⚔️ GUERRA DELLE REGIONI</div>' + [1, 2, 3, 4, 5, 6, 7, 8].map((n, i) => `<div class="n" style="top:${84 + i * 68}px">${n}°</div>`).join('') +
    REG.map(([n, p], i) => `<div class="row"><span>${i === 7 ? '🚀 ' : ''}${esc(n)}</span><i>${num(p)}</i></div>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  $('#coriandoli').innerHTML = CORI.map(() => '<i></i>').join('');
  const T = TAGLI();
  stampi = [
    ['🏠 × <span class="g">2</span>', 330, 150, E.seconda - 0.05, T[4], -3],
    ['🎉 <span class="g">FINALMENTE!</span>', 330, 120, E.prima6 - 0.05, T[5], 3],
    ['😱 <span class="g">SORPRESA!</span>', 330, 130, E.sorpresa - 0.05, T[8], -3],
    ['⚡ IN <span class="g">1 GIORNO</span>', 640, 110, E.giorno10 - 0.05, T[9], 3],
    ['🏃 PALERMO <span class="g">SCAPPA!</span>', 860, 96, E.scappa - 0.05, T[11], -3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#coriandoli', '#titolo', '#ncomm', '#bolle', '#carta', '#indizi', '#luna', '#corsa', '#regioni', '#cpunti', '#derby', '#c306', '#c23', '#comm', '#like', '#etichetta']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · PV @${VIC.casa.conta} + @${MAR.casa.conta} · stefano liv ${STE.casa.livello} · MO @${MO.casa.conta} · pen liv ${PEN.casa.livello}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
