// Reel 26 "votami" (05/11): interação — "voto @nome" nos comentários dá +5 pontos (1 por pessoa em cada post),
// Presidente 1.669 × desafiante a menos de 40, "non hai la casa? scrivi la tua città", domingo 21:00, "tu chi voti?"
// com comentários chegando e o coração do "metti mi piace". O fim volta à primeira cena (loop). window.preparar/quadro/suoni.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa, COR_MAR } from '../js/mappa.js';
import { Citta, LOTE } from '../js/citta.js';
import { ALTURA_NIVEL } from '../js/modelli.js';
import { costruisci } from '../js/decori.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const conta = (t, ini, dur, v, de = 0) => de + (v - de) * (1 - Math.pow(1 - fase(t, ini, dur), 3));
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);

let D, mappa, citta, R, E, N, chaves, deco = [], etichette = [], stampi = [], casas = {};
const GIORNO = { mar: new THREE.Color(COR_MAR), terra: new THREE.Color('#ffffff'), ceu: 2.3, sol: 2.4, ceuC: new THREE.Color('#ffffff'), solC: new THREE.Color('#fff1dc') };
const NOTTE = { mar: new THREE.Color('#1B2E55'), terra: new THREE.Color('#7381A8'), ceu: 1.1, sol: 0.7, ceuC: new THREE.Color('#B9C6FF'), solC: new THREE.Color('#A9BBFF') };
const FLUSSO = [['🦁', 'voto @…'], ['🤩', 'voto @…'], ['😎', 'voto @…'], ['🔥', 'voto @…']];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
function ceu(k) {
  const c = GIORNO.mar.clone().lerp(NOTTE.mar, k);
  mappa.scene.background.copy(c); mappa.scene.fog.color.copy(c); mappa.mar.material.color.copy(c);
  mappa.matTerreno.color.copy(GIORNO.terra.clone().lerp(NOTTE.terra, k));
  mappa.ceu.intensity = GIORNO.ceu + (NOTTE.ceu - GIORNO.ceu) * k; mappa.ceu.color.copy(GIORNO.ceuC.clone().lerp(NOTTE.ceuC, k));
  mappa.sol.intensity = GIORNO.sol + (NOTTE.sol - GIORNO.sol) * k; mappa.sol.color.copy(GIORNO.solC.clone().lerp(NOTTE.solC, k));
  mappa.notte = k > 0.6;
  citta.grupoNotte.visible = k > 0.6;
}
function decorare(conta, extra) {
  const casa = D.porConta.get(conta);
  if (!casa) throw new Error(`@${conta} não está no mapa`);
  const l = D.luoghi[casa.luogo];
  citta.nascoste.add(conta); citta.cache.delete(l.id); citta.ultimo = null;
  const o = costruisci(D, citta, () => !!mappa.notte, casa, { squadra: null, extra: new Set(extra) });
  citta.grupo.add(o.g);
  deco.push(o);
  return { casa, l, o, p: citta.posCasa(casa), topo: casa.y + (o.pilha + 0.3) * LOTE, h: ALTURA_NIVEL[casa.livello] };
}

const TAGLI = () => [E.p2, E.p6, E.p8, E.p10, E.p11, E.p14].map(x => x - 0.1);
const notteIn = t => { const T = TAGLI(); return t < T[0] || (t >= T[1] && t < E.p7 - 0.1) || t >= R.durata - 0.6; };

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (o, dist, az, giu = 0.22) => ({ x: o.p.x, z: o.p.z, dist, az, giu });
  const Q = (o, az, perto = 1) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu: o.h > 1.5 ? 0.28 : 0.08 });
  const [T1, T2, T3, T4, T5, T6] = TAGLI(), Pr = casas.pres, S = casas.sfid, Nw = casas.nuova;
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = P(Pr, 1.45, 0.9);
  const lista = [
    ...cena(0, T1, ABRE, P(Pr, 1.2, 1.5)),
    ...cena(T1, T2, paese(0.95, -0.12), paese(0.85, 0.06)),
    [T2, P(Pr, 1.5, 2.0)], [E.p7 - 0.12, P(Pr, 1.3, 2.5)], [E.p7 - 0.1, Q(S, -0.5, 1.25)], [T3 - 0.01, Q(S, 0.3, 1.0)],
    ...cena(T3, T4, { ...Q(Nw, -0.6, 1.5), giu: 0.1 }, Q(Nw, 0.2, 1.0)),
    ...cena(T4, T5, paese(1.0, -0.15), paese(0.9, 0.05)),
    ...cena(T5, T6, paese(0.82, 0.2, 0.15), paese(0.76, 0.05, 0.15)),
    [T6, paese(0.9, -0.05)], [R.durata - 0.62, paese(0.84, 0.06)], [R.durata - 0.6, { ...ABRE, dist: ABRE.dist * 1.15, az: ABRE.az - 0.25 }], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (p, q) => p + (q - p) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const imp = [E.votare, E.cinque, E.quaranta, E.citta9, E.decide, E.voti, E.piace];
  const tremor = imp.reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

function projetar(x, y, z) { const p = new THREE.Vector3(x, y, z).project(mappa.camera); return { x: (p.x + 1) / 2 * 1080, y: (1 - p.y) / 2 * 1920, ok: p.z < 1 && p.z > -1 }; }
function novaEtichetta(html) { const el = document.createElement('div'); el.className = 'cartello'; el.innerHTML = html; $('#etichette').appendChild(el); return el; }
function legenda(t) {
  const f = R.frasi.find(x => t >= x.ini && t < x.fim);
  const html = f && !R.copertina ? f.linee.map(l => l.filter(w => t >= w[1] && w[0]).map(w => w[2] ? `<span class="g">${esc(w[0])}</span>` : esc(w[0])).join(' ')).filter(Boolean).join('<br>') : '';
  const el = $('#sott'); if (el.innerHTML !== html) el.innerHTML = html;
}
function mostrar(el, t, ini, fim, sobe = 30, base = '') {
  const ent = ressalto(fase(t, ini, 0.32)), sai = fase(t, fim - 0.2, 0.2), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - sai) : '0';
  if (vis) el.style.transform = `${base} translateY(${(1 - Math.min(1, ent)) * sobe - sai * 40}px) scale(${0.85 + 0.15 * ent})`;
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
  if (k <= 0 || k >= 1) { tc.style.opacity = '0'; return; }
  tc.style.left = `${alvo.x}px`; tc.style.top = `${alvo.y}px`;
  tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
}
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const digita = (t, ini, dur, txt) => [...txt].slice(0, Math.floor(clamp((t - ini) / dur) * [...txt].length)).join('');

function quadro(t) {
  camera(t);
  const [T1, T2, T3, T4, T5, T6] = TAGLI();
  const kn = notteIn(t) ? 1 : 0;
  ceu(kn);
  $('#vignetta').style.opacity = String(kn);
  for (const o of deco) o.anima(t * 1000);
  const kN = t < E.citta9 - 0.1 ? 0.001 : ressalto(fase(t, E.citta9 - 0.1, 0.45));
  casas.nuova.o.g.scale.setScalar(LOTE * Math.max(0.001, t >= T3 && t < T4 ? kN : 1));
  const impactos = [E.cinque, E.quaranta, E.decide, E.voti, E.piace];
  const fl = Math.max(...TAGLI().map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // títulos
  const tit = $('#titolo');
  const cenas = [
    [0, T1, t < E.p1 ? ['🤔 LO SAPEVI?', ''] : ['🗳️ IL PRESIDENTE', 'LO VOTI QUI SOTTO']],
    [T3, T4, ['🏠 NON HAI', 'ANCORA LA CASA?']],
    [T5, T6, t < E.p12 ? ['ALLORA…', ''] : ['🤔 TU CHI VOTI?', t >= E.sotto13 - 0.05 ? 'SCRIVILO QUI SOTTO' : '']],
  ];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; tit.querySelector('.t1').style.transform = `scale(${batida(t, E.voti)})`; } else tit.style.opacity = '0';
  const ar = $('#arrow');
  const arVis = (t >= E.sotto1 - 0.1 && t < T1) || (t >= E.sotto13 - 0.1 && t < T6);
  ar.style.opacity = arVis ? '1' : '0';
  ar.style.transform = `translateY(${20 * Math.abs(Math.sin(t * 5))}px)`;
  // 1. comentário "voto @…", +5, 1 voto a persona
  const cm = $('#comm'), tx = cm.querySelector('.txt');
  const emVoto = t >= T1 && t < T2, emCasa = t >= T3 && t < T4;
  mostrar(cm, t, emVoto ? T1 + 0.05 : T3 + 0.05, emVoto ? T2 : T4);
  if (!emVoto && !emCasa) cm.style.opacity = '0';
  if (emVoto) tx.innerHTML = `<span class="v">${esc(digita(t, E.voto2 - 0.05, 0.4, 'voto '))}${esc(digita(t, E.chiocciola - 0.05, 0.6, '@nome'))}</span>`;
  if (emCasa) tx.textContent = digita(t, E.citta9 - 0.6, 0.6, `📍 ${R.demo_citta}`);
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  mostrar($('#piu5'), t, E.cinque - 0.05, T2, 30, 'translateX(-50%)');
  if (t >= E.cinque) $('#piu5').style.transform += ` scale(${batida(t, E.cinque)})`;
  mostrar($('#unvoto'), t, E.persona - 0.1, T2, 30, 'translateX(-50%)');
  // 2. Presidente × desafiante
  const sf = $('#sfida');
  mostrar(sf, t, E.milleseicento - 0.2, T3);
  const ns = sf.querySelectorAll('.n');
  ns[0].textContent = num(conta(t, E.milleseicento - 0.2, 0.9, N.presidente, 0)); ns[1].textContent = num(conta(t, E.p7, 0.9, N.sfidante, 0));
  pulo(sf.querySelector('.diff'), t, E.quaranta - 0.05);
  // 4. domingo
  const vo = $('#voto');
  mostrar(vo, t, T4, T5, 40);
  vo.querySelector('.ore').style.transform = `scale(${batida(t, E.ventuno)})`;
  pulo(vo.querySelector('.t'), t, E.decide - 0.05);
  // 5. comentários chegando
  [...$('#flusso').children].forEach((el, i) => { if (t < T5 || t >= T6) { el.style.opacity = '0'; return; } pulo(el, t, E.voti + 0.05 + i * 0.3); });
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), s = ressalto(fase(t, e.ini, 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s})`;
  }
  // 6. coração
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T6, R.durata - 0.3, 30);
  lk.querySelector('.t').innerHTML = t >= E.p15 - 0.05 ? 'COSÌ LO VEDONO <span class="g">TUTTI</span>' : 'METTI <span class="g">MI PIACE</span>';
  cu.textContent = t >= E.piace ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.piace ? batida(t, E.piace) * (1 + 0.04 * Math.sin((t - E.piace) * 8)) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T6) tocco(t, E.piace - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.piace - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${450 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'stamp', { vol: 0.5 }); add(E.sapevi, 'select', { tono: 1.1 }); add(E.votare, 'flap', { vol: 0.5 }); add(E.sotto1, 'pop', { vol: 0.5, tono: 1.2 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  for (let i = 0; i < 5; i++) add(E.voto2 - 0.05 + i * 0.08, 'tasto', { vol: 0.45, tono: 1 + (i % 3) * 0.08 });
  for (let i = 0; i < 5; i++) add(E.chiocciola - 0.05 + i * 0.12, 'tasto', { vol: 0.45, tono: 1.1 + (i % 3) * 0.08 });
  add(E.cinque - 0.38, 'silenzio', { dur: 0.33 }); add(E.cinque - 0.06, 'boom', { vol: 0.8 }); add(E.cinque - 0.05, 'stamp', { vol: 0.85 }); add(E.cinque + 0.02, 'coin', { vol: 0.6 });
  add(E.persona - 0.1, 'pop', { vol: 0.55, tono: 1.1 }); add(E.post5, 'ding', { vol: 0.4, tono: 1.3 });
  for (let t = E.milleseicento - 0.2, k = 0; t < E.milleseicento + 0.7; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  add(E.p7 - 0.12, 'whoosh', { vol: 0.4, dur: 0.35 });
  add(E.quaranta - 0.4, 'silenzio', { dur: 0.35 }); add(E.quaranta - 0.38, 'riser', { dur: 0.33, vol: 0.5 }); add(E.quaranta - 0.04, 'boom', { vol: 0.85 }); add(E.quaranta - 0.03, 'stamp', { vol: 0.95 });
  add(E.casa8, 'ding', { vol: 0.45, tono: 1.0 });
  for (let i = 0; i < 6; i++) add(E.citta9 - 0.6 + i * 0.1, 'tasto', { vol: 0.45, tono: 1 + (i % 3) * 0.08 });
  add(E.citta9 - 0.1, 'pop', { vol: 0.8, tono: 0.8 }); add(E.citta9, 'scintilla', { vol: 0.5 });
  add(E.domenica, 'ding', { vol: 0.5, tono: 1.0 }); add(E.ventuno, 'ding', { vol: 0.5, tono: 1.25 }); add(E.decide - 0.04, 'stamp', { vol: 0.85 });
  add(E.p11, 'riser', { dur: Math.max(0.2, E.voti - E.p11 - 0.05), vol: 0.4 }); add(E.voti - 0.03, 'boom', { vol: 0.7 }); add(E.voti, 'stamp', { vol: 0.8 });
  FLUSSO.forEach((_, i) => add(E.voti + 0.05 + i * 0.3, 'notifica', { vol: 0.35, tono: 1 + i * 0.06 }));
  add(E.sotto13, 'pop', { vol: 0.55, tono: 1.2 });
  add(E.piace - 0.12, 'tap', { vol: 0.8 }); add(E.piace, 'pop', { vol: 0.8, tono: 1.2 }); add(E.piace + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.piace + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.tutti, 'ding', { vol: 0.45, tono: 1.3 });
  add(R.durata - 0.6, 'riser', { dur: 0.55, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi; N = R.num;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  const k = D.snap.cariche;
  casas.pres = decorare(k.presidente.conta, ['presidenza', 'fascia']);
  casas.sfid = decorare(R.sfidante, []);
  const cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const c = D.casas.filter(x => D.luoghi[x.luogo].nome === R.demo_citta && !cargos.has(x.conta) && x.livello >= 2 && x.livello <= 4).sort((a, b) => b.tot - a.tot)[0];
  casas.nuova = decorare(c.conta, []);
  citta.atualizar?.(true);
  $('#flusso').innerHTML = FLUSSO.map(([e, x]) => `<div><small>${e} @…</small>${esc(x)}</div>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [['🗳️ 1 VOTO =<br><span class="g">+5 PUNTI</span>', 1000, 96, E.p4 + 0.02, E.cinque - 0.05, -3]]
    .map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  etichette.push({ el: novaEtichetta(`<div class="box oro"><b>👑 PRESIDENTE</b><em>@${esc(k.presidente.conta)}</em></div><div class="freccia"></div>`), p: casas.pres.p, y: casas.pres.topo, vis: t => t >= 0.3 && t < T[0], ini: 0.3 });
  etichette.push({ el: novaEtichetta(`<div class="box"><b>😎 SFIDANTE</b><em>@${esc(R.sfidante)}</em></div><div class="freccia"></div>`), p: casas.sfid.p, y: casas.sfid.topo, vis: t => t >= E.p7 + 0.2 && t < E.quaranta - 0.1, ini: E.p7 + 0.2 });
  etichette.push({ el: novaEtichetta(`<div class="box"><b>🏠 LA TUA CASA</b><em>📍 ${esc(R.demo_citta).toUpperCase()}</em></div><div class="freccia"></div>`), p: casas.nuova.p, y: casas.nuova.topo, vis: t => t >= E.citta9 + 0.25 && t < T[3], ini: E.citta9 + 0.25 });
  montarChaves();
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const el = document.createElement('div');
      el.className = 'forte';
      el.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      el.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(el);
    }
    for (const s of ['#stampi', '#fisso', '#titolo', '#arrow', '#cuori', '#tocco']) $(s).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · presidente @${k.presidente.conta} ${k.presidente.pts} · sfidante @${R.sfidante} ${casas.sfid.casa.sett} · demo @${c.conta} (${R.demo_citta})`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
