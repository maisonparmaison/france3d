// Reel 37 "spoglio" (09/11): resultado da eleição de domingo 08/11 21:00 — urna, classifica revelada do 5º ao 2º com a casa
// de cada um, suspense (rullo) e "ancora lui!": Andrea reeleito (5.049), duelo com Vincenzo (+313, +2.600 a testa),
// derby Napoli × Torino vencido por Napoli, reset do mandato e novo derby Palermo × Catania, "potresti essere tu", like + città.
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
const COR = ['#B8860B', '#C0392B', '#7B4FC9', '#2C6FBF', '#2E9B55'];
const EMO = ['👑', '🔥', '🛶', '⭐', '😎'];

let D, mappa, citta, R, E, chaves, deco = [], stampi = [], CL = [], L = {};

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
// cortes: spoglio · suspense · ancora lui · duelo · derby · reset · domenica · like
const TAGLI = () => [E.p3, E.p17, E.ancora, E.p21, E.p24, E.p27, E.p30, E.p32].map(x => x - 0.1);
// cenas do 5º ao 2º: [início, fim, nome, pontos, índice na classifica]
const POSTI = () => [[E.p4, E.p7, E.leo, E.q5, 4], [E.p7, E.p10, E.marco, E.q4, 3], [E.p10, E.p14, E.venezia, E.q3, 2], [E.p14, E.p17, E.vincenzo, E.q2, 1]];

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: o.h > 1.5 ? 0.3 : 0.24 });
  const C = (x, z, dist, az, giu = 0.18) => ({ x, z, dist, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const sic = { x: (L.palermo.x + L.catania.x) / 2, z: (L.palermo.z + L.catania.z) / 2 };
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.92, 0.06)),
    ...cena(T[0], POSTI()[0][0] - 0.1, paese(0.88, 0.15), paese(0.84, 0.2)),
    ...POSTI().flatMap(([a, z, , , i], k) => cena(a - 0.1, (k < 3 ? z : T[1] + 0.1) - 0.1, Q(CL[i].h, -0.5 + k * 0.3, 2.0), Q(CL[i].h, 0.15 + k * 0.3, 1.4))),
    ...cena(T[1], T[2], paese(0.95, 0.05), paese(0.86, 0.18)),
    ...cena(T[2], T[3], Q(CL[0].h, -0.4, 2.4), Q(CL[0].h, 0.5, 1.3)),
    ...cena(T[3], T[4], paese(1.0, -0.15), paese(0.9, 0.08)),
    ...cena(T[4], T[5], C(L.napoli.x, L.napoli.z, 3.0, -0.3), C(L.napoli.x, L.napoli.z, 2.0, 0.3)),
    ...cena(T[5], T[6], C(sic.x, sic.z, dP * 0.32, -0.25, 0.1), C(sic.x, sic.z, dP * 0.24, 0.2, 0.1)),
    ...cena(T[6], T[7], paese(0.85, 0.25, 0.15), paese(0.76, 0.1, 0.15)),
    [T[7], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.finita, E.spoglio, ...POSTI().map(p => p[3]), E.ancora, E.q1, E.d313, E.q2600, E.vinto, E.zero, E.derby28, E.tu, E.like];
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (p, q) => p + (q - p) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const tremor = IMPACTOS().reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0)
    + (t >= TAGLI()[1] && t < E.ancora ? 0.004 * Math.sin(t * 55) * fase(t, TAGLI()[1], 1.4) : 0);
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
function duello(el, t, ini, fim, [na, nb], [va, ta, da], [vb, tb, db]) {
  mostrar(el, t, ini, fim, 30);
  const ls = el.querySelectorAll('.lato');
  ls[0].querySelector('small').textContent = na; ls[1].querySelector('small').textContent = nb;
  const n = el.querySelectorAll('.n');
  n[0].textContent = t >= ta ? num(conta(t, ta, 0.7, va, da)) : '?';
  n[1].textContent = t >= tb ? num(conta(t, tb, 0.7, vb, db)) : '?';
  n[0].style.transform = `scale(${batida(t, ta + 0.6)})`; n[1].style.transform = `scale(${batida(t, tb + 0.6)})`;
}
const URNA = Array.from({ length: 9 }, (_, i) => ({ t: 0.15 + i * 0.55, dx: ((i * 97) % 220) - 110, giro: ((i * 61) % 60) - 30 }));
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const CORI = Array.from({ length: 46 }, (_, i) => ({ x: (i * 211) % 1080, atraso: ((i * 37) % 60) / 100, vel: 700 + ((i * 89) % 500), giro: ((i * 73) % 720) - 360, oscil: 20 + (i * 13) % 50 }));

function quadro(t) {
  camera(t);
  for (const o of deco) o.anima(t * 1000);
  const T = TAGLI(), P = POSTI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  $('#buio').style.opacity = t >= T[1] && t < T[2] ? String(0.9 * fase(t, T[1], 0.6)) : '0';
  $('#onda i').style.opacity = String(Math.sin(t * 6) > 0 ? 1 : 0.25);
  const ond = t < T[2] ? 'SPOGLIO IN DIRETTA' : t < T[4] ? 'RISULTATI UFFICIALI' : t < T[5] ? 'DERBY · RISULTATO' : t < T[7] ? 'MANDATO 3 · SI RIPARTE' : 'ITALIA CASA PER CASA';
  if ($('#onda span').textContent !== ond) $('#onda span').textContent = ond;
  $('#onda').style.background = t < T[2] ? 'var(--rosso)' : t < T[5] ? 'var(--oro)' : 'var(--verde)';
  const fx = t < T[2] ? '🗳️ Risultati delle elezioni · domenica 8 novembre' : '💬 Commenta la tua città → ricevi una casa 3D';
  if ($('#fisso').textContent !== fx) $('#fisso').textContent = fx;
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // títulos
  const tit = $('#titolo');
  const cenas = [[0, T[0], ['È FINITA', t >= E.scelto - 0.1 ? "L'ITALIA HA SCELTO" : '']], [T[5], E.derby28 - 0.1, ['SI RIPARTE', t >= E.zero - 0.1 ? 'DA ZERO 🔄' : '']],
    [T[6], T[7], ['DOMENICA', t >= E.pres31 - 0.1 ? 'IL PRESIDENTE…' : '']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  // urna com votos caindo
  const ur = $('#urna');
  mostrar(ur, t, 0.05, T[0], 30);
  [...ur.querySelectorAll('i')].forEach((el, i) => {
    const u = URNA[i], dt = t - u.t, vis = dt > 0 && dt < 0.7;
    el.style.opacity = vis ? String(1 - fase(dt, 0.55, 0.15)) : '0';
    if (vis) el.style.transform = `translate(${-40 + u.dx * (1 - fase(dt, 0, 0.6))}px, ${-120 + 260 * suave(fase(dt, 0, 0.6))}px) rotate(${u.giro * (1 - fase(dt, 0, 0.6))}deg)`;
  });
  ur.querySelector('.box').style.transform = `scale(${URNA.reduce((v, u) => v * batida(t, u.t + 0.55), 1)})`;
  // classifica
  const cl = $('#classifica');
  mostrar(cl, t, T[0], E.andrea - 0.15, 30);
  const righe = [...cl.querySelectorAll('.riga')];
  righe.forEach((el, i) => {
    const posto = P.find(p => p[4] === i), c = CL[i];
    const ini = posto ? posto[0] - 0.1 : E.ancora, tn = posto ? posto[2] - 0.05 : E.ancora, tp = posto ? posto[3] - 0.3 : E.ancora + 0.2;
    const nm = el.querySelector('.nm'), pt = el.querySelector('.pt'), bar = el.querySelector('.barra b'), pos = el.querySelector('.pos');
    const svelato = t >= tn;
    const htm = svelato ? `${EMO[i]} @${esc(c.conta)}<small>${esc(c.h.l.nome)}</small>` : i === 0 && t >= T[1] ? '👑 ???' : '❓';
    if (nm.innerHTML !== htm) nm.innerHTML = htm;
    pt.textContent = t >= tp ? num(conta(t, tp, 0.6, c.pts, 0)) : '—';
    bar.style.width = `${t >= tp ? 100 * conta(t, tp, 0.6, c.pts, 0) / CL[0].pts : 0}%`;
    bar.style.background = COR[i];
    pos.style.background = t >= ini ? COR[i] : '#CBD2DE'; pos.style.color = t >= ini ? '#fff' : 'var(--ink)';
    el.classList.toggle('on', !!posto && t >= ini && t < (P[P.indexOf(posto) + 1]?.[0] ?? T[1]) - 0.1);
    el.classList.toggle('re', i === 0 && t >= E.ancora - 0.1);
    const treme = i === 0 && t >= T[1] && t < E.ancora ? `translateX(${5 * Math.sin(t * 60) * fase(t, T[1], 1)}px)` : '';
    el.style.transform = `${treme} scale(${batida(t, tn) * (t >= tp ? batida(t, tp + 0.55) : 1)})`;
  });
  // cartão do presidente reeleito
  const po = $('#poster');
  if (t >= E.andrea - 0.15 && t < T[3]) {
    const k = ressalto(fase(t, E.andrea - 0.15, 0.35)), sai = fase(t, T[3] - 0.2, 0.2);
    po.style.opacity = String(1 - sai);
    po.style.transform = `translateY(${(1 - Math.min(1, k)) * -80}px) rotate(${-3 * (2 - Math.min(1, k))}deg) scale(${0.6 + 0.4 * k})`;
    po.querySelector('.pts').innerHTML = `${t >= E.q1 - 0.4 ? num(conta(t, E.q1 - 0.4, 0.6, CL[0].pts, 0)) : '…'}<small> PUNTI</small>`;
    po.querySelector('.pts').style.transform = `scale(${batida(t, E.q1 + 0.2)})`;
    carimbo($('#timbro'), t, E.rieletto - 0.05, T[3], 8);
  } else { po.style.opacity = '0'; $('#timbro').style.opacity = '0'; }
  // Andrea × Vincenzo
  duello($('#pres2'), t, T[3], T[4], [`👑 ${CL[0].nome}`, `🔥 ${CL[1].nome}`], [CL[0].pts, T[3] + 0.1, 0], [CL[1].pts, T[3] + 0.25, 0]);
  [...$('#pres2').querySelectorAll('.su')].forEach((el, i) => { if (t >= E.q2600 - 0.1) pulo(el, t, E.q2600 - 0.1 + i * 0.12); else el.style.opacity = '0'; });
  // derby
  const dv = R.derby_vecchio;
  duello($('#derby'), t, T[4], T[5], dv.map(([n, , e]) => `${e} ${n}`), [dv[0][1], E.n5036 - 0.1, 0], [dv[1][1], E.t3432 - 0.1, 0]);
  const tr = $('#derby .re');
  if (t >= E.vinto - 0.1 && t < T[5]) pulo(tr, t, E.vinto - 0.1, `rotate(${6 * Math.sin(t * 5)}deg) scale(${batida(t, E.n5036 + 0.6)})`); else tr.style.opacity = '0';
  // reset + nuovo derby
  const rs = $('#reset');
  mostrar(rs, t, T[5] + 0.1, E.derby28 - 0.1, 30);
  rs.querySelector('span').textContent = t < E.riparte ? num(CL[0].pts) : num(conta(t, E.riparte, E.zero - E.riparte, 0, CL[0].pts));
  rs.querySelector('span').style.transform = `scale(${batida(t, E.zero)})`;
  const dn = R.derby_nuovo;
  duello($('#nuovo'), t, E.derby28 - 0.1, T[6], dn.map(([n, e]) => `${e} ${n}`), [0, E.palermo - 0.1, 0], [0, E.catania - 0.1, 0]);
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[7], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[7] && t < E.scrivi) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  const cm = $('#comm');
  mostrar(cm, t, E.scrivi - 0.1, R.durata - 0.35, 30);
  cm.querySelector('.txt').textContent = digita(t, E.citta32 - 0.15, 0.5, 'Bari 📍');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${420 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  // coriandoli no "ancora lui!"
  [...$('#coriandoli').children].forEach((el, i) => {
    const c = CORI[i], dt = t - E.ancora - c.atraso, vis = dt > 0 && dt < 3.2;
    el.style.opacity = vis ? String(1 - fase(dt, 2.6, 0.6)) : '0';
    if (vis) el.style.transform = `translate(${c.x + c.oscil * Math.sin(dt * 5 + i)}px, ${-60 + c.vel * dt}px) rotate(${c.giro * dt}deg)`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI(), P = POSTI();
  add(0, 'fischio', { vol: 0.4, dur: 0.5 }); add(0.02, 'boom', { vol: 0.6 }); add(E.finita - 0.02, 'stamp', { vol: 0.75 });
  URNA.forEach(u => { if (u.t < T[0]) { add(u.t, 'whoosh', { vol: 0.18, dur: 0.4, giu: true }); add(u.t + 0.55, 'tap', { vol: 0.45 }); } });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.spoglio, 'ding', { vol: 0.5, tono: 1.1 });
  P.forEach(([a, , tn, tp], k) => {
    add(a - 0.1, 'flap', { vol: 0.6 }); add(tn - 0.05, 'pop', { vol: 0.55, tono: 1 + k * 0.08 });
    for (let t = tp - 0.3, j = 0; t < tp + 0.3; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + j * 0.05 });
    add(tp + 0.25, 'coin', { vol: 0.5 });
  });
  add(E.sorpresa, 'scintilla', { vol: 0.45 });
  // suspense: rullo + silêncio + explosão
  add(T[1], 'rullo', { dur: E.ancora - T[1] - 0.1, vol: 0.7 }); add(E.ancora - 0.4, 'silenzio', { dur: 0.35 });
  add(E.ancora - 0.04, 'boom', { vol: 1 }); add(E.ancora - 0.03, 'stamp', { vol: 0.95 }); add(E.ancora, 'scintilla', { vol: 0.7 });
  for (let i = 0; i < 8; i++) add(E.ancora + 0.1 + i * 0.12, 'pop', { vol: 0.3, tono: 1 + (i % 4) * 0.12 });
  add(E.lui, 'ding', { vol: 0.55, tono: 1.3 });
  add(E.andrea - 0.15, 'flap', { vol: 0.7 }); add(E.andrea - 0.1, 'stamp', { vol: 0.7 });
  for (let t = E.q1 - 0.4, j = 0; t < E.q1 + 0.2; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + j * 0.05 });
  add(E.q1 + 0.2, 'coin', { vol: 0.6 }); add(E.rieletto - 0.05, 'stamp', { vol: 0.9 });
  add(E.d313 - 0.04, 'boom', { vol: 0.75 }); add(E.d313 - 0.03, 'stamp', { vol: 0.85 });
  add(E.q2600 - 0.1, 'pop', { vol: 0.5, tono: 1.1 }); add(E.q2600 + 0.02, 'pop', { vol: 0.5, tono: 1.25 }); add(E.q2600, 'riser', { dur: 0.5, vol: 0.3 });
  add(E.derby, 'fischio', { vol: 0.4, dur: 0.4 });
  add(E.vinto - 0.1, 'scintilla', { vol: 0.6 }); add(E.vinto - 0.05, 'ding', { vol: 0.5, tono: 1.2 });
  add(E.n5036 + 0.6, 'coin', { vol: 0.5 }); add(E.t3432 + 0.6, 'pop', { vol: 0.45, tono: 0.8 });
  for (let t = E.riparte, j = 0; t < E.zero; t += 0.07, j++) add(t, 'tick', { vol: 0.2, tono: 1.4 - j * 0.04 });
  add(E.zero - 0.03, 'stamp', { vol: 0.85 }); add(E.zero, 'boom', { vol: 0.5 });
  add(E.mandato, 'ding', { vol: 0.45, tono: 1.0 }); add(E.palermo - 0.1, 'pop', { vol: 0.55, tono: 1.0 }); add(E.catania - 0.1, 'pop', { vol: 0.55, tono: 1.15 });
  add(E.domenica, 'ding', { vol: 0.5, tono: 1.0 }); add(E.tu - 0.04, 'boom', { vol: 0.8 }); add(E.tu - 0.03, 'stamp', { vol: 0.9 }); add(E.tu + 0.05, 'scintilla', { vol: 0.55 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.scrivi - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 5; i++) add(E.citta32 - 0.15 + i * 0.09, 'tasto', { vol: 0.42, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  CL = R.classifica.map(([conta, pts, nome]) => ({ conta, pts, nome, h: decorare(conta, []) }));
  L = { napoli: luogoDi('Napoli'), palermo: luogoDi('Palermo'), catania: luogoDi('Catania') };
  citta.atualizar?.(true);
  $('#classifica').insertAdjacentHTML('beforeend', CL.map((_, i) => `<div class="riga"><div class="pos">${i + 1}°</div><div class="info"><div class="nm"></div><div class="barra"><b></b></div></div><div class="pt"></div></div>`).join(''));
  $('#urna').insertAdjacentHTML('beforeend', URNA.map(() => '<i>📩</i>').join(''));
  $('#poster .nome').textContent = `@${CL[0].conta}`;
  $('#poster .citta').textContent = `📍 ${CL[0].h.l.nome}`;
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  $('#coriandoli').innerHTML = CORI.map((_, i) => `<i style="background:${['#FFC93C', '#E0473C', '#3FA9F5', '#2E9B55', '#fff', '#B8860B'][i % 6]}"></i>`).join('');
  const T = TAGLI();
  stampi = [
    ['E IL PRESIDENTE<br><span class="g">È…</span> 🥁', 930, 104, E.p17 - 0.05, E.ancora - 0.1, -2],
    ['👑 ANCORA<br><span class="g">LUI!</span>', 840, 150, E.ancora - 0.05, E.andrea - 0.15, -4],
    ['SOLO <span class="g">+313</span><br>PUNTI ⚖️', 680, 120, E.d313 - 0.05, E.solo22 - 0.1, -3],
    ['IN <span class="g">1 GIORNO</span> 🚀', 700, 110, E.solo22 - 0.05, T[4], 3],
    ['🏆 <span class="g">NAPOLI</span><br>VINCE IL DERBY', 720, 104, E.vinto - 0.05, T[5], -3],
    ['🗳️ NUOVO<br><span class="g">MANDATO</span>', 760, 100, E.mandato - 0.05, E.derby28 - 0.1, 3],
    ['⚔️ NUOVO <span class="g">DERBY</span>', 680, 96, E.derby28 - 0.05, T[6], -2],
    ['👑 POTRESTI<br>ESSERE <span class="g">TU</span>', 640, 140, E.tu - 0.05, T[7], -4],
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
    for (const x of ['#stampi', '#fisso', '#titolo', '#tocco', '#cuori', '#coriandoli', '#classifica', '#poster', '#pres2', '#derby', '#nuovo', '#reset', '#urna', '#comm', '#like', '#buio']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · classifica ${CL.map(c => `${c.conta} (${c.h.l.nome}, liv ${c.h.casa.livello})`).join(' | ')}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
