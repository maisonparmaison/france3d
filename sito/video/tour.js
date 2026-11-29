// Reel 67 "tour" (stile «casa di un vip», per chi non gioca): benvenuti a casa mia (porta d'ingresso) → 5 stanze, la casa meno di
// 10 € (990 💰) → soggiorno con i prezzi (divano gratis, camino 90, TV 60) → cucina, camera, bagno con vasca 60 → studio con
// pianoforte 150 → il quadro salta da una parete all'altra → fuori di notte: luci, corona → la vede tutta l'Italia → mia per
// sempre → la tua è ancora vuota? (casa che si svuota) → manda a chi vuole una casa così. Case di esempio SENZA @.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta } from '../js/citta.js';
import { $, $$, clamp, suave, ressalto, fase, batida, legenda, mostrar, pulo, carimbo, criaCarimbi, velo, toque, centro, ceu, decorare, copertina } from './kit.js';
import { creaCasa, camStanza, camTutta, disegnaCasa, proiettaCasa, trova } from './kit-casa.js';

let D, mappa, citta, R, E, IT, A, V = [], chaves = [], stampi = [], TAGLI = [], IMP = [], toques = [], BASE = {}, QUADRO, POSTI = [];
const p = i => E[`p${i}`];
const v3 = new THREE.Vector3();
const projetar = (x, y, z) => { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}
const tipoDi = t => ((t >= p(11) && t < p(14)) ? 'map' : 'casa');
const notteIn = t => (t >= p(11) && t < p(12)) || (t >= p(13) && t < p(14));

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu: 0 });
  const Q = (az, perto, giu = 0.1) => ({ x: A.p.x, z: A.p.z, dist: clamp(0.45 + A.h * 0.075, 0.55, 1.2) * perto, az, giu });
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const lista = [
    ...cena(p(11), p(12), Q(1.9, 0.78), Q(2.3, 0.66)),
    ...cena(p(12), p(13), { x: A.p.x, z: A.p.z, dist: dP * 0.25, az: 0.2, giu: 0 }, paese(0.95, 0)),
    ...cena(p(13), p(14), Q(2.3, 0.7), Q(2.9, 0.6)),
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function cameraMappa(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1, l = (x, y) => x + (y - x) * s;
  const dist = Math.exp(l(Math.log(a.k.dist), Math.log(b.k.dist))), az = l(a.k.az, b.k.az), giu = l(a.k.giu, b.k.giu);
  mappa.az = az; mappa.dist = dist; mappa.alvo.x = l(a.k.x, b.k.x) - Math.sin(az) * giu * dist; mappa.alvo.z = l(a.k.z, b.k.z) - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

function cameraCasa(t) {
  const it = IT;
  if (t < p(1)) return { dentro: true, ex: 6.6 - 7, ez: 9.4 - 5 - suave(fase(t, 0, p(1))) * 1.0, lyaw: 0.55 + t * 0.1, lpitch: -0.15, fov: 76 };
  if (t < p(3)) return camTutta(it, 0.45 + (t - p(1)) * 0.12, t < p(2) ? 1.0 : 0.92);
  if (t < p(5)) return camStanza(it, 'soggiorno', 0.8 + (t - p(3)) * 0.1, 0.95);
  if (t < E.camera - 0.05) return camStanza(it, 'cucina', 0.6 + (t - p(5)) * 0.15);
  if (t < p(6)) return camStanza(it, 'camera', 0.6 + (t - E.camera) * 0.15);
  if (t < p(7)) return camStanza(it, 'bagno', 0.7 + (t - p(6)) * 0.15, 1.15);
  if (t < p(9)) return camStanza(it, 'studio', 0.5 + (t - p(7)) * 0.12);
  if (t < p(11)) return camStanza(it, 'soggiorno', 1.6 + (t - p(9)) * 0.1, 0.95);
  return camTutta(it, 0.6 + (t - p(14)) * 0.1, 0.95);
}
// etiquetas de preço sobre os móveis
const TAG = () => [['divano', '🎁 gratis', 'gratis', E.divano, p(5)], ['camino', '🔥 90 💰', '', E.camino, p(5)], ['tv', '📺 60 💰', '', E.tv, p(5)],
  ['vasca', '🛁 60 💰', '', E.vasca, p(7)], ['pianoforte', '🎹 150 💰', 'oro', E.piano, p(9)], ['quadro', '🖼️ 20 💰', '', E.quadri, p(11)]];

function quadro(t) {
  const tipo = tipoDi(t);
  if (tipo === 'map') { ceu(mappa, citta, notteIn(t) ? 1 : 0); cameraMappa(t); }
  $('#vignetta').style.opacity = notteIn(t) && !R.copertina ? '1' : '0';
  const qual = t < E.luci - 0.03 ? 0 : t < E.corona - 0.03 ? 1 : 2;
  V.forEach((v, i) => { v.o.g.visible = i === qual; v.o.anima(t * 1000); });
  // o quadro pula de parede em parede; a casa "se esvazia" em "la tua è ancora vuota?"
  const pos = t < E.metto - 0.05 ? 0 : t < E.parete - 0.05 ? 1 : 2;
  if (QUADRO && POSTI.length) { const [x, z, r] = POSTI[Math.min(pos, POSTI.length - 1)]; if (QUADRO.x !== x || QUADRO.z !== z || QUADRO.r !== r) { QUADRO.x = x; QUADRO.z = z; QUADRO.r = r; IT.posiziona(QUADRO); } }
  const svuota = t >= p(14) && t < p(15) ? fase(t, E.vuota - 0.4, 0.5) : 0;
  IT.ogg.forEach(o => o.m.scale.setScalar(Math.max(0.001, 1 - svuota)));
  velo(t, TAGLI, IMP, R.copertina);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  const pz = $('#prezzo'); if (t >= E.meno - 0.1 && t < p(3) && !R.copertina) { mostrar(pz, t, E.meno - 0.1, p(3)); pz.querySelector('span').style.transform = `scale(${batida(t, E.dieci)})`; } else pz.style.opacity = '0';
  // contatos
  const cn = $('#contatti');
  if (t >= p(15) && !R.copertina) {
    mostrar(cn, t, p(15) + 0.05, R.durata - 0.15, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(15) + 0.2 + i * 0.2, evI = [E.vuole, E.cosi + 0.3][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.08;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.08)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.cosi + 0.45, 0.55);
  ae.style.opacity = ka > 0 && ka < 1 && !R.copertina ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t, toques);
  legenda(R, t);
  let tags = '';
  if (tipo === 'casa') {
    disegnaCasa(IT, cameraCasa(t));
    if (!R.copertina) for (const [tp, txt, cls, ini, fim] of TAG()) {
      const o = tp === 'quadro' ? QUADRO : trova(IT, tp); if (!o || t < ini - 0.05 || t >= fim) continue;
      const q = proiettaCasa(IT, o.m.position.x, tp === 'quadro' ? 2.0 : 1.5, o.m.position.z); if (!q.ok) continue;
      const k = ressalto(fase(t, ini - 0.05, 0.3));
      tags += `<div class="tg ${cls}" style="left:${clamp(q.x, 200, 880).toFixed(0)}px;top:${clamp(q.y, 300, 1250).toFixed(0)}px;transform:translate(-50%,-100%) scale(${(0.5 + 0.5 * k) * batida(t, ini + 0.15)})">${txt}</div>`;
    }
  } else mappa.renderer.render(mappa.scene, mappa.camera);
  if ($('#tags').innerHTML !== tags) $('#tags').innerHTML = tags;
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.5, tono: 0.85 }); add(0.1, 'tasto', { vol: 0.4 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.35, dur: 0.3 }); add(tc, 'pop', { vol: 0.25, tono: 0.7 }); });
  IMP.forEach(ti => add(ti, 'ding', { vol: 0.55, tono: 1.25 }));
  stampi.forEach(([, ini]) => add(ini, 'stamp', { vol: 0.5 }));
  add(E.dieci, 'coin', { vol: 0.6 });
  TAG().forEach(([, , , ini], i) => add(ini - 0.05, i === 4 ? 'coin' : 'pop', { vol: 0.5, tono: 1 + i * 0.07 }));
  [E.metto - 0.05, E.parete - 0.05].forEach(ti => add(ti, 'whoosh', { vol: 0.35, dur: 0.25 }));
  add(E.luci - 0.05, 'scintilla', { vol: 0.5 }); add(E.corona - 0.05, 'ding', { vol: 0.55, tono: 1.3 });
  add(E.vuota - 0.4, 'whoosh', { vol: 0.5, dur: 0.5 });
  [E.vuole, E.cosi + 0.3].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.08, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.cosi + 0.45, 'whoosh', { vol: 0.6, dur: 0.5 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  const k = D.snap.cariche ?? {}, cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const casa = D.casas.filter(x => D.luoghi[x.luogo].nome === R.decorata && !cargos.has(x.conta) && x.livello >= 2 && x.livello <= 4 && !x.carica).sort((a, b) => b.tot - a.tot)[1];
  V = [[], ['neon'], ['neon', 'corona']].map(ex => decorare(D, citta, mappa, casa, ex));
  A = V[0];
  citta.atualizar?.(true);
  IT = await creaCasa(mappa, D, { soggiorno: ['camino', 'tv', 'tappeto', 'poltrona', 'lampada'], cucina: ['cucina', 'frigo'], camera: ['armadio', 'comodino'], bagno: ['vasca'], studio: ['pianoforte', 'scrivania', 'libreria'] }, [['specchio', 'bagno'], ['mensola', 'studio'], ['quadro', 'camera']]);
  // três lugares de parede no soggiorno, longe um do outro, para o quadro pular
  const cand = []; for (let z = 4; z < 10; z++) for (let x = 0; x < 8; x++) for (const r of [0, 1, 2, 3]) if (IT.cabe({ t: 'quadro' }, x, z, r)) cand.push([x, z, r]);
  POSTI = [cand[0], cand[Math.floor(cand.length / 2)], cand[cand.length - 1]].filter(Boolean);
  QUADRO = IT.nuovo('quadro', ...POSTI[0]); IT.ogg.push(QUADRO);
  const c = mappa.camera; BASE = { fov: c.fov };
  montarChaves();
  TAGLI = [p(1), p(3), p(5), E.camera - 0.05, p(6), p(7), p(9), p(11), p(12), p(13), p(14), p(15)];
  IMP = [E.dieci, E.sempre];
  stampi = criaCarimbi([
    ['🏠 BENVENUTI <span class="g">A CASA MIA</span>', 280, 100, 0.05, p(1), -3],
    ['🚪 5 <span class="g">STANZE</span>', 280, 150, E.cinque - 0.05, p(3), 3],
    ['🖼️ SU OGNI <span class="g">PARETE</span>', 1100, 100, E.quadri - 0.05, p(11), -3],
    ['👀 LA VEDE <span class="g">TUTTA L’ITALIA</span>', 280, 100, E.vede - 0.05, p(13), 3],
    ['🔑 MIA <span class="g">PER SEMPRE</span>', 280, 120, E.mia - 0.05, p(14), -3],
    ['😢 LA TUA È <span class="g">ANCORA VUOTA?</span>', 280, 100, E.tua - 0.05, p(15), 3],
  ]);
  toques = [[E.vuole, () => centro($('#contatti .r em'))], [E.cosi + 0.3, () => centro($$('#contatti .r em')[1])]];
  copertina(R, ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#prezzo', '#tags', '#coriandoli']);
  console.log(`dati ${D.snap.dati_fino} · casa ${R.decorata} lote ${casa.lote} · posti quadro ${POSTI.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
