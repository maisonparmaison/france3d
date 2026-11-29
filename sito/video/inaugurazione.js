// Reel 44 "inaugurazione" (11/11): negócios — 2 pasticcerie em 2 dias; taglio del nastro nº1 Pasticceria Fiorenza (Cassano d'Adda) e nº2
// Pasticceria Lulù (Cingoli); da oggi le trovi lì: scheda com Instagram + WhatsApp; 2.398 persone ieri; "le stai guardando anche tu" (telefone);
// la prossima inaugurazione può essere la tua (nastro nº3); da 9,90 € + IVA 30 giorni; pochi posti; sito → Negozio → città; like + commento.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, posLote } from '../js/citta.js';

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

let D, mappa, citta, R, E, chaves, stampi = [], L = {};

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: fiorenza · lulù · da oggi/scheda · persone · anche tu · la prossima · prezzo · sito · like
const TAGLI = () => [E.p1, E.p2, E.p3, E.p5, E.p6, E.p7, E.p8, E.p10, E.p11].map(x => x - 0.1);
const CERIM = () => { const T = TAGLI(); return [[T[0], E.fiorenza, T[1], '🎀 INAUGURAZIONE N°1'], [T[1], E.lulu, T[2], '🎀 INAUGURAZIONE N°2'], [T[5], E.tua7 - 0.1, T[6], '🎀 LA PROSSIMA? 🤔']]; };
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (lj, dist, daz, giu = 0.2) => ({ x: lj.p.x, z: lj.p.z, dist, az: lj.az + daz, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.9, 0.08)),
    ...cena(T[0], T[1], P(L.fio, 2.4, -0.6, 0.12), P(L.fio, 1.1, -0.1, 0.12)),
    ...cena(T[1], T[2], P(L.lul, 2.4, 0.5, 0.12), P(L.lul, 1.1, 0.1, 0.12)),
    ...cena(T[2], T[3], P(L.fio, 1.6, 0.5, 0.12), P(L.fio, 1.15, 0.9, 0.12)),
    ...cena(T[3], T[4], paese(0.98, -0.12, 0.15), paese(0.86, 0.1, 0.15)),
    ...cena(T[4], T[5], P(L.lul, 3.2, -0.9, 0.24), P(L.lul, 2.0, -0.5, 0.24)),
    ...cena(T[5], T[6], paese(0.95, 0.15, 0.12), paese(0.84, -0.05, 0.12)),
    ...cena(T[6], T[7], P(L.lul, 1.8, -0.9, 0.12), P(L.lul, 1.35, -0.5, 0.12)),
    ...cena(T[7], T[8], paese(0.9, 0.15, -0.06), paese(0.78, -0.05, -0.06)),
    [T[8], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.due3, E.fiorenza, E.lulu, E.whatsapp, E.n2400, E.tu6, E.tua7, E.prezzo, E.pochi, E.like];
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
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const CORI = Array.from({ length: 24 }, (_, i) => ({ dx: ((i * 263) % 1000) - 500, atraso: (i * 0.03) % 0.4, sobe: 300 + ((i * 97) % 500), giro: ((i * 71) % 360), e: ['🎉', '✨', '🎊', '🍰', '⭐', '🧁'][i % 6] }));

function quadro(t) {
  camera(t);
  const T = TAGLI(), CE = CERIM();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // título
  const tit = $('#titolo');
  const cenas = [[0.05, T[0], ['2 PASTICCERIE', 'IN 2 GIORNI 🎂']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  tit.querySelector('.t1').style.transform = `scale(${batida(t, E.due3)})`;
  // alfinetes das 2 pasticcerie
  [L.fio, L.lul].forEach((lj, i) => {
    const el = $('#pins').children[i], ini = E.due3 + 0.1 + i * 0.25;
    if (t < ini || t >= T[0]) { el.style.opacity = '0'; return; }
    const p = projetar(lj.p.x, mappa.altura(lj.p.x, lj.p.z) + 0.05, lj.p.z), k = ressalto(fase(t, ini, 0.3));
    el.style.opacity = p.ok ? String(1 - fase(t, T[0] - 0.2, 0.2)) : '0';
    el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${(0.3 + 0.7 * k) * (1 + 0.06 * Math.sin(t * 6 + i))})`;
  });
  // cerimônias: faixa + nastro + forbici → corte
  const ba = $('#banner'), na = $('#nastro'), fo = $('#forbici'), cer = CE.find(([a, , c]) => t >= a && t < c);
  if (cer) {
    const [ini, corte, fim, txt] = cer;
    ba.querySelector('span').textContent = txt; mostrar(ba, t, ini + 0.05, fim, 20);
    const kc = suave(fase(t, corte, 0.7));
    na.style.opacity = String(fase(t, ini, 0.15) * (1 - fase(t, corte + 0.5, 0.3)));
    na.querySelector('.sx').style.transform = `translateY(${kc * 260}px) rotate(${-kc * 38}deg)`;
    na.querySelector('.dx').style.transform = `translateY(${kc * 260}px) rotate(${kc * 38}deg)`;
    na.querySelector('.fiocco').style.transform = `translateY(${kc * 500}px) rotate(${kc * 120}deg) scale(${batida(t, ini + 0.3)})`;
    const kf = suave(fase(t, ini + 0.15, corte - ini - 0.2));
    fo.style.opacity = String(fase(t, ini + 0.15, 0.15) * (1 - fase(t, corte + 0.15, 0.25)));
    fo.style.left = `${-80 + kf * 620}px`; fo.style.top = '580px';
    const morde = t >= corte - 0.12 && t < corte + 0.12 ? Math.sin((t - corte + 0.12) / 0.24 * Math.PI) * 25 : 0;
    fo.style.transform = `rotate(${-90 + morde}deg) scale(${batida(t, corte)})`;
  } else { ba.style.opacity = '0'; na.style.opacity = '0'; fo.style.opacity = '0'; }
  [...$('#coriandoli').children].forEach((el, i) => {
    const c = CORI[i], ce = CE.find(([, corte]) => t >= corte && t < corte + 2), dt = ce ? t - ce[1] - c.atraso : -1, vis = dt > 0 && dt < 1.6;
    el.textContent = c.e;
    el.style.opacity = vis ? String(1 - fase(dt, 1.1, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${510 + c.dx * suave(fase(dt, 0, 0.7))}px, ${560 - c.sobe * Math.sin(Math.min(1, dt / 1.2) * Math.PI * 0.9) + dt * 260}px) rotate(${c.giro + dt * 240}deg)`;
  });
  // etiqueta sobre a loja (depois do corte)
  const et = $('#etichetta');
  const cenaE = [[E.fiorenza, T[1], L.fio, 'Pasticceria Fiorenza', "📍 CASSANO D'ADDA · LOMBARDIA"], [E.lulu, T[2], L.lul, 'Pasticceria Lulù', '📍 CINGOLI · MARCHE']].find(([a, b]) => t >= a && t < b);
  if (cenaE) {
    const [ini, fim, o, nome, sub] = cenaE, p = projetar(o.p.x, mappa.altura(o.p.x, o.p.z) + 0.12, o.p.z), k = ressalto(fase(t, ini, 0.35));
    et.querySelector('b').textContent = nome; et.querySelector('small').textContent = sub;
    et.style.opacity = p.ok ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
    et.style.transform = `translate(${clamp(p.x, 360, 720)}px, ${clamp(p.y - 30, 950, 1250)}px) scale(${0.4 + 0.6 * k})`;
  } else et.style.opacity = '0';
  // scheda
  const sc = $('#scheda');
  mostrar(sc, t, E.tocchi - 0.1, T[3], 30);
  const [bi, bw] = sc.querySelectorAll('.bt');
  if (t >= E.instagram - 0.1) pulo(bi, t, E.instagram - 0.1, `scale(${batida(t, E.instagram + 0.1)})`); else bi.style.opacity = '0';
  if (t >= E.tasto - 0.1) pulo(bw, t, E.tasto - 0.1, `scale(${batida(t, E.whatsapp)})`); else bw.style.opacity = '0';
  const rw = bw.getBoundingClientRect();
  // persone ieri
  const cv = $('#cvis');
  mostrar(cv, t, E.ieri - 0.2, T[4], 30);
  cv.querySelector('span').innerHTML = `👀 ${num(conta(t, E.n2400 - 0.2, 0.9, R.visite))}<small>PERSONE IERI SULLA MAPPA</small>`;
  cv.querySelector('span').style.transform = `scale(${batida(t, E.n2400 + 0.7)})`;
  // telefone: "le stai guardando anche tu"
  const te = $('#tel');
  mostrar(te, t, T[4] + 0.05, T[5], 30);
  te.querySelector('.play').style.transform = `scale(${1 + 0.06 * Math.sin(t * 6)})`;
  te.querySelector('.rec').style.opacity = Math.sin(t * 8) > -0.3 ? '1' : '0.3';
  // prezzo
  const pr = $('#prezzo');
  if (t >= E.prezzo - 0.15 && t < T[7]) { pulo(pr, t, E.prezzo - 0.15, `scale(${batida(t, E.prezzo + 0.2)})`); pr.style.opacity = String(1 - fase(t, T[7] - 0.2, 0.2)); } else pr.style.opacity = '0';
  pr.querySelector('small').style.opacity = t >= E.trenta - 0.6 ? '1' : '0';
  // browser
  const br = $('#browser');
  mostrar(br, t, T[7], T[8], 30);
  br.querySelector('.url span').textContent = digita(t, E.sito - 0.3, 1.0, 'italiacasapercasa.com');
  br.querySelector('.url i').style.opacity = t < E.negozio10 && Math.sin(t * 12) > 0 ? '1' : '0';
  const bn = br.querySelector('.bt'), ce = br.querySelector('.cerca');
  if (t >= E.negozio10 - 0.2) pulo(bn, t, E.negozio10 - 0.2, `scale(${batida(t, E.negozio10 + 0.2)})`); else bn.style.opacity = '0';
  if (t >= E.cerca - 0.1) pulo(ce, t, E.cerca - 0.1); else ce.style.opacity = '0';
  ce.querySelector('span').textContent = digita(t, E.cerca + 0.1, 0.7, 'La tua città…');
  ce.querySelector('i').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  const rb = bn.getBoundingClientRect();
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[8], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= E.tasto - 0.4 && t < T[3]) tocco(t, E.whatsapp - 0.12, { x: rw.left + rw.width / 2, y: rw.top + rw.height / 2 });
  else if (t >= T[7] && t < T[8]) tocco(t, E.negozio10 + 0.1, { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 });
  else if (t >= T[8]) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  else $('#tocco').style.opacity = '0';
  const cm = $('#comm');
  mostrar(cm, t, E.commenti11 - 0.1, R.durata - 0.35, 30);
  cm.querySelector('.txt').textContent = digita(t, E.pasticceria12 - 0.3, 1.3, 'Quella sotto casa mia, Bari 🥐');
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
  add(0, 'whoosh', { vol: 0.4, dur: 0.5 }); add(0.05, 'pop', { vol: 0.5, tono: 0.8 }); add(E.due3, 'ding', { vol: 0.5, tono: 1.1 });
  [0, 1].forEach(i => add(E.due3 + 0.1 + i * 0.25, 'pop', { vol: 0.55, tono: 1 + i * 0.12 }));
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  CERIM().forEach(([ini, corte]) => {
    add(ini + 0.05, 'flap', { vol: 0.55 }); add(ini + 0.15, 'rullo', { dur: Math.max(0.4, corte - ini - 0.3), vol: 0.35 });
    add(corte - 0.1, 'tasto', { vol: 0.6, tono: 0.7 }); add(corte - 0.02, 'stamp', { vol: 0.7 }); add(corte, 'scintilla', { vol: 0.6 }); add(corte + 0.05, 'ding', { vol: 0.5, tono: 1.25 });
    CORI.forEach((c, i) => { if (i % 4 === 0) add(corte + c.atraso, 'pop', { vol: 0.22, tono: 1.1 + (i % 5) * 0.06 }); });
  });
  add(E.trova - 0.04, 'stamp', { vol: 0.7 });
  add(E.tocchi - 0.1, 'select', { vol: 0.55 }); add(E.instagram - 0.1, 'pop', { vol: 0.5, tono: 1.1 }); add(E.tasto - 0.1, 'pop', { vol: 0.5, tono: 1.2 });
  add(E.whatsapp - 0.12, 'tap', { vol: 0.8 }); add(E.whatsapp, 'notifica', { vol: 0.55 });
  for (let t = E.n2400 - 0.2, j = 0; t < E.n2400 + 0.7; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n2400 + 0.7, 'coin', { vol: 0.6 });
  add(T[4] + 0.05, 'whoosh', { vol: 0.45, dur: 0.4 }); add(E.tu6 - 0.04, 'stamp', { vol: 0.8 }); add(E.tu6, 'scintilla', { vol: 0.45 });
  add(E.prezzo - 0.15, 'pop', { vol: 0.6 }); add(E.prezzo + 0.2, 'coin', { vol: 0.7 }); add(E.trenta - 0.6, 'tick', { vol: 0.35 });
  add(E.pochi - 0.04, 'boom', { vol: 0.75 }); add(E.pochi - 0.03, 'stamp', { vol: 0.85 });
  for (let i = 0; i < 12; i++) add(E.sito - 0.3 + i * 0.08, 'tasto', { vol: 0.3, tono: 1 + (i % 3) * 0.08 });
  add(E.negozio10 - 0.2, 'pop', { vol: 0.5 }); add(E.negozio10 + 0.1, 'tap', { vol: 0.7 });
  for (let i = 0; i < 9; i++) add(E.cerca + 0.1 + i * 0.07, 'tasto', { vol: 0.3, tono: 1 + (i % 3) * 0.08 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.commenti11 - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 14; i++) add(E.pasticceria12 - 0.3 + i * 0.09, 'tasto', { vol: 0.36, tono: 1 + (i % 3) * 0.08 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const loja = nome => {
    const c = D.commerci.find(x => x.nome === nome);
    if (!c) throw new Error(`${nome} não está no snapshot`);
    return { c, p: citta.posCommercio(c), az: posLote(c.lote).rot === 0 ? 0 : Math.PI };
  };
  L.fio = loja(R.negozi[0]); L.lul = loja(R.negozi[1]);
  $('#pins').innerHTML = '<div>🎂</div><div>🍩</div>';
  const sc = $('#scheda');
  sc.querySelector('.n').textContent = L.fio.c.nome;
  sc.querySelector('.c').textContent = "📍 Cassano d'Adda (MI)";
  if (L.fio.c.logo) sc.querySelector('img').src = L.fio.c.logo; else sc.querySelector('img').style.display = 'none';
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  $('#coriandoli').innerHTML = CORI.map(() => '<i></i>').join('');
  const T = TAGLI();
  stampi = [
    ['📌 SEMPRE <span class="g">LÌ</span>', 330, 130, E.trova - 0.05, E.tocchi - 0.1, -3],
    ['👀 SEI <span class="g">QUI!</span>', 1010, 110, E.tu6 - 0.05, T[5], 3],
    ['✨ LA <span class="g">TUA</span> ATTIVITÀ', 760, 104, E.tua7 - 0.05, T[6], -3],
    ['⚠️ POCHI <span class="g">POSTI</span>', 760, 120, E.pochi - 0.05, T[7], 3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#coriandoli', '#titolo', '#banner', '#nastro', '#forbici', '#scheda', '#cvis', '#tel', '#prezzo', '#browser', '#comm', '#like', '#etichetta']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · fiorenza ${L.fio.c.luogo ?? ''} lote ${L.fio.c.lote} logo ${L.fio.c.logo || '-'} · lulù lote ${L.lul.c.lote}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
