// Reel 53 "presidente7" (15/11, spoglio): una settimana fa topaiaa non aveva nemmeno una casa; stasera è il nuovo Presidente (Avellino, 7.529,
// +5.401 solo oggi). 2° Vincenzo (Villa Literno), Andrea (primo fino a ieri) scivola al 4°. Si riparte da zero; manda all'amico che vorresti Presidente.
// Gancho: il lotto vuoto ad Avellino; su "stasera" spunta la casa (livello 14) con fascia e cupola del Presidente (decori.js).
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, DIST_CIDADE, LOTE, posLote } from '../js/citta.js';
import { ALTURA_NIVEL } from '../js/modelli.js';
import { Decori } from '../js/decori.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const conta = (t, ini, dur, v, de = 0) => de + (v - de) * (1 - Math.pow(1 - fase(t, ini, dur), 3));
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);

let D, mappa, citta, decori, R, E, chaves, punti, stampi = [], etichette = [], P, V, A;   // P/V/A: { casa, pos, h }

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: stasera · mappa · domenica · Avellino · 7.529 · classifica · Andrea · zero · tu · manda
const TAGLI = () => [E.p1, E.p2, E.p3, E.p4, E.p5, E.p6, E.p7, E.p8, E.p9, E.p10].map(x => x - 0.1);
const IMPACTOS = () => [E.stasera, E.presidente1, E.governa, E.avellino, E.n7529 + 1.1, E.n5000, E.secondo + 0.5, E.scivola, E.zero, E.tu];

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

// a casa do Presidente: lote vazio antes de "stasera"; depois aparece com a decoração do cargo
let statoPres = null;
function casaPres(t) {
  const vuoto = t < E.stasera && !R.copertina, k = vuoto ? 'v' : 'p';
  if (statoPres !== k) {
    statoPres = k;
    const c = citta, l = D.luoghi[P.casa.luogo];
    decori.disegna(P.casa, { squadra: null, extra: new Set() });
    if (vuoto) { c.nascoste.add(P.casa.conta); c.cache.delete(l.id); c.ultimo = null; c.atualizar(true); }
    else decori.disegna(P.casa, decori.unisci(P.casa.conta, { squadra: null, extra: new Set() }));
  }
  for (const a of decori.attive.values()) a.anima(t * 1000);
}

// ---------- câmera ----------
function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (d, az = 0) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * d, az, giu: 0 });
  const H = (o, f, az, giu = 0.06) => ({ x: o.pos.x, z: o.pos.z, dist: o.d * f, az, giu });
  const azF = c => (posLote(c.lote).rot === 0 ? 0.5 : Math.PI + 0.5);
  const T = TAGLI(), a0 = azF(P.casa), aV = azF(V.casa), aA = azF(A.casa);
  const lista = [
    [0, H(P, 0.85, a0 - 0.2)], [T[0] - 0.01, H(P, 0.72, a0 + 0.1)],
    [T[0], H(P, 1.25, a0 + 0.5, 0.1)], [T[1] - 0.01, H(P, 1.05, a0 + 1.0, 0.1)],
    [T[1], paese(1.02)], [T[2] - 0.01, paese(0.92, 0.08)],
    [T[2], paese(0.96, -0.1)], [T[3] - 0.01, paese(0.9, 0.05)],
    [T[3], paese(0.92)], [E.avellino + 0.35, H(P, 1.4, a0 + 1.4, 0.1)], [T[4] - 0.01, H(P, 1.25, a0 + 1.7, 0.1)],
    [T[4], H(P, 1.5, a0 + 2.3, 0.14)], [T[5] - 0.01, H(P, 1.35, a0 + 2.8, 0.14)],
    [T[5], H(V, 1.5, aV + 0.3, 0.14)], [T[6] - 0.01, H(V, 1.35, aV + 0.8, 0.14)],
    [T[6], H(A, 1.5, aA - 0.3, 0.14)], [T[7] - 0.01, H(A, 1.35, aA + 0.2, 0.14)],
    [T[7], paese(1.0, 0.1)], [T[8] - 0.01, paese(0.94, -0.05)],
    [T[8], paese(0.96, -0.12)], [T[9] - 0.01, paese(0.88, 0.06)],
    [T[9], H(P, 1.6, a0 + 3.4, 0.14)], [R.durata, H(P, 1.4, a0 + 3.9, 0.14)],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A_ = a.k, B = b.k, l = (p, q) => p + (q - p) * s;
  const dist = Math.exp(l(Math.log(A_.dist), Math.log(B.dist)));
  const dxz = Math.hypot(B.x - A_.x, B.z - A_.z), fecha = B.dist < A_.dist;
  const sxz = dxz > 20 ? (fecha ? suave(clamp((t - a.t) / ((b.t - a.t) * 0.55))) : suave(clamp((t - a.t - (b.t - a.t) * 0.45) / ((b.t - a.t) * 0.55)))) : s;
  const tremor = IMPACTOS().reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.012 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A_.az, B.az) + tremor, giu = l(A_.giu, B.giu), x = A_.x + (B.x - A_.x) * sxz, z = A_.z + (B.z - A_.z) * sxz;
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
const CORI = Array.from({ length: 36 }, (_, i) => ({ x: 30 + ((i * 197) % 1020), v: 500 + ((i * 53) % 400), r: (i * 47) % 360, cor: ['#CE2B37', '#FFC93C', '#3FA9F5', '#009246', '#FF7EB6', '#FFFFFF'][i % 6], d: (i % 9) * 0.04 }));
const MED = ['🥇', '🥈', '🥉', '4°'];

function podio(t) {
  const pd = $('#podio'), T = TAGLI();
  mostrar(pd, t, T[5] + 0.05, T[7], 30);
  if (t < T[5] || t >= T[7]) return;
  const k = suave(fase(t, E.secondo - 0.15, 0.7));
  pd.querySelector('.h').textContent = k < 0.5 ? '🏛️ CLASSIFICA · IERI' : '🏛️ CLASSIFICA FINALE';
  for (const el of pd.querySelectorAll('.rg')) {
    const id = el.dataset.id, a = R.ieri.indexOf(id), b = R.finale.indexOf(id), pos = a + (b - a) * k;
    el.style.top = `${90 + pos * 162}px`;
    el.style.zIndex = id === 'pres' ? '3' : id === 'andrea' ? '2' : '1';
    el.querySelector('b').textContent = MED[Math.round(pos)];
    const giu = id === 'andrea' && t >= E.scivola;
    el.classList.toggle('giu', giu);
    el.style.transform = `translateX(${giu && t < E.scivola + 0.8 ? Math.sin(t * 45) * 12 : 0}px) scale(${id === 'pres' ? batida(t, E.secondo + 0.55) : id === 'vincenzo' ? batida(t, E.vincenzo) : 1})`;
    if (id === 'andrea') el.querySelector('.v').textContent = giu ? '⬇️' : '';
  }
}

function quadro(t) {
  const dist = camera(t), T = TAGLI();
  punti.visible = dist > DIST_CIDADE * 0.55;
  casaPres(t);
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = [E.stasera, E.n7529 + 1.1].some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  for (const e of etichette) {
    const vis = e.vis(t);
    if (!vis) { e.el.style.opacity = '0'; continue; }
    const pos = e.pos(), p = projetar(pos.x, pos.y, pos.z);
    const s = ressalto(fase(t, e.ini(t), 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s})`;
  }
  // domenica 21:00
  const dm = $('#dom');
  mostrar(dm, t, T[2] + 0.05, T[3]);
  dm.querySelector('.big').style.transform = `scale(${batida(t, E.domenica)})`;
  dm.querySelector('.sub').style.transform = `scale(${batida(t, E.governa)})`;
  // 7.529
  const ct = $('#conta');
  mostrar(ct, t, T[4] + 0.05, T[5]);
  ct.querySelector('.big').textContent = num(conta(t, E.n7529 - 0.1, 1.2, R.pres_pts));
  ct.querySelector('.big').style.transform = `scale(${batida(t, E.n7529 + 1.1)})`;
  const og = $('#oggi');
  if (t >= E.n5000 - 0.05 && t < T[5]) pulo(og.querySelector('span'), t, E.n5000 - 0.05, `rotate(-3deg) scale(${batida(t, E.oggi)})`); else og.querySelector('span').style.opacity = '0';
  og.style.opacity = '1';
  podio(t);
  // coriandoli: no "stasera" e no fim da contagem
  [...$('#coriandoli').children].forEach((el, i) => {
    const c = CORI[i], ini = i % 2 ? E.stasera : E.n7529 + 1.1, dt = t - ini - c.d, vis = dt > 0 && dt < 1.8 && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 1.3, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${c.x + Math.sin(dt * 5 + i) * 40}px, ${-60 + dt * c.v}px) rotate(${c.r + dt * 400}deg)`;
  });
  // share
  const cn = $('#contatti');
  mostrar(cn, t, T[9] + 0.05, R.durata - 0.3, 30);
  const rows = [...cn.querySelectorAll('.r')], evR = [T[9] + 0.3, T[9] + 0.55], evI = [E.amico, E.presidente10];
  let toc = false;
  rows.forEach((r, i) => {
    if (t >= evR[i]) pulo(r, t, evR[i]); else r.style.opacity = '0';
    const em = r.querySelector('em'), ok = t >= evI[i] + 0.12;
    em.textContent = ok ? 'INVIATO ✅' : 'INVIA';
    em.style.background = ok ? '#2E9B55' : '#3FA9F5';
    em.style.transform = `scale(${batida(t, evI[i] + 0.12)})`;
    const re = em.getBoundingClientRect();
    if (t >= T[9] && !toc) toc = tocco(t, evI[i], { x: re.left + re.width / 2, y: re.top + re.height / 2 });
  });
  if (!toc) $('#tocco').style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.presidente10 + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'whoosh', { vol: 0.5, dur: 0.6 }); add(0.05, 'pop', { vol: 0.5 }); add(E.nemmeno, 'pop', { vol: 0.45, tono: 0.7 });
  for (let i = 0; i < 6; i++) add(0.5 + i * 0.55, 'tick', { vol: 0.25, tono: 1 + (i % 2) * 0.2 });
  // silêncio curto e a casa aparece
  add(E.stasera - 0.45, 'riser', { dur: 0.42, vol: 0.55 });
  add(E.stasera - 0.02, 'boom', { vol: 0.9 }); add(E.stasera, 'stamp', { vol: 0.95 }); add(E.stasera + 0.05, 'scintilla', { vol: 0.6 });
  for (let k = 0; k < 6; k++) add(E.stasera + 0.15 + k * 0.1, 'pop', { vol: 0.35, tono: 0.9 + k * 0.1 });
  add(E.presidente1, 'ding', { vol: 0.6, tono: 1.25 });
  T.slice(1).forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(T[1] + 0.05, 'whoosh', { vol: 0.6, dur: 1.0, giu: true }); add(E.persona, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.domenica, 'ding', { vol: 0.6, tono: 1.2 }); add(E.governa - 0.04, 'stamp', { vol: 0.8 });
  add(E.avellino - 0.3, 'whoosh', { vol: 0.6, dur: 0.6 }); add(E.avellino, 'select', { vol: 0.6 });
  add(E.n7529 - 0.1, 'riser', { dur: 1.2, vol: 0.4 });
  for (let t = E.n7529 - 0.1, j = 0; t < E.n7529 + 1.1; t += 0.06, j++) add(t, 'tick', { vol: 0.18, tono: 0.9 + (j % 16) * 0.05 });
  add(E.n7529 + 1.1, 'coin', { vol: 0.75 }); add(E.n7529 + 1.12, 'scintilla', { vol: 0.55 }); add(E.n7529 + 1.15, 'boom', { vol: 0.5 });
  add(E.n5000 - 0.05, 'stamp', { vol: 0.75 }); add(E.oggi, 'ding', { vol: 0.5, tono: 1.3 });
  add(T[5] + 0.05, 'pop', { vol: 0.55 }); add(E.secondo - 0.15, 'whoosh', { vol: 0.55, dur: 0.6 }); add(E.secondo + 0.5, 'flap', { vol: 0.6 });
  add(E.vincenzo, 'ding', { vol: 0.5, tono: 1.15 });
  add(E.andrea, 'pop', { vol: 0.5, tono: 0.9 }); add(E.scivola - 0.04, 'stamp', { vol: 0.75 }); add(E.scivola + 0.1, 'whoosh', { vol: 0.5, dur: 0.5, giu: true });
  add(E.quarto, 'pop', { vol: 0.45, tono: 0.6 });
  add(T[7] + 0.05, 'rullo', { dur: 0.9, vol: 0.35 }); add(E.zero - 0.04, 'stamp', { vol: 0.85 });
  add(T[8] + 0.05, 'ding', { vol: 0.5, tono: 1.1 }); add(E.tu - 0.04, 'boom', { vol: 0.6 }); add(E.tu, 'stamp', { vol: 0.85 });
  add(T[9] + 0.05, 'select', { vol: 0.5 }); add(T[9] + 0.3, 'pop', { vol: 0.5, tono: 1.05 }); add(T[9] + 0.55, 'pop', { vol: 0.5, tono: 1.2 });
  [E.amico, E.presidente10].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.12, 'ding', { vol: 0.55, tono: 1.2 + i * 0.1 }); });
  add(E.presidente10 + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  decori = new Decori(D, mappa, citta, null);
  punti = criarPontos();
  const casa = conta => { const c = D.porConta.get(conta); if (!c) throw new Error(`@${conta} não está no mapa`); const pos = citta.posCasa(c); const h = ALTURA_NIVEL[c.livello] * LOTE; return { casa: c, pos, h, d: 0.3 + h * 3.4 }; };
  P = casa(R.pres); V = casa(R.vincenzo); A = casa(R.andrea);
  const cid = o => esc(D.luoghi[o.casa.luogo].nome);
  // classifica
  const nomi = { pres: [`@${R.pres}`, cid(P), num(R.pres_pts)], vincenzo: ['Vincenzo', cid(V), ''], giuseppe: ['Giuseppe', 'Catanzaro', ''], andrea: ['Andrea', cid(A), ''] };
  $('#podio').insertAdjacentHTML('beforeend', R.finale.map(id => `<div class="rg ${id === 'pres' ? 'pres' : ''}" data-id="${id}"><b></b><div class="n">${esc(nomi[id][0])}<small>📍 ${nomi[id][1]}</small></div><div class="v">${nomi[id][2]}</div></div>`).join(''));
  $('#coriandoli').innerHTML = CORI.map(c => `<i style="background:${c.cor}"></i>`).join('');
  const T = TAGLI();
  stampi = [
    ['📅 UNA SETTIMANA FA…', 230, 100, -1, T[0], -3],
    ['👑 IL NUOVO<br><span class="g">PRESIDENTE!</span>', 200, 130, E.stasera, T[1], 3],
    ['🏠 = 👤<br>UNA PERSONA <span class="g">VERA</span>', 230, 100, E.mappa2, T[2], -3],
    ['📍 DA <span class="g">AVELLINO</span>', 230, 130, E.avellino - 0.05, T[4], 3],
    ['🔄 SI RIPARTE<br>DA <span class="g">ZERO</span>', 230, 130, T[7] + 0.05, T[8], -3],
    ['👑 IL PROSSIMO<br>PRESIDENTE?', 230, 110, T[8] + 0.05, T[9], 3],
    ['<span class="g">TU!</span>', 560, 260, E.tu - 0.05, T[9], -4],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  // rótulos sobre as casas
  const novaEt = (html, cls) => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; $('#etichette').appendChild(el); return el; };
  const topo = (o, extra = 0.4) => () => ({ x: o.pos.x, y: o.pos.y + o.h + LOTE * extra, z: o.pos.z });
  const janelas = (...js) => ({ vis: t => js.some(([a, b]) => t >= a && t < b), ini: t => (js.find(([a, b]) => t >= a && t < b) ?? js[0])[0] });
  etichette.push({ el: novaEt('<div class="box"><b>🚫 NESSUNA CASA</b><small>8 NOVEMBRE</small></div><div class="freccia"></div>', 'cartello vuoto'), pos: () => ({ x: P.pos.x, y: P.pos.y + LOTE * 0.3, z: P.pos.z }), ...janelas([-1, E.stasera]) });
  etichette.push({ el: novaEt(`<div class="box"><b>👑 @${esc(R.pres)}</b><small>PRESIDENTE · ${cid(P).toUpperCase()}</small></div><div class="freccia"></div>`, 'cartello'), pos: topo(P, 1.2), ...janelas([E.nuovo1, T[1]], [E.avellino, T[4]], [T[9], R.durata + 1]) });
  etichette.push({ el: novaEt(`<div class="box"><b>🥈 @${esc(R.vincenzo)}</b><small>${cid(V).toUpperCase()}</small></div><div class="freccia"></div>`, 'cartello'), pos: topo(V), ...janelas([E.vincenzo, T[6]]) });
  etichette.push({ el: novaEt(`<div class="box"><b>⬇️ 4° @${esc(R.andrea)}</b><small>${cid(A).toUpperCase()}</small></div><div class="freccia"></div>`, 'cartello rosso'), pos: topo(A), ...janelas([E.scivola, T[7]]) });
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
    for (const x of ['#stampi', '#etichette', '#fisso', '#tocco', '#dom', '#conta', '#oggi', '#podio', '#coriandoli', '#contatti', '#aereo']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · pres ${P.casa.conta} liv ${P.casa.livello} tot ${P.casa.tot} · V ${V.casa.tot} · A ${A.casa.tot}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
