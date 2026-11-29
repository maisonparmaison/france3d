// Reel 38 "scontrino" (09/11): negócios — "lo scontrino più conveniente d'Italia": um cupom sai da impressora, item por item
// (vetrina 3D, WhatsApp, reel, 2 mi views, 6.434 visitas domingo, 600+ na página Negozi), TOTALE 9,90 € + IVA / 30 giorni,
// < 0,35 €/dia, pochi posti, site → Negozio → città, like + "che attività hai". Câmera em lojas reais (nunca KAIROS).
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
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);
const digita = (t, ini, dur, txt) => [...txt].slice(0, Math.floor(clamp((t - ini) / dur) * [...txt].length)).join('');

let D, mappa, citta, R, E, chaves, stampi = [], lojas = [];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: fim do cupom · pochi posti · sito · like
const TAGLI = () => [E.p10, E.p11, E.p14].map(x => x - 0.1);
const RIGHE = () => [E.vetrina, E.tasto, E.reel, E.milioni, E.q6434, E.q600].map(x => x - 0.1);

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (lj, dist, daz, giu = 0.2) => ({ x: lj.p.x, z: lj.p.z, dist, az: lj.az + daz, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, E.p1 - 0.1, ABRE, paese(0.9, 0.08)),
    ...cena(E.p1 - 0.1, E.p3 - 0.1, P(lojas[0], 2.6, -0.9), P(lojas[0], 0.9, -0.2)),
    ...cena(E.p3 - 0.1, E.p4 - 0.1, P(lojas[1], 1.8, -0.3, 0.14), P(lojas[1], 0.9, 0.25, 0.14)),
    ...cena(E.p4 - 0.1, E.p7 - 0.1, paese(0.95, -0.15), paese(0.8, 0.15)),
    ...cena(E.p7 - 0.1, T[0], P(lojas[1], 1.6, -0.5), P(lojas[1], 0.85, 0.3)),
    ...cena(T[0], T[1], P(lojas[0], 3.2, 0.6, 0.12), P(lojas[0], 2.0, 1.0, 0.12)),
    ...cena(T[1], T[2], paese(0.85, 0.25, 0.15), paese(0.76, 0.1, 0.15)),
    [T[2], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.scontrino, E.totale, E.prezzo, E.c35, E.pochi, E.like];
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
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }
const riga = (el, t, ini) => {
  el.style.display = t >= ini ? 'flex' : 'none';
  if (t >= ini) { const k = fase(t, ini, 0.25); el.style.opacity = String(k); el.style.transform = `translateY(${(1 - k) * -14}px)`; }
};
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function quadro(t) {
  camera(t);
  const T = TAGLI(), RG = RIGHE();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // impressora + cupom
  mostrar($('#stampante'), t, 0.05, T[0], 20);
  const sc = $('#scontrino');
  if (t >= E.scontrino - 0.3 && t < T[0]) {
    sc.style.opacity = String(1 - fase(t, T[0] - 0.2, 0.2));
    const k = suave(fase(t, E.scontrino - 0.3, 0.5));
    sc.style.clipPath = `inset(0 0 ${(1 - k) * 100}% 0)`;
    const vibra = RG.some(r => t >= r && t < r + 0.25) || (t >= E.totale - 0.1 && t < E.totale + 0.2) ? Math.sin(t * 90) * 2 : 0;
    sc.style.transform = `translateX(${vibra}px)`;
  } else sc.style.opacity = '0';
  [...sc.querySelectorAll('.r')].forEach((el, i) => riga(el, t, RG[i]));
  riga(sc.querySelector('.tot'), t, E.totale - 0.1);
  const tb = sc.querySelector('.tot b');
  tb.textContent = t >= E.prezzo - 0.05 ? '9,90 €' : t >= E.totale - 0.1 ? (Math.sin(t * 20) > 0 ? '???' : '') : '';
  tb.style.display = 'inline-block'; tb.style.transform = `scale(${batida(t, E.prezzo)})`;
  const sub = sc.querySelector('.sub'); sub.style.display = t >= E.prezzo + 0.6 ? 'block' : 'none';
  const gi = sc.querySelector('.giorno'); gi.style.display = t >= E.meno - 0.1 ? 'block' : 'none';
  gi.style.transform = `scale(${batida(t, E.c35)})`;
  // etiqueta da loja real
  const el = $('#loja'), cenaL = [[E.p1 + 0.3, E.p3 - 0.1, 0], [E.p3 + 0.3, E.p4 - 0.1, 1], [E.p7 + 0.3, TAGLI()[0], 1]].find(([a, b]) => t >= a && t < b);
  if (cenaL) {
    const lj = lojas[cenaL[2]], p = projetar(lj.p.x, mappa.altura(lj.p.x, lj.p.z) + 0.12, lj.p.z), k = ressalto(fase(t, cenaL[0], 0.35));
    el.querySelector('b').textContent = lj.c.nome; el.querySelector('small').textContent = `📍 ${lj.c.luogo.nome} · vero negozio sulla mappa`;
    el.style.opacity = p.ok ? String(1 - fase(t, cenaL[1] - 0.2, 0.2)) : '0';
    el.style.transform = `translate(${clamp(p.x, 300, 780)}px, ${clamp(p.y, 1080, 1290)}px) scale(${0.4 + 0.6 * k})`;
  } else el.style.opacity = '0';
  // pochi posti
  const po = $('#posti');
  mostrar(po, t, T[0], T[1], 30);
  [...po.children].forEach((el, i) => pulo(el, t, T[0] + 0.1 + i * 0.12, i >= 4 && t >= E.pochi ? `scale(${batida(t, E.pochi + (i - 4) * 0.1)})` : ''));
  // sito → Negozio → città
  const br = $('#browser');
  mostrar(br, t, T[1], T[2], 30);
  br.querySelector('.url span').textContent = digita(t, E.sito - 0.2, 0.9, 'italiacasapercasa.com');
  br.querySelector('.url i').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  const [bn, bc] = br.querySelectorAll('.bt');
  if (t >= E.negozio12 - 0.15) pulo(bn, t, E.negozio12 - 0.15, `scale(${batida(t, E.negozio12 + 0.25)})`); else bn.style.opacity = '0';
  if (t >= E.citta13 - 0.15) pulo(bc, t, E.citta13 - 0.15, `scale(${batida(t, E.citta13 + 0.25)})`); else bc.style.opacity = '0';
  const alvo = t < E.citta13 ? bn : bc, rb = alvo.getBoundingClientRect();
  if (t >= E.negozio12 && t < E.negozio12 + 0.5) tocco(t, E.negozio12 + 0.05, { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 });
  else if (t >= E.citta13 && t < E.citta13 + 0.5) tocco(t, E.citta13 + 0.05, { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 });
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[2], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[2] && t < E.scrivi) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  else if (!(t >= T[1] && t < T[2])) $('#tocco').style.opacity = '0';
  const cm = $('#comm');
  mostrar(cm, t, E.scrivi - 0.1, R.durata - 0.35, 30);
  cm.querySelector('.txt').textContent = digita(t, E.attivita16 - 0.1, 0.6, 'Ho una pizzeria 🍕');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${420 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'whoosh', { vol: 0.4, dur: 0.5 }); add(0.05, 'pop', { vol: 0.5, tono: 0.8 });
  // impressora: rajadas de ticks a cada linha
  const stampa = (t0, dur) => { for (let t = t0; t < t0 + dur; t += 0.035) add(t, 'tick', { vol: 0.16, tono: 0.55 + ((t * 100) % 3) * 0.05 }); };
  stampa(E.scontrino - 0.3, 0.5); add(E.scontrino, 'ding', { vol: 0.45, tono: 1.0 });
  RIGHE().forEach((r, i) => { stampa(r, 0.25); add(r + 0.27, 'pop', { vol: 0.4, tono: 1 + i * 0.06 }); });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.milioni, 'scintilla', { vol: 0.45 });
  stampa(E.totale - 0.1, 0.3); add(E.totale - 0.4, 'silenzio', { dur: 0.35 }); add(E.totale, 'riser', { dur: 0.55, vol: 0.35 });
  add(E.prezzo - 0.04, 'boom', { vol: 0.8 }); add(E.prezzo - 0.03, 'stamp', { vol: 0.85 }); add(E.prezzo + 0.05, 'coin', { vol: 0.65 });
  add(E.prezzo + 0.6, 'tick', { vol: 0.3 }); stampa(E.meno - 0.1, 0.25); add(E.c35, 'coin', { vol: 0.5 });
  for (let i = 0; i < 6; i++) add(T[0] + 0.1 + i * 0.12, 'pop', { vol: 0.4, tono: 0.9 + i * 0.07 });
  add(E.pochi - 0.04, 'boom', { vol: 0.7 }); add(E.pochi - 0.03, 'stamp', { vol: 0.8 });
  for (let i = 0; i < 21; i++) add(E.sito - 0.2 + i * 0.043, 'tasto', { vol: 0.3, tono: 1 + (i % 3) * 0.08 });
  add(E.negozio12 + 0.05, 'tap', { vol: 0.7 }); add(E.negozio12 + 0.1, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.citta13 + 0.05, 'tap', { vol: 0.7 }); add(E.citta13 + 0.1, 'ding', { vol: 0.45, tono: 1.2 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.scrivi - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 8; i++) add(E.attivita16 - 0.1 + i * 0.075, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 36px "Courier Prime"'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  lojas = R.negozi.map(nome => {
    const c = D.commerci.find(x => x.nome === nome);
    if (!c) throw new Error(`${nome} não está no mapa`);
    return { c, p: citta.posCommercio(c), az: posLote(c.lote).rot === 0 ? 0 : Math.PI };
  });
  $('#posti').innerHTML = ['🏪', '☕', '🍕', '💇', '', ''].map(e => `<i class="${e ? '' : 'vuoto'}">${e || '❓'}</i>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['⚠️ POCHI<br><span class="g">POSTI</span>', 760, 130, E.pochi - 0.05, T[1], -3],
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#scontrino', '#stampante', '#posti', '#browser', '#comm', '#like', '#loja']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · lojas ${lojas.map(l => `${l.c.nome} (${l.c.luogo.nome})`).join(' | ')}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
