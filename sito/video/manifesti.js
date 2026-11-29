// Reel 36 "manifesti" (08/11): interação — últimas horas antes da eleição das 21:00: 4 cartazes eleitorais colados um a um
// (Andrea/Presidente, Vincenzo, Marco, Leo) com a casa real de cada um, grade "meno di 200 punti", "+5 punti" por voto,
// comentário «voto @» com sugestões dos 4 (neutro), "1 voto a persona su ogni post", like + vota adesso. Loop.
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
const STILE = [{ cor: '#B8860B', em: '👑' }, { cor: '#C0392B', em: '🔥' }, { cor: '#2C6FBF', em: '⭐' }, { cor: '#2E9B55', em: '😎' }];

let D, mappa, citta, R, E, chaves, deco = [], stampi = [], CAND = [];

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
const TAGLI = () => [E.p2, E.p3, E.p5, E.p7, E.p9, E.p11, E.p12, E.p17].map(x => x - 0.1);
// cena de cada candidato: [início, fim, momento dos pontos]
const SCENE = () => [[E.p3, E.p5, E.p2149], [E.p5, E.p7, E.p2051], [E.p7, E.p9, E.p1992], [E.p9, E.p11, E.p1958]];

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: o.h > 1.5 ? 0.32 : 0.22 });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.92, 0.06)),
    ...cena(T[0], T[1], paese(0.85, 0.2, 0.1), paese(0.78, 0.3, 0.1)),
    ...SCENE().flatMap(([a, z], i) => cena(a - 0.1, z - 0.1, Q(CAND[i].h, -0.6 + i * 0.3, 1.9), Q(CAND[i].h, 0.1 + i * 0.3, 1.35))),
    ...cena(T[5], T[6], paese(1.0, -0.15), paese(0.9, 0.05)),
    ...cena(T[6], T[7], paese(0.82, 0.25, 0.15), paese(0.74, 0.1, 0.15)),
    [T[7], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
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
  const imp = [E.ultime, E.chiude, ...SCENE().map(s => s[2]), E.duecento, E.cinque, E.like];
  const tremor = imp.reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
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
const manifesto = (c, i, pts) => `<div class="vota">🗳️ VOTA</div><div class="em">${STILE[i].em}</div><div class="nome">@${esc(c.conta)}</div><div class="citta">📍 ${esc(c.h.l.nome)}${i === 0 ? ' · 👑 Presidente' : ''}</div><div class="pts">${pts}<small> PUNTI</small></div>`;
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
let ultimo = -1;

function quadro(t) {
  camera(t);
  for (const o of deco) o.anima(t * 1000);
  const T = TAGLI();
  const impactos = [E.ultime, E.chiude, ...SCENE().map(s => s[2]), E.duecento, E.cinque, E.like];
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  $('#urgenza').style.opacity = t < T[0] || t >= T[7] ? String(0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 7))) : '0';
  $('#onda i').style.opacity = String(Math.sin(t * 6) > 0 ? 1 : 0.25);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  const tit = $('#titolo');
  const cenas = [[0, T[0], ['⏳ ULTIME ORE', t >= E.chiude - 0.1 ? 'SI CHIUDE IL VOTO' : '']], [T[0], T[1], ['🗳️ ECCO I', t >= E.quattro - 0.1 ? '4 CANDIDATI' : '']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  const or = $('#orologio');
  if (t >= E.ventuno - 0.1 && t < T[0]) pulo(or, t, E.ventuno - 0.1, `scale(${batida(t, E.ventuno)})`); else or.style.opacity = '0';
  or.querySelector('span').textContent = '⏰ 21:00';
  // cartaz grande do candidato da vez
  const po = $('#poster'), iS = SCENE().findIndex(([a, z]) => t >= a - 0.1 && t < z - 0.1);
  if (iS >= 0) {
    const [a, z, tp] = SCENE()[iS], c = CAND[iS];
    if (iS !== ultimo) { ultimo = iS; po.innerHTML = `<div class="man" style="background:${STILE[iS].cor}">${manifesto(c, iS, '')}</div>`; }
    const k = ressalto(fase(t, a - 0.1, 0.35)), sai = fase(t, z - 0.3, 0.2);
    po.style.opacity = String(1 - sai);
    po.style.transform = `translateY(${(1 - Math.min(1, k)) * -80}px) rotate(${(iS % 2 ? 3 : -3) * (2 - Math.min(1, k))}deg) scale(${0.6 + 0.4 * k})`;
    const pts = po.querySelector('.pts');
    pts.innerHTML = `${t >= tp - 0.4 ? num(conta(t, tp - 0.4, 0.6, c.pts, 0)) : '…'}<small> PUNTI</small>`;
    pts.style.transform = `scale(${batida(t, tp + 0.2)})`;
  } else { po.style.opacity = '0'; ultimo = -1; }
  // grade com os 4 e "meno di 200"
  const gr = $('#griglia');
  const vGrid = (t >= T[0] && t < T[1]) || (t >= T[5] && t < T[6]);
  gr.style.opacity = vGrid ? String(1 - fase(t, (t < T[1] ? T[1] : T[6]) - 0.2, 0.2)) : '0';
  gr.style.top = t < T[1] ? '430px' : '170px';
  [...gr.children].forEach((el, i) => {
    const q = t < T[1];
    el.classList.toggle('q', q);
    if (q) { el.style.background = '#8A93A3'; el.innerHTML = '<div class="vota">🗳️ VOTA</div><div class="em">❓</div>'; pulo(el, t, E.candidati - 0.3 + i * 0.12); }
    else { el.style.background = STILE[i].cor; if (!el.querySelector('.pts')) el.innerHTML = manifesto(CAND[i], i, num(CAND[i].pts)); pulo(el, t, T[5] + 0.05 + i * 0.1, i === 0 && t >= E.primo ? `scale(${batida(t, E.primo)})` : i === 3 && t >= E.quarto ? `scale(${batida(t, E.quarto)})` : ''); }
  });
  // +5 e comentário
  const p5 = $('#piu5');
  mostrar(p5, t, T[6], T[7], 30);
  p5.querySelector('.n').style.transform = `scale(${batida(t, E.cinque)})`;
  const cm = $('#comm');
  mostrar(cm, t, E.commenti13 - 0.1, T[7], 30);
  const txt = digita(t, E.votoq - 0.1, 0.4, 'voto '), at = t >= E.chiocciola - 0.1 ? '@' : '';
  cm.querySelector('.txt').innerHTML = `${esc(txt)}<span class="v"${at ? '' : ' style="display:none"'}>${at}</span>`;
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  const sg = $('#sugg');
  mostrar(sg, t, E.chiocciola, T[7], 20);
  [...sg.children].forEach((el, i) => pulo(el, t, E.chiocciola + 0.05 + i * 0.1));
  const rg = $('#regola');
  if (t >= E.persona - 0.2 && t < T[7]) pulo(rg, t, E.persona - 0.2); else rg.style.opacity = '0';
  // like + vota adesso
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[7], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  pulo(lk.querySelector('.t2'), t, E.vota - 0.1, t >= E.adesso ? `scale(${batida(t, E.adesso)})` : '');
  const rc = cu.getBoundingClientRect();
  if (t >= T[7] && t < E.vota) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${440 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'fischio', { vol: 0.4, dur: 0.5 }); add(0.02, 'boom', { vol: 0.5 }); add(0.05, 'stamp', { vol: 0.6 });
  for (let t = 0.3; t < T[0]; t += 0.5) add(t, 'tick', { vol: 0.3, tono: 1.4 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.ventuno - 0.1, 'ding', { vol: 0.55, tono: 1.0 }); add(E.ventuno + 0.15, 'ding', { vol: 0.5, tono: 1.3 }); add(E.chiude - 0.04, 'stamp', { vol: 0.85 });
  for (let i = 0; i < 4; i++) add(E.candidati - 0.3 + i * 0.12, 'pop', { vol: 0.45, tono: 0.9 + i * 0.1 });
  SCENE().forEach(([a, , tp], i) => {
    add(a - 0.1, 'flap', { vol: 0.7 }); add(a - 0.05, 'stamp', { vol: 0.75 });
    for (let t = tp - 0.4, k = 0; t < tp + 0.2; t += 0.06, k++) add(t, 'tick', { vol: 0.2, tono: 0.9 + k * 0.05 });
    add(tp + 0.2, 'coin', { vol: 0.5 }); if (i === 0) add(E.pres3, 'scintilla', { vol: 0.5 });
  });
  for (let i = 0; i < 4; i++) add(T[5] + 0.05 + i * 0.1, 'pop', { vol: 0.45, tono: 0.95 + i * 0.08 });
  add(E.duecento - 0.36, 'silenzio', { dur: 0.3 }); add(E.duecento - 0.04, 'boom', { vol: 0.85 }); add(E.duecento - 0.03, 'stamp', { vol: 0.9 });
  add(E.primo, 'ding', { vol: 0.45, tono: 1.2 }); add(E.quarto, 'ding', { vol: 0.45, tono: 0.9 });
  add(E.cinque - 0.04, 'boom', { vol: 0.85 }); add(E.cinque - 0.03, 'stamp', { vol: 0.9 }); add(E.punti12, 'coin', { vol: 0.6 });
  add(E.commenti13 - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 5; i++) add(E.votoq - 0.1 + i * 0.08, 'tasto', { vol: 0.42, tono: 1 + (i % 3) * 0.08 });
  add(E.chiocciola - 0.1, 'tasto', { vol: 0.5, tono: 1.3 }); for (let i = 0; i < 4; i++) add(E.chiocciola + 0.05 + i * 0.1, 'pop', { vol: 0.35, tono: 1 + i * 0.08 });
  add(E.persona - 0.2, 'pop', { vol: 0.6, tono: 1.1 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.vota - 0.1, 'stamp', { vol: 0.8 }); add(E.adesso, 'ding', { vol: 0.5, tono: 1.3 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  CAND = R.candidati.map(([conta, pts, nome]) => ({ conta, pts, nome, h: decorare(conta, conta === 'le0_caru' ? R.premio : []) }));
  citta.atualizar?.(true);
  $('#griglia').innerHTML = CAND.map(() => '<div class="man"></div>').join('');
  $('#sugg').innerHTML = CAND.map((c, i) => `<div><i style="background:${STILE[i].cor}">${STILE[i].em}</i>@${esc(c.conta)}</div>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [['⚖️ MENO DI<br><span class="g">200 PUNTI</span>', 1000, 110, E.duecento - 0.05, T[6], -3]]
    .map(([html, top, size, ini, fim, rot]) => { const d = document.createElement('div'); d.className = 'stamp forte'; d.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; d.innerHTML = html; $('#stampi').appendChild(d); return [d, ini, fim, rot]; });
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
    for (const x of ['#stampi', '#fisso', '#titolo', '#tocco', '#cuori', '#poster', '#comm', '#sugg', '#regola', '#piu5', '#orologio', '#urgenza']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · candidatos ${CAND.map(c => `${c.conta} (${c.h.l.nome}, liv ${c.h.casa.livello}, sett ${c.h.casa.sett})`).join(' | ')}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
