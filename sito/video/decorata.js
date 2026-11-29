// Reel 52 "decorata" (15/11): novità della casa decorata. Una casetta diventa d'oro (gancio); la mappa 3D, ogni casa una persona;
// decora la tua: 5 colori di squadra, oro, neon, corona, fuochi (giorno → notte); NOVITÀ: +50 punti, 30 giorni, meno di un caffè
// a settimana; non contano per le elezioni, vince chi gioca; manda a un amico che si merita un regalo (casa con palloncini).
// Le case della dimostrazione sono in un isolato di Roma, senza nessun @ vero. Usa lo stesso decori.js del sito.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa, COR_MAR } from '../js/mappa.js';
import { Citta, DIST_CIDADE, LOTE, posLote } from '../js/citta.js';
import { ALTURA_NIVEL } from '../js/modelli.js';
import { Decori, SQUADRE } from '../js/decori.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const conta = (t, ini, dur, v, de = 0) => de + (v - de) * (1 - Math.pow(1 - fase(t, ini, dur), 3));
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);

let D, mappa, citta, decori, R, E, chaves, punti, quadra, stampi = [], etichette = [];
const GIORNO = { mar: new THREE.Color(COR_MAR), terra: new THREE.Color('#ffffff'), ceu: 2.3, sol: 2.4, ceuC: new THREE.Color('#ffffff'), solC: new THREE.Color('#fff1dc') };
const NOTTE = { mar: new THREE.Color('#1B2E55'), terra: new THREE.Color('#7381A8'), ceu: 1.1, sol: 0.7, ceuC: new THREE.Color('#B9C6FF'), solC: new THREE.Color('#A9BBFF') };
const TRAMONTO = { mar: new THREE.Color('#E58A5C'), terra: new THREE.Color('#FFD2B0'), ceu: 1.9, sol: 2.1, ceuC: new THREE.Color('#FFC6A0'), solC: new THREE.Color('#FF9A55') };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: mappa · decora la tua · novità · +50 · 30 giorni · caffè · elezioni · vince chi gioca · manda
const TAGLI = () => [E.p1, E.p2, E.p4, E.p5, E.p6, E.p7, E.p8, E.p9, E.p10].map(x => x - 0.1);
const SQ = i => E.colori + i * (E.squadra + 0.35 - E.colori) / 5;
const IMPACTOS = () => [E.doro0, E.oro + 0.25, E.fuochi, E.novita, E.cinquanta + 0.4, E.trenta, E.caffe, E.non, E.gioca];

function ceu(k) {
  const a = k < 0.5 ? GIORNO : TRAMONTO, b = k < 0.5 ? TRAMONTO : NOTTE, s = k < 0.5 ? k * 2 : (k - 0.5) * 2;
  const c = a.mar.clone().lerp(b.mar, s);
  mappa.scene.background.copy(c); mappa.scene.fog.color.copy(c); mappa.mar.material.color.copy(c);
  mappa.matTerreno.color.copy(a.terra.clone().lerp(b.terra, s));
  mappa.ceu.intensity = a.ceu + (b.ceu - a.ceu) * s; mappa.ceu.color.copy(a.ceuC.clone().lerp(b.ceuC, s));
  mappa.sol.intensity = a.sol + (b.sol - a.sol) * s; mappa.sol.color.copy(a.solC.clone().lerp(b.solC, s));
  mappa.notte = k > 0.6;
  citta.grupoNotte.visible = k > 0.6;
}

// uma bolinha branca por cidade (cena da mappa)
function criarPontos() {
  const n = D.luoghi.length, pos = new Float32Array(n * 3);
  D.luoghi.forEach((l, i) => pos.set([l.x, mappa.altura(l.x, l.z) + 0.03, l.z], i * 3));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { escala: { value: 1920 / (2 * Math.tan(mappa.camera.fov * Math.PI / 360)) } },
    vertexShader: `uniform float escala; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(0.04 * escala / -mv.z, 9.0, 13.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(d > 0.62 ? vec3(0.08, 0.13, 0.2) : vec3(1.0, 0.86, 0.35), 1.0);
      #include <colorspace_fragment>
    }`,
  });
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false; p.renderOrder = 5;
  mappa.scene.add(p);
  return p;
}

// ---------- isolato di dimostrazione ----------
function scegliQuadra() {
  const l = D.luoghi.find(x => x.nome === R.vetrina), porLote = new Map(l.casas.map(i => [D.casas[i].lote, D.casas[i]]));
  for (let b = 2; b < 200; b++) {
    const cs = Array.from({ length: 8 }, (_, s) => porLote.get(b * 8 + s));
    if (cs.every(c => c && c.livello <= 7) && cs.filter(c => c.livello >= 1).length >= 4) {
      cs.forEach(c => citta.posCasa(c));
      const x = cs.reduce((a, c) => a + c.x, 0) / 8, z = cs.reduce((a, c) => a + c.z, 0) / 8;
      return { l, cs, x, z, squadre: [cs[4], cs[5], cs[6], cs[7], cs[3]], oro: cs[1], regalo: cs[0] };
    }
  }
  throw new Error(`sem quadra completa em ${R.vetrina}`);
}
const stato = new Map();
function decorazioni(t) {
  const q = quadra, voglio = new Map();
  q.squadre.forEach((c, i) => { if (t >= SQ(i)) voglio.set(c, { squadra: SQUADRE[i].id, extra: [] }); });
  const ex = [['oro', E.doro0], ['neon', E.neon], ['corona', E.corona], ['fuochi', E.fuochi]].filter(([, ti]) => t >= ti).map(([k]) => k);
  if (ex.length) voglio.set(q.oro, { squadra: null, extra: ex });
  if (t >= E.manda) voglio.set(q.regalo, { squadra: null, extra: t >= E.regalo ? ['palloncini', 'cornice'] : ['palloncini'] });
  for (const c of [...q.squadre, q.oro, q.regalo]) {
    const s = voglio.get(c) ?? { squadra: null, extra: [] }, k = JSON.stringify(s);
    if (stato.get(c) === k) continue;
    stato.set(c, k);
    decori.disegna(c, { squadra: s.squadra, extra: new Set(s.extra) }, c === q.regalo && s.extra.length ? 'il_tuo_nome' : null);
  }
  for (const a of decori.attive.values()) a.anima(t * 1000);
}

// ---------- câmera ----------
function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, az: 0, giu: 0 };
  const P = (o, k = {}) => ({ x: o.x, z: o.z, ...k });
  const azF = c => (posLote(c.lote).rot === 0 ? 0 : Math.PI);
  const q = quadra, qa = azF(q.squadre[0]), qo = azF(q.oro), T = TAGLI();
  const sq = { x: q.squadre.reduce((a, c) => a + c.x, 0) / 5, z: q.squadre.reduce((a, c) => a + c.z, 0) / 5 };
  const O = q.oro.pos, G = q.regalo.pos;
  const lista = [
    [0, P(O, { dist: 0.36, az: qo + 0.1, giu: 0.05 })], [T[0] - 0.01, P(O, { dist: 0.27, az: qo + 0.6, giu: 0.05 })],
    [T[0], { ...paese, dist: dP * 1.02 }], [E.ogni - 0.05, { ...paese, dist: dP * 0.94 }],
    [E.persona + 0.15, P(q, { dist: 0.7, az: qa + 0.2, giu: 0.12 })], [T[1] - 0.01, P(q, { dist: 0.62, az: qa + 0.45, giu: 0.1 })],
    [T[1], P(sq, { dist: 0.68, az: qa - 0.1, giu: 0.06 })], [E.colori - 0.05, P(sq, { dist: 0.6, az: qa + 0.25, giu: 0.06 })],
    [E.squadra + 0.45, P(sq, { dist: 0.62, az: qa + 0.6, giu: 0.06 })], [E.oro - 0.2, P(sq, { dist: 0.6, az: qa + 0.7, giu: 0.06 })],
    [E.oro + 0.15, P(O, { dist: 0.3, az: qo + 0.35, giu: 0.06 })], [E.corona, P(O, { dist: 0.3, az: qo + 0.75, giu: 0.06 })],
    [E.fuochi, P(O, { dist: 0.42, az: qo + 1.0, giu: 0.16 })], [T[2] - 0.01, P(O, { dist: 0.46, az: qo + 1.25, giu: 0.18 })],
  ];
  // novità … vince chi gioca: a casa d'oro de noite, um ângulo novo a cada corte (embaixo dos cartões)
  for (let i = 2; i < 8; i++) {
    const az = qo + 1.6 + (i - 2) * 0.7;
    lista.push([T[i], P(O, { dist: 0.62, az, giu: 0.14 })], [T[i + 1] - 0.01, P(O, { dist: 0.56, az: az + 0.35, giu: 0.14 })]);
  }
  lista.push([T[8], P(G, { dist: 0.42, az: qo + 0.2, giu: 0.14 })], [R.durata, P(G, { dist: 0.36, az: qo - 0.3, giu: 0.14 })]);
  let ant = {};
  chaves = lista.sort((a, c) => a[0] - c[0]).map(([t, k]) => { ant = { ...ant, ...k }; return { t, k: { ...ant } }; });
}
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (p, q) => p + (q - p) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const dxz = Math.hypot(B.x - A.x, B.z - A.z), fecha = B.dist < A.dist;
  const sxz = dxz > 20 ? (fecha ? suave(clamp((t - a.t) / ((b.t - a.t) * 0.55))) : suave(clamp((t - a.t - (b.t - a.t) * 0.45) / ((b.t - a.t) * 0.55)))) : s;
  const tremor = IMPACTOS().reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.012 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = A.x + (B.x - A.x) * sxz, z = A.z + (B.z - A.z) * sxz;
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
  return dist;
}

// ---------- textos ----------
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }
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
  if (k <= 0 || k >= 1) return false;
  tc.style.left = `${alvo.x}px`; tc.style.top = `${alvo.y}px`;
  tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
  return true;
}
const MONETE = Array.from({ length: 12 }, (_, i) => ({ x: 80 + ((i * 337) % 900), atraso: (i % 6) * 0.08, em: i % 3 ? '💰' : '⭐' }));

function quadro(t) {
  const dist = camera(t), T = TAGLI();
  punti.visible = dist > DIST_CIDADE * 0.55;
  // dia; pôr do sol no neon; noite nos fogos (e nos cartões); amanhece no presente
  const k = R.copertina ? 1 : suave(fase(t, E.neon - 0.1, E.fuochi - E.neon + 0.1)) * (1 - suave(fase(t, T[8], 0.6)));
  ceu(k);
  decorazioni(t);
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = [E.doro0, E.oro + 0.25, E.cinquanta + 0.4].some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  for (const e of etichette) {
    const vis = t >= e.ini && t < e.fim;
    if (!vis) { e.el.style.opacity = '0'; continue; }
    const pos = e.pos(), p = projetar(pos.x, pos.y, pos.z);
    const s = ressalto(fase(t, e.ini, 0.32)) * (1 - fase(t, e.fim - 0.2, 0.2));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s})`;
  }
  // NOVITÀ
  const nv = $('#novita'), sn = ressalto(fase(t, E.novita - 0.05, 0.3));
  nv.style.opacity = t >= E.novita - 0.05 && t < T[3] ? String(1 - fase(t, T[3] - 0.2, 0.2)) : '0';
  nv.style.transform = `scale(${t < E.novita + 0.05 ? 1.5 - 0.5 * sn : 1 + 0.03 * Math.sin((t - E.novita) * 8)}) rotate(-5deg)`;
  // +50 punti
  const pt = $('#pts');
  mostrar(pt, t, T[3] + 0.05, T[4]);
  const v50 = Math.round(conta(t, E.cinquanta - 0.15, 0.6, R.punti));
  pt.querySelector('.big').textContent = `+${v50}`;
  pt.querySelector('.big').style.transform = `scale(${batida(t, E.cinquanta + 0.45)})`;
  pt.querySelector('.barra i').style.width = `${(100 * v50) / R.punti}%`;
  [...$('#monete').children].forEach((el, i) => {
    const m = MONETE[i], dt = t - E.cinquanta - m.atraso, vis = dt > 0 && dt < 1.5 && t < T[4];
    el.style.opacity = vis ? String(1 - fase(dt, 1.1, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${m.x}px, ${-100 + dt * dt * 900}px) rotate(${dt * 200}deg)`;
  });
  // 30 giorni
  const cl = $('#cal');
  mostrar(cl, t, T[4] + 0.05, T[5]);
  cl.querySelector('.big').textContent = String(Math.max(1, Math.round(conta(t, E.resta, E.trenta + 0.1 - E.resta, R.giorni, 1))));
  cl.querySelector('.big').style.transform = `scale(${batida(t, E.trenta + 0.1)})`;
  // caffè
  const cf = $('#caffe');
  mostrar(cf, t, T[5] + 0.05, T[6]);
  cf.querySelector('.em').style.transform = `rotate(${6 * Math.sin(t * 6)}deg) scale(${batida(t, E.caffe)})`;
  const pr = cf.querySelector('.prezzo');
  if (t >= E.settimana) pulo(pr, t, E.settimana, `scale(${batida(t, E.settimana + 0.25)})`); else pr.style.opacity = '0';
  // elezioni: não contam
  const ur = $('#urna');
  mostrar(ur, t, T[6] + 0.05, T[7]);
  const no = ur.querySelector('.no'), kn = ressalto(fase(t, E.non, 0.3));
  no.style.opacity = t >= E.non ? '1' : '0';
  no.style.transform = `scale(${t < E.non + 0.1 ? 1.6 - 0.6 * kn : 1})`;
  // share
  const ct = $('#contatti');
  mostrar(ct, t, T[8] + 0.05, R.durata - 0.3, 30);
  const rows = [...ct.querySelectorAll('.r')], evR = [T[8] + 0.3, T[8] + 0.55], evI = [E.amico, E.regalo];
  let toc = false;
  rows.forEach((r, i) => {
    if (t >= evR[i]) pulo(r, t, evR[i]); else r.style.opacity = '0';
    const em = r.querySelector('em'), ok = t >= evI[i] + 0.12;
    em.textContent = ok ? 'INVIATO ✅' : 'INVIA';
    em.style.background = ok ? '#2E9B55' : '#3FA9F5';
    em.style.transform = `scale(${batida(t, evI[i] + 0.12)})`;
    const re = em.getBoundingClientRect();
    if (t >= T[8] && !toc) toc = tocco(t, evI[i], { x: re.left + re.width / 2, y: re.top + re.height / 2 });
  });
  if (!toc) $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.regalo + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'ding', { vol: 0.45, tono: 1.3 }); add(0.05, 'pop', { vol: 0.5 });
  // gancho: a casa vira ouro
  add(E.diventata - 0.3, 'riser', { dur: 0.75, vol: 0.5 });
  add(E.doro0 - 0.03, 'coin', { vol: 0.8 }); add(E.doro0, 'scintilla', { vol: 0.6 }); add(E.doro0 + 0.05, 'ding', { vol: 0.55, tono: 1.5 });
  for (let k = 0; k < 5; k++) add(E.doro0 + 0.12 + k * 0.08, 'tick', { vol: 0.3, tono: 1.6 + k * 0.1 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(T[0] + 0.05, 'whoosh', { vol: 0.7, dur: 1.2, giu: true }); add(E.ogni - 0.05, 'whoosh', { vol: 0.6, dur: 1.0 }); add(E.persona, 'pop', { vol: 0.55, tono: 1.1 });
  add(E.decorare - 0.05, 'stamp', { vol: 0.7 });
  add(E.colori - 0.05, 'pop', { tono: 1.05 });
  for (let i = 0; i < 5; i++) { add(SQ(i) - 0.02, 'select', { tono: 0.9 + i * 0.1 }); add(SQ(i) + 0.06, 'pop', { vol: 0.55, tono: 0.8 + i * 0.12 }); }
  add(E.oro + 0.2, 'coin', { vol: 0.7 }); add(E.oro + 0.28, 'ding', { vol: 0.5, tono: 1.5 });
  add(E.neon - 0.03, 'select', { tono: 1.4 }); add(E.neon + 0.06, 'ding', { vol: 0.4, tono: 1.8 });
  add(E.corona - 0.03, 'flap', { vol: 0.6 }); add(E.corona + 0.05, 'ding', { vol: 0.5, tono: 1.3 });
  add(E.fuochi - 0.05, 'boom', { vol: 0.75 });
  for (let k = 0; k < 6; k++) add(E.fuochi + 0.15 + k * 0.22, 'pop', { vol: 0.42, tono: 0.7 + ((k * 3) % 5) * 0.12 });
  // novità (silêncio curto antes)
  add(E.novita - 0.05, 'boom', { vol: 0.9 }); add(E.novita, 'stamp', { vol: 1 }); add(E.novita + 0.08, 'vento', { dur: 1.0 });
  // +50
  add(T[3] + 0.05, 'pop', { vol: 0.55 });
  for (let t = E.cinquanta - 0.15, j = 0; t < E.cinquanta + 0.45; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + j * 0.06 });
  add(E.cinquanta + 0.4, 'coin', { vol: 0.75 }); add(E.cinquanta + 0.42, 'scintilla', { vol: 0.55 });
  for (let k = 0; k < 6; k++) add(E.cinquanta + 0.1 + k * 0.1, 'coin', { vol: 0.25, tono: 1.1 + k * 0.08 });
  // 30 giorni
  add(T[4] + 0.05, 'flap', { vol: 0.6 });
  for (let t = E.resta, j = 0; t < E.trenta + 0.1; t += 0.06, j++) add(t, 'flap', { vol: 0.18, tono: 1 + (j % 5) * 0.06 });
  add(E.trenta + 0.1, 'stamp', { vol: 0.8 });
  // caffè
  add(T[5] + 0.05, 'pop', { vol: 0.55 }); add(E.caffe, 'ding', { vol: 0.55, tono: 1.2 }); add(E.settimana, 'coin', { vol: 0.6 });
  // elezioni
  add(T[6] + 0.05, 'pop', { vol: 0.55 }); add(E.non - 0.04, 'stamp', { vol: 0.85 }); add(E.elezioni, 'pop', { vol: 0.4, tono: 0.7 });
  // vince chi gioca
  add(T[7] + 0.05, 'stamp', { vol: 0.75 }); add(E.vince, 'ding', { vol: 0.55, tono: 1.2 }); add(E.gioca, 'scintilla', { vol: 0.5 });
  // manda
  add(T[8] + 0.05, 'select', { vol: 0.5 }); add(T[8] + 0.3, 'pop', { vol: 0.5, tono: 1.05 }); add(T[8] + 0.55, 'pop', { vol: 0.5, tono: 1.2 });
  for (let k = 0; k < 5; k++) add(E.manda + 0.05 + k * 0.1, 'pop', { vol: 0.35, tono: 1.0 + k * 0.1 });
  [E.amico, E.regalo].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.12, 'ding', { vol: 0.55, tono: 1.2 + i * 0.1 }); });
  add(E.regalo + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  decori = new Decori(D, mappa, citta, null);
  punti = criarPontos();
  quadra = scegliQuadra();
  quadra.oro.pos = citta.posCasa(quadra.oro); quadra.regalo.pos = citta.posCasa(quadra.regalo);
  $('#monete').innerHTML = MONETE.map(m => `<i>${m.em}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['👀 GUARDA QUESTA <span class="g">CASA</span>', 230, 92, -1, E.diventata - 0.05, -3],
    ['✨ DIVENTATA<br><span class="g">D’ORO!</span>', 200, 130, E.diventata, T[0], 3],
    ['🗺️ MAPPA 3D<br><span class="g">D’ITALIA</span>', 230, 110, T[0] + 0.05, E.ogni - 0.05, -3],
    ['🏠 = 👤<br>UNA PERSONA <span class="g">VERA</span>', 220, 100, E.ogni, T[1], 3],
    ['🎨 DECORA LA <span class="g">TUA!</span>', 230, 120, E.decorare - 0.05, E.colori - 0.05, -3],
    ['⚽ I COLORI DELLA<br><span class="g">TUA SQUADRA</span>', 200, 96, E.colori - 0.05, E.oro - 0.05, 3],
    ['✨ CASA <span class="g">D’ORO</span>', 220, 120, E.oro - 0.05, E.neon - 0.05, -3],
    ['🌈 <span class="r">NEON</span>', 220, 140, E.neon - 0.05, E.corona - 0.05, 3],
    ['👑 <span class="g">CORONA</span>', 220, 140, E.corona - 0.05, E.fuochi - 0.05, -3],
    ['🎆 FUOCHI<br><span class="g">D’ARTIFICIO!</span>', 200, 120, E.fuochi - 0.05, T[2], 3],
    ['🏆 QUI VINCE<br><span class="g">CHI GIOCA</span>', 300, 130, T[7] + 0.05, T[8], -3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  // nome do time em cima de cada casa (sem @); presente com nomes de exemplo, como no site
  const novaEt = (html, cls) => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; $('#etichette').appendChild(el); return el; };
  quadra.squadre.forEach((c, i) => {
    const sq = SQUADRE[i];
    etichette.push({ el: novaEt(`<div class="box" style="background:linear-gradient(90deg,${sq.muro} 0 50%,${sq.tetto} 50%)"><b>${esc(sq.nome.toUpperCase())}</b></div><div class="freccia"></div>`, 'cartello sq'),
      pos: () => ({ x: c.x, y: c.y + ALTURA_NIVEL[c.livello] * LOTE + LOTE * 0.5, z: c.z }), ini: SQ(i) - 0.02, fim: E.oro - 0.1 });
  });
  // gancho: seta em cima da casa que vai virar ouro
  const qo = quadra.oro;
  etichette.push({ el: novaEt('<div class="box"><b>👇 QUESTA</b></div><div class="freccia"></div>', 'cartello'),
    pos: () => ({ x: qo.x, y: qo.y + (ALTURA_NIVEL[qo.livello] + 0.15) * LOTE, z: qo.z }), ini: -1, fim: E.doro0 + 0.1 });
  const rg = quadra.regalo;
  etichette.push({ el: novaEt('<div class="box"><b>@il_tuo_amico</b><small>🎁 da @il_tuo_nome · +50 ⭐</small></div><div class="freccia"></div>', 'cartello regalo'),
    pos: () => ({ x: rg.x, y: rg.y + (ALTURA_NIVEL[rg.livello] * 0.75 + 0.75) * LOTE, z: rg.z }), ini: E.amico - 0.05, fim: R.durata + 1 });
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
    for (const x of ['#stampi', '#etichette', '#fisso', '#tocco', '#novita', '#pts', '#cal', '#caffe', '#urna', '#monete', '#contatti', '#aereo']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · quadra ${quadra.l.nome} lotti ${quadra.cs[0].lote}-${quadra.cs[7].lote}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
