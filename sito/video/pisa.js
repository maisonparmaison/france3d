// Reel 59 "pisa" (A, per chi non gioca): «3 secondi e mezzo» (il più veloce di ieri) → indizio Galileo → 3-2-1 → Pisa sulla mappa →
// ieri l'87% → oggi più difficile (enigma nascosto: è Alba, MAI mostrarlo) → spoiler 🔑 «presto potrai entrare nella tua casa» → manda al più veloce.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);

let D, mappa, R, E, chaves, stampi = [], PS, TAGLI = [], IMP = [], toques = [];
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
  const P = (dist, az, giu = 0.1) => ({ x: PS.x, z: PS.z, dist: dP * dist, az, giu });
  const lista = [
    [0, paese(1.12, -0.08)], [p(2) - 0.01, paese(1.0, 0.06)],
    [p(2), paese(1.05, 0.08)], [E.galileo, P(0.4, 0.0, 0.12)], [p(4) - 0.01, P(0.3, -0.05, 0.12)],
    [p(4), P(0.28, -0.05, 0.12)], [p(5) - 0.01, P(0.2, 0.05, 0.12)],
    [p(5), P(0.08, -0.25, 0.05)], [p(6) - 0.01, P(0.055, 0.15, 0.05)],
    [p(6), P(0.3, 0.1, 0.1)], [p(7) - 0.01, P(0.4, 0.0, 0.1)],
    [p(7), paese(1.05, 0.05)], [p(8) - 0.01, paese(0.98, -0.05)],
    [p(8), paese(1.0, -0.05)], [p(10) - 0.01, paese(0.92, 0.12)],
    [p(10), paese(1.08, -0.08)], [R.durata, paese(0.98, 0.06)],
  ];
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
const CORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.06) % 0.8, dx: ((i * 137) % 760) - 380, sobe: 520 + ((i * 71) % 420), giro: ((i * 53) % 60) - 30, em: ['🎉', '⭐', '✨', '🎊'][i % 4] }));
const num = (v, d = 1) => v.toFixed(d).replace('.', ',');

function quadro(t) {
  camera(t);
  const fl = Math.max(0, ...TAGLI.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMP.map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = IMP.some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // cronometro 0 → 3,5
  const cr = $('#crono');
  if (mostrar(cr, t, R.copertina ? -1 : 0.02, p(2), 30)) {
    const k = R.copertina ? 1 : suave(fase(t, 0.1, E.mezzo + 0.15 - 0.1));
    cr.querySelector('b').textContent = `${num(R.record * k)}″`;
    cr.querySelector('.q').style.transform = `scale(${batida(t, E.mezzo + 0.2)})`;
    cr.querySelector('i').style.transform = `rotate(${Math.sin(t * 9) * (t < E.mezzo + 0.2 ? 10 : 2)}deg)`;
    const ab = cr.querySelector('.ab');
    ab.style.opacity = t >= E.giocatore - 0.1 || R.copertina ? '1' : '0';
    ab.style.transform = `scale(${batida(t, E.giocatore)})`;
  }
  // indizio
  const ind = $('#indizio');
  if (t >= p(2) && t < p(4)) { mostrar(ind, t, p(2) + 0.1, p(4), 30); ind.querySelector('b').style.transform = `scale(${batida(t, E.galileo)}) rotate(${Math.sin(t * 3) * 6}deg)`; } else ind.style.opacity = '0';
  // 3-2-1
  const ct = $('#conto');
  if (t >= p(4) && t < p(5)) {
    const d = (p(5) - p(4)) / 3, k = Math.min(2, Math.floor((t - p(4)) / d));
    ct.querySelector('span').textContent = String(3 - k);
    pulo(ct, t, p(4) + k * d, '');
  } else ct.style.opacity = '0';
  // Pisa
  const pa = projetar(PS.x, mappa.altura(PS.x, PS.z) + 0.05, PS.z), pn = $('#pin'), et = $('#etichetta');
  if (t >= p(5) && t < p(6) && pa.ok) {
    pn.style.left = `${pa.x}px`; pn.style.top = `${pa.y}px`; pulo(pn, t, E.pisa - 0.15, `translateY(${Math.sin(t * 6) * 8}px)`);
    const k = ressalto(fase(t, E.pisa, 0.35));
    et.style.opacity = String(1 - fase(t, p(6) - 0.2, 0.2));
    et.style.transform = `translate(${clamp(pa.x, 330, 750)}px, ${clamp(pa.y - 150, 420, 1100)}px) scale(${0.4 + 0.6 * k})`;
  } else { pn.style.opacity = '0'; et.style.opacity = '0'; }
  $$('#coriandoli i').forEach((el, i) => {
    const c = CORI[i], dt = t - E.pisa - c.atraso, vis = dt > 0 && dt < 1.5 && t < p(6) + 0.3;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${500 + c.dx * suave(fase(dt, 0, 0.6))}px, ${1150 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  // ieri 87%
  const st = $('#stat');
  if (t >= p(6) && t < p(7)) {
    mostrar(st, t, p(6) + 0.05, p(7), 30);
    const k = suave(fase(t, p(6) + 0.3, E.ottanta + 0.2 - p(6) - 0.3)), v = Math.round(R.ieri.pct * k);
    st.querySelector('.n').textContent = `${v}%`;
    st.querySelector('.n').style.transform = `scale(${batida(t, E.ottanta + 0.2)})`;
    st.querySelector('.barra i').style.width = `${v}%`;
  } else st.style.opacity = '0';
  // oggi
  const og = $('#oggi');
  if (t >= p(7) && t < p(8)) {
    mostrar(og, t, p(7) + 0.05, p(8), 30);
    og.querySelector('.q').style.transform = `rotate(${Math.sin(t * 5) * 4}deg) scale(${batida(t, E.difficile)})`;
    const sm = og.querySelector('small');
    if (t >= E.difficile - 0.1) pulo(sm, t, E.difficile - 0.1); else sm.style.opacity = '0';
  } else og.style.opacity = '0';
  // spoiler: casa che si apre
  const bu = $('#buio'), cs = $('#casa'), ch = $('#chiave'), lu = $('#luce');
  const sp = t >= p(8) && t < p(10);
  bu.style.opacity = sp ? String(0.85 * fase(t, p(8), 0.3) * (1 - fase(t, p(10) - 0.25, 0.25))) : '0';
  if (sp) {
    mostrar(cs, t, p(8) + 0.1, p(10), 40);
    const ka = suave(fase(t, E.entrare - 0.05, 0.55));
    cs.querySelector('.porta').style.transform = `rotateY(${-108 * ka}deg)`;
    const kc = suave(fase(t, p(9) - 0.05, E.entrare - p(9))), x0 = 900, y0 = 300, x1 = 585, y1 = 1015;
    ch.style.opacity = t >= p(9) - 0.05 && t < E.entrare + 0.25 ? String(1 - fase(t, E.entrare + 0.05, 0.2)) : '0';
    ch.style.transform = `translate(${x0 + (x1 - x0) * kc - 65}px, ${y0 + (y1 - y0) * kc - 2 * 160 * kc * (1 - kc) - 65}px) rotate(${-40 + 130 * kc}deg)`;
    const kl = fase(t, E.entrare, 0.4);
    lu.style.opacity = t >= E.entrare ? String(Math.min(1, kl) * (0.85 + 0.15 * Math.sin(t * 6))) : '0';
    lu.style.transform = `translate(542px, 1010px) scale(${0.5 + 0.7 * kl})`;
  } else { cs.style.opacity = '0'; ch.style.opacity = '0'; lu.style.opacity = '0'; }
  // contatti
  const cn = $('#contatti');
  if (t >= p(10)) {
    mostrar(cn, t, p(10) + 0.05, R.durata - 0.3, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(10) + 0.25 + i * 0.22, evI = [E.crede, E.veloce][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.1;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.1)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.veloce + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t);
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.6, tono: 0.8 }); add(0.05, 'vento', { dur: 1.2, vol: 0.14 });
  for (let t = 0.1, j = 0; t < E.mezzo + 0.15; t += 0.1, j++) add(t, 'tick', { vol: 0.22, tono: 0.9 + (j % 8) * 0.05 });
  add(E.mezzo + 0.2, 'ding', { vol: 0.7, tono: 1.2 }); add(E.mezzo + 0.22, 'scintilla', { vol: 0.4 });
  add(E.giocatore, 'coin', { vol: 0.5 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.18 }); add(tc, 'pop', { vol: 0.32, tono: 0.7 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.2) add(ini, 'stamp', { vol: 0.5 }); });
  add(p(2) + 0.1, 'pop', { vol: 0.6 }); add(p(2) + 0.15, 'select', { vol: 0.35 }); add(E.galileo, 'scintilla', { vol: 0.35 }); add(E.galileo + 0.1, 'riser', { dur: 0.9, vol: 0.28 });
  const d = (p(5) - p(4)) / 3; for (let k = 0; k < 3; k++) add(p(4) + k * d, 'tick', { vol: 0.6, tono: 0.8 + k * 0.15 });
  add(E.pisa - 0.15, 'pop', { vol: 0.7, tono: 1.1 }); add(E.pisa, 'ding', { vol: 0.75, tono: 1.25 }); add(E.pisa + 0.05, 'scintilla', { vol: 0.55 });
  CORI.forEach((c, i) => { if (i % 4 === 0) add(E.pisa + c.atraso, 'pop', { vol: 0.25, tono: 1.3 + i * 0.02 }); });
  for (let t = p(6) + 0.3, j = 0; t < E.ottanta + 0.2; t += 0.07, j++) add(t, 'tick', { vol: 0.15, tono: 0.9 + (j % 10) * 0.05 });
  add(E.ottanta + 0.2, 'coin', { vol: 0.65 });
  add(E.difficile - 0.1, 'pop', { vol: 0.55, tono: 0.9 }); add(E.difficile, 'boom', { vol: 0.25 });
  add(p(8) + 0.1, 'whoosh', { vol: 0.4, dur: 0.5 }); add(E.segreto, 'scintilla', { vol: 0.35, tono: 0.8 });
  add(p(9) - 0.05, 'whoosh', { vol: 0.5, dur: 0.5 }); add(E.entrare - 0.05, 'tap', { vol: 0.7 }); add(E.entrare, 'select', { vol: 0.5, tono: 0.8 });
  add(E.entrare + 0.15, 'riser', { dur: 0.7, vol: 0.3 }); add(E.casa9, 'ding', { vol: 0.65, tono: 1.3 }); add(E.casa9 + 0.05, 'scintilla', { vol: 0.5 });
  add(p(10) + 0.25, 'pop', { vol: 0.5, tono: 1.05 }); add(p(10) + 0.47, 'pop', { vol: 0.5, tono: 1.2 });
  [E.crede, E.veloce].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.1, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.veloce + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  const c = D.comuni.find(x => x.nome === R.comune);
  if (!c) throw new Error(`${R.comune} non trovato`);
  PS = { x: c.x, z: c.z };
  $('#stat small').textContent = `${R.ieri.ok} su ${R.ieri.tot} giocatori`;
  $('#oggi small').textContent = `Per ora solo il ${R.oggi_pct}% ✅`;
  TAGLI = [p(2), p(4), p(5), p(6), p(7), p(8), p(10)];
  IMP = [E.mezzo + 0.2, E.pisa, E.ottanta + 0.2, E.casa9];
  $('#coriandoli').innerHTML = CORI.map(c => `<i>${c.em}</i>`).join('');
  stampi = [
    ['LA CITTÀ<br><span class="g">DI IERI</span>', 120, 100, E.ieri1 - 0.1, p(2), -3],
    ['🤔 CE <span class="g">L’HAI?</span>', 230, 140, p(4) + 0.02, p(5), 3],
    ['🤫 UN <span class="g">SEGRETO</span>', 230, 120, p(8) + 0.05, p(9), -3],
    ['🔑 <span class="g">PRESTO</span>', 230, 150, E.presto, p(10), 3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  toques = [[E.crede, () => centro($('#contatti .r em'))], [E.veloce, () => centro($$('#contatti .r em')[1])]];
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#coriandoli', '#indizio', '#conto', '#stat', '#oggi', '#casa', '#chiave', '#luce', '#buio']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · ${c.nome} x ${c.x} z ${c.z} · dP ${mappa.distPais().toFixed(1)}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregare', e));
