// Reel 57 "portofino" (A, per chi non gioca): quiz con 3 indizi (yacht dei vip, piazzetta colorata, Liguria vicino a Santa Margherita),
// conto alla rovescia, la mappa vola su Portofino; poi «ogni giorno un comune da indovinare» (aba Giochi, +5) e manda a chi conosce l'Italia.
// Portofino NON è nella lista degli enigmi del sito.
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

let D, mappa, R, E, chaves, stampi = [], PF, TAGLI = [], IMP = [], toques = [];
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
  const F = (dist, az, giu = 0.1) => ({ x: PF.x, z: PF.z, dist: dP * dist, az, giu });
  const lista = [
    [0, paese(1.12, -0.08)], [p(2) - 0.01, paese(1.02, 0.05)],
    [p(2), paese(1.1, 0.1)], [E.liguria - 0.3, paese(1.0, 0.02)], [E.liguria + 0.6, F(0.22, -0.1, 0.12)], [p(8) - 0.01, F(0.18, 0.0, 0.12)],
    [p(8), F(0.16, 0.05, 0.12)], [p(9) - 0.01, F(0.14, 0.1, 0.12)],
    [p(9), F(0.07, -0.25, 0.05)], [p(10) - 0.01, F(0.05, 0.15, 0.05)],
    [p(10), paese(1.1, 0.1)], [p(13) - 0.01, paese(1.0, -0.05)],
    [p(13), paese(1.08, -0.08)], [R.durata, paese(0.98, 0.06)],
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
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 640) - 320, atraso: (i * 0.05) % 0.5, sobe: 300 + ((i * 89) % 320), em: i % 3 ? '⭐' : '💰' }));

function quadro(t) {
  camera(t);
  const fl = Math.max(0, ...TAGLI.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMP.map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = IMP.some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // mistério + abitanti
  const ms = $('#mistero');
  if (mostrar(ms, t, R.copertina ? -1 : 0.02, p(2), 30)) {
    ms.querySelector('.q').style.transform = `rotate(${Math.sin(t * 4) * 6}deg) scale(${batida(t, E.paese) * batida(t, E.mondo)})`;
    const ab = ms.querySelector('.ab');
    ab.style.transform = `scale(${batida(t, E.quattrocento + 0.15)})`;
    ab.style.opacity = t >= E.quattrocento - 0.1 || R.copertina ? '1' : '0';
  }
  // indizi
  const ind = $('#indizi');
  if (t >= p(2) && t < p(8)) {
    ind.style.opacity = String(1 - fase(t, p(8) - 0.2, 0.2));
    [p(2) + 0.15, E.secondo - 0.05, E.terzo - 0.05].forEach((ti, i) => {
      const c = ind.children[i]; if (t >= ti) pulo(c, t, ti, `rotate(${[-1.5, 1.5, -1][i]}deg)`); else c.style.opacity = '0';
      c.querySelector('b').style.transform = `scale(${batida(t, [E.yacht, E.piazzetta, E.liguria][i])})`;
    });
  } else ind.style.opacity = '0';
  // conta alla rovescia
  const ct = $('#conto');
  if (t >= p(8) && t < p(9)) {
    const d = (p(9) - p(8)) / 3, k = Math.min(2, Math.floor((t - p(8)) / d));
    ct.querySelector('span').textContent = String(3 - k);
    pulo(ct, t, p(8) + k * d, '');
  } else ct.style.opacity = '0';
  // Portofino: pin + etichetta + coriandoli
  const pa = projetar(PF.x, mappa.altura(PF.x, PF.z) + 0.05, PF.z), pn = $('#pin'), et = $('#etichetta');
  if (t >= p(9) && t < p(10) && pa.ok) {
    pn.style.left = `${pa.x}px`; pn.style.top = `${pa.y}px`; pulo(pn, t, E.portofino - 0.15, `translateY(${Math.sin(t * 6) * 8}px)`);
    const k = ressalto(fase(t, E.portofino, 0.35));
    et.style.opacity = String(1 - fase(t, p(10) - 0.2, 0.2));
    et.style.transform = `translate(${clamp(pa.x, 330, 750)}px, ${clamp(pa.y - 150, 420, 1100)}px) scale(${0.4 + 0.6 * k})`;
  } else { pn.style.opacity = '0'; et.style.opacity = '0'; }
  $$('#coriandoli i').forEach((el, i) => {
    const c = CORI[i], dt = t - E.portofino - c.atraso, vis = dt > 0 && dt < 1.5 && t < p(10);
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${500 + c.dx * suave(fase(dt, 0, 0.6))}px, ${1150 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  // giochi
  const br = $('#barra'), gc = $('#gcard'), pi = $('#piu');
  const sg = t >= p(10) && t < p(13);
  if (sg) mostrar(br, t, p(10) + 0.05, p(13), 30); else br.style.opacity = '0';
  br.querySelector('.gi').style.transform = `scale(${batida(t, E.giorno10) * (t >= E.giorno10 ? 1.06 : 1)})`;
  br.querySelector('.gi').style.boxShadow = t >= E.giorno10 ? 'inset 0 0 0 6px #152033' : '';
  if (sg) mostrar(gc, t, E.comune - 0.2, p(13), 30); else gc.style.opacity = '0';
  gc.querySelector('.ic').style.transform = `rotate(${Math.sin(t * 3) * 5}deg)`;
  if (sg && t >= E.cresce - 0.15) { pulo(pi, t, E.cresce - 0.15, `scale(${batida(t, E.cresce + 0.1)})`); pi.style.opacity = String(1 - fase(t, p(13) - 0.2, 0.2)); } else pi.style.opacity = '0';
  $$('#monete i').forEach((el, i) => {
    const m = MONETE[i], dt = t - E.cresce - m.atraso, vis = dt > 0 && dt < 1.2 && sg;
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${500 + m.dx * suave(fase(dt, 0, 0.8))}px, ${920 - m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // contatti
  const cn = $('#contatti');
  if (t >= p(13)) {
    mostrar(cn, t, p(13) + 0.05, R.durata - 0.3, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(13) + 0.3 + i * 0.25, evI = [E.conoscere, E.italia][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.12;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.12)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.italia + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t);
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.6, tono: 0.8 }); add(0.05, 'vento', { dur: 1.5, vol: 0.16 });
  add(E.paese, 'ding', { vol: 0.4, tono: 0.9 });
  for (let t = E.quattrocento - 0.5, j = 0; t < E.quattrocento + 0.1; t += 0.06, j++) add(t, 'tick', { vol: 0.16, tono: 0.9 + (j % 10) * 0.05 });
  add(E.quattrocento + 0.15, 'coin', { vol: 0.55 }); add(E.mondo, 'scintilla', { vol: 0.4 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.18 }); add(tc, 'pop', { vol: 0.32, tono: 0.7 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.2) add(ini, 'stamp', { vol: 0.5 }); });
  [p(2) + 0.15, E.secondo - 0.05, E.terzo - 0.05].forEach((ti, i) => { add(ti, 'pop', { vol: 0.6, tono: 0.95 + i * 0.12 }); add(ti + 0.05, 'select', { vol: 0.35, tono: 1 + i * 0.1 }); });
  add(E.yacht, 'whoosh', { vol: 0.3, dur: 0.4 }); add(E.liguria + 0.1, 'riser', { dur: 1.2, vol: 0.3 });
  const d = (p(9) - p(8)) / 3; for (let k = 0; k < 3; k++) add(p(8) + k * d, 'tick', { vol: 0.6, tono: 0.8 + k * 0.15 });
  add(E.portofino - 0.15, 'pop', { vol: 0.7, tono: 1.1 }); add(E.portofino, 'ding', { vol: 0.75, tono: 1.25 }); add(E.portofino + 0.05, 'scintilla', { vol: 0.55 });
  CORI.forEach((c, i) => { if (i % 4 === 0) add(E.portofino + c.atraso, 'pop', { vol: 0.25, tono: 1.3 + i * 0.02 }); });
  add(E.giorno10 - 0.1, 'tap', { vol: 0.75 }); add(E.comune - 0.2, 'select', { vol: 0.55 });
  add(E.cresce - 0.15, 'pop', { vol: 0.6 }); add(E.cresce + 0.1, 'coin', { vol: 0.7 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.cresce + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  add(p(13) + 0.3, 'pop', { vol: 0.5, tono: 1.05 }); add(p(13) + 0.55, 'pop', { vol: 0.5, tono: 1.2 });
  [E.conoscere, E.italia].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.12, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.italia + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  const c = D.comuni.find(x => x.nome === R.comune);
  if (!c) throw new Error(`${R.comune} non trovato`);
  PF = { x: c.x, z: c.z };
  TAGLI = [p(2), p(8), p(9), p(10), p(13)];
  IMP = [E.quattrocento + 0.15, E.portofino, E.cresce + 0.1];
  $('#coriandoli').innerHTML = CORI.map(c => `<i>${c.em}</i>`).join('');
  $('#monete').innerHTML = MONETE.map(m => `<i>${m.em}</i>`).join('');
  stampi = [
    ['🌍 FAMOSO IN TUTTO<br><span class="g">IL MONDO</span>', 220, 100, E.conoscono - 0.1, p(2), -3],
    ['🤔 CE <span class="g">L’HAI?</span>', 230, 140, p(8) + 0.02, p(9), 3],
    ['🎮 OGNI <span class="g">GIORNO</span>', 1000, 110, p(10) + 0.05, E.comune - 0.2, -3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  toques = [[E.giorno10 - 0.1, () => centro($('#barra .gi'))], [E.conoscere, () => centro($('#contatti .r em'))], [E.italia, () => centro($$('#contatti .r em')[1])]];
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#coriandoli', '#monete', '#indizi', '#conto', '#barra', '#gcard', '#piu']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · ${c.nome} x ${c.x} z ${c.z} · dP ${mappa.distPais().toFixed(1)}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregare', e));
