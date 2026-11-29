// Reel 69 "cartellone" (per chi ha un'attività): impennata in bici davanti al cartellone libero di Roma («LA TUA PUBBLICITÀ QUI ·
// italiacasapercasa.com») → giri tutta l'Italia: a piedi, bici, Vespa (novità della passeggiata) → minimappa vera + navigatore →
// passi davanti ai negozi veri (Gabhub Roma, BOBO3DPRINT Genova, Vonde Monadi's Trivignano) → il tuo cartellone qui + sito →
// presto nuove stanze e mobili (casa dentro) → mandalo a chi ha un negozio → torna all'impennata (loop). NIENTE KAIROS VAPE.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, RUA, QW, QH, posLote } from '../js/citta.js';
import { costruisci, animaAcc } from '../js/personaggio.js';
import { costruisciVeicolo, SEDUTO } from '../js/veicoli.js';
import { Strade } from '../js/strade.js';
import { Minimappa, distTxt } from '../js/minimappa.js';
import { $, $$, clamp, suave, ressalto, fase, batida, legenda, mostrar, pulo, carimbo, criaCarimbi, velo, toque, centro, ceu, copertina, esc } from './kit.js';
import { creaCasa, camTutta, camStanza, disegnaCasa } from './kit-casa.js';

const H = LOTE * 0.3;
let D, mappa, citta, strade, mini, fintoPs, R, E, Lr, BB, RIDE, NEGS = [], omino, mezzi = {}, perno, IT, NUOVI = [], stampi = [], TAGLI = [], IMP = [], toques = [];
const p = i => E[`p${i}`];
const v3 = new THREE.Vector3();
const projetar = (x, y, z) => { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}

// rua em frente a um lote: z da rua e lado (+1/-1) para onde a fachada olha
const frente = o => { const rot = posLote(o.lote).rot, lado = rot === 0 ? 1 : -1; return { x: o.x, z: o.z + lado * (LOTE * 0.5 + RUA / 2), lado }; };
let ultimo = null;
function carregaPerto(L, x, z) {
  if (ultimo && ultimo.l === L && Math.hypot(ultimo.x - x, ultimo.z - z) < 0.2) return;
  ultimo = { l: L, x, z };
  mappa.alvo.set(x, L.hc, z); mappa.dist = 0.45;
  citta.atualizar(true);
}
function camRua() {
  const c = mappa.camera;
  c.fov = 58; c.near = 0.0015; c.far = 9; mappa.mar.visible = false;
  mappa.scene.fog.near = 0.5; mappa.scene.fog.far = 3.2;
}

// ---------- boneco + veículo ----------
function nascondi() { omino.visible = false; Object.values(mezzi).forEach(m => { m.visible = false; }); perno.visible = false; }
// mz: null (a pé) | 'bici' | 'vespa'; andou = distância percorrida (rodas, pedal, passos); pop = escala 0..1
function poni(L, x, z, dir, mz, andou, pop = 1) {
  const a = omino.userData, y = L.hc + 0.0009, s = Math.max(0.001, pop);
  omino.visible = true; omino.scale.setScalar(s); omino.rotation.set(0, dir, 0);
  if (mz) {
    const m = mezzi[mz], sed = SEDUTO[mz];
    m.visible = true; m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.set(0, dir, 0);
    for (const r of m.userData.ruote) r.rotation.x = andou / m.userData.raggio;
    omino.position.set(x + Math.sin(dir) * sed.z * H, y + sed.y * H * s, z + Math.cos(dir) * sed.z * H);
    const ped = sed.gambe === 'pedala' ? Math.sin(andou / (H * 0.4) * Math.PI) * 0.5 : 0;
    a.pe.rotation.x = -1.25 + ped; a.pd.rotation.x = -1.25 - ped; a.be.rotation.x = -1.1; a.bd.rotation.x = -1.1;
  } else {
    const fa = andou / (H * 0.55), sw = Math.sin(fa * Math.PI) * 0.7;
    omino.position.set(x, y + Math.abs(Math.sin(fa * Math.PI)) * H * 0.04, z);
    a.pe.rotation.x = sw; a.pd.rotation.x = -sw; a.be.rotation.x = -sw * 0.8; a.bd.rotation.x = sw * 0.8;
  }
}
// impennata: bici e boneco presos num pivô na roda de trás, que inclina; braço direito para cima
function impennata(t) {
  const L = Lr, dir = BB.dirBici, tilt = 0.42 + 0.07 * Math.sin(t * 3.2), b = mezzi.bici, sed = SEDUTO.bici;
  perno.visible = true; perno.position.set(BB.bx - Math.sin(dir) * 0.36 * H, L.hc + 0.0009, BB.bz - Math.cos(dir) * 0.36 * H);
  perno.rotation.set(-tilt, dir, 0, 'YXZ');
  b.visible = true; b.scale.setScalar(1); perno.add(b); b.position.set(0, 0, 0.36 * H); b.rotation.set(0, 0, 0);
  perno.add(omino); omino.visible = true; omino.scale.setScalar(1); omino.position.set(0, sed.y * H, (0.36 + sed.z) * H); omino.rotation.set(0, 0, 0);
  for (const r of b.userData.ruote) r.rotation.x = t * 2;
  const a = omino.userData;
  a.pe.rotation.x = -1.25; a.pd.rotation.x = -1.25; a.be.rotation.x = -1.1; a.bd.rotation.x = -2.9 + 0.25 * Math.sin(t * 6);
}
function solta() { if (omino.parent === perno) mappa.scene.add(omino); if (mezzi.bici.parent === perno) mappa.scene.add(mezzi.bici); perno.visible = false; }

// ---------- cenas ----------
// 0 e fim: impennata na frente do cartellone (câmera da rua, cartellone ao fundo)
function cenaCartellone(t, k = 0) {
  solta(); nascondi();
  carregaPerto(Lr, BB.x, BB.z); camRua();
  impennata(t);
  const c = mappa.camera, C = BB.cam, os = Math.sin(t * 0.4) * LOTE * 0.06 + k;
  c.fov = 60;
  c.position.set(C.x + C.rx * os, Lr.hc + LOTE * (0.36 + 0.02 * Math.sin(t * 0.5)), C.z + C.rz * os);
  c.lookAt(C.tx, Lr.hc + LOTE * 0.42, C.tz);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
}
// aproximação no cartellone (hai un'attività → il tuo cartellone qui)
function cenaZoom(t) {
  solta(); nascondi();
  carregaPerto(Lr, BB.x, BB.z); camRua();
  const k = suave(fase(t, p(6), p(9) - p(6) - 0.2)), n = BB.lado, c = mappa.camera;
  const d = LOTE * (1.17 + 0.5 * k), side = BB.sx * LOTE * (1.5 - 1.15 * k);
  c.fov = 62 - 4 * k;
  c.position.set(BB.x + side, Lr.hc + LOTE * (0.4 + 0.12 * k), BB.z + n * d);
  c.lookAt(BB.x + BB.sx * LOTE * 0.3 * (1 - k), Lr.hc + LOTE * (0.4 + 0.14 * k), BB.z);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
}
// percurso de bici/Vespa pela rua do Gabhub: velocidade muda conforme o veículo (posição = integral)
const mezzoEm = t => (t < E.piedi - 0.05 ? 'bici' : t < E.bici - 0.05 ? null : t < E.vespa - 0.05 ? 'bici' : 'vespa');
const velDi = mz => (mz === 'vespa' ? 3.2 : mz === 'bici' ? 2.2 : 0.9) * LOTE;
function distAte(t) { let s = 0; for (let x = p(1); x < t; x += 0.01) s += velDi(mezzoEm(x)) * Math.min(0.01, t - x); return s; }
function cenaGiro(t) {
  solta(); nascondi();
  // rua do centro de Roma (do lado da piazza), sempre dentro da cidade
  const s = distAte(t), x = RIDE.x0 + s, z = RIDE.z, L = Lr;
  carregaPerto(L, x, z); camRua();
  const mz = mezzoEm(t), troca = [E.piedi, E.bici, E.vespa].find(ti => t >= ti - 0.05 && t < ti + 0.3);
  const dir = Math.PI / 2;
  poni(L, x, z, dir, mz, s, troca ? ressalto(fase(t, troca - 0.05, 0.3)) : 1);
  const c = mappa.camera, yaw = dir + Math.PI + (0.36 + 0.06 * Math.sin(t * 0.6)), dd = LOTE * (mz === 'vespa' ? 1.9 : 1.7), al = LOTE * 1.15;
  c.position.set(x + Math.sin(yaw) * dd, L.hc + al, z + Math.cos(yaw) * dd);
  c.lookAt(x - Math.sin(yaw) * LOTE * 0.45, L.hc + H * 0.6, z - Math.cos(yaw) * LOTE * 0.45);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return { x, z, yaw, L };
}
// passa de Vespa na frente de uma loja
function cenaNegozio(t, N, t0, t1) {
  solta(); nascondi();
  const sg = N.sg ?? 1, k = clamp((t - t0) / (t1 - t0)), f = N.f, x = N.x - sg * LOTE * 1.7 + sg * LOTE * 2.0 * k, z = f.z, dir = sg > 0 ? Math.PI / 2 : -Math.PI / 2;
  carregaPerto(N.L, x, z); camRua();
  poni(N.L, x, z, dir, 'vespa', x * sg);
  const c = mappa.camera, yaw = dir + Math.PI + sg * f.lado * 0.22, dd = LOTE * 1.6;
  c.position.set(x + Math.sin(yaw) * dd, N.L.hc + LOTE * 1.45, z + Math.cos(yaw) * dd);
  c.lookAt(x - Math.sin(yaw) * LOTE * 0.5, N.L.hc + H * 0.8, z - Math.cos(yaw) * LOTE * 0.5);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return { x, z, yaw, L: N.L };
}

// ---------- quadro ----------
const NEG_T = () => { const a = p(4), b = p(6), d = (b - a) / 3; return [[a, a + d], [a + d, a + 2 * d], [a + 2 * d, b]]; };
function quadro(t) {
  ceu(mappa, citta, 0);
  let tags = '', pos = null, casa = false;
  if (t < p(1)) cenaCartellone(t);
  else if (t < p(4)) pos = cenaGiro(t);
  else if (t < p(6)) {
    const i = NEG_T().findIndex(([a, b]) => t >= a && t < b), [a, b] = NEG_T()[Math.max(0, i)], N = NEGS[Math.max(0, i)];
    pos = cenaNegozio(t, N, a, b);
    const q = projetar(N.x, N.L.hc + LOTE * 0.95, N.z);
    if (q.ok && t >= a + 0.12) {
      const kk = ressalto(fase(t, a + 0.12, 0.3));
      tags = `<div class="tg" style="left:${clamp(q.x, 300, 780).toFixed(0)}px;top:${clamp(q.y, 420, 1150).toFixed(0)}px;transform:translate(-50%,-100%) scale(${0.5 + 0.5 * kk})">🏪 ${esc(N.nome.length > 22 ? N.nome.replace(/ di .*/, '') : N.nome)}<small>📍 ${esc(N.L.nome)}</small></div>`;
    }
  } else if (t < p(9)) cenaZoom(t);
  else if (t < p(11)) casa = true;
  else cenaCartellone(t);
  // minimapa de verdade
  const mm = $('#psbox .ps-mini');
  if (pos && t >= E.mappa - 0.1 && t < p(4) && !R.copertina) {
    fintoPs.pos = { x: pos.x, z: pos.z }; fintoPs.yaw = pos.yaw; fintoPs.l = pos.L;
    if (t < p(4)) { const N = NEGS[0]; fintoPs.meta = { punto: { x: N.x, z: N.f.z, nome: N.nome }, linea: [[pos.x, pos.z], [N.x, pos.z], [N.x, N.f.z]] }; } else fintoPs.meta = null;
    mini.aggiorna();
    const k = ressalto(fase(t, E.mappa - 0.1, 0.35));
    mm.style.opacity = '1'; mm.style.transform = `scale(${(0.5 + 0.5 * k) * batida(t, E.navigatore)})`;
  } else mm.style.opacity = '0';
  // bússola do navegador
  const bu = $('#bussola');
  if (pos && t >= E.navigatore - 0.05 && t < p(4) && !R.copertina) {
    mostrar(bu, t, E.navigatore - 0.05, p(4), 30);
    const N = NEGS[0], d = Math.hypot(N.x - pos.x, N.f.z - pos.z);
    bu.querySelector('span').textContent = `📍 ${N.nome} · ${distTxt(d)}`;
    bu.querySelector('i').style.transform = 'rotate(0deg)';
  } else bu.style.opacity = '0';
  // ícones a pé / bici / Vespa
  const mzEl = $('#mezzi');
  if (t >= E.piedi - 0.1 && t < p(3) + 0.25 && !R.copertina) {
    mostrar(mzEl, t, E.piedi - 0.1, p(3) + 0.25, 30);
    const qual = t < E.bici - 0.05 ? 0 : t < E.vespa - 0.05 ? 1 : 2;
    $$('#mezzi b').forEach((b, i) => { b.classList.toggle('on', i === qual); b.style.transform = i === qual ? `scale(${batida(t, [E.piedi, E.bici, E.vespa][i])})` : ''; });
  } else mzEl.style.opacity = '0';
  // cartão do site
  const cd = $('#card');
  if (t >= E.sito - 0.1 && t < p(9) && !R.copertina) { mostrar(cd, t, E.sito - 0.1, p(9), 40); cd.querySelector('.u').style.transform = `scale(${batida(t, E.com)})`; } else cd.style.opacity = '0';
  // contatos (fim)
  const cn = $('#contatti');
  if (t >= p(11) && !R.copertina) {
    mostrar(cn, t, p(11) + 0.05, R.durata - 0.12, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(11) + 0.15 + i * 0.18, evI = [E.manda + 0.45, E.negozio11][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.08;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.08)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.negozio11 + 0.2, 0.5);
  ae.style.opacity = ka > 0 && ka < 1 && !R.copertina ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  velo(t, TAGLI, IMP, R.copertina);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  toque(t, toques);
  legenda(R, t);
  animaAcc(omino, t * 1000);
  if (casa) {
    // novos móveis aparecendo um a um
    NUOVI.forEach((o, i) => { const ti = E.mobili - 0.1 + i * 0.13, kk = t < ti ? 0 : ressalto(fase(t, ti, 0.3)); o.m.visible = kk > 0.001; o.m.scale.setScalar(Math.max(0.001, kk)); });
    disegnaCasa(IT, t < E.arredare - 0.05 ? camTutta(IT, 0.5 + (t - p(9)) * 0.14, 0.95) : camStanza(IT, 'soggiorno', 0.9 + (t - E.arredare) * 0.18, 0.95));
  } else mappa.renderer.render(mappa.scene, mappa.camera);
  if ($('#tags').innerHTML !== tags) $('#tags').innerHTML = tags;
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.5, tono: 0.85 }); add(0.05, 'whoosh', { vol: 0.35, dur: 0.4 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.35, dur: 0.3 }); add(tc, 'pop', { vol: 0.25, tono: 0.7 }); });
  IMP.forEach(ti => add(ti, 'ding', { vol: 0.5, tono: 1.25 }));
  stampi.forEach(([, ini]) => { if (ini > 0.1) add(ini, 'stamp', { vol: 0.45 }); });
  [E.piedi, E.bici, E.vespa].forEach((ti, i) => { add(ti - 0.05, 'select', { vol: 0.5, tono: 1 + i * 0.12 }); add(ti, 'pop', { vol: 0.5, tono: 1.1 + i * 0.1 }); });
  add(E.mappa - 0.1, 'pop', { vol: 0.55, tono: 1.15 }); add(E.navigatore, 'ding', { vol: 0.45, tono: 1.35 });
  NEG_T().forEach(([a], i) => { add(a + 0.12, 'ding', { vol: 0.5, tono: 1.1 + i * 0.08 }); add(a + 0.2, 'coin', { vol: 0.3 }); });
  add(E.qui, 'tap', { vol: 0.75 }); add(E.sito - 0.1, 'pop', { vol: 0.55, tono: 1.2 }); add(E.com, 'coin', { vol: 0.5 });
  NUOVI.forEach((_, i) => add(E.mobili - 0.1 + i * 0.13, 'pop', { vol: 0.35, tono: 1 + i * 0.05 }));
  [E.manda + 0.45, E.negozio11].forEach((ti, i) => { add(ti, 'tap', { vol: 0.7 }); add(ti + 0.08, 'ding', { vol: 0.45, tono: 1.2 + i * 0.1 }); });
  add(E.negozio11 + 0.2, 'whoosh', { vol: 0.55, dur: 0.45 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  strade = new Strade(D, mappa, citta);
  Lr = D.luoghi.find(l => l.nome === R.citta);
  Lr.hc = citta.dadosCidade(Lr).hc;
  const bb = citta.dadosCidade(Lr).alvos.find(a => a.tipo === 'pubblicita');
  if (!bb) throw new Error('Roma sem cartellone livre');
  const lado = bb.rot === 0 ? 1 : -1, sx = 1;
  BB = { x: bb.x, z: bb.z, lado, sx, bx: bb.x + sx * LOTE * 0.72, bz: bb.z + lado * LOTE * 0.66 };
  BB.dirBici = Math.atan2(sx, lado * 0.9);   // de frente para a câmera, de lado para o cartellone
  NEGS = R.negozi.map(([nome, cid]) => {
    const L = D.luoghi.find(l => l.nome === cid), cm = (L?.commerci ?? []).find(c => c.nome === nome);
    if (!cm) throw new Error(`manca ${nome} (${cid})`);
    L.hc = citta.dadosCidade(L).hc; citta.posCommercio(cm);
    return { nome, L, x: cm.x, z: cm.z, f: frente(cm) };
  });
  RIDE = { z: Lr.z + QH * 0.5, x0: Lr.x - distAte(p(4)) / 2 };
  // impennata: câmera na rua olhando o cartellone; a bici fica à direita do quadro, de lado (impennata visível)
  { const n = lado, cx = bb.x + LOTE * 1.5, cz = bb.z + n * (LOTE * 0.5 + RUA * 0.95), tx = bb.x + LOTE * 0.1, tz = bb.z + n * LOTE * 0.25;
    const dx = tx - cx, dz = tz - cz, Ld = Math.hypot(dx, dz), ux = dx / Ld, uz = dz / Ld, rx = -uz, rz = ux;   // direita da câmera = d × up
    BB.cam = { x: cx, z: cz, tx, tz, rx, rz };
    const k = BB.lato ?? 1;
    BB.bx = cx + ux * Ld * 0.8 + rx * LOTE * 0.3 * k; BB.bz = cz + uz * Ld * 0.8 + rz * LOTE * 0.3 * k;
    BB.dirBici = Math.atan2(rx * k, rz * k) + 0.35; }
  omino = costruisci({ c: 'uomo', pelle: 1, capelli: 'ciuffo', colCap: 1, maglia: 0, pant: 0, gonna: false, acc: ['occhiali'] }, H);
  mappa.scene.add(omino);
  for (const id of ['bici', 'vespa']) { mezzi[id] = costruisciVeicolo(id, H); mezzi[id].visible = false; mappa.scene.add(mezzi[id]); }
  perno = new THREE.Group(); mappa.scene.add(perno);
  // minimapa real com um "passeggio" de mentira
  const box = $('#psbox');
  fintoPs = { D, mappa, citta, strade, el: box, ui: { conto: { p: {} }, aviso() {} }, pos: { x: 0, z: 0 }, yaw: 0, meta: null, mezzoId: 'vespa', viaggio: null, l: Lr, chiudiMenu() {}, teclas: new Set(), infoMezzo: () => null };
  mini = new Minimappa(fintoPs);
  // casa por dentro
  IT = await creaCasa(mappa, D, { soggiorno: ['tappeto'], cucina: ['cucina'], camera: ['armadio'] });
  const antes = IT.ogg.length;
  for (const [tp, st] of [['camino', 'soggiorno'], ['tv', 'soggiorno'], ['poltrona', 'soggiorno'], ['lampada', 'soggiorno'], ['pianoforte', 'studio'], ['libreria', 'studio'], ['vasca', 'bagno'], ['frigo', 'cucina'], ['comodino', 'camera']]) {
    const q = IT.postoLibero(tp, st); if (q) IT.ogg.push(IT.nuovo(tp, ...q));
  }
  NUOVI = IT.ogg.slice(antes);
  TAGLI = [p(1), p(4), ...NEG_T().slice(1).map(x => x[0]), p(6), p(9), p(11)];
  IMP = [E.libero, E.com];
  stampi = criaCarimbi([
    ['📣 <span class="g">LIBERO</span>', 230, 150, E.libero - 0.05, p(1), -3],
    ['🆕 <span class="g">NOVITÀ</span>', 230, 130, p(1) + 0.05, E.piedi - 0.1, 3],
    ['🏪 HAI UN’<span class="g">ATTIVITÀ?</span>', 230, 104, E.hai - 0.05, E.sito - 0.1, 3],
    ['🔜 <span class="g">PRESTO</span>', 230, 150, E.presto - 0.05, p(11), -3],
  ]);
  toques = [[E.qui, () => { const q = projetar(BB.x, Lr.hc + LOTE * 0.62, BB.z); return q.ok ? q : null; }], [E.manda + 0.45, () => centro($('#contatti .r em'))], [E.negozio11, () => centro($$('#contatti .r em')[1])]];
  copertina(R, ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#card', '#mezzi', '#bussola', '#psbox', '#tags']);
  console.log(`dati ${D.snap.dati_fino} · Roma cartellone ${bb.x.toFixed(3)},${bb.z.toFixed(3)} rot ${bb.rot} · negozi ${NEGS.map(n => n.nome).join(', ')} · nuovi ${NUOVI.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
