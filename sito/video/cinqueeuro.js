// Reel 65 "cinqueeuro" (jogo, sem pressão): con 5 € ci prendi tre caffè e un cornetto → oppure 500 crediti → una Vespa per la tua
// città (490) · un cagnolino che ti segue (290) · il salotto con TV e camino (pacchetto soggiorno 139 + camino 90) → i crediti non
// comprano punti né voti, la classifica resta giusta → non vuoi spendere? crediti gratis ogni giorno nella caccia al tesoro →
// manda a chi ti deve un caffè (volta ao bar = loop). window.preparar/quadro/suoni; tudo depende só de t.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, QW, QH } from '../js/citta.js';
import { costruisci, animaAcc } from '../js/personaggio.js';
import { costruisciVeicolo, SEDUTO } from '../js/veicoli.js';
import { forziere } from '../js/tesori.js';
import { $, $$, clamp, suave, ressalto, fase, batida, esc, num, legenda, mostrar, pulo, carimbo, criaCarimbi, velo, toque, centro, ceu, criaInterno, copertina } from './kit.js';

const H = LOTE * 0.3;
const PG = { c: 'uomo', pelle: 1, capelli: 'ciuffo', colCap: 1, maglia: 0, pant: 0, gonna: false };
let D, mappa, citta, R, E, L, INT, omino, omCane, vespa, baule, scene = [], stampi = [], TAGLI = [], IMP = [], toques = [], BASE = {};
const p = i => E[`p${i}`];
const v3 = new THREE.Vector3();
const projetar = (x, y, z) => { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}

// ---------- fases ----------
const faseDi = t => (t < p(3) || t >= p(12) ? 'bar' : t < p(5) ? 'rua' : t < p(7) ? 'int' : t < p(10) ? 'map' : 'rua');

// ---------- mapa (classifica) ----------
function cameraMappa(t) {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais(), k = fase(t, p(7), p(10) - p(7));
  const c = mappa.camera; c.fov = BASE.fov; c.near = BASE.near; c.far = BASE.far; c.updateProjectionMatrix();
  mappa.scene.fog.near = BASE.fogN; mappa.scene.fog.far = BASE.fogF; mappa.mar.visible = true;
  ultimoAgg = null;   // ao voltar para a rua, recarrega as casas da cidade
  const az = 0.12 - 0.2 * k, dist = dP * (1.0 - 0.1 * suave(k));
  mappa.az = az; mappa.dist = dist;
  mappa.alvo.x = (b.x0 + b.x1) / 2 + Math.sin(az) * 0.1 * dist; mappa.alvo.z = (b.z0 + b.z1) / 2 - alt * 0.07 + Math.cos(az) * 0.1 * dist;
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
  const kt = clamp((t - sc.t0) / (sc.t1 - sc.t0)), k = sc.ferma ? suave(clamp(kt / sc.ferma)) : kt;
  const x = sc.A.x + (sc.B.x - sc.A.x) * k, z = sc.A.z + (sc.B.z - sc.A.z) * k;
  aggiorna(x, z);
  const c = mappa.camera;
  c.fov = 58; c.near = 0.0015; c.far = 9; mappa.mar.visible = false; mappa.scene.fog.near = 0.35; mappa.scene.fog.far = 2.6;
  const dir = Math.atan2(sc.B.x - sc.A.x, sc.B.z - sc.A.z), andou = Math.hypot(sc.B.x - sc.A.x, sc.B.z - sc.A.z) * k;
  const fermo = sc.ferma && kt >= sc.ferma;
  omino.visible = true; vespa.visible = sc.mezzo === 'vespa'; omCane.visible = false;
  const o = sc.cane ? omCane : omino;
  if (sc.cane) { omino.visible = false; omCane.visible = true; }
  const a = o.userData;
  if (sc.mezzo === 'vespa') {
    vespa.position.set(x, L.hc + 0.0009, z); vespa.rotation.y = dir;
    for (const r of vespa.userData.ruote) r.rotation.x = andou / vespa.userData.raggio;
    const sed = SEDUTO.vespa;
    o.position.set(x + Math.sin(dir) * sed.z * H, L.hc + 0.0009 + sed.y * H, z + Math.cos(dir) * sed.z * H); o.rotation.y = dir;
    a.pe.rotation.x = -1.25; a.pd.rotation.x = -1.25; a.be.rotation.x = -1.1; a.bd.rotation.x = -1.1;
  } else {
    const fa = fermo ? 0 : andou / (H * 0.55), sw = Math.sin(fa * Math.PI) * 0.7;
    o.position.set(x, L.hc + 0.0009 + (fermo ? 0 : Math.abs(Math.sin(fa * Math.PI)) * H * 0.04), z);
    o.rotation.y = sc.olha != null && fermo ? sc.olha : dir;
    a.pe.rotation.x = sw; a.pd.rotation.x = -sw; a.be.rotation.x = -sw * 0.8; a.bd.rotation.x = sw * 0.8;
  }
  animaAcc(o, t * 1000);
  const yaw = sc.yaw + (t - sc.t0) * (sc.giro ?? 0), d = LOTE * (sc.d ?? 1.8), alt = LOTE * (sc.alt ?? 1.2);
  c.position.set(x + Math.sin(yaw) * d, L.hc + alt, z + Math.cos(yaw) * d);
  c.lookAt(x - Math.sin(yaw) * LOTE * 0.4, L.hc + H * 0.6, z - Math.cos(yaw) * LOTE * 0.4);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
}

const MONETE = Array.from({ length: 14 }, (_, i) => ({ dx: ((i * 173) % 760) - 380, atraso: (i * 0.05) % 0.6, sobe: 380 + ((i * 89) % 420), em: i % 3 ? '💰' : '✨' }));

function quadro(t) {
  const fz = faseDi(t);
  omino.visible = false; omCane.visible = false; vespa.visible = false;
  if (fz === 'map') { ceu(mappa, citta, 0); cameraMappa(t); }
  else if (fz === 'rua') { ceu(mappa, citta, 0); cameraRua(t); }
  // bar (abertura e fim)
  const bar = $('#bar');
  bar.style.display = fz === 'bar' ? 'block' : 'none';
  if (fz === 'bar') {
    const fim = t >= p(12);
    const ogg = $$('#bar .ogg'), tempi = [E.tre, E.tre + 0.2, E.caffe1, E.cornetto];
    ogg.forEach((el, i) => {
      if (fim) { el.style.opacity = '1'; el.style.transform = 'none'; return; }
      if (t < tempi[i] - 0.05) { el.style.opacity = '0'; return; }
      const k = ressalto(fase(t, tempi[i] - 0.05, 0.3)), vola = suave(fase(t, E.oppure + i * 0.06, 0.4));
      const dx = (540 - 100 - parseFloat(el.style.left)) * vola, dy = (640 - 890) * vola;
      el.style.opacity = String(1 - vola);
      el.style.transform = `translate(${dx}px, ${dy + (1 - Math.min(1, k)) * 40}px) scale(${(0.5 + 0.5 * k) * (1 - 0.7 * vola)})`;
    });
    const bn = $('#banconota');
    if (!fim && t < E.oppure + 0.2) { mostrar(bn, t, E.cinque - 0.1, E.oppure + 0.2, 40); bn.style.transform += ` rotate(${-4 + Math.sin(t * 3) * 2}deg)`; } else bn.style.opacity = '0';
    const mo = $('#moneta');
    if (!fim && t >= E.q500 - 0.1) { pulo(mo, t, E.q500 - 0.1, `scale(${batida(t, E.q500 + 0.15)}) rotateY(${Math.sin(t * 2) * 15}deg)`); } else mo.style.opacity = '0';
  }
  $$('#monete i').forEach((el, i) => {
    const m = MONETE[i], dt = t - E.q500 - m.atraso, vis = dt > 0 && dt < 1.2 && t < p(3) && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${498 + m.dx * 1.3 * suave(fase(dt, 0, 0.8))}px, ${600 - (m.sobe - 250) * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  velo(t, TAGLI, IMP, R.copertina);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // chips de preço (Vespa, cagnolino, salotto)
  const chips = [...$('#chip').children], janelas = [[E.vespa - 0.05, p(4)], [E.cagnolino - 0.05, p(5)], [E.salotto - 0.05, p(7)]];
  chips.forEach((c, i) => { const [a, b] = janelas[i]; if (t >= a && t < b && !R.copertina) { mostrar(c, t, a, b, 30); c.style.display = 'inline-block'; } else { c.style.opacity = '0'; c.style.display = 'none'; } });
  // classifica + "non comprano punti né voti"
  const cl = $('#classifica');
  if (t >= p(7) && t < p(10) && !R.copertina) mostrar(cl, t, p(7) + 0.05, p(10), 30); else cl.style.opacity = '0';
  const no = $('#no');
  if (t >= E.punti - 0.1 && t < E.giusta - 0.1 && !R.copertina) {
    no.style.opacity = String(1 - fase(t, E.giusta - 0.3, 0.2)); no.style.transform = 'none';
    [...no.children].forEach((c, i) => { const ti = [E.punti, E.voti][i] - 0.05; if (t >= ti) pulo(c, t, ti, `scale(${batida(t, ti + 0.15)})`); else c.style.opacity = '0'; });
  } else no.style.opacity = '0';
  // baú: abre em "gratis"
  if (baule) {
    baule.visible = fz === 'rua' && t >= p(10);
    const k = suave(fase(t, E.gratis - 0.15, 0.4));
    baule.userData.coperchio.rotation.x = -1.9 * k;
    baule.userData.raggio.material.opacity = 0.25 + 0.15 * Math.sin(t * 6);
    const pi = $('#piu');
    if (baule.visible && t >= E.gratis && !R.copertina) {
      const q = projetar(baule.position.x, L.hc + H * 0.6, baule.position.z), dt = t - E.gratis;
      pi.style.opacity = String(1 - fase(dt, 1.6, 0.4)); pi.style.left = `${q.x}px`;
      pi.style.top = `${q.y - 300 * suave(fase(dt, 0, 0.9))}px`; pi.style.transform = `translate(-50%, -100%) scale(${0.4 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
    } else pi.style.opacity = '0';
  }
  // contatti
  const cn = $('#contatti');
  if (t >= p(12) && !R.copertina) {
    mostrar(cn, t, p(12) + 0.05, R.durata - 0.15, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(12) + 0.2 + i * 0.2, evI = [E.deve, E.caffe12 + 0.4][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.08;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.08)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.caffe12 + 0.55, 0.55);
  ae.style.opacity = ka > 0 && ka < 1 && !R.copertina ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t, toques);
  legenda(R, t);
  if (fz === 'int') { INT.aggiorna(t, { ini: p(5) }); mappa.renderer.render(INT.s, INT.cam); }
  else if (fz !== 'bar') mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.5, tono: 0.85 }); add(E.cinque - 0.1, 'flap', { vol: 0.5 }); add(E.cinque, 'coin', { vol: 0.45 });
  [E.tre, E.tre + 0.2, E.caffe1].forEach((ti, i) => add(ti - 0.05, 'pop', { vol: 0.5, tono: 1 + i * 0.1 }));
  add(E.cornetto - 0.05, 'pop', { vol: 0.55, tono: 1.35 });
  add(E.oppure, 'whoosh', { vol: 0.5, dur: 0.45 }); add(E.q500 - 0.1, 'ding', { vol: 0.65, tono: 1.25 }); add(E.q500, 'coin', { vol: 0.7 });
  MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.q500 + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc, 'pop', { vol: 0.3, tono: 0.7 }); });
  for (let x = p(3) + 0.05; x < p(4) - 0.05; x += 0.5) add(x, 'vento', { vol: 0.18, dur: 0.5 });
  [E.vespa, E.cagnolino, E.salotto].forEach((ti, i) => add(ti - 0.05, 'select', { vol: 0.45, tono: 1 + i * 0.1 }));
  for (const sc of scene) if (!sc.mezzo) for (let x = sc.t0 + 0.1; x < (sc.ferma ? sc.t0 + (sc.t1 - sc.t0) * sc.ferma : sc.t1) - 0.05; x += 0.27) add(x, 'tap', { vol: 0.16, tono: 0.78 });
  add(E.segue, 'fischio', { vol: 0.25 });
  [E.salotto, E.arredato, E.arredato + 0.15, E.tv, E.camino].forEach((ti, i) => add(ti, 'pop', { vol: 0.42, tono: 0.95 + i * 0.07 }));
  stampi.forEach(([, ini]) => add(ini, 'stamp', { vol: 0.55 }));
  add(p(7) + 0.05, 'pop', { vol: 0.5 }); [E.punti, E.voti].forEach(ti => add(ti - 0.05, 'boom', { vol: 0.4 }));
  add(E.gratis - 0.15, 'select', { vol: 0.45 }); add(E.gratis, 'coin', { vol: 0.75 }); add(E.gratis + 0.1, 'scintilla', { vol: 0.5 });
  add(p(12) + 0.2, 'pop', { vol: 0.5, tono: 1.05 }); add(p(12) + 0.4, 'pop', { vol: 0.5, tono: 1.2 });
  [E.deve, E.caffe12 + 0.4].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.08, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.caffe12 + 0.55, 'whoosh', { vol: 0.6, dur: 0.5 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  L = D.luoghi.find(l => l.nome === R.citta);
  L.hc = citta.dadosCidade(L).hc;
  const c = mappa.camera; BASE = { fov: c.fov, near: c.near, far: c.far, fogN: mappa.scene.fog.near, fogF: mappa.scene.fog.far };
  omino = costruisci({ ...PG, acc: ['occhiali'] }, H); omCane = costruisci({ ...PG, acc: ['occhiali', 'cappello', 'cane'] }, H);
  vespa = costruisciVeicolo('vespa', H);
  for (const o of [omino, omCane, vespa]) { o.visible = false; mappa.scene.add(o); }
  // percursos: Vespa numa rua leste-oeste; passeio com o cachorro numa rua norte-sul; baú numa esquina
  const zR = L.z - 1.5 * QH, xR = L.x + 0.5 * QW, zT = L.z - 0.5 * QH, xT = L.x - 0.15 * QW;
  baule = forziere(); baule.position.set(xT + LOTE * 0.3, L.hc + 0.0009, zT); baule.rotation.y = -Math.PI / 2; baule.visible = false; mappa.scene.add(baule);
  scene = [
    { t0: p(3), t1: p(4), A: { x: L.x - 0.95 * QW, z: zR }, B: { x: L.x + 0.55 * QW, z: zR }, mezzo: 'vespa', yaw: Math.PI / 2 - 0.2, d: 1.7, alt: 1.15, giro: -0.04 },
    { t0: p(4), t1: p(5), A: { x: xR, z: L.z - 0.45 * QH }, B: { x: xR, z: L.z - 0.45 * QH + LOTE * 2.2 }, cane: true, yaw: 0.22, d: 1.35, alt: 0.95, giro: 0.06 },
    { t0: p(10), t1: R.durata, A: { x: L.x - 0.65 * QW, z: zT }, B: { x: xT, z: zT }, yaw: -Math.PI / 2 + 0.7, d: 1.5, alt: 1.0, ferma: (E.gratis - 0.3 - p(10)) / (p(12) - p(10)), olha: Math.PI / 2, giro: 0.15 },
  ];
  scene[2].t1 = p(12);
  INT = criaInterno([
    ['pianta', 0, 0, 0, null], ['quadro', 3, 0, 0, null], ['lampada', 6, 4, 0, null],
    ['divano', 0, 2, 1, E.salotto], ['tappeto', 1, 2, 0, E.salotto + 0.12], ['poltrona', 3, 3, 3, E.arredato], ['tavolino', 2, 3, 0, E.arredato + 0.15],
    ['tv', 3, 0, 0, E.tv], ['camino', 5, 0, 0, E.camino],
  ]);
  // classifica da semana (dados reais do mapa)
  const corsa = [...D.casas].sort((a, b) => b.sett - a.sett).slice(0, 3);
  $('#classifica .righe').innerHTML = corsa.map((x, i) => `<div class="riga"><i>${['🥇', '🥈', '🥉'][i]}</i><div><b>@${esc(x.conta)}</b><small>📍 ${esc(D.luoghi[x.luogo].nome)}</small></div><span>${num(x.sett)}</span></div>`).join('');
  TAGLI = [p(3), p(4), p(5), p(7), p(10), p(12)];
  IMP = [E.q500, E.gratis];
  $('#monete').innerHTML = MONETE.map(m => `<i>${m.em}</i>`).join('');
  stampi = criaCarimbi([
    ['⚖️ GIUSTA <span class="g">PER TUTTI</span>', 900, 104, E.giusta - 0.05, p(10), -3],
    ['🎁 CREDITI <span class="g">GRATIS</span><br>OGNI GIORNO', 280, 104, E.gratis - 0.05, p(12), 3],
  ]);
  toques = [[E.deve, () => centro($('#contatti .r em'))], [E.caffe12 + 0.4, () => centro($$('#contatti .r em')[1])]];
  copertina(R, ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#monete', '#chip', '#classifica', '#no', '#piu']);
  console.log(`dati ${D.snap.dati_fino} · ${L.nome} · corsa ${corsa.map(x => `${x.conta} ${x.sett}`).join(' / ')}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
