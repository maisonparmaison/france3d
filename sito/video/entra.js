// Reel 61 "entra" (tutorial di lancio): da oggi entri nella tua casa → come: link in bio → Accedi → email + codice (niente password)
// → colleghi Instagram commentando CASA-1234 → «è tua» → personaggio e passeggiata → tocchi la casa, entri, arredi (mobili che entrano,
// uno che si sposta, pavimento e pareti che cambiano) → si salva da solo → salvata sul tuo account, tutti la visitano → crediti gratis,
// negozio → manda a chi abita nella tua città. Casa demo SENZA @ vero; «giulia_r» è inventato. Niente KAIROS VAPE.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, RUA, QW, QH, posLote } from '../js/citta.js';
import { costruisci } from '../js/personaggio.js';
import { modello, PEG } from '../js/interni.js';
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
// interior: 7 x 6; [tipo, x, z, rot]; ordem = ordem em que aparecem
const W = 7, DD = 6;
const BASE = [['divano', 0, 2, 1], ['pianta', 0, 0, 0]];
const NUOVI = [['tappeto', 1, 2, 0], ['tv', 2, 0, 0], ['libreria', 4, 0, 0], ['lampada', 6, 0, 0], ['quadro', 1, 0, 0], ['tavolino', 1, 3, 0], ['poltrona', 3, 3, 3], ['pianoforte', 5, 3, 0], ['acquario', 3, 5, 2]];

let D, mappa, citta, R, E, L, CASA, stampi = [], TAGLI = [], IMP = [], toques = [], omini = [], scene = [], INT = null;
const p = i => E[`p${i}`] - 0.1;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}
const v3 = new THREE.Vector3();
function projetar(x, y, z, cam = mappa.camera) { v3.set(x, y, z).project(cam); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }
function frente(o) { const rot = posLote(o.lote).rot, lado = rot === 0 ? 1 : -1; return { x: o.x, z: o.z + lado * (LOTE * 0.5 + RUA / 2), lado }; }

// ---------- quando cada cena acontece ----------
const fasi = () => [
  ['int', 0, p(2)],                 // casa arredata (gancio + "ti faccio vedere come")
  ['map', p(2), p(5)],              // link in bio, accedi, email, Instagram
  ['rua', p(5), E.entri - 0.05],    // è tua, personaggio, passeggiata, tocchi la casa
  ['int', E.entri - 0.05, 99],      // dentro: arredi, salva, visite, crediti, manda
];
const faseDi = t => fasi().find(([, a, b]) => t >= a && t < b)?.[0] ?? 'int';

// ---------- mapa (fundo dos cartões) ----------
function cameraMappa(t) {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const k = suave(fase(t, p(2), p(5) - p(2)));
  const dist = Math.exp(Math.log(dP * 1.1) * (1 - k) + Math.log(dP * 0.06) * k), az = -0.06 + 0.3 * k;
  const x = (b.x0 + b.x1) / 2 + (L.x - (b.x0 + b.x1) / 2) * k, z = (b.z0 + b.z1) / 2 - alt * 0.07 * (1 - k) + (L.z - (b.z0 + b.z1) / 2) * k;
  mappa.camera.fov = 35; mappa.az = az; mappa.dist = dist;
  mappa.alvo.x = x - Math.sin(az) * 0.12 * dist; mappa.alvo.z = z - Math.cos(az) * 0.12 * dist;
  mappa.mar.visible = true;
  mappa.atualizarCamera();
}

// ---------- rua ----------
let ultimoAgg = null;
function aggiorna(x, z) {
  if (ultimoAgg && Math.hypot(ultimoAgg.x - x, ultimoAgg.z - z) < 0.25) return;
  ultimoAgg = { x, z }; mappa.alvo.set(x, L.hc, z); mappa.dist = 0.45; citta.atualizar(true);
}
function cameraRua(t) {
  const sc = scene.find(s => t >= s.t0 && t < s.t1) ?? scene[scene.length - 1];
  const k = clamp((t - sc.t0) / (sc.t1 - sc.t0)), x = sc.A.x + (sc.B.x - sc.A.x) * k, z = sc.A.z + (sc.B.z - sc.A.z) * k;
  aggiorna(x, z);
  const c = mappa.camera;
  c.fov = 58; c.near = 0.0015; c.far = 9; mappa.mar.visible = false; mappa.scene.fog.near = 0.35; mappa.scene.fog.far = 2.6;
  const tp = E.personaggio;
  const qual = t >= tp + 0.9 ? 3 : t >= tp + 0.6 ? 2 : t >= tp + 0.3 ? 1 : 0;
  omini.forEach((o, i) => { o.visible = i === qual; });
  const o = omini[qual], a = o.userData, anda = sc.anda !== false;
  const dist = Math.hypot(sc.B.x - sc.A.x, sc.B.z - sc.A.z) * k, fa = anda ? dist / (H * 0.55) : 0, sw = anda ? Math.sin(fa * Math.PI) * 0.7 : 0;
  o.position.set(x, L.hc + 0.0009 + (anda ? Math.abs(Math.sin(fa * Math.PI)) * H * 0.04 : 0), z);
  o.scale.setScalar(sc.pop ? Math.max(0.001, ressalto(fase(t, sc.pop, 0.35))) : 1);
  a.pe.rotation.x = sw; a.pd.rotation.x = -sw; a.be.rotation.x = -sw * 0.8; a.bd.rotation.x = sw * 0.8;
  if (sc.primo) {
    const ang = sc.ang0 + (t - sc.t0) * 0.3;
    o.rotation.y = ang;
    c.position.set(x + Math.sin(ang) * LOTE * 0.95, L.hc + LOTE * 0.42, z + Math.cos(ang) * LOTE * 0.95);
    c.lookAt(x, L.hc + LOTE * 0.36, z);
  } else {
    o.rotation.y = sc.olha ?? Math.atan2(sc.B.x - sc.A.x, sc.B.z - sc.A.z);
    const yaw = sc.yaw, d = LOTE * 1.8, alt = LOTE * 1.28;
    c.position.set(x + Math.sin(yaw) * d, L.hc + alt, z + Math.cos(yaw) * d);
    c.lookAt(x - Math.sin(yaw) * LOTE * 0.45, L.hc + H * 0.6, z - Math.cos(yaw) * LOTE * 0.45);
  }
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return sc;
}

// ---------- interior ----------
function montarInterno() {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#DCEBFF');
  s.add(new THREE.HemisphereLight(0xffffff, 0xb0a48c, 2.2));
  const sol = new THREE.DirectionalLight(0xfff1dc, 1.6); sol.position.set(4, 8, 5); s.add(sol);
  const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); s.add(m); return m; };
  const pav = box(W, 0.12, DD, '#C8955C', 0, -0.06, 0);
  const righe = []; for (let k = 1; k < DD * 2; k++) righe.push(box(W, 0.005, 0.015, '#B07F4E', 0, 0.002, -DD / 2 + k * 0.5));
  const piastr = []; for (let k = 1; k < W; k++) piastr.push(box(0.02, 0.005, DD, '#D6D2C8', -W / 2 + k, 0.003, 0)); for (let k = 1; k < DD; k++) piastr.push(box(W, 0.005, 0.02, '#D6D2C8', 0, 0.003, -DD / 2 + k));
  const muri = [box(W + 0.15, 2.7, 0.15, '#FFF6E6', -0.075, 1.35, -DD / 2 - 0.075), box(0.15, 2.7, DD, '#FFF6E6', -W / 2 - 0.075, 1.35, 0)];
  box(W, 0.12, 0.04, '#FFFFFF', 0, 0.06, -DD / 2 + 0.02); box(0.04, 0.12, DD, '#FFFFFF', -W / 2 + 0.02, 0.06, 0);
  box(1.4, 1.1, 0.04, '#FFFFFF', W / 2 - 1.2, 1.55, -DD / 2 + 0.01); box(1.24, 0.94, 0.05, '#9ED1F2', W / 2 - 1.2, 1.55, -DD / 2 + 0.012);
  box(0.04, 2.0, 0.95, '#7A4A2A', -W / 2 + 0.01, 1.0, DD / 2 - 1.0);
  const marca = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: 0.55, depthWrite: false }));
  marca.rotation.x = -Math.PI / 2; marca.position.y = 0.015; s.add(marca);
  const items = [...BASE, ...NUOVI].map(([t, x, z, r], i) => {
    const m = modello(t); s.add(m);
    const [w0, d0] = PEG[t], [w, d] = r % 2 ? [d0, w0] : [w0, d0];
    const pos = PEG[t][2] === 'muro' ? [x + 0.5 - W / 2, 0, -DD / 2 + 0.05] : [x + w / 2 - W / 2, 0.001, z + d / 2 - DD / 2];
    m.position.set(...pos); m.rotation.y = r * Math.PI / 2;
    return { t, m, pos, w, d, i };
  });
  const cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 100);
  INT = { s, cam, pav, righe, piastr, muri, marca, items };
}
function interno(t) {
  const I = INT, nb = BASE.length, ent = E.entri - 0.05;
  const dentroArreda = t >= ent && t < E.salva;   // durante "arredi": móveis entrando
  I.items.forEach((it, i) => {
    let k = 1;
    if (t >= ent && i >= nb) { const ti = E.arredi - 0.1 + (i - nb) * 0.17; k = t < ti ? 0 : ressalto(fase(t, ti, 0.3)); }
    it.m.visible = k > 0.001; it.m.scale.setScalar(Math.max(0.001, k));
    it.m.position.set(...it.pos);
    if (it.t === 'poltrona') {   // "sposti i mobili": a poltrona escorrega 1 casa
      const ks = t >= ent && t < E.salva ? suave(fase(t, E.sposti, 0.5)) : 1;
      it.m.position.x = it.pos[0] + (1 - ks) * 1;
    }
  });
  const ap = I.items.find(x => x.t === 'poltrona');
  const sel = dentroArreda && t >= E.sposti - 0.2 && t < E.pavimento - 0.1;
  I.marca.visible = sel; if (sel) { I.marca.position.x = ap.m.position.x; I.marca.position.z = ap.pos[2]; I.marca.scale.set(1, 1, 1); }
  // pavimento: legno → marmo; pareti: crema → azzurro (fora da cena "arredi" fica o final)
  const marmo = !(t >= ent && t < E.pavimento), azz = !(t >= ent && t < E.pareti);
  I.pav.material.color.set(marmo ? '#F3F1EC' : '#C8955C'); I.righe.forEach(r => { r.visible = !marmo; }); I.piastr.forEach(r => { r.visible = marmo; });
  I.muri.forEach(m => m.material.color.set(azz ? '#9ED1F2' : '#FFF6E6'));
  const yaw = 0.55 + Math.sin(t * 0.25) * 0.25 + (t < p(2) ? (p(2) - t) * 0.04 : 0), R = 7 * 2.35 * (t < 1.2 ? 1.25 - 0.25 * suave(fase(t, 0, 1.2)) : 1), alt = 0.8;
  I.cam.position.set(Math.sin(yaw) * R * Math.cos(alt), R * Math.sin(alt), Math.cos(yaw) * R * Math.cos(alt));
  I.cam.lookAt(0.4, 0.1, 1.1);
  I.cam.updateMatrixWorld(true);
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
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 640) - 320, atraso: (i * 0.05) % 0.5, sobe: 300 + ((i * 89) % 320), em: i % 3 ? '💰' : '⭐' }));
const EMAIL = 'giulia@email.it';

function quadro(t) {
  const fz = faseDi(t);
  omini.forEach(o => { o.visible = false; });
  let sc = null;
  if (fz === 'map') cameraMappa(t);
  else if (fz === 'rua') sc = cameraRua(t);
  if (fz === 'int') interno(t);
  const fl = Math.max(0, ...TAGLI.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMP.map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = IMP.some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // rótulo "la tua casa" em cima da casa demo
  let tag = '';
  if (fz === 'rua' && (t < E.personaggio - 0.1 || t >= E.tocchi - 0.3)) {
    const q = projetar(CASA.x, L.hc + LOTE * (ALTURA_NIVEL[CASA.livello] + 0.15), CASA.z);
    if (q.ok) tag = `<div class="tg sin" style="left:${clamp(q.x, 260, 820).toFixed(0)}px;top:${clamp(q.y, 330, 1100).toFixed(0)}px">🏠 LA TUA CASA</div>`;
  }
  if ($('#tags').innerHTML !== tag) $('#tags').innerHTML = tag;
  // bio
  const bio = $('#bio');
  if (t >= p(2) && t < E.accedi - 0.15) { mostrar(bio, t, p(2) + 0.05, E.accedi - 0.15, 30); bio.querySelector('.lk').style.transform = `scale(${batida(t, E.link + 0.1)})`; bio.querySelector('.lk').style.background = t >= E.link + 0.1 ? '#CFE2FF' : ''; }
  else bio.style.opacity = '0';
  // accedi (e depois o saldo 💰)
  const ac = $('#accedi');
  const acVis = (t >= E.accedi - 0.15 && t < p(3)) || (t >= p(10) && t < E.sblocchi - 0.1);
  if (acVis && !R.copertina) {
    const ini = t < p(3) ? E.accedi - 0.15 : p(10) + 0.05, fim = t < p(3) ? p(3) : E.sblocchi - 0.1;
    mostrar(ac, t, ini, fim, 30);
    const sp = ac.querySelector('span'), saldo = t >= p(10);
    sp.classList.toggle('dentro', saldo);
    sp.textContent = saldo ? `💰 ${t >= E.crediti ? 2 : 0}` : '👤 Accedi';
    sp.style.transform = `scale(${batida(t, E.accedi + 0.15) * batida(t, E.crediti)})`;
  } else ac.style.opacity = '0';
  $$('#monete i').forEach((el, i) => {
    const m = MONETE[i], dt = t - E.crediti - m.atraso, vis = dt > 0 && dt < 1.2 && t < E.sblocchi;
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${500 + m.dx * suave(fase(dt, 0, 0.8))}px, ${820 - m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // email + código
  const tel = $('#tel');
  if (t >= p(3) && t < p(4) && !R.copertina) {
    mostrar(tel, t, p(3) + 0.05, p(4), 30);
    const n = Math.round(EMAIL.length * fase(t, E.email - 0.6, 1.0));
    tel.querySelector('.tx').textContent = EMAIL.slice(0, n);
    tel.querySelector('.cur').style.opacity = Math.floor(t * 3) % 2 ? '1' : '0.2';
    const cd = tel.querySelector('.codice6'); if (t >= E.codice3 - 0.1) pulo(cd, t, E.codice3 - 0.1, `scale(${batida(t, E.codice3 + 0.2)})`); else cd.style.opacity = '0';
  } else tel.style.opacity = '0';
  // comentário no Instagram
  const ig = $('#ig');
  if (t >= p(4) && t < p(5) && !R.copertina) {
    mostrar(ig, t, p(4) + 0.05, p(5), 30);
    const cm = ig.querySelector('.cm'); if (t >= E.commenti - 0.1) pulo(cm, t, E.commenti - 0.1); else cm.style.opacity = '0';
    cm.querySelector('em').style.transform = `scale(${batida(t, E.post - 0.4)})`;
  } else ig.style.opacity = '0';
  // ✅ collegato
  if (t >= E.tua5 - 0.4 && t < p(6) && !R.copertina) mostrar($('#ok'), t, E.tua5 - 0.4, p(6), 30); else $('#ok').style.opacity = '0';
  // cartão "casa con interni"
  const ca = $('#carta');
  if (t >= p(7) && t < E.entri - 0.05 && !R.copertina) { mostrar(ca, t, p(7) + 0.05, E.entri - 0.05, 30); ca.querySelector('em').style.transform = `scale(${batida(t, E.tocchi + 0.45)})`; }
  else ca.style.opacity = '0';
  // ✅ salvata
  const sv = $('#salvata');
  if (t >= E.salva - 0.15 && t < p(10) && !R.copertina) { mostrar(sv, t, E.salva - 0.15, p(10), 20); sv.textContent = t < E.salva + 0.25 ? '⏳ Salvo…' : '✅ Salvata'; }
  else sv.style.opacity = '0';
  // visitante
  if (t >= E.tutti - 0.1 && t < p(10) && !R.copertina) mostrar($('#visita'), t, E.tutti - 0.1, p(10), 30); else $('#visita').style.opacity = '0';
  // negozio
  const ng = $('#negozio');
  if (t >= E.sblocchi - 0.1 && t < p(11) && !R.copertina) {
    ng.style.opacity = String(1 - fase(t, p(11) - 0.2, 0.2)); ng.style.transform = 'none';
    [...ng.children].forEach((c, i) => { const ti = E.sblocchi - 0.1 + i * 0.2; if (t >= ti) pulo(c, t, ti, `scale(${batida(t, E.compri + i * 0.08)})`); else c.style.opacity = '0'; });
  } else ng.style.opacity = '0';
  // contatti
  const cn = $('#contatti');
  if (t >= p(11) && !R.copertina) {
    mostrar(cn, t, p(11) + 0.05, R.durata - 0.2, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(11) + 0.2 + i * 0.2, evI = [E.abita, E.citta11][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.08;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.08)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.citta11 + 0.1, 0.5);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t);
  legenda(t);
  if (fz === 'int') mappa.renderer.render(INT.s, INT.cam); else mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.6, tono: 0.85 }); add(0.05, 'scintilla', { vol: 0.45 }); add(E.entrare, 'select', { vol: 0.45 }); add(E.casa0, 'ding', { vol: 0.6, tono: 1.2 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc, 'pop', { vol: 0.3, tono: 0.7 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.2) add(ini, 'stamp', { vol: 0.5 }); });
  add(E.link + 0.05, 'tap', { vol: 0.75 }); add(E.accedi, 'pop', { vol: 0.55 }); add(E.accedi + 0.12, 'tap', { vol: 0.75 });
  for (let k = 0; k < EMAIL.length; k++) add(E.email - 0.6 + k / EMAIL.length, 'tick', { vol: 0.2, tono: 1 + (k % 5) * 0.06 });
  add(E.codice3 - 0.1, 'ding', { vol: 0.55, tono: 1.2 });
  add(E.commenti - 0.1, 'pop', { vol: 0.6, tono: 1.1 }); add(E.post - 0.4, 'select', { vol: 0.4 });
  add(E.tua5 - 0.4, 'ding', { vol: 0.65, tono: 1.3 }); add(E.tua5 - 0.35, 'scintilla', { vol: 0.45 });
  [0.3, 0.6, 0.9].forEach((d, i) => add(E.personaggio + d, 'pop', { vol: 0.45, tono: 1 + i * 0.12 }));
  for (const sc of scene) if (sc.anda !== false) for (let x = sc.t0 + 0.1; x < sc.t1 - 0.05; x += 0.27) add(x, 'tap', { vol: 0.18, tono: 0.78 });
  add(E.tocchi + 0.45, 'tap', { vol: 0.75 });
  NUOVI.forEach((_, i) => add(E.arredi - 0.1 + i * 0.17, 'pop', { vol: 0.42, tono: 0.95 + i * 0.05 }));
  add(E.sposti, 'whoosh', { vol: 0.35, dur: 0.4 }); add(E.pavimento, 'select', { vol: 0.5, tono: 1.1 }); add(E.pareti, 'select', { vol: 0.5, tono: 1.25 });
  add(E.salva + 0.25, 'ding', { vol: 0.6, tono: 1.3 });
  add(E.account, 'coin', { vol: 0.4 }); add(E.tutti - 0.1, 'pop', { vol: 0.5 });
  add(E.crediti, 'coin', { vol: 0.75 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.crediti + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  [0, 1, 2, 3].forEach(i => add(E.sblocchi - 0.1 + i * 0.2, 'pop', { vol: 0.45, tono: 1 + i * 0.08 }));
  add(p(11) + 0.2, 'pop', { vol: 0.5, tono: 1.05 }); add(p(11) + 0.4, 'pop', { vol: 0.5, tono: 1.2 });
  [E.abita, E.citta11].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.08, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.citta11 + 0.1, 'whoosh', { vol: 0.6, dur: 0.5 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

function scegliCasa() {
  const cs = L.casas.map(i => D.casas[i]).filter(c => c.livello <= 3 && !c.carica).sort((a, b) => a.lote - b.lote);
  return cs[Math.min(5, cs.length - 1)];
}
async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  L = D.luoghi.find(l => l.nome === R.citta);
  L.hc = citta.dadosCidade(L).hc;
  CASA = scegliCasa(); citta.posCasa(CASA);
  omini = PG.map(pg => { const o = costruisci(pg, H); o.visible = false; mappa.scene.add(o); return o; });
  montarInterno();
  const f = frente(CASA), yawCasa = -Math.PI / 2 + f.lado * 0.45, olhaCasa = f.lado > 0 ? Math.PI : 0;
  const rua = { A: { x: L.x - 0.4 * QW, z: L.z - 1.5 * QH }, B: { x: L.x + 0.35 * QW, z: L.z - 1.5 * QH } };
  scene = [
    { t0: p(5), t1: p(6), A: { x: CASA.x - LOTE * 1.2, z: f.z }, B: { x: CASA.x, z: f.z }, yaw: yawCasa, pop: p(5) + 0.05 },
    { t0: p(6), t1: E.passeggi - 0.05, A: { x: CASA.x, z: f.z }, B: { x: CASA.x, z: f.z }, anda: false, primo: true, ang0: Math.PI / 2 - 0.35 },
    { t0: E.passeggi - 0.05, t1: p(7), ...rua, yaw: -Math.PI / 2 + 0.3 },
    { t0: p(7), t1: E.entri, A: { x: CASA.x - LOTE * 0.5, z: f.z }, B: { x: CASA.x, z: f.z }, yaw: yawCasa, olha: olhaCasa, anda: false },
  ];
  TAGLI = [p(1), p(2), p(5), p(6), E.passeggi - 0.05, p(7), E.entri - 0.05, p(10), p(11)];
  IMP = [E.tua5 - 0.4, E.salva + 0.25, E.crediti];
  $('#monete').innerHTML = MONETE.map(m => `<i>${m.em}</i>`).join('');
  stampi = [
    ['🔑 DA <span class="g">OGGI</span>', 230, 140, E.entrare - 0.05, p(1), -3],
    ['👇 TI FACCIO<br><span class="g">VEDERE COME</span>', 1000, 104, p(1) + 0.05, p(2), 3],
    ['🔒 NIENTE <span class="g">PASSWORD</span>', 1060, 100, E.password - 0.05, p(4), -3],
    ['✨ SI SALVA <span class="g">DA SOLO</span>', 1060, 100, E.salva + 0.25, p(9), 3],
    ['💾 SUL TUO <span class="g">ACCOUNT</span>', 1060, 100, E.account - 0.1, E.tutti - 0.1, -3],
    ['🎁 <span class="g">GRATIS</span>', 1060, 120, E.gratis - 0.05, E.sblocchi - 0.1, 3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  toques = [[E.link + 0.05, () => centro($('#bio .lk'))], [E.accedi + 0.12, () => centro($('#accedi span'))], [E.tocchi + 0.45, () => centro($('#carta em'))], [E.abita, () => centro($('#contatti .r em'))], [E.citta11, () => centro($$('#contatti .r em')[1])]];
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const d = document.createElement('div');
      d.className = 'forte';
      d.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      d.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(d);
    }
    for (const x of ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#monete', '#editor', '#accedi', '#casa', '#chiave', '#luce', '#buio', '#bio', '#tel', '#ig', '#ok', '#carta', '#salvata', '#visita', '#negozio', '#coriandoli']) $(x) && ($(x).style.display = 'none');
  }
  console.log(`dati ${D.snap.dati_fino} · ${L.nome} · casa demo lote ${CASA.lote} liv ${CASA.livello}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
