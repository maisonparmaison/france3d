// Reel 2 "Jour 2": mapa vazio (cinza) -> as casas REAIS caem na ordem de chegada -> départements vazios em vermelho ->
// Le Havre, Tours, Perpignan -> compartilhar -> comentário de exemplo. Dados congelados no roteiro (strumenti/faz-jour2.mjs).
// Mesma interface dos outros gravadores: window.preparar(roteiro), window.quadro(t), window.suoni(). Tudo é função de t.
import * as THREE from 'three';
import { Mappa } from '../js/mappa.js';
import { geometriaCasa } from '../js/modelli.js';
import { montarCapa } from './capa.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const pulso = (t, lista, dec) => lista.reduce((s, [ti, f]) => s + (t >= ti ? f * Math.exp(-(t - ti) / dec) : 0), 0);

let mappa, geo, R, chaves, cena;

async function carregar() {
  const img = new Image();
  const [g, ril] = await Promise.all([
    fetch('../data/geo.json').then(r => r.json()),
    fetch('../data/rilievo.bin').then(r => r.arrayBuffer()),
    new Promise((ok, erro) => { img.onload = ok; img.onerror = erro; img.src = '../data/terreno.png'; }),
  ]);
  geo = g;
  mappa = new Mappa($('#cena'), geo, new Uint16Array(ril), img, { gravacao: true });
  Object.assign(window, { preparar, quadro, suoni });
}

const xz = (lon, lat) => { const P = geo.proj; return [(lon - P.LON0) * P.KM * Math.cos(lat * Math.PI / 180), (P.LAT0 - lat) * P.KZ]; };

// pinta os départements numa textura transparente estendida sobre a própria malha do relevo
function camada(feats) {
  const c = document.createElement('canvas'), b = geo.bbox, K = 2;
  c.width = (b.x1 - b.x0) * K; c.height = (b.z1 - b.z0) * K;
  const g = c.getContext('2d');
  g.fillStyle = '#EF2B2B'; g.strokeStyle = '#8E0F14'; g.lineWidth = 5; g.lineJoin = 'round';
  for (const f of feats) for (const pol of f.poligoni) {
    g.beginPath();
    for (const anel of pol) { anel.forEach(([lo, la], i) => { const [x, z] = xz(lo, la), px = (x - b.x0) * K, py = (z - b.z0) * K; if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.closePath(); }
    g.fill('evenodd'); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;   // os mipmaps saíam vazios: de longe (< 1 px/km) o vermelho sumia
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
  const gr = new THREE.Group();
  for (const m of mappa.terreno.children) { const o = new THREE.Mesh(m.geometry, mat); o.renderOrder = 1; gr.add(o); }
  gr.position.y = 0.6; mappa.scene.add(gr);
  return { gr, mat };
}

function montarCasas() {
  const VAR = 6, mats = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });   // transparent + renderOrder: desenha depois do vermelho
  const grupos = Array.from({ length: VAR }, () => []);
  R.case.forEach(([x, z, n], i) => grupos[i % VAR].push({ x, z, i, y: mappa.altura(x, z), ini: R.eventi.casas + (R.eventi.casas_fim - R.eventi.casas) * Math.pow(i / (R.case.length - 1), 0.72), n }));
  return grupos.map((lista, v) => {
    const im = new THREE.InstancedMesh(geometriaCasa(1 + (v % 3), v), mats, lista.length);
    im.frustumCulled = false; im.renderOrder = 2; mappa.scene.add(im);
    return { im, lista };
  });
}

function montarCamera() {
  const E = R.eventi, b = geo.vista ?? geo.bbox;
  const P = { x: (b.x0 + b.x1) / 2 + 45, z: (b.z0 + b.z1) / 2 + 75, y: 0, dist: 3300, az: 0, el: 64 };
  const cid = n => R.citta.find(c => c.nome === n), alvo = n => ({ x: cid(n).x, z: cid(n).z + 18, dist: 620, el: 52 });
  const [h, to, pe] = E.citta;
  chaves = [
    [0, { ...P, z: P.z - 60, dist: 2050, az: -0.22, el: 50 }],
    [E.vide, { ...P, dist: 3200, az: -0.06 }],
    [E.casas, { ...P, dist: 3300, az: -0.05 }],
    [E.casas_fim, { ...P, dist: 3200, az: 0.05, el: 62 }],
    [E.regioni, { ...P, az: 0.06, el: 62 }],
    [E.rosso - 0.1, { ...P, dist: 3260, az: 0.03 }],
    [E.rosso + 0.5, { ...P, dist: 3150, az: 0, el: 70 }],
    [h - 0.35, { ...P, dist: 3080, az: -0.03, el: 68 }],
    [h + 0.15, { ...alvo('Le Havre'), az: -0.1 }],
    [to - 0.18, { ...alvo('Le Havre'), dist: 560, az: -0.04 }],
    [to + 0.12, { ...alvo('Tours'), az: 0 }],
    [pe - 0.2, { ...alvo('Tours'), dist: 570, az: 0.04 }],
    [pe + 0.14, { ...alvo('Perpignan'), az: 0.08 }],
    [pe + 0.85, { ...alvo('Perpignan'), dist: 540, az: 0.14 }],
    [E.zero, { ...P, dist: 3250, az: 0.03, el: 66 }],
    [E.invia, { ...P, dist: 3150, az: -0.03, el: 66 }],
    [E.toi, { ...P, dist: 3250, az: 0 }],
    [E.scrivi_fim, { ...alvo('Tours'), dist: 900, az: 0.05, el: 48 }],
    [R.durata, { ...alvo('Tours'), dist: 720, az: 0.16, el: 45 }],
  ].map(([t, k]) => [t, k.dist > 1500 ? { ...k, dist: k.dist * 1.07 } : k]);
}

function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1][0]) i++;
  const [t0, a] = chaves[i], [t1, b] = chaves[i + 1];
  const s = suave(clamp((t - t0) / (t1 - t0))), l = (p, q) => p + (q - p) * s;
  const k = { x: l(a.x, b.x), z: l(a.z, b.z), y: 0, az: l(a.az, b.az), el: l(a.el, b.el), dist: Math.exp(l(Math.log(a.dist), Math.log(b.dist))) };
  const c = mappa.camera, el = k.el * Math.PI / 180, d = k.dist, tr = pulso(t, cena.impatti, 0.12) * d * 0.005;
  c.position.set(k.x + Math.sin(k.az) * Math.cos(el) * d + Math.sin(t * 83) * tr, Math.sin(el) * d + Math.cos(t * 71) * tr * 0.6, k.z + Math.cos(k.az) * Math.cos(el) * d + Math.sin(t * 97) * tr);
  c.up.set(0, 1, 0); c.lookAt(k.x, 0, k.z);
  c.near = d * 0.05; c.far = d * 6 + 400;
  c.updateProjectionMatrix();
  if (R.copertina?.giu) c.setViewOffset(1080, 1920, 0, -R.copertina.giu, 1080, 1920);
  c.updateMatrixWorld(true);
  return k;
}
const projetar = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(mappa.camera); return { x: (p.x + 1) * 540, y: (1 - p.y) * 960 }; };

function legenda(t) {
  const i = R.frasi.findIndex(f => t >= f.ini && t < f.fim), el = $('#sott');
  if (i < 0 || R.copertina) { el.innerHTML = ''; el.dataset.f = ''; return; }
  const f = R.frasi[i];
  if (el.dataset.f !== String(i)) { el.dataset.f = String(i); el.innerHTML = f.linee.map(l => l.map(w => `<span class="w ${w[2] ?? ''}">${esc(w[0])}</span>`).join(' ')).join('<br>'); }
  const sp = el.querySelectorAll('.w'); let k = 0;
  for (const l of f.linee) for (const w of l) {
    const s = fase(t, w[1], 0.18), e = sp[k++], extra = w[2] ? 1 + 0.06 * clamp(1 - (t - w[1]) / 0.45) : 1;
    e.style.visibility = s > 0 ? 'visible' : 'hidden';
    e.style.transform = `translateY(${(1 - suave(s)) * 26}px) scale(${(0.35 + 0.65 * ressalto(s)) * extra})`;
  }
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
function quadro(t) {
  const E = R.eventi, k = camera(t), esc3 = 35 * clamp(k.dist / 3200, 0.3, 1);
  let vistas = 0;
  for (const { im, lista } of cena.casas) {
    lista.forEach((c, j) => {
      const s = ressalto(fase(t, c.ini, 0.3)), q = suave(fase(t, c.ini, 0.16));
      if (t >= c.ini) vistas++;
      M4.compose(V.set(c.x, c.y + (1 - q) * 160 * (k.dist / 2900), c.z), Q.setFromAxisAngle(Y, 0.5), S.setScalar(Math.max(0.001, s * esc3)));
      im.setMatrixAt(j, M4);
    });
    im.instanceMatrix.needsUpdate = true;
  }
  // vermelho: acende com um estouro e respira; o département de exemplo (Tours) volta ao verde quando a casa cai
  const ac = fase(t, E.rosso, 0.22), respira = 0.84 + 0.1 * Math.sin((t - E.rosso) * 6.5), alfa = ac * (respira + 0.2 * Math.exp(-Math.max(0, t - E.rosso) / 0.25));
  cena.vuoti.mat.opacity = alfa; cena.vuoti.gr.visible = alfa > 0;
  const a2 = alfa * (1 - fase(t, E.casa, 0.35)); cena.esempio.mat.opacity = a2; cena.esempio.gr.visible = a2 > 0;
  const tours = R.citta.find(c => c.nome === 'Tours'), sc = ressalto(fase(t, E.casa, 0.35));
  cena.casaEs.visible = t >= E.casa; cena.casaEs.scale.setScalar(Math.max(0.01, sc * 60));
  cena.casaEs.position.set(tours.x, mappa.altura(tours.x, tours.z) + (1 - suave(fase(t, E.casa, 0.2))) * 120, tours.z);

  // cinza enquanto a França está vazia
  const cinza = 1 - fase(t, E.casas - 0.05, 0.12);
  $('#cena').style.filter = cinza > 0 && !R.copertina ? `grayscale(${cinza * 0.95}) brightness(${1 - 0.2 * cinza})` : '';
  $('#cena').style.transform = R.copertina ? '' : `scale(${1 + 0.045 * pulso(t, cena.impatti, 0.15)})`;
  $('#flash').style.opacity = R.copertina ? 0 : clamp(pulso(t, cena.flash, 0.09) * 0.6);

  const st = fase(t, E.vide, 0.16), tb = $('#timbro');
  tb.style.opacity = t >= E.vide && t < E.casas ? 1 : 0;
  tb.style.transform = `rotate(-9deg) scale(${2.4 - 1.4 * suave(st)})`;

  // contadores
  const salto = t >= E.casas && t < E.casas_fim ? 1 + 0.03 * Math.sin(t * 38) : 1 + 0.16 * pulso(t, [[E.casas_fim, 1]], 0.16);
  $('#cont').innerHTML = `<span class="g">${vistas}</span> maison${vistas === 1 || vistas === 0 ? '' : 's'}`;
  $('#cont').style.transform = `scale(${salto})`;
  const c2 = t >= E.zero ? '' : t >= E.rosso ? `<span class="r">${R.n_vuoti}</span> départements vides` : t >= E.regioni ? '<span class="g">13/13</span> régions' : `<span class="g">${R.n_citta}</span> villes`;
  const t2 = t >= E.rosso ? E.rosso : t >= E.regioni ? E.regioni : E.villes;
  $('#cont2').innerHTML = c2; $('#cont2').style.transform = `scale(${ressalto(fase(t, t2, 0.28))})`;
  if (R.copertina) $('#testa').style.display = 'none';
  legenda(t);

  // etiquetas das 3 cidades com zero
  cena.pins.forEach((p, i) => {
    const t0 = E.citta[i] + 0.06, s = ressalto(fase(t, t0, 0.24)), fora = t < t0 || t >= E.invia || R.copertina || (k.dist < 1500 && t >= (E.citta[i + 1] ?? E.zero) - 0.05), q = projetar(p.x, p.y, p.z);
    const geral = k.dist > 1500 && t > E.citta[2] ? 0.66 : 1;
    p.el.style.opacity = fora ? 0 : 1;
    p.el.style.transform = `translate(${q.x - p.el.offsetWidth / 2}px, ${q.y - p.el.offsetHeight}px) scale(${s * geral})`;
    p.el.querySelector('b').style.display = t >= E.zero || k.dist < 1500 ? 'block' : 'none';
  });

  // avião de papel: sai do mapa e cruza a tela
  const pv = fase(t, E.invia, 1.15), av = $('#aereo');
  av.style.opacity = pv > 0 && pv < 1 ? 1 : 0;
  av.style.transform = `translate(${-240 + 1400 * suave(pv)}px, ${1120 - 620 * pv + Math.sin(pv * 7) * 60}px) rotate(${-6 + Math.sin(pv * 7) * 10}deg)`;

  // comentário de exemplo
  const cm = $('#commento'), n = Math.round(fase(t, E.scrivi, E.scrivi_fim - E.scrivi) * R.commento.testo.length);
  cm.style.opacity = t >= E.toi ? 1 : 0;
  cm.style.transform = `scale(${ressalto(fase(t, E.toi, 0.25))})`;
  cm.querySelector('.testo').textContent = R.commento.testo.slice(0, n) + (n < R.commento.testo.length || (t * 2.4) % 1 < 0.55 ? '|' : '');
  const ex = $('#esempio'), q = projetar(tours.x, 0, tours.z + 30);
  ex.style.opacity = t >= E.casa + 0.1 ? 1 : 0; ex.style.transform = `translate(${q.x - 85}px, ${q.y + 40}px)`;

  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const E = R.eventi, L = [], add = (t, tipo, o = {}) => { if (t >= 0 && t < R.durata) L.push({ t: +t.toFixed(3), tipo, ...o }); };
  add(0, 'vento', { dur: 2.2, vol: 0.7 }); add(0.02, 'boom', { vol: 0.45 });
  add(E.vide, 'stamp'); add(E.vide + 0.02, 'boom', { vol: 0.5 });
  add(E.casas - 0.35, 'riser', { dur: 0.35, vol: 0.5 }); add(E.casas, 'whoosh', { dur: 0.5 }); add(E.casas + 0.02, 'ding', { tono: 1.1, vol: 0.5 });
  cena.casas.flatMap(g => g.lista).sort((a, b) => a.ini - b.ini).filter((_, i) => i % 6 === 0).forEach((c, i) => add(c.ini + 0.15, 'pop', { tono: 0.85 + i * 0.013, vol: 0.4 }));
  add(E.casas_fim, 'coin'); add(E.villes, 'select'); add(E.regioni, 'stamp', { vol: 0.6 }); add(E.regioni + 0.08, 'ding', { tono: 1.15, vol: 0.5 });
  add(E.rosso - 0.5, 'riser', { dur: 0.5, vol: 0.45 }); add(E.rosso, 'boom', { vol: 0.7 }); add(E.rosso + 0.02, 'errore', { vol: 0.6 });
  add(E.personne, 'vento', { dur: 1.2, vol: 0.5 });
  E.citta.forEach((t, i) => { add(t - 0.28, 'whoosh', { dur: 0.4, vol: 0.7 }); add(t + 0.08, 'stamp', { vol: 0.65, tono: 1 - i * 0.06 }); });
  add(E.citta[2] + 0.8, 'whoosh', { dur: 0.6, giu: true, vol: 0.6 }); add(E.zero, 'errore', { vol: 0.7 }); add(E.zero, 'boom', { vol: 0.45 });
  add(E.invia, 'whoosh', { dur: 1.0 }); add(E.invia + 0.95, 'notifica');
  add(E.toi, 'pop');
  [...R.commento.testo].forEach((c, i) => { if (c !== ' ') add(E.scrivi + (i + 0.5) * (E.scrivi_fim - E.scrivi) / R.commento.testo.length, 'tasto'); });
  add(E.casa + 0.12, 'stamp'); add(E.casa + 0.14, 'boom', { vol: 0.4 }); add(E.casa + 0.2, 'scintilla', { vol: 0.8 });
  for (const f of R.frasi) for (const l of f.linee) for (const w of l) if (w[2] && !L.some(s => Math.abs(s.t - w[1]) < 0.15)) add(w[1], 'tap', { vol: 0.4 });
  return L.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro;
  await Promise.all(['900 104px Nunito', '800 50px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  const E = R.eventi, es = R.vuoti.filter(f => f.cod === '37');
  cena = {
    casas: montarCasas(), vuoti: camada(R.vuoti.filter(f => f.cod !== '37')), esempio: camada(es),
    impatti: [[E.vide + 0.02, 1], [E.casas, 0.7], [E.rosso, 1], [E.zero, 0.7], [E.casa + 0.14, 0.9], ...E.citta.map(t => [t + 0.08, 0.5])],
    flash: [[E.casas, 1.2], [E.rosso, 0.6], [E.zero, 0.5]],
  };
  cena.casaEs = new THREE.Mesh(geometriaCasa(2, 1), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }));
  cena.casaEs.renderOrder = 3;
  cena.casaEs.rotation.y = 0.5; mappa.scene.add(cena.casaEs);
  cena.pins = R.citta.map(c => {
    const el = document.createElement('div'); el.className = 'pin';
    el.innerHTML = `<div>${esc(c.nome)}<b>0 maison</b></div><i></i>`;
    $('#pins').appendChild(el);
    return { el, x: c.x, z: c.z, y: mappa.altura(c.x, c.z) };
  });
  $('#giorno').textContent = R.titolo;
  $('#commento .chi').innerHTML = `${esc(R.commento.utente)} <span>· à l’instant</span>`;
  montarCamera();
  if (R.copertina) montarCapa(R.copertina);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

carregar().catch(e => console.error('erro ao carregar', e));
