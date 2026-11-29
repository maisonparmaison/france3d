// Reel 71 "avvento" (B, vendita, 26/11): sabato arriva il Natale sulla mappa (notte, neve, luci, albero in piazza) → Mercatino con i
// negozi addobbati (negozio di esempio «IL TUO NEGOZIO», senza nomi veri) → Calendario dell'Avvento: 24 giorni, un negozio al giorno →
// chi passa davanti trova il tesoro doppio, tutta l'Italia vede il tuo nome (chip del sito) → solo 24 giorni (PRESO) → scrivi NATALE in
// direct → mandalo a chi ha un negozio → Italia di notte (loop). Gravar com ?natale=1 (albero/luminarie da citta.js).
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, DIST_CIDADE, LOTE, RUA, posLote } from '../js/citta.js';
import { creaNegozio3D } from '../js/negozio3d.js';
import { costruisci, animaAcc } from '../js/personaggio.js';
import { forziere } from '../js/tesori.js';
import { $, $$, clamp, suave, ressalto, fase, batida, legenda, mostrar, pulo, carimbo, criaCarimbi, velo, toque, centro, ceu, copertina, esc } from './kit.js';

const H = LOTE * 0.3;
let D, mappa, citta, R, E, L, SH, F, neg, omino, baule, neve, chaves = [], stampi = [], TAGLI = [], IMP = [], toques = [];
const p = i => E[`p${i}`];
const v3 = new THREE.Vector3();
const projetar = (x, y, z) => { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; };
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 640) - 320, atraso: (i * 0.05) % 0.5, sobe: 300 + ((i * 89) % 320), em: i % 3 ? '💰' : '✨' }));
const PRESI = [3, 7, 12, 1, 18, 9, 22, 15, 5, 20, 11, 24, 2, 16, 8, 13, 19, 4, 23, 10];   // ordem em que os dias "acabam"
const TUO = 7;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}

// ---------- neve: pontos num cubo em volta do alvo da câmera, caindo ----------
function criaNeve() {
  const n = 2600, pos = new Float32Array(n * 3), base = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) base[i] = Math.random() * 2 - 1;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: '#FFFFFF', size: 7, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false });
  const pt = new THREE.Points(g, m); pt.frustumCulled = false; pt.renderOrder = 9; mappa.scene.add(pt);
  pt.userData = { base, n };
  return pt;
}
function aggiornaNeve(t, cx, cy, cz, s) {
  const { base, n } = neve.userData, a = neve.geometry.attributes.position.array;
  for (let i = 0; i < n; i++) {
    const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2];
    const y = ((by + 1 - t * (0.22 + (i % 7) * 0.02)) % 2 + 2) % 2 - 1;
    a[i * 3] = cx + (bx + Math.sin(t * 0.8 + i) * 0.03) * s; a[i * 3 + 1] = cy + y * s * 0.7; a[i * 3 + 2] = cz + bz * s;
  }
  neve.geometry.attributes.position.needsUpdate = true;
  neve.visible = true;
}

// ---------- câmera aérea (chaves) ----------
function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (d, az = 0) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * d, az, giu: 0 });
  const roma = (dist, az) => ({ x: L.x - LOTE, z: L.z, dist, az, giu: 0.04 });
  const shop = (dist, az) => ({ x: SH.x, z: SH.z, dist, az, giu: 0.02 });
  const a = SH.rot === 0 ? 0.45 : Math.PI + 0.45, fim = R.durata;
  const lista = [
    [0, paese(1.04)], [p(1) - 0.01, paese(0.95, 0.05)],
    [p(1), roma(0.42, 0.4)], [p(2) - 0.01, roma(0.3, 1.0)],
    [p(2), shop(0.2, a - 0.3)], [p(3) - 0.01, shop(0.15, a + 0.25)],
    [p(3), roma(0.55, 1.1)], [p(5) - 0.01, roma(0.45, 1.7)],
    [p(7), paese(1.08, -0.04)], [p(8) - 0.01, paese(0.98, 0.04)],
    [p(8), paese(0.96, 0.05)], [fim, paese(1.02)],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function cameraAerea(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1, A = a.k, B = b.k, l = (x, y) => x + (y - x) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const dxz = Math.hypot(B.x - A.x, B.z - A.z), fecha = B.dist < A.dist;
  const sxz = dxz > 20 ? (fecha ? suave(clamp((t - a.t) / ((b.t - a.t) * 0.55))) : suave(clamp((t - a.t - (b.t - a.t) * 0.45) / ((b.t - a.t) * 0.55)))) : s;
  const az = l(A.az, B.az), giu = l(A.giu, B.giu), x = A.x + (B.x - A.x) * sxz, z = A.z + (B.z - A.z) * sxz;
  mappa.camera.fov = 35; mappa.mar.visible = true;
  mappa.az = az; mappa.dist = dist;
  mappa.alvo.x = x - Math.sin(az) * giu * dist; mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
  if (dist < 3) aggiornaNeve(t, mappa.alvo.x, mappa.alvo.y + dist * 0.25, mappa.alvo.z, dist * 0.9); else neve.visible = false;
  return dist;
}
// ---------- rua: o boneco anda até a loja; o baú aparece na porta ----------
let ultimo = null;
function cameraRua(t) {
  const k = clamp((t - p(5)) / (p(7) - 0.2 - p(5))), x = SH.x - LOTE * 2.2 + LOTE * 1.95 * suave(k), z = F.z;
  if (!ultimo || Math.hypot(ultimo.x - x, ultimo.z - z) > 0.2) { ultimo = { x, z }; mappa.alvo.set(x, L.hc, z); mappa.dist = 0.45; citta.atualizar(true); }
  const c = mappa.camera, a = omino.userData, anda = k < 1, fa = (x - SH.x) / (H * 0.55), sw = anda ? Math.sin(fa * Math.PI) * 0.7 : 0;
  omino.visible = true; omino.position.set(x, L.hc + 0.0009, z); omino.rotation.y = anda ? Math.PI / 2 : (F.lado > 0 ? Math.PI : 0);
  a.pe.rotation.x = sw; a.pd.rotation.x = -sw; a.be.rotation.x = -sw * 0.8; a.bd.rotation.x = sw * 0.8;
  if (t >= E.tesoro - 0.1) { a.be.rotation.x = -2.8; a.bd.rotation.x = -2.8; }   // braços para cima no tesouro
  animaAcc(omino, t * 1000);
  const yaw = -Math.PI / 2 + F.lado * 0.55, d = LOTE * 1.5;
  c.fov = 58; c.near = 0.0015; c.far = 9; mappa.mar.visible = false; mappa.scene.fog.near = 0.5; mappa.scene.fog.far = 3;
  c.position.set(x + Math.sin(yaw) * d, L.hc + LOTE * 0.75, z + Math.cos(yaw) * d);
  c.lookAt(x - Math.sin(yaw) * LOTE * 0.5, L.hc + H * 0.9, z - Math.cos(yaw) * LOTE * 0.5);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  // baú na porta da loja
  const kb = ressalto(fase(t, E.tesoro - 0.25, 0.35));
  baule.visible = t >= E.tesoro - 0.25; baule.scale.setScalar(Math.max(0.001, kb));
  baule.position.set(SH.x + LOTE * 0.25, L.hc + 0.0009, F.z - F.lado * RUA * 0.25);
  baule.userData.coperchio.rotation.x = -1.2 * suave(fase(t, E.doppio - 0.1, 0.3));
  aggiornaNeve(t, x, L.hc + LOTE * 0.8, z, LOTE * 2.2);
}

// ---------- quadro ----------
function calendario(t, ini, fim, modo) {
  const cal = $('#cal');
  mostrar(cal, t, ini, fim, 40);
  $$('#cal .gr i').forEach((d, i) => {
    const n = i + 1;
    let ap = false, preso = false, tuo = false;
    if (modo === 'apre') ap = t >= E.ventiquattro + (n - 1) * 0.07;
    else { ap = true; const k = PRESI.indexOf(n); preso = k >= 0 && t >= p(8) + 0.15 + k * 0.1; tuo = n === TUO && t >= E.prima - 0.05; if (tuo) preso = false; }
    d.classList.toggle('ap', ap && !preso && !tuo); d.classList.toggle('preso', preso); d.classList.toggle('tuo', tuo);
    d.textContent = tuo ? '⭐' : ap && !preso ? '🏪' : String(n);
    d.style.transform = tuo ? `scale(${1.08 * batida(t, E.prima)})` : '';
  });
}
function quadro(t) {
  ceu(mappa, citta, 1);
  omino.visible = false; baule.visible = false;
  const rua = t >= p(5) && t < p(7);
  if (rua) cameraRua(t); else cameraAerea(t);
  for (const x of [neg]) x.visible = true;
  $('#buio').style.opacity = R.copertina ? '0' : String(Math.max(fase(t, p(3), 0.3) * (t < p(5) ? 1 : 0), t >= p(8) ? fase(t, p(8), 0.3) : 0));
  // calendário
  if (t >= p(3) && t < p(5) && !R.copertina) calendario(t, p(3) + 0.05, p(5), 'apre');
  else if (t >= p(8) && t < p(10) && !R.copertina) calendario(t, p(8) + 0.05, p(10), 'presi');
  else $('#cal').style.opacity = '0';
  // tesouro ×2 + moedas
  const x2 = $('#x2');
  if (t >= E.doppio - 0.1 && t < p(7) + 0.3 && !R.copertina) { mostrar(x2, t, E.doppio - 0.1, p(7) + 0.3, 40); x2.querySelector('span').style.transform = `scale(${batida(t, E.doppio + 0.1)})`; } else x2.style.opacity = '0';
  $$('#monete i').forEach((el, i) => {
    const m = MONETE[i], dt = t - E.doppio - m.atraso, vis = dt > 0 && dt < 1.2 && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${500 + m.dx * suave(fase(dt, 0, 0.8))}px, ${1050 - m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // chip "oggi è offerto da"
  const ch = $('#chip');
  if (t >= E.italia7 - 0.15 && t < p(8) && !R.copertina) { mostrar(ch, t, E.italia7 - 0.15, p(8), 30); ch.style.transform += ` scale(${batida(t, E.nome)})`; } else ch.style.opacity = '0';
  // direct: digita NATALE e envia
  const dm = $('#dm');
  if (t >= p(10) && t < p(11) + 0.1 && !R.copertina) {
    mostrar(dm, t, p(10) + 0.03, p(11) + 0.1, 30);
    const txt = 'NATALE', n = Math.floor(clamp((t - E.natale10 + 0.25) / 0.45) * txt.length), inviato = t >= E.direct;
    dm.querySelector('.tx').textContent = inviato ? 'Messaggio…' : n ? txt.slice(0, n) : 'Messaggio…';
    const msg = dm.querySelector('.msg'); msg.style.opacity = inviato ? '1' : '0'; msg.style.transform = `scale(${inviato ? ressalto(fase(t, E.direct, 0.3)) : 0.5})`;
  } else dm.style.opacity = '0';
  // contatos
  const cn = $('#contatti');
  if (t >= p(11) && !R.copertina) {
    mostrar(cn, t, p(11) + 0.05, R.durata - 0.12, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(11) + 0.15 + i * 0.18, evI = [E.mandalo + 0.25, E.negozio11][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.08;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.08)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.negozio11 + 0.2, 0.5);
  ae.style.opacity = ka > 0 && ka < 1 && !R.copertina ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  // rótulo da loja de exemplo
  let tags = '';
  if (((t >= p(2) && t < p(3)) || rua) && !R.copertina) {
    const q = projetar(SH.x, L.hc + LOTE * 1.05, SH.z);
    if (q.ok) tags = `<div class="tg" style="left:${clamp(q.x, 280, 800).toFixed(0)}px;top:${clamp(q.y, 600, 1150).toFixed(0)}px">🎄 IL TUO NEGOZIO</div>`;
  }
  if ($('#tags').innerHTML !== tags) $('#tags').innerHTML = tags;
  velo(t, TAGLI, IMP, R.copertina);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  toque(t, toques);
  legenda(R, t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0, 'scintilla', { vol: 0.5 }); add(0.05, 'vento', { dur: 2.2, vol: 0.18 }); add(E.natale0, 'ding', { vol: 0.6, tono: 1.3 });
  for (let k = 0; k < 6; k++) add(0.3 + k * 0.35, 'tick', { vol: 0.2, tono: 1.4 + (k % 3) * 0.15 });   // campanelli
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.35, dur: 0.3 }); add(tc, 'pop', { vol: 0.25, tono: 0.8 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.1) add(ini, 'stamp', { vol: 0.45 }); });
  add(E.luci, 'scintilla', { vol: 0.5 }); add(E.addobbati, 'ding', { vol: 0.5, tono: 1.25 });
  add(E.calendario, 'riser', { dur: 0.8, vol: 0.3 });
  for (let n = 0; n < 24; n++) add(E.ventiquattro + n * 0.07, 'pop', { vol: 0.22, tono: 1 + (n % 8) * 0.06 });
  for (let x = p(5) + 0.1; x < p(7) - 0.3; x += 0.27) add(x, 'tap', { vol: 0.16, tono: 0.8 });
  add(E.tesoro - 0.25, 'pop', { vol: 0.6, tono: 1.1 }); add(E.doppio, 'coin', { vol: 0.75 }); add(E.doppio + 0.05, 'scintilla', { vol: 0.55 });
  MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.doppio + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  add(E.italia7 - 0.15, 'ding', { vol: 0.5, tono: 1.2 }); add(E.nome, 'select', { vol: 0.5 });
  PRESI.forEach((_, k) => add(p(8) + 0.15 + k * 0.1, 'stamp', { vol: 0.18 }));
  add(E.prima - 0.05, 'ding', { vol: 0.6, tono: 1.35 });
  for (let k = 0; k < 6; k++) add(E.natale10 - 0.25 + k * 0.075, 'tasto', { vol: 0.35 });
  add(E.direct, 'whoosh', { vol: 0.45, dur: 0.3 }); add(E.direct + 0.05, 'pop', { vol: 0.6, tono: 1.2 });
  [E.mandalo + 0.25, E.negozio11].forEach((ti, i) => { add(ti, 'tap', { vol: 0.7 }); add(ti + 0.08, 'ding', { vol: 0.45, tono: 1.2 + i * 0.1 }); });
  add(E.negozio11 + 0.2, 'whoosh', { vol: 0.55, dur: 0.45 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  L = D.luoghi.find(l => l.nome === R.citta);
  L.hc = citta.dadosCidade(L).hc;
  // loja de exemplo no lugar de uma casa perto da piazza (casa comum, sem cargo), sem nome de ninguém
  const k = D.snap.cariche ?? {}, cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const casa = L.casas.map(i => D.casas[i]).filter(c => !cargos.has(c.conta) && c.livello <= 3).sort((a, b) => a.lote - b.lote)[4];
  citta.posCasa(casa);
  citta.nascoste.add(casa.conta); citta.cache.delete(L.id); citta.ultimo = null;
  const rot = posLote(casa.lote).rot;
  SH = { x: casa.x, z: casa.z, rot };
  F = { z: casa.z + (rot === 0 ? 1 : -1) * (LOTE * 0.5 + RUA / 2), lado: rot === 0 ? 1 : -1 };
  neg = creaNegozio3D({ nome: 'IL TUO NEGOZIO', colore: '#D3252B', tipo: 'altro', logo: '', natale: true, stile: {} });
  neg.scale.setScalar(LOTE); neg.position.set(SH.x, L.hc + 0.0009, SH.z); neg.rotation.y = rot;
  mappa.scene.add(neg);
  omino = costruisci({ c: 'donna', pelle: 1, capelli: 'coda', colCap: 4, maglia: 4, pant: 1, gonna: false, acc: ['natale'] }, H); omino.visible = false; mappa.scene.add(omino);
  baule = forziere(); baule.rotation.y = -Math.PI / 2; baule.visible = false; mappa.scene.add(baule);
  neve = criaNeve();
  $('#cal .gr').innerHTML = Array.from({ length: 24 }, (_, i) => `<i>${i + 1}</i>`).join('');
  $('#monete').innerHTML = MONETE.map(m => `<i>${m.em}</i>`).join('');
  montarChaves();
  TAGLI = [p(1), p(2), p(3), p(5), p(7), p(8), p(10), p(11)];
  IMP = [E.natale0, E.doppio];
  stampi = criaCarimbi([
    ['🎄 <span class="g">SABATO</span>', 230, 150, E.natale0 - 0.05, p(1), -3],
    ['❄️ NEVE E <span class="g">LUCI</span>', 230, 120, E.luci - 0.05, p(2), 3],
    ['🎄 MERCATINO<br>DI <span class="g">NATALE</span>', 230, 110, E.mercatino - 0.05, p(3), -3],
    ['⚠️ <span class="r">SOLO 24</span>', 1080, 130, E.solo - 0.05, E.prima - 0.1, 3],
  ]);
  toques = [[E.prima - 0.05, () => centro($$('#cal .gr i')[TUO - 1])], [E.direct - 0.15, () => centro($('#dm .in em'))], [E.mandalo + 0.25, () => centro($('#contatti .r em'))], [E.negozio11, () => centro($$('#contatti .r em')[1])]];
  copertina(R, ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#cal', '#chip', '#x2', '#monete', '#dm', '#tags', '#buio']);
  console.log(`dati ${D.snap.dati_fino} · ${L.nome} · loja de exemplo no lote ${casa.lote} rot ${rot}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
