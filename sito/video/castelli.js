// Reel 63 "castelli" (B, gioco): 20 castelli spuntano sull'Italia, 1 per regione → zoom sulla Campania → come si conquista? monete →
// serie 7 giorni +20, 30 giorni +100 → attenzione: le monete non comprano punti né voti → sindaco e Presidente li scegliete voi →
// il castello no: chi arriva prima (PRESTO, non ancora in vendita) → manda a chi vuole il castello della tua regione.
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
const S = 34;   // tamanho do castelo (unidades do mapa)

let D, mappa, R, E, CA, castelli = [], stampi = [], TAGLI = [], IMP = [], toques = [];
const p = i => E[`p${i}`] - 0.1;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

// ---------- castelo low-poly (altura ~1.1) ----------
function castello() {
  const g = new THREE.Group();
  const M = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const pietra = M('#EAD9B4'), scura = M('#C4AE85'), tetto = M('#D2483A'), porta = M('#5A3A22');
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); g.add(o); return o; };
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.05, 24), new THREE.MeshBasicMaterial({ color: '#FFD34D' }));
  base.position.y = 0.025; g.add(base);
  box(1, 0.32, 0.1, 0, 0, 0.45, pietra); box(1, 0.32, 0.1, 0, 0, -0.45, pietra); box(0.1, 0.32, 1, 0.45, 0, 0, pietra); box(0.1, 0.32, 1, -0.45, 0, 0, pietra);
  for (let i = -4; i <= 4; i += 2) {
    box(0.07, 0.07, 0.1, i * 0.1, 0.32, 0.45, pietra); box(0.07, 0.07, 0.1, i * 0.1, 0.32, -0.45, pietra);
    box(0.1, 0.07, 0.07, 0.45, 0.32, i * 0.1, pietra); box(0.1, 0.07, 0.07, -0.45, 0.32, i * 0.1, pietra);
  }
  box(0.2, 0.22, 0.04, 0, 0, 0.5, porta);
  for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.58, 8), scura); t.position.set(x, 0.29, z); g.add(t);
    const r = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 8), tetto); r.position.set(x, 0.58 + 0.15, z); g.add(r);
  }
  box(0.44, 0.78, 0.44, 0, 0, -0.04, pietra);
  for (const x of [-0.17, 0, 0.17]) for (const z of [-0.21, 0.13]) box(0.08, 0.08, 0.08, x, 0.78, z, pietra);
  for (const z of [-0.04]) for (const x of [-0.17, 0.17]) box(0.08, 0.08, 0.08, x, 0.78, z, pietra);
  box(0.09, 0.13, 0.02, 0, 0.45, 0.185, porta);
  const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.38, 4), M('#333333')); asta.position.set(0, 0.86 + 0.19, -0.04); g.add(asta);
  const band = new THREE.Group(); band.position.set(0, 1.18, -0.04); g.add(band);
  ['#2E9B55', '#FFFFFF', '#E0473C'].forEach((c, i) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.13), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); f.position.set(0.0375 + i * 0.075, 0, 0); band.add(f); });
  g.userData.band = band;
  return g;
}

// ---------- câmera ----------
function cameraAerea(t, K) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  const [ta, A] = K[i], [tb, B] = K[i + 1], s = suave(clamp((t - ta) / (tb - ta))), l = (x, y) => x + (y - x) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist))), az = l(A.az, B.az), giu = l(A.giu, B.giu);
  mappa.camera.fov = 35;
  mappa.az = az; mappa.dist = dist;
  mappa.alvo.x = l(A.x, B.x) - Math.sin(az) * giu * dist; mappa.alvo.z = l(A.z, B.z) - Math.cos(az) * giu * dist;
  mappa.mar.visible = true;
  mappa.atualizarCamera();
}
let K = [];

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
const MONETE = Array.from({ length: 14 }, (_, i) => ({ dx: ((i * 173) % 700) - 350, atraso: (i * 0.05) % 0.5, sobe: 300 + ((i * 89) % 320), em: i % 3 ? '💰' : '⭐' }));
const tPop = i => E.venti0 - 0.35 + i * 0.065;

function quadro(t) {
  cameraAerea(t, K);
  // castelos aparecem um a um (norte → sul)
  castelli.forEach((c, i) => {
    const k = ressalto(fase(t, tPop(i), 0.35));
    c.g.visible = k > 0.001;
    c.g.scale.setScalar(S * Math.max(0.001, k) * (c === CA ? 1 + 0.08 * Math.sin(t * 3) * (t > p(2) ? 1 : 0) : 1));
    c.g.rotation.y = c.rot0 + t * 0.15;
    c.g.userData.band.rotation.y = Math.sin(t * 4 + i) * 0.35;
  });
  const fl = Math.max(0, ...TAGLI.map(tc => (t >= tc ? 0.6 * (1 - fase(t, tc, 0.22)) : 0)), ...IMP.map(([ti]) => (t >= ti ? 0.5 * (1 - fase(t, ti, 0.3)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  const imp = IMP.find(([ti]) => t >= ti && t < ti + 0.3);
  $('#velo').style.background = imp ? imp[1] : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // contador 0 → 20
  const ct = $('#conta');
  if (t >= tPop(0) && t < p(2) && !R.copertina) {
    mostrar(ct, t, tPop(0), p(2), 20);
    const n = castelli.filter((_, i) => t >= tPop(i)).length;
    ct.querySelector('b').textContent = String(n);
    const ul = castelli.findLast((_, i) => t >= tPop(i)); ct.querySelector('b').style.transform = `scale(${ul ? batida(t, tPop(castelli.indexOf(ul))) : 1})`;
  } else ct.style.opacity = '0';
  // rótulo do castelo da Campania
  const tg = $('#tag');
  const fase1 = t >= E.uno - 0.05 && t < p(3), fase2 = t >= E.castello11 - 0.05 && t < p(13) + 0.1;
  if ((fase1 || fase2) && !R.copertina) {
    const top = CA.g.position.clone(); top.y += S * 1.35;
    const q = projetar(top.x, top.y, top.z);
    const k = ressalto(fase(t, fase1 ? E.uno - 0.05 : E.castello11 - 0.05, 0.35));
    tg.style.opacity = q.ok ? '1' : '0';
    tg.style.left = `${clamp(q.x, 300, 780)}px`; tg.style.top = `${clamp(q.y, 260, 1200)}px`;
    tg.style.transform = `translate(-50%,-100%) scale(${0.5 + 0.5 * k})`;
    const html = fase1 ? `🏰 ${esc(CA.nome.toUpperCase())}<small>1 SOLO PER REGIONE</small>`
      : `🏰 ${esc(CA.nome.toUpperCase())}<small>${t >= E.arriva - 0.05 ? '🏃 DI CHI ARRIVA PRIMA · PRESTO' : '🔓 ANCORA LIBERO'}</small>`;
    if (tg.innerHTML !== html) tg.innerHTML = html;
  } else tg.style.opacity = '0';
  // portafoglio
  const pf = $('#portafoglio');
  if (t >= p(3) && t < p(8) && !R.copertina) {
    mostrar(pf, t, p(3) + 0.05, p(8), 20);
    const v = t >= E.cento ? 120 : t >= E.venti5 ? 20 : 0;
    const sp = pf.querySelector('span'); sp.textContent = `💰 ${v}`; sp.style.transform = `scale(${batida(t, E.venti5) * batida(t, E.cento)})`;
  } else pf.style.opacity = '0';
  // serie di giorni
  const se = $('#serie');
  if (t >= p(4) && t < p(8) && !R.copertina) {
    mostrar(se, t, p(4) + 0.05, p(8), 30);
    const lungo = t >= p(6);
    se.classList.toggle('lungo', lungo);
    const tot = lungo ? 30 : 7, ti = lungo ? p(6) + 0.15 : E.sette - 0.1, tf = lungo ? E.cento - 0.05 : E.venti5 - 0.05;
    const n = Math.floor(clamp((t - ti) / (tf - ti)) * tot + 0.0001);
    se.querySelector('h3').innerHTML = lungo ? '🔥 <b>30</b> giorni di fila' : '🔥 <b>7</b> giorni di fila';
    const html = Array.from({ length: tot }, (_, i) => `<i class="${i < n ? 'on' : ''}">${i < n ? '✅' : i + 1}</i>`).join('');
    const gr = se.querySelector('.gr'); if (gr.innerHTML !== html) gr.innerHTML = html;
    const pr = se.querySelector('.premio'), tp = lungo ? E.cento : E.venti5;
    pr.textContent = lungo ? '+100 💰' : '+20 💰';
    pr.classList.toggle('big', lungo);
    if (t >= tp) pulo(pr, t, tp); else pr.style.opacity = '0';
  } else se.style.opacity = '0';
  $$('#monete i').forEach((el, i) => {
    const m = MONETE[i];
    const t0 = [E.monete3, E.venti5, E.cento].filter(x => t >= x).pop();
    const dt = t0 === undefined ? -1 : t - t0 - m.atraso, vis = dt > 0 && dt < 1.2 && t < p(8) && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${500 + m.dx * suave(fase(dt, 0, 0.8))}px, ${1320 - 0.5 * m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // attenzione
  const bu = $('#buio');
  const att = t >= p(8) && t < p(11) && !R.copertina;
  bu.style.opacity = att ? String(0.7 * fase(t, p(8), 0.25) * (1 - fase(t, p(11) - 0.25, 0.25))) : '0';
  // regola
  const rg = $('#regola');
  if (t >= p(9) && t < p(10) && !R.copertina) {
    mostrar(rg, t, p(9) + 0.05, p(10), 30);
    $$('#regola .r').forEach((r, i) => { const ti = [E.punti, E.voti][i] - 0.08; if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0'; const x = r.querySelector('em'); x.style.transform = `scale(${t < ti + 0.1 ? 1.8 - 0.8 * fase(t, ti, 0.1) : 1}) rotate(-8deg)`; });
  } else rg.style.opacity = '0';
  // voti
  const vt = $('#voti');
  if (t >= p(10) && t < p(11) && !R.copertina) {
    mostrar(vt, t, p(10) + 0.02, p(11), 30);
    const [b1, b2] = $$('#voti .cariche span');
    if (t >= E.sindaco - 0.05) pulo(b1, t, E.sindaco - 0.05); else b1.style.opacity = '0';
    if (t >= E.presidente - 0.05) pulo(b2, t, E.presidente - 0.05); else b2.style.opacity = '0';
    $$('#voti .c').forEach((c, i) => { const ti = E.scegliete + i * 0.28; if (t >= ti) pulo(c, t, ti); else c.style.opacity = '0'; });
  } else vt.style.opacity = '0';
  // contatti
  const cn = $('#contatti');
  if (t >= p(13) && !R.copertina) {
    mostrar(cn, t, p(13) + 0.05, R.durata - 0.3, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(13) + 0.25 + i * 0.22, evI = [E.vuole, E.regione13][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.1;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.1)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.regione13 + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 && !R.copertina ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t);
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'vento', { dur: 2, vol: 0.18 }); add(0.05, 'riser', { dur: Math.max(0.6, tPop(0) - 0.05), vol: 0.3 });
  castelli.forEach((_, i) => add(tPop(i), 'pop', { vol: 0.4, tono: 0.85 + i * 0.03 }));
  add(tPop(castelli.length - 1) + 0.1, 'boom', { vol: 0.35 }); add(tPop(castelli.length - 1) + 0.12, 'scintilla', { vol: 0.5 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc, 'pop', { vol: 0.3, tono: 0.7 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.2) add(ini, 'stamp', { vol: 0.5 }); });
  add(E.uno - 0.05, 'ding', { vol: 0.55, tono: 1.15 }); add(p(2), 'whoosh', { vol: 0.5, dur: 0.6 });
  add(E.monete3, 'coin', { vol: 0.7 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.monete3 + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  for (let k = 0; k < 7; k++) add(E.sette - 0.1 + (E.venti5 - 0.05 - E.sette + 0.1) * k / 7, 'tick', { vol: 0.35, tono: 1 + k * 0.06 });
  add(E.venti5, 'coin', { vol: 0.8 }); add(E.venti5, 'ding', { vol: 0.45, tono: 1.2 });
  for (let k = 0; k < 30; k += 2) add(p(6) + 0.15 + (E.cento - 0.2 - p(6)) * k / 30, 'tick', { vol: 0.28, tono: 1 + k * 0.02 });
  add(E.cento - 0.3, 'riser', { dur: 0.3, vol: 0.3 }); add(E.cento, 'boom', { vol: 0.35 }); add(E.cento, 'coin', { vol: 0.9 });
  MONETE.forEach((m, i) => { if (i % 2 === 0) add(E.cento + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  add(E.attenzione - 0.05, 'boom', { vol: 0.3 }); add(E.attenzione, 'fischio', { vol: 0.35, dur: 0.5 });
  add(E.punti - 0.08, 'stamp', { vol: 0.6 }); add(E.voti - 0.08, 'stamp', { vol: 0.6 });
  add(E.sindaco - 0.05, 'pop', { vol: 0.6, tono: 1.1 }); add(E.presidente - 0.05, 'pop', { vol: 0.6, tono: 1.25 });
  for (let i = 0; i < 3; i++) add(E.scegliete + i * 0.28, 'notifica', { vol: 0.4, tono: 1 + i * 0.08 });
  add(E.castello11 - 0.05, 'ding', { vol: 0.55, tono: 1.1 }); add(E.arriva - 0.05, 'whoosh', { vol: 0.45, dur: 0.4 });
  add(p(13) + 0.25, 'pop', { vol: 0.5, tono: 1.05 }); add(p(13) + 0.47, 'pop', { vol: 0.5, tono: 1.2 });
  [E.vuole, E.regione13].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.1, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.regione13 + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  castelli = D.geo.regioni.map((r, i) => {
    const g = castello(), x = r.lx, z = r.lz;
    g.position.set(x, mappa.altura(x, z), z); g.visible = false; mappa.scene.add(g);
    return { g, nome: r.nome.split('/')[0], cod: r.cod, z, rot0: (i * 1.7) % 6.28 };
  }).sort((a, b) => a.z - b.z);
  CA = castelli.find(c => c.nome === R.regione);
  if (!CA) throw new Error(`${R.regione}?`);
  const b = D.geo.bbox, paese = (d, az) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - (b.z1 - b.z0) * 0.07, dist: mappa.distPais() * d, az, giu: 0.14 });
  const C = (dist, az, giu = 0.2) => ({ x: CA.g.position.x, z: CA.g.position.z, dist, az, giu });
  K = [[0, paese(1.1, -0.05)], [p(1), paese(1.0, 0.02)], [p(2) + 0.25, C(560, 0.25, 0.05)], [p(4), C(470, 0.5, 0.12)], [p(8), C(420, 0.9, 0.12)], [p(11), C(400, 1.2, 0.1)],
    [p(11) + 0.4, C(270, 1.35, 0.0)], [p(13), C(250, 1.6, 0.05)], [R.durata, C(300, 1.9, 0.15)]];
  TAGLI = [p(2), p(4), p(9), p(10), p(11), p(13)];
  IMP = [[E.cento, '#FFE08A'], [E.attenzione - 0.05, '#FF8A80']];
  $('#monete').innerHTML = MONETE.map(m => `<i>${m.em}</i>`).join('');
  stampi = [
    ['🏰 SOLO <span class="g">20</span>', 1080, 130, E.venti0 - 0.05, p(1), -3],
    ['1 PER <span class="g">REGIONE</span>', 480, 110, E.regione1 - 0.05, p(2), 3],
    ['⚠️ <span class="g">ATTENZIONE</span>', 560, 130, E.attenzione - 0.05, p(9), -3],
    ['💬 LI SCEGLIETE <span class="g">VOI</span>', 1100, 100, E.voi - 0.05, p(11), 3],
    ['🏰 IL CASTELLO <span class="g">NO…</span>', 1100, 104, E.no - 0.05, p(12), -3],
    ['🏃 CHI ARRIVA <span class="g">PRIMA</span>', 1100, 104, E.arriva - 0.05, p(13), 3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  toques = [[E.vuole, () => centro($('#contatti .r em'))], [E.regione13, () => centro($$('#contatti .r em')[1])]];
  if (R.copertina) {
    const cp = R.copertina;
    for (const bl of [cp.alto, cp.basso].filter(Boolean)) {
      const d = document.createElement('div');
      d.className = 'forte';
      d.style.cssText = `position:absolute;left:20px;right:20px;top:${bl.top}px;text-align:center;line-height:1.05;`;
      d.innerHTML = bl.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(d);
    }
    for (const x of ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#monete', '#serie', '#regola', '#voti', '#portafoglio', '#conta', '#tag', '#buio']) $(x).style.display = 'none';
  }
  console.log(`regioni ${castelli.length} · ${CA.nome}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
