// Reel 27 "pavia" (05/11): negócios — o primeiro cartellone de Pavia (Uelman Multiservizi, cliente real): mergulho até o
// outdoor, serviços, "lo vede chi apre Pavia", toque + cartão + WhatsApp, 3.600 aberturas ontem, 4 vagas (1 pega, 3 livres),
// preço 14,90 + IVA, link in bio → Negozi, coração + "tagga un'attività". O fim volta à primeira cena (loop).
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, posLote } from '../js/citta.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const conta = (t, ini, dur, v, de = 0) => de + (v - de) * (1 - Math.pow(1 - fase(t, ini, dur), 3));
const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);

let D, mappa, citta, R, E, chaves, etichette = [], stampi = [], loja;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
const TAGLI = () => [E.p4, E.p6, E.p8, E.p9, E.p11, E.p12, E.p14].map(x => x - 0.1);

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (dist, az, giu = 0.06) => ({ x: loja.p.x, z: loja.p.z, dist, az, giu });
  const [T1, T2, T3, T4, T5, T6, T7] = TAGLI(), az = loja.az;
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = P(4.5, az - 0.9, 0.12);
  const lista = [
    // mergulho: de longe até o outdoor (chega no "cartellone")
    [0, ABRE], [E.cartellone1, P(0.7, az - 0.25)], [T1 - 0.01, P(0.5, az + 0.25)],
    ...cena(T1, T2, P(0.8, az + 0.5, 0.1), P(1.6, az + 1.0, 0.12)),
    [T2, P(0.55, az + 0.05, -0.14)], [T3 - 0.01, P(0.48, az + 0.45, -0.14)],
    ...cena(T3, T4, paese(1.0, -0.12), paese(0.9, 0.05)),
    ...cena(T4, T5, P(1.9, az - 0.8, 0.14), P(1.4, az - 0.2, 0.14)),
    ...cena(T5, T6, P(1.2, az + 0.9, 0.12), P(0.95, az + 1.4, 0.12)),
    ...cena(T6, T7, paese(0.85, 0.2, 0.15), paese(0.78, 0.05, 0.15)),
    [T7, P(1.3, az - 1.2, 0.2)], [R.durata - 0.6, P(2.2, az - 1.0, 0.16)], [R.durata - 0.01, ABRE],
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
  const imp = [E.cartellone1, E.uelman, E.tocca, E.tremila, E.tre, E.prezzo, E.piace];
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
  if (k <= 0 || k >= 1) return false;
  tc.style.left = `${alvo.x}px`; tc.style.top = `${alvo.y}px`;
  tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
  return true;
}
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const digita = (t, ini, dur, txt) => [...txt].slice(0, Math.floor(clamp((t - ini) / dur) * [...txt].length)).join('');

function quadro(t) {
  camera(t);
  const [T1, T2, T3, T4, T5, T6, T7] = TAGLI();
  const impactos = [E.cartellone1, E.tremila, E.tre, E.prezzo, E.piace];
  const fl = Math.max(...TAGLI().map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  const tit = $('#titolo');
  const cenas = [
    [0, E.lavori - 0.05, t < E.cartellone1 - 0.05 ? ['📍 PAVIA', t >= E.questo - 0.05 ? 'OGGI È COMPARSO QUESTO 👀' : 'OGGI…'] : ['🆕 UN CARTELLONE', 'SULLA MAPPA 3D']],
    [T1, T2, ['👀 LO VEDE', t >= E.mezzo - 0.05 ? 'CHI APRE PAVIA' : '']],
    [T4, E.restano - 0.1, ['📢 CARTELLONI', 'POCHI IN OGNI CITTÀ']],
  ];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  [...$('#chips').children].forEach((el, i) => { if (t >= T1) { el.style.opacity = '0'; return; } pulo(el, t, [E.lavori, E.pittura, E.cartongesso][i] - 0.05); });
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), s = ressalto(fase(t, e.ini, 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s})`;
  }
  // toque, cartão, WhatsApp
  const pL = projetar(loja.p.x, loja.p.y + LOTE * 0.55, loja.p.z);
  const tc1 = t >= E.tocca - 0.1 && t < T3 && tocco(t, E.tocca - 0.1, pL);
  const sc = $('#scheda');
  mostrar(sc, t, E.tocca + 0.1, T3);
  const bw = sc.querySelector('.wa');
  bw.classList.toggle('lampo', t >= E.chiama - 0.05 && t < T3);
  bw.style.transform = `scale(${batida(t, E.whatsapp)})`;
  const tc2 = !tc1 && t >= E.whatsapp - 0.1 && t < T3 && tocco(t, E.whatsapp - 0.1, (() => { const r = bw.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })());
  pulo(sc.querySelector('.msg'), t, E.whatsapp + 0.35);
  // visitas
  const ct = $('#contatore');
  mostrar(ct, t, T3, T4, 20);
  ct.querySelector('.n').textContent = `${num(conta(t, E.tremila - 0.4, 0.7, R.visite, 0))}+`;
  ct.querySelector('.n').style.transform = `scale(${batida(t, E.tremila + 0.3)})`;
  // vagas de cartellone em Pavia
  const po = $('#posti');
  mostrar(po, t, E.cartelloni9 - 0.1, T5, 30);
  [...po.querySelectorAll('.slot i')].forEach((el, i) => pulo(el, t, (i ? E.restano : E.cartelloni9) - 0.05 + i * 0.1, i && t >= E.tre ? `scale(${batida(t, E.tre)})` : ''));
  // preço
  const pr = $('#prezzo');
  mostrar(pr, t, T5 + 0.05, T6);
  pulo(pr.querySelector('.p'), t, E.prezzo - 0.05);
  pulo(pr.querySelector('.d'), t, E.trenta - 0.05);
  pulo(pr.querySelector('.iva'), t, E.trenta + 0.35);
  // passos
  const pa = $('#passi');
  mostrar(pa, t, T6, T7, 30);
  const ps = pa.querySelectorAll('.p');
  pulo(ps[0], t, E.link - 0.05); pulo(ps[1], t, E.tocca13 - 0.05);
  // coração + "tagga un'attività"
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T7, E.tagga - 0.05, 30);
  cu.textContent = t >= E.piace ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.piace ? batida(t, E.piace) : 1})`;
  const rc = cu.getBoundingClientRect();
  const tc3 = !tc1 && !tc2 && t >= T7 && t < E.tagga && tocco(t, E.piace - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  if (!tc1 && !tc2 && !tc3) $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.piace - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${450 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  const cm = $('#comm');
  mostrar(cm, t, E.tagga - 0.05, R.durata - 0.35);
  cm.querySelector('.txt').innerHTML = `${esc(digita(t, E.sotto15, 0.6, 'Qui manca '))}<span class="v">${esc(digita(t, E.attivita, 0.7, '@la_pizzeria_sotto_casa'))}</span>${esc(digita(t, E.citta16 + 0.3, 0.3, ' 🍕'))}`;
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'vento', { vol: 0.35, dur: 1.6 }); add(E.pavia0, 'ding', { vol: 0.5, tono: 1.0 }); add(E.questo, 'pop', { vol: 0.5, tono: 1.2 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(E.cartellone1 - 0.4, 'silenzio', { dur: 0.35 }); add(E.cartellone1 - 0.38, 'riser', { dur: 0.33, vol: 0.5 }); add(E.cartellone1 - 0.04, 'boom', { vol: 0.85 }); add(E.cartellone1 - 0.03, 'stamp', { vol: 0.9 }); add(E.tred, 'scintilla', { vol: 0.45 });
  add(E.uelman, 'flap', { vol: 0.5 }); add(E.uelman + 0.05, 'ding', { vol: 0.45, tono: 1.3 });
  [E.lavori, E.pittura, E.cartongesso].forEach((ti, i) => add(ti - 0.05, 'pop', { vol: 0.6, tono: 1 + i * 0.12 }));
  add(E.vede, 'ding', { vol: 0.4, tono: 1.2 }); add(E.case5, 'pop', { vol: 0.45, tono: 1.1 });
  add(E.tocca - 0.1, 'tap', { vol: 0.8 }); add(E.tocca + 0.1, 'pop', { vol: 0.65 }); add(E.tocca + 0.12, 'whoosh', { vol: 0.3, dur: 0.35 });
  add(E.chiama - 0.05, 'ding', { vol: 0.45, tono: 1.3 }); add(E.whatsapp - 0.1, 'tap', { vol: 0.8 }); add(E.whatsapp + 0.35, 'notifica', { vol: 0.65 });
  for (let t = E.tremila - 0.4, k = 0; t < E.tremila + 0.3; t += 0.06, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.05 });
  add(E.tremila + 0.28, 'boom', { vol: 0.75 }); add(E.tremila + 0.3, 'stamp', { vol: 0.85 });
  add(E.cartelloni9 - 0.05, 'coin', { vol: 0.5 }); add(E.pochi, 'ding', { vol: 0.4, tono: 0.9 });
  for (let i = 1; i < 4; i++) add(E.restano - 0.05 + i * 0.1, 'tick', { vol: 0.45, tono: 0.8 + i * 0.06 });
  add(E.tre - 0.03, 'stamp', { vol: 0.85 });
  add(E.prezzo - 0.36, 'silenzio', { dur: 0.3 }); add(E.prezzo - 0.06, 'boom', { vol: 0.8 }); add(E.prezzo - 0.05, 'stamp', { vol: 0.9 }); add(E.prezzo + 0.05, 'coin', { vol: 0.6 });
  add(E.trenta - 0.05, 'pop', { vol: 0.55, tono: 1.1 }); add(E.trenta + 0.35, 'pop', { vol: 0.5, tono: 1.2 });
  add(E.link - 0.05, 'tasto', { vol: 0.6 }); add(E.link, 'pop', { vol: 0.45 }); add(E.tocca13 - 0.05, 'tasto', { vol: 0.6, tono: 1.1 }); add(E.tocca13, 'pop', { vol: 0.45, tono: 1.1 });
  add(E.piace - 0.12, 'tap', { vol: 0.8 }); add(E.piace, 'pop', { vol: 0.8, tono: 1.2 }); add(E.piace + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.piace + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  for (let i = 0; i < 8; i++) add(E.sotto15 + i * 0.12, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(E.esserci, 'notifica', { vol: 0.55 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const c = D.commerci.find(x => x.nome === R.negozio);
  if (!c) throw new Error(`${R.negozio} não está no mapa`);
  loja = { c, p: citta.posCommercio(c), az: posLote(c.lote).rot === 0 ? 0 : Math.PI };
  const sc = $('#scheda');
  sc.querySelector('.testa').style.background = c.colore;
  sc.querySelector('.testa b').textContent = c.nome;
  if (c.logo) sc.querySelector('.logo').style.backgroundImage = `url('${c.logo}')`;
  sc.querySelector('.r1').textContent = c.descrizione;
  sc.querySelector('.r2').textContent = `📍 ${c.luogo.nome}`;
  $('#posti .slot').innerHTML = '<i class="preso">📢<small>PRESO ✅</small></i>' + '<i>🔓<small>LIBERO</small></i>'.repeat(R.cartelloni_posti - 1);
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [[`A PAVIA NE<br><span class="g">RESTANO ${R.cartelloni_posti - 1}</span>`, 900, 110, E.restano - 0.05, T[4], -3]]
    .map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  etichette.push({ el: novaEtichetta(`<div class="box oro"><b>📢 ${esc(c.nome)}</b><span>📍 ${esc(c.luogo.nome)}</span></div><div class="freccia"></div>`), p: loja.p, y: loja.p.y + LOTE * 1.35, vis: t => t >= E.uelman - 0.05 && t < E.tocca - 0.1, ini: E.uelman - 0.05 });
  montarChaves();
  // o logo do outdoor carrega à parte: espera para aparecer já no 1º quadro
  await new Promise(ok => setTimeout(ok, 2500));
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const el = document.createElement('div');
      el.className = 'forte';
      el.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      el.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(el);
    }
    for (const s of ['#stampi', '#fisso', '#titolo', '#etichette', '#chips', '#tocco']) $(s).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · ${c.nome} (${c.luogo.nome}, ${c.luogo.case} case, lote ${c.lote}) · logo ${c.logo}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
