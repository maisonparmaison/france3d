// Reel 68 "millecrediti" (gioco, scelta nei commenti): hai 1.000 crediti, cosa prendi? → 🏠 casetta (la casa con 5 stanze, 990)
// → 🛵 Vespa + cagnolino + occhiali + cappellino (870) → 🎄 look di Natale + scia di stelline + bici (500, avanzano 500) → 1.000
// crediti = prima ricarica da 4,99 € (vale doppio) → oppure gratis con la caccia al tesoro → commenta con un'emoji 🏠 🛵 🎄
// → manda a chi sceglierebbe come te. Prezzi veri da data/crediti.json. Case di esempio SENZA @.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, QW, QH } from '../js/citta.js';
import { $, $$, clamp, suave, ressalto, fase, batida, num, legenda, mostrar, pulo, carimbo, criaCarimbi, velo, ceu, copertina } from './kit.js';
import { creaCasa, camTutta, disegnaCasa, creaRua, H } from './kit-casa.js';

let D, mappa, citta, R, E, L, IT, RUA, scene = [], stampi = [], TAGLI = [], IMP = [], BASE = {}, BAU;
const p = i => E[`p${i}`];
const v3 = new THREE.Vector3();
const projetar = (x, y, z) => { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}
const tipoDi = t => (t >= p(2) && t < p(4) ? 'casa' : (t >= p(4) && t < p(9)) || (t >= p(11) && t < p(12)) ? 'rua' : 'map');
// compras de cada escolha: [rótulo, preço, quando]
const COMPRE = () => [
  [p(2), p(4), [['🏠 La tua casa', 990, E.cinque3]]],
  [p(4), p(6), [['🛵 Vespa', 490, E.vespa5], ['🐕 Cagnolino', 290, E.cagnolino], ['🕶️ Occhiali', 40, E.occhiali], ['🧢 Cappellino', 50, E.cappellino]]],
  [p(6), p(9), [['🎅 Vestito di Natale', 120, E.vestito], ['✨ Scia di stelline', 190, E.scia], ['🚲 Bici', 190, E.bici]]],
];

function cameraMappa(t) {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais(), k = (t % 12) / 12;
  const c = mappa.camera; c.fov = BASE.fov; c.near = BASE.near; c.far = BASE.far; c.updateProjectionMatrix();
  mappa.scene.fog.near = BASE.fogN; mappa.scene.fog.far = BASE.fogF; mappa.mar.visible = true; RUA.reset();
  const az = 0.1 - 0.2 * k, dist = dP * (0.95 - 0.06 * Math.sin(t * 0.3));
  mappa.az = az; mappa.dist = dist; mappa.alvo.x = (b.x0 + b.x1) / 2; mappa.alvo.z = (b.z0 + b.z1) / 2 - alt * 0.07;
  mappa.atualizarCamera();
}

function quadro(t) {
  const tipo = tipoDi(t);
  RUA.nascondi();
  if (tipo === 'map') { ceu(mappa, citta, 0); cameraMappa(t); }
  else if (tipo === 'rua') { ceu(mappa, citta, 0); RUA.camera(t, scene.find(s => t >= s.t0 && t < s.t1) ?? scene[0]); }
  const buio = tipo === 'map' && !R.copertina;
  $('#buio').style.opacity = buio ? '1' : '0';
  velo(t, TAGLI, IMP, R.copertina);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // carteira e as 3 cartas
  const pf = $('#portafoglio'); if (t < p(2) && !R.copertina) { mostrar(pf, t, 0.02, p(2), 40); pf.querySelector('.m').style.transform = `scale(${batida(t, E.mille0 + 0.1)}) rotate(${Math.sin(t * 2.5) * 3}deg)`; } else pf.style.opacity = '0';
  const ca = $('#carte'); if (t >= E.prendi - 0.1 && t < p(2) && !R.copertina) { ca.style.opacity = '1'; ca.style.transform = 'none'; [...ca.children].forEach((c, i) => pulo(c, t, E.prendi - 0.1 + i * 0.15, `rotate(${(i - 1) * 6}deg)`)); } else ca.style.opacity = '0';
  // scontrino: saldo descendo a cada compra
  const ct = $('#conto'), sc = COMPRE().find(([a, b]) => t >= a && t < b);
  if (sc && !R.copertina) {
    mostrar(ct, t, sc[0] + 0.05, sc[1], 30);
    const righe = ct.querySelector('.righe'), html = sc[2].map(([n, pz]) => `<div class="r"><span>${n}</span><em>−${num(pz)}</em></div>`).join('');
    if (righe.dataset.k !== String(sc[0])) { righe.innerHTML = html; righe.dataset.k = String(sc[0]); }
    let saldo = 1000; [...righe.children].forEach((r, i) => { const [, pz, ti] = sc[2][i]; if (t >= ti - 0.05) { pulo(r, t, ti - 0.05); saldo -= pz; } else r.style.opacity = '0'; });
    const b = ct.querySelector('.h b'); b.textContent = num(saldo); b.classList.toggle('basso', saldo < 1000); b.style.transform = `scale(${Math.max(...sc[2].map(([, , ti]) => batida(t, ti)))})`;
  } else ct.style.opacity = '0';
  // recarga
  const rc = $('#ricarica'); if (t >= p(9) && t < p(11) && !R.copertina) { mostrar(rc, t, p(9) + 0.05, p(11)); rc.querySelector('.c').style.transform = `scale(${batida(t, E.doppio)})`; } else rc.style.opacity = '0';
  // baú
  if (tipo === 'rua' && t >= p(11)) {
    const bau = RUA.baule; bau.visible = true; bau.position.copy(BAU);
    const k = suave(fase(t, E.tesoro - 0.15, 0.4)); bau.userData.coperchio.rotation.x = -1.9 * k; bau.userData.raggio.material.opacity = 0.25 + 0.15 * Math.sin(t * 6);
    const pi = $('#piu');
    if (t >= E.tesoro && !R.copertina) { const q = projetar(bau.position.x, L.hc + H * 0.6, bau.position.z), dt = t - E.tesoro; pi.style.opacity = String(1 - fase(dt, 1.0, 0.3)); pi.style.left = `${q.x}px`; pi.style.top = `${q.y - 300 * suave(fase(dt, 0, 0.9))}px`; pi.style.transform = `translate(-50%, -100%) scale(${0.4 + 0.6 * ressalto(fase(dt, 0, 0.3))})`; } else pi.style.opacity = '0';
  } else $('#piu').style.opacity = '0';
  // escolhas finais
  const sl = $('#scelte');
  if (t >= p(12) && !R.copertina) { sl.style.opacity = '1'; sl.style.transform = 'none'; [...sl.children].forEach((c, i) => { const ti = [E.casetta13, E.vespa13, E.albero13][i] - 0.1; if (t >= ti) pulo(c, t, ti, `scale(${batida(t, ti + 0.15)}) rotate(${(i - 1) * 4}deg)`); else c.style.opacity = '0'; }); }
  else sl.style.opacity = '0';
  const gi = $('#giu'); if (t >= E.commenti - 0.1 && t < E.manda - 0.1 && !R.copertina) { gi.style.opacity = '1'; gi.style.transform = `translateY(${Math.sin(t * 6) * 14}px)`; } else gi.style.opacity = '0';
  legenda(R, t);
  if (tipo === 'casa') disegnaCasa(IT, camTutta(IT, 0.5 + (t - p(2)) * 0.25, 0.95));
  else mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'coin', { vol: 0.6 }); add(E.mille0 + 0.1, 'ding', { vol: 0.5, tono: 1.2 });
  [0, 1, 2].forEach(i => add(E.prendi - 0.1 + i * 0.15, 'pop', { vol: 0.45, tono: 1 + i * 0.12 }));
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.35, dur: 0.3 }); add(tc, 'pop', { vol: 0.25, tono: 0.7 }); });
  IMP.forEach(ti => add(ti, 'ding', { vol: 0.55, tono: 1.25 }));
  stampi.forEach(([, ini]) => add(ini, 'stamp', { vol: 0.5 }));
  COMPRE().forEach(([, , l]) => l.forEach(([, , ti], i) => { add(ti - 0.05, 'coin', { vol: 0.5, tono: 1 + i * 0.08 }); add(ti - 0.03, 'tick', { vol: 0.25 }); }));
  add(p(4) + 0.1, 'vento', { vol: 0.2, dur: 1.0 });
  for (let x = E.cagnolino; x < p(6) - 0.05; x += 0.27) add(x, 'tap', { vol: 0.16, tono: 0.78 });
  add(E.segue, 'fischio', { vol: 0.25 });
  add(E.c500, 'coin', { vol: 0.6 }); add(E.doppio, 'ding', { vol: 0.6, tono: 1.3 });
  add(E.tesoro - 0.15, 'select', { vol: 0.45 }); add(E.tesoro, 'coin', { vol: 0.7 }); add(E.tesoro + 0.1, 'scintilla', { vol: 0.45 });
  [E.casetta13, E.vespa13, E.albero13].forEach((ti, i) => add(ti - 0.1, 'pop', { vol: 0.55, tono: 1 + i * 0.12 }));
  add(E.commenti, 'notifica', { vol: 0.4 }); add(E.manda, 'whoosh', { vol: 0.5, dur: 0.5 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  L = D.luoghi.find(l => l.nome === R.citta); L.hc = citta.dadosCidade(L).hc;
  const c = mappa.camera; BASE = { fov: c.fov, near: c.near, far: c.far, fogN: mappa.scene.fog.near, fogF: mappa.scene.fog.far };
  RUA = creaRua(mappa, citta, L);
  IT = await creaCasa(mappa, D, { soggiorno: ['camino', 'tv', 'tappeto', 'poltrona', 'lampada'], cucina: ['cucina', 'frigo'], camera: ['armadio', 'comodino'], bagno: ['vasca'], studio: ['pianoforte', 'scrivania', 'libreria'] }, [['quadro', 'soggiorno'], ['specchio', 'bagno'], ['mensola', 'studio']]);
  const zR = L.z - 1.5 * QH, xR = L.x + 0.5 * QW, zN = L.z + 0.5 * QH, zT = L.z - 0.5 * QH, xT = L.x - 0.15 * QW;
  BAU = new THREE.Vector3(xT + LOTE * 0.3, L.hc + 0.0009, zT);
  scene = [
    { t0: p(4), t1: E.cagnolino - 0.05, A: { x: L.x - 0.95 * QW, z: zR }, B: { x: L.x + 0.3 * QW, z: zR }, chi: 'base', mezzo: 'vespa', yaw: Math.PI / 2 - 0.2, d: 1.7, alt: 1.15, giro: -0.04 },
    { t0: E.cagnolino - 0.05, t1: p(6), A: { x: xR, z: L.z - 0.45 * QH }, B: { x: xR, z: L.z - 0.45 * QH + LOTE * 2.6 }, chi: 'cane', yaw: 0.22, d: 1.3, alt: 0.95, giro: 0.06 },
    { t0: p(6), t1: p(9), A: { x: L.x + 0.9 * QW, z: zN }, B: { x: L.x - 0.7 * QW, z: zN }, chi: 'natale', mezzo: 'bici', yaw: -Math.PI / 2 + 0.25, d: 1.6, alt: 1.1, giro: 0.03 },
    { t0: p(11), t1: p(12), A: { x: L.x - 0.65 * QW, z: zT }, B: { x: xT, z: zT }, yaw: -Math.PI / 2 + 0.7, d: 1.5, alt: 1.0, ferma: clamp((E.tesoro - 0.3 - p(11)) / (p(12) - p(11)), 0.2, 0.95), olha: Math.PI / 2, giro: 0.15 },
  ];
  TAGLI = [p(2), p(4), E.cagnolino - 0.05, p(6), p(9), p(11), p(12)];
  IMP = [E.c500, E.doppio];
  stampi = criaCarimbi([
    ['🎁 TE NE AVANZANO <span class="g">500</span>', 1080, 96, E.avanzano - 0.05, p(9), 3],
    ['🧭 OPPURE <span class="g">GRATIS</span>', 280, 120, E.gratis - 0.05, p(12), -3],
    ['📤 MANDALO A CHI SCEGLIEREBBE <span class="g">COME TE</span>', 1000, 76, E.manda - 0.05, R.durata, 3],
  ]);
  copertina(R, ['#stampi', '#fisso', '#tocco', '#portafoglio', '#carte', '#conto', '#ricarica', '#piu', '#giu']);
  console.log(`dati ${D.snap.dati_fino} · ${L.nome}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
