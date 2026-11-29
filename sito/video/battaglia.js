// Reel 58 "battaglia" (B, per chi gioca): due giorni di giochi e la classifica è una battaglia: Tommaso 770, Laura 768, Karma 757, Noè 756
// (dati della notte del 18/11); 14 punti tra il primo e il quarto; basta un secondo per perdere il podio; domenica alle 21 i 3 più bravi
// vincono punti extra e il primo diventa Campione (casa che brilla, senza @ vero); oggi un nuovo comune; manda all'amico che ti batte sempre.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, posLote } from '../js/citta.js';
import { Decori } from '../js/decori.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);
const conta = (t, ini, dur, v, de = 0) => de + (v - de) * (1 - Math.pow(1 - fase(t, ini, dur), 3));

let D, mappa, citta, decori, R, E, chaves, stampi = [], C, CP, TAGLI = [], IMP = [], toques = [];
const p = i => E[`p${i}`] - 0.1;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.14) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const az0 = (posLote(C.lote).rot === 0 ? 0 : Math.PI) + 0.45;
  const H = (dist, daz, giu = 0.1) => ({ x: CP.x, z: CP.z, dist, az: az0 + daz, giu });
  const cenas = [0, p(2), p(6), p(8), p(10), p(11), p(12), R.durata];
  const lista = [];
  for (let i = 0; i < cenas.length - 1; i++) {
    const a = cenas[i], f = cenas[i + 1] - 0.01, lado = i % 2 ? 1 : -1;
    if (i === 4) lista.push([a, H(0.42, 0.6, 0.09)], [f, H(0.33, 1.0, 0.08)]);
    else lista.push([a, paese(1.12, 0.08 * lado)], [f, paese(1.02, -0.05 * lado)]);
  }
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (x, y) => x + (y - x) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const tremor = IMP.reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}
let statoCasa = '';
function casa(t) {
  const ex = ['_']; if (t >= E.campione - 0.05) ex.push('campione_g');
  const k = ex.join();
  if (k !== statoCasa) { statoCasa = k; decori.disegna({ ...C, livello: Math.max(3, C.livello) }, { squadra: null, extra: new Set(ex) }); }
  const a = decori.attive.get(C.conta); if (a) a.g.visible = true;
  for (const x of decori.attive.values()) x.anima(t * 1000);
}
const topoCasa = () => { const a = decori.attive.get(C.conta); return CP.y + ((a?.pilha ?? 0.5) + 0.3) * LOTE; };
function legenda(t) {
  const f = R.frasi.find(x => t >= x.ini && t < x.fim);
  const html = f && !R.copertina ? f.linee.map(l => l.filter(w => t >= w[1] && w[0]).map(w => w[2] ? `<span class="g">${esc(w[0])}</span>` : esc(w[0])).join(' ')).filter(Boolean).join('<br>') : '';
  const el = $('#sott'); if (el.innerHTML !== html) el.innerHTML = html;
}
function mostrar(el, t, ini, fim, sobe = 30) {
  const ent = ressalto(fase(t, ini, 0.32)), sai = fase(t, fim - 0.2, 0.2), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - sai) : '0';
  if (vis) el.style.transform = `translateY(${(1 - Math.min(1, ent)) * sobe - sai * 40}px) scale(${0.85 + 0.15 * ent})`;
  return vis;
}
function pulo(el, t, ini, base = '') {
  const k = ressalto(fase(t, ini, 0.3));
  el.style.opacity = t >= ini ? '1' : '0';
  el.style.transform = `${base} translateY(${(1 - Math.min(1, k)) * 30}px) scale(${0.5 + 0.5 * k})`;
}
function carimbo(el, t, ini, fim, rot = -4) {
  const k = ressalto(fase(t, ini, 0.3)), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
  if (vis) el.style.transform = `scale(${t < ini + 0.1 ? 1.6 - 0.6 * k : 1 + 0.035 * Math.sin((t - ini) * 10)}) rotate(${rot}deg)`;
}
function toque(t) {
  const tc = $('#tocco');
  for (const [ti, alvo] of toques) {
    const k = fase(t, ti, 0.45);
    if (k <= 0 || k >= 1) continue;
    const a = alvo(); if (!a) continue;
    tc.style.left = `${a.x}px`; tc.style.top = `${a.y}px`; tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
    return;
  }
  tc.style.opacity = '0';
}
const centro = el => { const r = el?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };

function quadro(t) {
  camera(t);
  casa(t);
  const fl = Math.max(0, ...TAGLI.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMP.map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = IMP.some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // classifica (p2..p8)
  const cl = $('#classifica');
  if (R.copertina || mostrar(cl, t, p(2) + 0.05, p(8), 40)) {
    if (R.copertina) { cl.style.opacity = '1'; cl.style.transform = 'none'; }
    const ev = [[E.tommaso, E.p770], [E.laura, E.due], [E.karma, E.p757], [E.noe, E.p756]];
    const att = ev.findIndex((x, i) => t >= x[0] - 0.15 && (i === 3 || t < ev[i + 1][0] - 0.15));
    $$('#classifica .r').forEach((r, i) => {
      const [ti, tp] = ev[i], ini = ti - 0.15, val = R.classifica[i][1];
      if (R.copertina) { r.style.opacity = '1'; r.querySelector('.p').textContent = num(val); return; }
      if (t >= ini) pulo(r, t, ini); else r.style.opacity = '0';
      r.classList.toggle('on', i === att && t < E.quattordici - 0.1);
      r.querySelector('.p').textContent = num(conta(t, ini, Math.max(0.3, tp + 0.2 - ini), val));
      r.querySelector('.p').style.transform = `scale(${batida(t, tp + 0.2)})`;
      const d = r.querySelector('.d'); if (d) { if (t >= E.soli - 0.1) pulo(d, t, E.soli - 0.1, `scale(${batida(t, E.due)})`); else d.style.opacity = '0'; }
      if (i >= 2 && t >= E.podio - 0.1 && t < p(8)) r.style.background = Math.floor((t - E.podio) * 6) % 2 ? '#FFD6D1' : '';
      else if (i >= 2) r.style.background = '';
    });
    const gp = cl.querySelector('.gap');
    if (R.copertina) gp.style.opacity = '1';
    else if (t >= E.quattordici - 0.1) pulo(gp, t, E.quattordici - 0.1, `scale(${batida(t, E.quarto)})`); else gp.style.opacity = '0';
  }
  // pódio (p8..p10)
  const pd = $('#podio');
  if (t >= p(8) && t < p(10) && !R.copertina) {
    pd.style.opacity = '1';
    const t0 = E.tre - 0.1, tp = E.extra - 0.25;
    [...pd.children].forEach((c, i) => {
      const ord = [1, 2, 0][i], ti = t0 + ord * 0.22;
      if (t >= ti) pulo(c, t, ti); else c.style.opacity = '0';
      const pt = c.querySelector('.pt'), tpi = tp + [1, 0, 2][i] * 0.15;
      if (t >= tpi) pulo(pt, t, tpi, `scale(${batida(t, tpi + 0.1)})`); else pt.style.opacity = '0';
      if (t >= p(10) - 0.2) c.style.opacity = String(1 - fase(t, p(10) - 0.2, 0.2));
    });
  } else pd.style.opacity = '0';
  // Campione: casa che brilla + etichetta
  const et = $('#etichetta');
  if (t >= p(10) && t < p(11) && t >= E.campione - 0.05 && !R.copertina) {
    const pa = projetar(CP.x, topoCasa(), CP.z), k = ressalto(fase(t, E.campione - 0.05, 0.35));
    et.style.opacity = pa.ok ? String(1 - fase(t, p(11) - 0.2, 0.2)) : '0';
    et.style.transform = `translate(${clamp(pa.x, 330, 750)}px, ${clamp(pa.y, 560, 1250)}px) scale(${0.4 + 0.6 * k})`;
  } else et.style.opacity = '0';
  // enigma di oggi
  const en = $('#enigma');
  if (t >= p(11) && t < p(12) && !R.copertina) {
    mostrar(en, t, p(11) + 0.05, p(12), 40);
    en.querySelector('.q').style.transform = `rotate(${Math.sin(t * 5) * 4}deg) scale(${batida(t, E.nuovo)})`;
    en.querySelector('.go').style.transform = `scale(${batida(t, E.indovinare + 0.1)})`;
  } else en.style.opacity = '0';
  // contatti
  const ct = $('#contatti');
  if (t >= p(12) && !R.copertina) {
    mostrar(ct, t, p(12) + 0.05, R.durata - 0.3, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(12) + 0.3 + i * 0.25, evI = [E.batte, E.sempre + 0.3][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.12;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.12)})`;
    });
  } else ct.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.sempre + 0.45, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  $('#passo').style.opacity = '0';
  toque(t);
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'boom', { vol: 0.5 }); add(0.05, 'stamp', { vol: 0.6 }); add(E.battaglia, 'stamp', { vol: 0.55 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.18 }); add(tc, 'pop', { vol: 0.32, tono: 0.7 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.2) add(ini, 'stamp', { vol: 0.5 }); });
  const ev = [[E.tommaso, E.p770], [E.laura, E.due], [E.karma, E.p757], [E.noe, E.p756]];
  ev.forEach(([ti, tp], i) => {
    add(ti - 0.15, 'pop', { vol: 0.6, tono: 1.15 - i * 0.08 });
    for (let x = ti - 0.15, j = 0; x < tp + 0.2; x += 0.07, j++) add(x, 'tick', { vol: 0.14, tono: 0.9 + (j % 10) * 0.05 });
    add(tp + 0.2, 'coin', { vol: 0.5, tono: 1.1 - i * 0.05 });
  });
  add(E.soli - 0.1, 'pop', { vol: 0.55, tono: 0.7 });
  add(E.quattordici - 0.1, 'boom', { vol: 0.55 }); add(E.quarto, 'ding', { vol: 0.5, tono: 0.9 });
  for (let x = E.secondo - 0.2, j = 0; x < E.podio; x += 0.25, j++) add(x, 'tick', { vol: 0.35, tono: j % 2 ? 1.4 : 1.2 });
  add(E.podio - 0.05, 'boom', { vol: 0.45 });
  add(p(8) + 0.05, 'riser', { dur: 0.8, vol: 0.3 });
  [0, 1, 2].forEach(i => add(E.tre - 0.1 + i * 0.22, 'pop', { vol: 0.55, tono: 0.9 + i * 0.15 }));
  [0, 1, 2].forEach(i => add(E.extra - 0.25 + i * 0.15, 'coin', { vol: 0.5, tono: 1 + i * 0.1 }));
  add(E.campione - 0.05, 'ding', { vol: 0.6, tono: 1.1 }); add(E.campione, 'scintilla', { vol: 0.5 });
  add(p(11) + 0.05, 'select', { vol: 0.55 }); add(E.indovinare, 'tap', { vol: 0.7 }); add(E.indovinare + 0.1, 'ding', { vol: 0.45, tono: 1.3 });
  add(p(12) + 0.3, 'pop', { vol: 0.5, tono: 1.05 }); add(p(12) + 0.55, 'pop', { vol: 0.5, tono: 1.2 });
  [E.batte, E.sempre + 0.3].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.12, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.sempre + 0.45, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

function scegliCasa() {
  for (const nome of R.demo_citta) {
    const l = D.luoghi.find(x => x.nome === nome);
    if (!l || l.casas.length < 4) continue;
    const cs = l.casas.map(i => D.casas[i]).filter(c => c.livello <= 2 && !c.carica).sort((a, b) => a.livello - b.livello || a.lote - b.lote);
    if (cs.length) return cs[Math.min(2, cs.length - 1)];
  }
  throw new Error('nessuna città demo');
}
async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  decori = new Decori(D, mappa, citta, null);
  C = scegliCasa(); CP = citta.posCasa(C); citta.evidenzia?.(C);
  TAGLI = [p(2), p(8), p(10), p(11), p(12)];
  IMP = [E.p770 + 0.2, E.quattordici - 0.1, E.campione];
  $('#classifica .rows').innerHTML = R.classifica.map(([conta, pts, nome], i) => `<div class="r"><span class="m">${['🥇', '🥈', '🥉', '4°'][i]}</span><span class="n">@${esc(conta)}<small>${esc(nome)}</small></span>${i === 1 ? '<span class="d">−2</span>' : ''}<span class="p">0</span></div>`).join('');
  $('#classifica .r:last-child .m').style.fontSize = '56px';
  $('#podio').innerHTML = [['🥈', '2°', 380, '#D9DEE6', '+30'], ['🥇', '1°', 520, '#FFD45E', '+50'], ['🥉', '3°', 280, '#E9B38A', '+15']]
    .map(([m, n, h, cor, pt]) => `<div><div class="m">${m}</div><span class="pt">${pt}</span><div class="col" style="height:${h}px;background:${cor}">${n}</div></div>`).join('');
  stampi = [
    ['⚔️ LA BATTAGLIA<br><span class="g">DEI GIOCHI</span>', 300, 130, 0.02, p(2), -3],
    ['📅 SOLO <span class="g">2 GIORNI</span>', 800, 100, 0.25, p(2), 3],
    ['⏱️ BASTA <span class="g">1 SECONDO</span>', 1150, 84, E.secondo - 0.1, p(8), -3],
    ['📅 DOMENICA <span class="g">21:00</span>', 170, 100, E.domenica - 0.05, p(10), 3],
    ['✨ LA CASA <span class="g">BRILLA</span>', 230, 120, E.campione + 0.3, p(11), -3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  toques = [[E.indovinare, () => centro($('#enigma .go'))], [E.batte, () => centro($('#contatti .r em'))], [E.sempre + 0.3, () => centro($$('#contatti .r em')[1])]];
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#podio', '#enigma']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · casa demo ${C.conta} liv ${C.livello}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
