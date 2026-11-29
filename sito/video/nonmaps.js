// Reel 62 "nonmaps" (A, per chi non gioca): sembra una mappa → è un gioco (tuffo su Avellino, personaggio) → @ veri sulle case →
// negozio all'angolo (Pasticceria Fiorenza, Cassano d'Adda) → casa del sindaco (fascia) → casa del Presidente (cupola d'oro, giro) →
// commenta la tua città (Bari) → la casa nasce → ci passeggi davanti → manda a chi abita nella tua città → case una accanto all'altra.
// NIENTE KAIROS VAPE.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, RUA, posLote } from '../js/citta.js';
import { Decori } from '../js/decori.js';
import { costruisci } from '../js/personaggio.js';
import { ALTURA_NIVEL } from '../js/modelli.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);
const H = LOTE * 0.3;
const PG = { c: 'donna', pelle: 1, capelli: 'coda', colCap: 4, maglia: 1, pant: 0, gonna: false };

let D, mappa, citta, decori, R, E, L, LA, LN, LB, NEG, SIN, PRES, CASA, VIC, N0, stampi = [], TAGLI = [], IMP = [], toques = [], omino, scene = [];
const p = i => E[`p${i}`] - 0.1;
const TESTO = 'Bari 🏠';

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }
function frente(o) { const rot = posLote(o.lote).rot, lado = rot === 0 ? 1 : -1; return { x: o.x, z: o.z + lado * (LOTE * 0.5 + RUA / 2), lado }; }
const altCasa = c => decori.attive.get(c.conta)?.pilha ?? ALTURA_NIVEL[c.livello];

// ---------- câmera aérea (parece um mapa) ----------
function cameraAerea(t, K) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  const [ta, A] = K[i], [tb, B] = K[i + 1], s = suave(clamp((t - ta) / (tb - ta))), l = (x, y) => x + (y - x) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist))), az = l(A.az, B.az), giu = l(A.giu, B.giu);
  const c = mappa.camera;
  c.fov = 35; c.near = N0.near; c.far = N0.far; mappa.scene.fog.near = N0.fn; mappa.scene.fog.far = N0.ff;
  mappa.az = az; mappa.dist = dist;
  mappa.alvo.x = l(A.x, B.x) - Math.sin(az) * giu * dist; mappa.alvo.z = l(A.z, B.z) - Math.cos(az) * giu * dist;
  mappa.mar.visible = true;
  mappa.atualizarCamera();
  ultimoAgg = null;
}
const sopra = (Lc, dist, az, giu = 0.05) => ({ x: Lc.x, z: Lc.z, dist, az, giu });

// ---------- cenas na rua ----------
let ultimoAgg = null;
function aggiorna(x, z) {
  if (ultimoAgg && Math.hypot(ultimoAgg.x - x, ultimoAgg.z - z) < 0.25) return;
  ultimoAgg = { x, z };
  mappa.alvo.set(x, L.hc, z); mappa.dist = 0.45;
  citta.atualizar(true); decori.visibili();
}
function scena(t) { return scene.find(s => t >= s.t0 && t < s.t1) ?? scene[scene.length - 1]; }
function cameraRua(t, sc) {
  L = sc.L;
  const k = clamp((t - sc.t0) / (sc.t1 - sc.t0)), x = sc.A.x + (sc.B.x - sc.A.x) * k, z = sc.A.z + (sc.B.z - sc.A.z) * k;
  aggiorna(sc.orbita ? sc.orbita.x : x, sc.orbita ? sc.orbita.z : z);
  const c = mappa.camera;
  c.fov = 58; c.near = 0.0015; c.far = 9; mappa.mar.visible = false;
  mappa.scene.fog.near = 0.35; mappa.scene.fog.far = 2.6;
  const o = omino, a = o.userData, anda = sc.anda !== false;
  o.visible = true;
  const dist = Math.hypot(sc.B.x - sc.A.x, sc.B.z - sc.A.z) * k, fa = anda ? dist / (H * 0.55) : 0, sw = anda ? Math.sin(fa * Math.PI) * 0.7 : 0;
  const pop = sc.pop ? ressalto(fase(t, sc.pop, 0.35)) : 1;
  o.position.set(x, L.hc + 0.0009 + (anda ? Math.abs(Math.sin(fa * Math.PI)) * H * 0.04 : 0), z);
  o.scale.setScalar(Math.max(0.001, pop));
  a.pe.rotation.x = sw; a.pd.rotation.x = -sw; a.be.rotation.x = -sw * 0.8; a.bd.rotation.x = sw * 0.8;
  if (sc.orbita) {   // giro em volta da casa do Presidente
    const ob = sc.orbita, h = altCasa(ob), ang = sc.ang0 + (t - sc.t0) * (sc.vel ?? 0.32), R0 = LOTE * (sc.r0 ?? 1.2) + LOTE * h * 0.6;
    o.rotation.y = Math.atan2(ob.x - x, ob.z - z);
    c.position.set(ob.x + Math.sin(ang) * R0, L.hc + LOTE * (0.45 + h * 0.85), ob.z + Math.cos(ang) * R0);
    c.lookAt(ob.x, L.hc + LOTE * (0.1 + h * 0.72), ob.z);
  } else {
    const dx = sc.B.x - sc.A.x, dz = sc.B.z - sc.A.z;
    o.rotation.y = anda ? Math.atan2(dx, dz) : (sc.giro ?? Math.atan2(dx, dz));
    const yaw = sc.yaw, d = LOTE * 1.8, alt = LOTE * (0.7 + 0.32 * 1.8);
    c.position.set(x + Math.sin(yaw) * d, L.hc + alt, z + Math.cos(yaw) * d);
    c.lookAt(x - Math.sin(yaw) * LOTE * 0.45, L.hc + H * 0.6, z - Math.cos(yaw) * LOTE * 0.45);
  }
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return { x, z };
}

// @ das casas perto + rótulos especiais
function tags(t, pos, sc) {
  const out = [], usados = [];
  const add = (x, y, z, html, cls = '', prende = false, livre = false, extra = '') => {
    const q = projetar(x, y, z);
    if (prende && q.ok) { q.x = clamp(q.x, 280, 800); q.y = clamp(q.y, 330, 1150); }
    if (!q.ok || q.x < 60 || q.x > 1020 || q.y < 200 || q.y > 1250) return;
    if (!livre && usados.some(([ux, uy]) => Math.abs(ux - q.x) < 260 && Math.abs(uy - q.y) < 70)) return;
    usados.push([q.x, q.y]); out.push(`<div class="tg ${cls}" style="left:${q.x.toFixed(0)}px;top:${q.y.toFixed(0)}px;${extra}">${html}</div>`);
  };
  const sopraCasa = (c, d = 0.2) => L.hc + LOTE * (altCasa(c) + d);
  if (sc.speciale === 'neg' && t >= E.negozio - 0.1) add(NEG.x, L.hc + LOTE * 0.95, NEG.z, `🏪 ${esc(NEG.nome)}`, 'neg', true);
  if (sc.speciale === 'sin' && t >= E.sindaco - 0.1) add(SIN.x, sopraCasa(SIN), SIN.z, `@${esc(SIN.conta)}<small>🏛️ SINDACO DI ${esc(LN.nome.toUpperCase())}</small>`, 'sin', true);
  if (sc.speciale === 'pres' && t >= E.presidente - 0.1) {
    const k = ressalto(fase(t, E.presidente - 0.1, 0.35));
    add(PRES.x, sopraCasa(PRES, 0.35), PRES.z, `👑 @${esc(PRES.conta)}<small>PRESIDENTE DEL CONSIGLIO</small>`, 'pres', true, false, `transform:translate(-50%,-100%) scale(${0.6 + 0.4 * k})`);
  }
  if (sc.speciale === 'casa' && t >= E.nasce - 0.05) {
    const k = ressalto(fase(t, E.nasce - 0.05, 0.35));
    add(CASA.x, sopraCasa(CASA, 0.25), CASA.z, '🏠 LA TUA CASA', 'tua', true, false, `transform:translate(-50%,-100%) scale(${0.4 + 0.6 * k})`);
  }
  if (sc.speciale === 'vicini' && t >= E.costruite - 0.05) {
    const k1 = ressalto(fase(t, E.costruite - 0.05, 0.35)), k2 = ressalto(fase(t, E.accanto - 0.1, 0.35));
    add(CASA.x, sopraCasa(CASA, 0.25), CASA.z, '🏠 TU', 'tua', false, true, `transform:translate(-50%,-100%) scale(${0.4 + 0.6 * k1})`);
    if (t >= E.accanto - 0.1) add(VIC.x, sopraCasa(VIC, 0.25), VIC.z, '🏡 IL TUO AMICO', 'neg', false, true, `transform:translate(-50%,-100%) scale(${0.4 + 0.6 * k2})`);
  }
  if (sc.tags && t >= sc.tags) {
    const lista = L.casas.map(i => D.casas[i]).filter(c => Math.abs(c.x - pos.x) < LOTE * 8 && Math.abs(c.z - pos.z) < LOTE * 8 && c !== PRES)
      .map(c => [Math.hypot(c.x - pos.x, c.z - pos.z), c]).sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [, c] of lista.slice(0, 40)) {
      if (out.length >= 6) break;
      const ti = sc.tags + n * 0.16; if (t < ti) break;
      const k = ressalto(fase(t, ti, 0.3));
      const antes = out.length;
      add(c.x, L.hc + LOTE * (altCasa(c) + 0.1), c.z, `@${esc(c.conta)}`, '', false, false, `transform:translate(-50%,-100%) scale(${0.5 + 0.5 * k})`);
      if (out.length > antes) n++;
    }
  }
  const html = out.join(''), el = $('#tags'); if (el.innerHTML !== html) el.innerHTML = html;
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
function coriandoli(t, t0) {
  $$('#coriandoli i').forEach((el, i) => {
    const c = CORI[i], dt = t - t0 - c.atraso, vis = dt > 0 && dt < 1.5 && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${500 + c.dx * suave(fase(dt, 0, 0.6))}px, ${1150 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
}

let disegnate = false;
function quadro(t) {
  const naRua = t >= E.p1 - 0.05 && !(t >= p(6) && t < p(7));
  omino.visible = false;
  let pos = null, sc = null;
  if (t < E.p1 - 0.05) {
    const b = D.geo.bbox, paese = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - (b.z1 - b.z0) * 0.07, dist: mappa.distPais() * 1.05, az: 0, giu: 0.14 };
    cameraAerea(t, [[0, paese], [E.maps, sopra(LA, 70, 0.05, 0.04)], [E.p1 - 0.06, sopra(LA, 1.0, 0.5)]]);
  }
  else if (!naRua) cameraAerea(t, [[p(6), sopra(LB, 34, -0.15)], [p(7), sopra(LB, 5, 0.25)]]);
  else { sc = scena(t); pos = cameraRua(t, sc); }
  if (!disegnate) {
    disegnate = true;
    decori.disegna(SIN, decori.unisci(SIN.conta, { squadra: null, extra: new Set() }));
    decori.disegna(PRES, decori.unisci(PRES.conta, { squadra: null, extra: new Set() }));
    decori.disegna(CASA, { squadra: null, extra: new Set(['palloncini']) });
  }
  for (const c of [SIN, PRES]) { const a = decori.attive.get(c.conta); if (a) a.g.visible = true; }
  const ac = decori.attive.get(CASA.conta);
  if (ac) { const k = t >= E.nasce ? ressalto(fase(t, E.nasce, 0.45)) : 0; ac.g.visible = k > 0.001; ac.g.scale.setScalar(Math.max(0.001, k)); }
  for (const x of decori.attive.values()) x.anima(t * 1000);
  const fl = Math.max(0, ...TAGLI.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMP.map(ti => (t >= ti ? 0.5 * (1 - fase(t, ti, 0.3)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = IMP.some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  if (naRua) tags(t, pos, sc); else $('#tags').innerHTML = '';
  coriandoli(t, t >= E.nasce ? E.nasce : E.p1);
  // barra di ricerca "mappa" (inizio)
  const cerca = $('#cerca');
  if (t < E.p1 - 0.05 && !R.copertina) {
    mostrar(cerca, t, 0.05, E.p1 - 0.05, 20);
    const sp = cerca.querySelector('span'), n = Math.floor(clamp((t - 0.15) / 0.6) * 8);
    sp.textContent = 'Avellino'.slice(0, n) || 'Cerca…';
    cerca.classList.toggle('no', t >= E.google - 0.05);
  } else cerca.style.opacity = '0';
  // commento
  const cm = $('#commento');
  if (t >= p(6) && t < p(7) && !R.copertina) {
    mostrar(cm, t, p(6) + 0.05, p(7), 30);
    const ti = E.commentare, tf = E.citta6 - 0.05, n = Math.floor(clamp((t - ti) / (tf - ti)) * [...TESTO].length);
    const inv = t >= E.citta6 + 0.05;
    cm.querySelector('.campo').innerHTML = inv ? '<i>Aggiungi un commento…</i>' : (n ? esc([...TESTO].slice(0, n).join('')) + '<b>|</b>' : '<i>Aggiungi un commento…</i>');
    const post = cm.querySelector('.post');
    if (inv) pulo(post, t, E.citta6 + 0.05); else post.style.opacity = '0';
    const pb = cm.querySelector('em'); pb.style.transform = `scale(${batida(t, E.citta6)})`;
  } else cm.style.opacity = '0';
  // contatti
  const cn = $('#contatti');
  if (t >= p(9) && t < E.costruite + 0.05 && !R.copertina) {
    mostrar(cn, t, p(9) + 0.05, E.costruite + 0.05, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(9) + 0.25 + i * 0.22, evI = [E.abita, E.citta9][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.1;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.1)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.citta9 + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 && !R.copertina ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t);
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.55, tono: 0.8 }); add(0.05, 'vento', { dur: 1.8, vol: 0.16 });
  for (let k = 0; k < 8; k++) add(0.15 + k * 0.075, 'tasto', { vol: 0.5, tono: 1 + k * 0.04 });
  add(E.google - 0.05, 'stamp', { vol: 0.6 });
  add(E.maps, 'riser', { dur: Math.max(0.4, E.p1 - E.maps), vol: 0.35 }); add(E.p1 - 0.12, 'whoosh', { vol: 0.6, dur: 0.4 });
  add(E.p1, 'boom', { vol: 0.35 }); add(E.p1, 'pop', { vol: 0.75, tono: 1.1 }); add(E.gioco, 'scintilla', { vol: 0.55 });
  CORI.forEach((c, i) => { if (i % 4 === 0) add(E.p1 + c.atraso, 'pop', { vol: 0.22, tono: 1.3 + i * 0.02 }); });
  for (let n = 0; n < 6; n++) add(E.ogni + n * 0.16, 'pop', { vol: 0.28, tono: 1.05 + n * 0.06 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc, 'pop', { vol: 0.3, tono: 0.7 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.2) add(ini, 'stamp', { vol: 0.5 }); });
  for (const sc of scene) if (sc.anda !== false && !sc.orbita) for (let x = sc.t0 + 0.1; x < sc.t1 - 0.05; x += 0.27) add(x, 'tap', { vol: 0.18, tono: 0.75 + ((x * 7) % 1) * 0.1 });
  add(E.negozio - 0.1, 'ding', { vol: 0.55, tono: 1.15 });
  add(E.sindaco - 0.1, 'ding', { vol: 0.6, tono: 1.25 });
  add(E.cupola - 0.1, 'riser', { dur: 0.6, vol: 0.3 }); add(E.oro, 'scintilla', { vol: 0.6 }); add(E.presidente - 0.1, 'coin', { vol: 0.6 }); add(E.presidente, 'boom', { vol: 0.25 });
  { const n = [...TESTO].length, ti = E.commentare, tf = E.citta6 - 0.05; for (let k = 0; k < n; k++) add(ti + (tf - ti) * k / n, 'tasto', { vol: 0.6, tono: 1 + (k % 3) * 0.08 }); }
  add(E.citta6, 'tap', { vol: 0.75 }); add(E.citta6 + 0.05, 'pop', { vol: 0.55, tono: 1.2 });
  add(E.nasce - 0.4, 'riser', { dur: 0.4, vol: 0.35 }); add(E.nasce, 'boom', { vol: 0.35 }); add(E.nasce, 'pop', { vol: 0.75, tono: 1.1 }); add(E.nasce + 0.05, 'scintilla', { vol: 0.55 });
  CORI.forEach((c, i) => { if (i % 4 === 0) add(E.nasce + c.atraso, 'pop', { vol: 0.22, tono: 1.3 + i * 0.02 }); });
  add(p(9) + 0.25, 'pop', { vol: 0.5, tono: 1.05 }); add(p(9) + 0.47, 'pop', { vol: 0.5, tono: 1.2 });
  [E.abita, E.citta9].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.1, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.citta9 + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  add(E.costruite, 'pop', { vol: 0.6, tono: 1.1 }); add(E.accanto - 0.1, 'pop', { vol: 0.6, tono: 1.3 }); add(E.altra, 'ding', { vol: 0.5, tono: 1.35 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

function prepCitta(nome) {
  const l = D.luoghi.find(x => x.nome === nome);
  if (!l) throw new Error(`${nome} non trovata`);
  l.hc = citta.dadosCidade(l).hc;
  return l;
}
// casa demo em Bari + vizinha do lado (mesma calçada)
function scegliCoppia() {
  const cs = LB.casas.map(i => D.casas[i]).filter(c => c.livello <= 3 && !c.carica);
  cs.forEach(c => citta.posCasa(c));
  let best = null;
  for (const a of cs) for (const b of cs) {
    if (a === b || posLote(a.lote).rot !== posLote(b.lote).rot) continue;
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (Math.abs(a.z - b.z) < LOTE * 0.1 && b.x > a.x && d < LOTE * 1.3 && (!best || a.lote < best[0].lote)) best = [a, b];
  }
  if (!best) throw new Error('nessuna coppia a Bari');
  return best;
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  decori = new Decori(D, mappa, citta, null);
  N0 = { near: mappa.camera.near, far: mappa.camera.far, fn: mappa.scene.fog.near, ff: mappa.scene.fog.far };
  LA = prepCitta(R.citta); LN = prepCitta(R.citta_neg); LB = prepCitta(R.citta_nuova); L = LA;
  NEG = (LN.commerci ?? []).find(c => c.nome === R.negozio);
  SIN = D.porConta.get(R.sindaco); PRES = D.porConta.get(R.presidente);
  if (!NEG || !SIN || !PRES) throw new Error(`manca ${!NEG ? R.negozio : !SIN ? R.sindaco : R.presidente}`);
  citta.posCasa(SIN); citta.posCasa(PRES); citta.posCommercio(NEG);
  [CASA, VIC] = scegliCoppia();
  omino = costruisci(PG, H); omino.visible = false; mappa.scene.add(omino);
  const fN = frente(NEG), fS = frente(SIN), fP = frente(PRES), fC = frente(CASA);
  const passa = (Lc, f, o, d0 = -1.5, d1 = 0.15, lado = 0.45) => ({ L: Lc, A: { x: o.x + LOTE * d0, z: f.z }, B: { x: o.x + LOTE * d1, z: f.z }, yaw: -Math.PI / 2 + f.lado * lado });
  // rua de Avellino: anda pela calçada da casa do Presidente, a 4 lotes dele
  const rA = passa(LA, fP, PRES, -5.2, -3.4, 0.3);
  scene = [
    { t0: E.p1 - 0.05, t1: p(3), ...rA, pop: E.p1, tags: E.ogni },
    { t0: p(3), t1: p(4), ...passa(LN, fN, NEG), speciale: 'neg' },
    { t0: p(4), t1: p(5), L: LN, A: { x: fS.x - LOTE * 0.35, z: fS.z }, B: { x: fS.x - LOTE * 0.35, z: fS.z }, anda: false, orbita: SIN, r0: 1.0, vel: 0.4, ang0: fS.lado > 0 ? -0.5 : Math.PI - 0.5, speciale: 'sin' },
    { t0: p(5), t1: p(6), L: LA, A: { x: fP.x - LOTE * 0.3, z: fP.z }, B: { x: fP.x - LOTE * 0.3, z: fP.z }, anda: false, orbita: PRES, ang0: fP.lado > 0 ? 0.35 : Math.PI + 0.35, speciale: 'pres' },
    { t0: p(7), t1: p(8), L: LB, A: { x: fC.x - LOTE * 0.35, z: fC.z }, B: { x: fC.x - LOTE * 0.35, z: fC.z }, anda: false, orbita: CASA, r0: 1.7, vel: 0.35, ang0: fC.lado > 0 ? -0.4 : Math.PI - 0.4, speciale: 'casa' },
    { t0: p(8), t1: p(9), ...passa(LB, fC, CASA, -0.9, 0.5, 0.5), speciale: 'casa' },
    { t0: p(9), t1: R.durata + 1, L: LB, A: { x: (CASA.x + VIC.x) / 2, z: fC.z }, B: { x: (CASA.x + VIC.x) / 2, z: fC.z }, anda: false,
      orbita: { x: (CASA.x + VIC.x) / 2, z: (CASA.z + VIC.z) / 2, conta: CASA.conta, livello: Math.max(CASA.livello, VIC.livello) }, r0: 2.0, vel: 0.12,
      ang0: fC.lado > 0 ? -0.25 : Math.PI - 0.25, speciale: 'vicini' },
  ];
  TAGLI = [E.p1, p(3), p(4), p(5), p(6), p(7), p(8), p(9)];
  IMP = [E.p1, E.oro, E.nasce];
  $('#coriandoli').innerHTML = CORI.map(c => `<i>${c.em}</i>`).join('');
  stampi = [
    ['❌ NON È <span class="g">GOOGLE MAPS</span>', 230, 104, E.google - 0.05, E.p1 - 0.05, -3],
    ['🎮 È UN <span class="g">GIOCO</span>', 230, 130, E.gioco - 0.05, p(2) + 0.5, 3],
    ['👤 PERSONE <span class="g">VERE</span>', 1090, 110, E.vera - 0.05, p(3), -3],
    ['✨ CUPOLA <span class="g">D\'ORO</span>', 1100, 110, E.oro - 0.05, p(6), 3],
    ['🏠 NASCE <span class="g">DA SOLA</span>', 1100, 110, E.nasce, p(8), -3],
    ['🚶 CI <span class="g">PASSEGGI</span>', 1100, 120, E.passeggiare - 0.05, p(9), 3],
    ['🤝 UNA <span class="g">ACCANTO</span><br>ALL\'ALTRA', 1010, 100, E.accanto - 0.05, R.durata, -3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  toques = [[E.citta6 - 0.05, () => centro($('#commento em'))], [E.abita, () => centro($('#contatti .r em'))], [E.citta9, () => centro($$('#contatti .r em')[1])]];
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const d = document.createElement('div');
      d.className = 'forte';
      d.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      d.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(d);
    }
    for (const x of ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#coriandoli', '#commento', '#cerca']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · pres ${PRES.conta} liv ${PRES.livello} · neg ${NEG.nome} · sindaco ${SIN.conta} · casa ${CASA.conta}/${VIC.conta}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
