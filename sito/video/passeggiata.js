// Reel 61 "passeggiata" (A, lancio): la mappa 3D → da oggi ci cammini dentro (tuffo su Roma, il personaggio appare) → editor
// (uomo/donna, capelli, colori) → passeggia per una strada di Roma con i @ sulle case → negozio vero (Gabhub) → casa del sindaco
// (fascia + bandiera) → «Accedi» + crediti → spoiler 🔑 casa → manda a chi abita nella tua città. NIENTE KAIROS VAPE (è a Napoli).
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, RUA, QW, QH, posLote } from '../js/citta.js';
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
const PG = [
  { c: 'uomo', pelle: 1, capelli: 'ciuffo', colCap: 1, maglia: 1, pant: 0, gonna: false },
  { c: 'donna', pelle: 1, capelli: 'lunghi', colCap: 1, maglia: 1, pant: 0, gonna: false },
  { c: 'donna', pelle: 1, capelli: 'coda', colCap: 4, maglia: 1, pant: 0, gonna: false },
  { c: 'donna', pelle: 1, capelli: 'coda', colCap: 4, maglia: 4, pant: 1, gonna: true },
];

let D, mappa, citta, decori, R, E, L, NEG, SIN, stampi = [], TAGLI = [], IMP = [], toques = [], omini = [], scene = [];
const p = i => E[`p${i}`] - 0.1;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

// rua em frente a uma casa/loja (lote) e de que lado ela fica
function frente(o) { const rot = posLote(o.lote).rot, lado = rot === 0 ? 1 : -1; return { x: o.x, z: o.z + lado * (LOTE * 0.5 + RUA / 2), lado }; }

// ---------- câmera do mapa (início) ----------
function cameraMappa(t) {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (d, az) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * d, az, giu: 0.14 });
  const roma = (dist, az) => ({ x: L.x, z: L.z, dist, az, giu: 0.05 });
  const meio = p(1) + (E.dentro - p(1)) * 0.45;
  const K = [[0, paese(1.12, -0.06)], [p(1), paese(1.0, 0.04)], [meio, roma(26, 0.3)], [E.dentro - 0.06, roma(0.9, 0.55)]];
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  const [ta, A] = K[i], [tb, B] = K[i + 1], s = suave(clamp((t - ta) / (tb - ta))), l = (x, y) => x + (y - x) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist))), az = l(A.az, B.az), giu = l(A.giu, B.giu);
  mappa.camera.fov = 35;
  mappa.az = az; mappa.dist = dist;
  mappa.alvo.x = l(A.x, B.x) - Math.sin(az) * giu * dist; mappa.alvo.z = l(A.z, B.z) - Math.cos(az) * giu * dist;
  mappa.mar.visible = true;
  mappa.atualizarCamera();
}

// ---------- cenas na rua: posição do personagem e câmera ----------
let ultimoAgg = null, statoSin = '';
function aggiorna(x, z) {
  if (ultimoAgg && Math.hypot(ultimoAgg.x - x, ultimoAgg.z - z) < 0.25) return;
  ultimoAgg = { x, z };
  mappa.alvo.set(x, L.hc, z); mappa.dist = 0.45;
  citta.atualizar(true); decori.visibili();
}
function scena(t) { return scene.find(s => t >= s.t0 && t < s.t1) ?? scene[scene.length - 1]; }
function cameraRua(t, sc) {
  const k = clamp((t - sc.t0) / (sc.t1 - sc.t0)), x = sc.A.x + (sc.B.x - sc.A.x) * k, z = sc.A.z + (sc.B.z - sc.A.z) * k;
  aggiorna(x, z);
  const c = mappa.camera;
  c.fov = 58; c.near = 0.0015; c.far = 9; mappa.mar.visible = false;
  mappa.scene.fog.near = 0.35; mappa.scene.fog.far = 2.6;
  // personagem
  const qual = t >= E.colori - 0.05 ? 3 : t >= E.capelli - 0.05 ? 2 : t >= E.donna - 0.05 ? 1 : 0;
  omini.forEach((o, i) => { o.visible = i === qual; });
  const o = omini[qual], a = o.userData, anda = sc.anda !== false;
  const dist = Math.hypot(sc.B.x - sc.A.x, sc.B.z - sc.A.z) * k, fa = anda ? dist / (H * 0.55) : 0, sw = anda ? Math.sin(fa * Math.PI) * 0.7 : 0;
  const pop = sc.pop ? ressalto(fase(t, sc.pop, 0.35)) : 1;
  o.position.set(x, L.hc + 0.0009 + (anda ? Math.abs(Math.sin(fa * Math.PI)) * H * 0.04 : 0), z);
  o.scale.setScalar(Math.max(0.001, pop));
  a.pe.rotation.x = sw; a.pd.rotation.x = -sw; a.be.rotation.x = -sw * 0.8; a.bd.rotation.x = sw * 0.8;
  if (sc.primo) {   // editor: de frente, girando devagar
    const ang = sc.ang0 + (t - sc.t0) * 0.25;
    o.rotation.y = ang;
    c.position.set(x + Math.sin(ang) * LOTE * 0.95, L.hc + LOTE * 0.42, z + Math.cos(ang) * LOTE * 0.95);
    c.lookAt(x, L.hc + LOTE * 0.36, z);
  } else {
    const dx = sc.B.x - sc.A.x, dz = sc.B.z - sc.A.z;
    o.rotation.y = Math.atan2(dx, dz);
    const yaw = sc.yaw, d = LOTE * 1.8, alt = LOTE * (0.7 + 0.32 * 1.8);
    c.position.set(x + Math.sin(yaw) * d, L.hc + alt, z + Math.cos(yaw) * d);
    c.lookAt(x - Math.sin(yaw) * LOTE * 0.45, L.hc + H * 0.6, z - Math.cos(yaw) * LOTE * 0.45);
  }
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return { x, z };
}

// @ das casas perto (em cima do telhado) + rótulos especiais (loja, sindaco)
function tags(t, pos, sc) {
  const out = [], usados = [];
  const add = (x, y, z, html, cls = '', prende = false) => {
    const q = projetar(x, y, z);
    if (prende && q.ok) { q.x = clamp(q.x, 260, 820); q.y = clamp(q.y, 330, 1150); }   // rótulo especial: sempre dentro da tela
    if (!q.ok || q.x < 60 || q.x > 1020 || q.y < 200 || q.y > 1250) return;
    if (usados.some(([ux, uy]) => Math.abs(ux - q.x) < 260 && Math.abs(uy - q.y) < 70)) return;
    usados.push([q.x, q.y]); out.push(`<div class="tg ${cls}" style="left:${q.x.toFixed(0)}px;top:${q.y.toFixed(0)}px">${html}</div>`);
  };
  if (sc.speciale === 'neg' && t >= E.negozi - 0.1) add(NEG.x, L.hc + LOTE * 0.95, NEG.z, `🏪 ${esc(NEG.nome)}`, 'neg', true);
  if (sc.speciale === 'sin' && t >= E.sindaco - 0.1) add(SIN.x, L.hc + LOTE * ((decori.attive.get(SIN.conta)?.pilha ?? ALTURA_NIVEL[SIN.livello]) + 0.2), SIN.z, `@${esc(SIN.conta)}<small>🏛️ SINDACO DI ${esc(L.nome.toUpperCase())}</small>`, 'sin', true);
  if (sc.tags && t >= sc.tags) {
    const lista = L.casas.map(i => D.casas[i]).filter(c => Math.abs(c.x - pos.x) < LOTE * 8 && Math.abs(c.z - pos.z) < LOTE * 8 && c !== SIN)
      .map(c => [Math.hypot(c.x - pos.x, c.z - pos.z), c]).sort((a, b) => a[0] - b[0]);
    for (const [, c] of lista.slice(0, 40)) { if (out.length >= 6) break; add(c.x, L.hc + LOTE * ((decori.attive.get(c.conta)?.pilha ?? ALTURA_NIVEL[c.livello]) + 0.1), c.z, `@${esc(c.conta)}`); }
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
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 640) - 320, atraso: (i * 0.05) % 0.5, sobe: 300 + ((i * 89) % 320), em: i % 3 ? '💰' : '⭐' }));

let statoCasa = '';
function quadro(t) {
  const naRua = t >= E.dentro - 0.05;
  omini.forEach(o => { o.visible = false; });
  let pos = null, sc = null;
  if (!naRua) cameraMappa(t);
  else { sc = scena(t); pos = cameraRua(t, sc); }
  // casa do sindaco decorada (faixa + bandeira), sempre visível
  if (statoCasa !== 'ok') { statoCasa = 'ok'; decori.disegna(SIN, { squadra: null, extra: new Set(['_', 'fascia']) }); }
  const a = decori.attive.get(SIN.conta); if (a) a.g.visible = true;
  for (const x of decori.attive.values()) x.anima(t * 1000);
  const fl = Math.max(0, ...TAGLI.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMP.map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = IMP.some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  if (naRua) tags(t, pos, sc); else $('#tags').innerHTML = '';
  // coriandoli quando o personagem aparece
  $$('#coriandoli i').forEach((el, i) => {
    const c = CORI[i], dt = t - E.dentro - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${500 + c.dx * suave(fase(dt, 0, 0.6))}px, ${1150 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  // editor
  const ed = $('#editor');
  if (t >= p(2) && t < p(3) && !R.copertina) {
    mostrar(ed, t, p(2) + 0.05, p(3), 30);
    const donna = t >= E.donna - 0.05;
    ed.querySelector('.u').classList.toggle('on', !donna); ed.querySelector('.d').classList.toggle('on', donna);
    ed.querySelector('.d').style.transform = `scale(${batida(t, E.donna)})`;
    $$('#editor .opz span').forEach((s, i) => s.classList.toggle('on', donna && i === (t >= E.capelli - 0.05 ? 1 : 0)));
    const ci = t < E.colori - 0.05 ? 1 : Math.min(5, 1 + Math.floor((t - E.colori + 0.05) / 0.18));
    $$('#editor .sw i').forEach((s, i) => s.classList.toggle('on', i === (t >= E.colori + 0.6 ? 4 : ci)));
  } else ed.style.opacity = '0';
  // account + crediti
  const ac = $('#accedi');
  if (t >= p(7) && t < p(8) && !R.copertina) {
    mostrar(ac, t, p(7) + 0.05, p(8), 30);
    const sp = ac.querySelector('span'), dentro = t >= E.account + 0.15;
    sp.classList.toggle('dentro', dentro);
    sp.textContent = dentro ? `💰 ${t >= E.crediti ? 2 : 0}` : '👤 Accedi';
    sp.style.transform = `scale(${batida(t, E.account + 0.15) * batida(t, E.crediti)})`;
  } else ac.style.opacity = '0';
  $$('#monete i').forEach((el, i) => {
    const m = MONETE[i], dt = t - E.crediti - m.atraso, vis = dt > 0 && dt < 1.2 && t < p(8);
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${500 + m.dx * suave(fase(dt, 0, 0.8))}px, ${520 + m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI) * -1 + 300}px)`;
  });
  // spoiler: casa que se abre
  const bu = $('#buio'), cs = $('#casa'), ch = $('#chiave'), lu = $('#luce');
  const spoi = t >= p(8) && t < p(9) && !R.copertina;
  bu.style.opacity = spoi ? String(0.85 * fase(t, p(8), 0.3) * (1 - fase(t, p(9) - 0.25, 0.25))) : '0';
  if (spoi) {
    mostrar(cs, t, p(8) + 0.1, p(9), 40);
    const tEntra = E.casa8 - 0.6;
    cs.querySelector('.porta').style.transform = `rotateY(${-108 * suave(fase(t, tEntra, 0.55))}deg)`;
    const kc = suave(fase(t, E.presto, tEntra - E.presto)), x0 = 900, y0 = 300, x1 = 585, y1 = 1015;
    ch.style.opacity = t >= E.presto && t < tEntra + 0.25 ? String(1 - fase(t, tEntra + 0.05, 0.2)) : '0';
    ch.style.transform = `translate(${x0 + (x1 - x0) * kc - 65}px, ${y0 + (y1 - y0) * kc - 320 * kc * (1 - kc) - 65}px) rotate(${-40 + 130 * kc}deg)`;
    const kl = fase(t, tEntra, 0.4);
    lu.style.opacity = t >= tEntra ? String(Math.min(1, kl) * (0.85 + 0.15 * Math.sin(t * 6))) : '0';
    lu.style.transform = `translate(542px, 1010px) scale(${0.5 + 0.7 * kl})`;
  } else { cs.style.opacity = '0'; ch.style.opacity = '0'; lu.style.opacity = '0'; }
  // contatti
  const cn = $('#contatti');
  if (t >= p(9) && !R.copertina) {
    mostrar(cn, t, p(9) + 0.05, R.durata - 0.3, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(9) + 0.25 + i * 0.22, evI = [E.abita, E.citta9][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.1;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.1)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.citta9 + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t);
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.55, tono: 0.8 }); add(0.05, 'vento', { dur: 1.6, vol: 0.16 });
  add(p(1), 'riser', { dur: Math.max(0.6, E.dentro - p(1)), vol: 0.35 }); add(E.dentro - 0.12, 'whoosh', { vol: 0.6, dur: 0.4 });
  add(E.dentro, 'boom', { vol: 0.35 }); add(E.dentro, 'pop', { vol: 0.75, tono: 1.1 }); add(E.dentro + 0.05, 'scintilla', { vol: 0.55 });
  CORI.forEach((c, i) => { if (i % 4 === 0) add(E.dentro + c.atraso, 'pop', { vol: 0.25, tono: 1.3 + i * 0.02 }); });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc, 'pop', { vol: 0.3, tono: 0.7 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.2) add(ini, 'stamp', { vol: 0.5 }); });
  [E.donna, E.capelli, E.colori].forEach((ti, i) => { add(ti - 0.05, 'select', { vol: 0.55, tono: 1 + i * 0.12 }); add(ti, 'pop', { vol: 0.5, tono: 1.1 + i * 0.1 }); });
  for (let k = 0; k < 4; k++) add(E.colori + k * 0.18, 'tick', { vol: 0.3, tono: 1 + k * 0.1 });
  // passos nas cenas em que anda
  for (const sc of scene) if (sc.anda !== false) for (let x = sc.t0 + 0.1; x < sc.t1 - 0.05; x += 0.27) add(x, 'tap', { vol: 0.18, tono: 0.75 + ((x * 7) % 1) * 0.1 });
  if (E.nome) for (let k = 0; k < 5; k++) add(E.nome + k * 0.12, 'pop', { vol: 0.3, tono: 1.1 + k * 0.06 });
  add(E.negozi - 0.1, 'ding', { vol: 0.55, tono: 1.15 }); add(E.veri, 'coin', { vol: 0.45 });
  add(E.sindaco - 0.1, 'ding', { vol: 0.6, tono: 1.25 }); add(E.bandiera, 'scintilla', { vol: 0.45 });
  add(E.account, 'tap', { vol: 0.75 }); add(E.account + 0.15, 'select', { vol: 0.5 }); add(E.gratis, 'ding', { vol: 0.45, tono: 1.3 });
  add(E.crediti, 'coin', { vol: 0.75 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.crediti + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  add(p(8) + 0.1, 'whoosh', { vol: 0.4, dur: 0.5 }); add(E.presto, 'whoosh', { vol: 0.5, dur: 0.5 }); add(E.casa8 - 0.65, 'tap', { vol: 0.7 });
  add(E.casa8 - 0.6, 'riser', { dur: 0.6, vol: 0.3 }); add(E.casa8, 'ding', { vol: 0.65, tono: 1.3 }); add(E.casa8 + 0.05, 'scintilla', { vol: 0.5 });
  add(p(9) + 0.25, 'pop', { vol: 0.5, tono: 1.05 }); add(p(9) + 0.47, 'pop', { vol: 0.5, tono: 1.2 });
  [E.abita, E.citta9].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.1, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.citta9 + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  decori = new Decori(D, mappa, citta, null);
  L = D.luoghi.find(l => l.nome === R.citta);
  if (!L) throw new Error(`${R.citta} non trovata`);
  L.hc = citta.dadosCidade(L).hc;
  NEG = (L.commerci ?? []).find(c => c.nome === R.negozio);
  SIN = D.porConta.get(R.sindaco);
  if (!NEG || !SIN) throw new Error(`manca ${!NEG ? R.negozio : R.sindaco}`);
  citta.posCasa(SIN); citta.posCommercio(NEG);
  omini = PG.map(pg => { const o = costruisci(pg, H); o.visible = false; mappa.scene.add(o); return o; });
  // cenas da rua
  const rua = (j, i0, i1) => ({ A: { x: L.x + i0 * QW, z: L.z + (j + 0.5) * QH }, B: { x: L.x + i1 * QW, z: L.z + (j + 0.5) * QH } });
  const fN = frente(NEG), fS = frente(SIN), passa = (f, o) => ({ A: { x: o.x - LOTE * 1.5, z: f.z }, B: { x: o.x + LOTE * 0.15, z: f.z }, yaw: -Math.PI / 2 + f.lado * 0.45 });
  const r1 = rua(-1, -0.42, -0.06), r3 = rua(-2, -1.8, -0.4), r6 = rua(-2, -0.4, 0.3);
  scene = [
    { t0: E.dentro - 0.05, t1: p(2), ...r1, yaw: -Math.PI / 2 + 0.35, pop: E.dentro },
    { t0: p(2), t1: p(3), A: r1.B, B: r1.B, anda: false, primo: true, ang0: -0.5 },
    { t0: p(3), t1: p(5), ...r3, yaw: -Math.PI / 2 - 0.3, tags: E.nome },
    { t0: p(5), t1: p(6), ...passa(fN, NEG), speciale: 'neg' },
    { t0: p(6), t1: p(7), ...passa(fS, SIN), speciale: 'sin' },
    { t0: p(7), t1: R.durata + 1, ...r6, yaw: -Math.PI / 2 + 0.3 },
  ];
  TAGLI = [E.dentro, p(2), p(3), p(5), p(6), p(7), p(8), p(9)];
  IMP = [E.dentro, E.crediti];
  $('#coriandoli').innerHTML = CORI.map(c => `<i>${c.em}</i>`).join('');
  $('#monete').innerHTML = MONETE.map(m => `<i>${m.em}</i>`).join('');
  stampi = [
    ['🚶 DA <span class="g">OGGI</span>', 230, 140, E.dentro + 0.1, p(2), -3],
    ['✅ NEGOZI <span class="g">VERI</span>', 1090, 110, E.veri - 0.05, p(6), 3],
    ['🚩 CON LA <span class="g">BANDIERA</span>', 1050, 100, E.bandiera - 0.05, p(7), -3],
    ['🎁 <span class="g">GRATIS</span>', 640, 120, E.gratis - 0.05, p(8), 3],
    ['🔑 <span class="g">PRESTO</span>', 230, 150, E.presto, p(9), -3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  toques = [[E.donna - 0.1, () => centro($('#editor .d'))], [E.account, () => centro($('#accedi span'))], [E.abita, () => centro($('#contatti .r em'))], [E.citta9, () => centro($$('#contatti .r em')[1])]];
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const d = document.createElement('div');
      d.className = 'forte';
      d.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      d.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(d);
    }
    for (const x of ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#coriandoli', '#monete', '#editor', '#accedi', '#casa', '#chiave', '#luce', '#buio']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · ${L.nome} · negozio ${NEG.nome} lote ${NEG.lote} · sindaco ${SIN.conta} liv ${SIN.livello}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
