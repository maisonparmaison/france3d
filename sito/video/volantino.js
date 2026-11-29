// Reel 32 "volantino" (07/11): negócios — comparação de custo: 1.000 volantini ≈ 80 € (acabam no lixo), post patrocinado
// (acaba o budget e some), a tua atividade na mappa da 9,90 € per 30 giorni (sempre lì), 3.524 aberturas ontem + quase 2 mi
// de views, "i negozi finiscono nei nostri reel in date dedicate", ti trovano → toccano → WhatsApp, 3 passos, like + comentário.
// Cenas "velhas" (volantino/post) em cinza; o mapa volta colorido. KAIROS VAPE NUNCA aparece (decisão do usuário). Loop.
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
const digita = (t, ini, dur, txt) => [...txt].slice(0, Math.floor(clamp((t - ini) / dur) * [...txt].length)).join('');
const curto = (s, n = 60) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);
const EMOJI = { bar: '☕', ristorante: '🍽️', abbigliamento: '👕', servizi: '🛠️', altro: '🏪' };
const VIETATI = new Set(['KAIROS VAPE']);

let D, mappa, citta, R, E, chaves, stampi = [], lj, etichette = [];

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
const TAGLI = () => [E.p4, E.p7, E.p10, E.p13, E.p16, E.p19, E.p22].map(x => x - 0.1);

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const P = (dist, daz, giu = 0.08) => ({ x: lj.p.x, z: lj.p.z, dist, az: lj.az + daz, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.9, 0.08)),
    ...cena(T[0], T[1], paese(0.95, 0.2, 0.1), paese(0.85, 0.3, 0.1)),
    ...cena(T[1], T[2], P(2.0, -0.6, 0.12), P(0.8, -0.15, 0.1)),
    ...cena(T[2], T[3], paese(1.0, -0.15, 0.1), paese(0.9, 0.05, 0.1)),
    ...cena(T[3], T[4], paese(0.8, 0.25, 0.15), paese(0.72, 0.1, 0.15)),
    ...cena(T[4], T[5], P(1.5, 0.5, 0.1), P(0.9, 0.9, 0.1)),
    ...cena(T[5], T[6], paese(0.85, 0.2, 0.15), paese(0.78, 0.05, 0.15)),
    [T[6], P(2.2, -1.1, 0.16)], [R.durata - 0.7, P(3.2, -0.8, 0.14)], [R.durata - 0.01, ABRE],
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
  const imp = [E.ottanta, E.cestino, E.sparisci, E.prezzo, E.sempre, E.milioni, E.whatsapp, E.like];
  const tremor = imp.reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

function projetar(x, y, z) { const p = new THREE.Vector3(x, y, z).project(mappa.camera); return { x: (p.x + 1) / 2 * 1080, y: (1 - p.y) / 2 * 1920, ok: p.z < 1 && p.z > -1 }; }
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
const fr = x => x - Math.floor(x);
const VOLI = Array.from({ length: 14 }, (_, i) => ({ x: 40 + fr(i * 0.618034 + 0.13) * 820, y: 560 + fr(i * 0.381966 + 0.4) * 520, atraso: i * 0.11, giro: ((i * 47) % 60) - 30, em: ['🍕', '💇', '🛠️', '👕', '☕', '🥐', '🚗'][i % 7] }));
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const impactos = [E.ottanta, E.cestino, E.sparisci, E.prezzo, E.sempre, E.milioni, E.whatsapp, E.like];
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...impactos.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = impactos.some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  // o "jeito velho" em cinza
  $('#grigio').style.opacity = t < T[1] ? '1' : '0';
  const on = $('#onda').children;
  on[0].className = t < T[0] ? 'a on' : 'a off';
  on[1].className = t < T[0] ? 'b' : t < T[1] ? 'b on' : 'b off';
  on[2].className = 'm';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  const tit = $('#titolo');
  const cenas = [
    [0, E.cestino - 0.05, ['📄 1.000 VOLANTINI', t >= E.p1 - 0.05 ? 'STAMPA + DISTRIBUZIONE' : '']],
    [T[0], T[1], ['📱 POST', t >= E.p4 + 0.3 ? 'SPONSORIZZATO' : '']],
    [T[3], T[4], ['🎬 E IN PIÙ', t >= E.reel - 0.05 ? 'NEI NOSTRI REEL' : '']],
  ];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  // volantini chovendo → cesto
  const pv = $('#prezzoVol');
  if (t >= E.ottanta - 0.05 && t < E.p3) pulo(pv, t, E.ottanta - 0.05, `scale(${batida(t, E.ottanta)})`); else pv.style.opacity = '0';
  const cs = $('#cestino');
  if (t >= E.p3 - 0.05 && t < T[0]) pulo(cs, t, E.p3 - 0.05, `scale(${batida(t, E.cestino + 0.3)}) rotate(${t >= E.cestino ? 4 * Math.sin((t - E.cestino) * 30) * (1 - fase(t, E.cestino, 0.6)) : 0}deg)`); else cs.style.opacity = '0';
  [...$('#voli').children].forEach((el, i) => {
    const v = VOLI[i], ini = E.volantini - 0.2 + v.atraso, vai = E.cestino - 0.55 + i * 0.025;
    const vis = t >= ini && t < Math.min(T[0], vai + 0.5);
    if (!vis) { el.style.opacity = '0'; return; }
    const k = suave(fase(t, ini, 0.9)), y0 = -300 + (v.y + 300) * k, x0 = v.x + 30 * Math.sin((t - ini) * 3 + i);
    const kk = suave(fase(t, vai, 0.45));
    const x = x0 + (445 - x0) * kk, y = y0 + (930 - y0) * kk;
    el.style.opacity = String(1 - fase(t, vai + 0.3, 0.2));
    el.style.transform = `translate(${x}px, ${y}px) rotate(${v.giro * (1 - kk) + 8 * Math.sin((t - ini) * 2 + i)}deg) scale(${1 - 0.75 * kk})`;
  });
  // post patrocinado: budget acaba e some
  const tp = $('#telPost');
  mostrar(tp, t, T[0], T[1], 60);
  if (t >= E.sparisci - 0.05 && t < T[1]) tp.style.opacity = String(Math.max(0.12, 1 - fase(t, E.sparisci - 0.05, 0.35)) * (1 - fase(t, T[1] - 0.2, 0.2)));
  const bud = 1 - fase(t, E.post, E.budget + 0.35 - E.post);
  tp.querySelector('.bar i').style.width = `${100 * bud}%`;
  tp.querySelector('.bar i').style.background = bud < 0.3 ? 'var(--rosso)' : 'var(--verde)';
  tp.querySelector('.eur').textContent = `${Math.ceil(50 * bud)} €`;
  // preço da mappa
  const pr = $('#prezzo');
  mostrar(pr, t, T[1] + 0.05, T[2]);
  pulo(pr.querySelector('.p'), t, E.prezzo - 0.05, t >= E.prezzo ? `scale(${batida(t, E.prezzo)})` : '');
  pulo(pr.querySelector('.d'), t, E.trenta - 0.05);
  // contadores
  const ct = $('#contatore');
  mostrar(ct, t, T[2], T[3], 20);
  if (t < E.p12 - 0.05) {
    ct.querySelector('.ic').textContent = '🌐';
    ct.querySelector('.n').textContent = num(conta(t, T[2] + 0.1, E.tremila + 0.4 - T[2] - 0.1, R.visite, 0));
    ct.querySelector('.s').innerHTML = t >= E.sito11 - 0.3 ? 'PERSONE SUL SITO<br><span class="g">SOLO IERI</span>' : '<span class="g">SOLO IERI</span>';
    ct.querySelector('.n').style.transform = `scale(${batida(t, E.tremila + 0.4)})`;
  } else {
    ct.querySelector('.ic').textContent = '👀';
    ct.querySelector('.n').textContent = num(conta(t, E.p12, E.milioni - E.p12, R.views, 0));
    ct.querySelector('.s').innerHTML = t >= E.visual - 0.05 ? 'VISUALIZZAZIONI<br><span class="g">DEL PROFILO</span>' : '';
    ct.querySelector('.n').style.transform = `scale(${batida(t, E.milioni)})`;
  }
  // telefone com o reel + datas dedicadas
  const tr = $('#telReel');
  mostrar(tr, t, T[3] + 0.05, T[4], 60);
  tr.querySelector('.card').style.transform = `scale(${batida(t, E.reel)})`;
  const cal = $('#cal');
  if (t >= E.date - 0.05 && t < T[4]) pulo(cal, t, E.date - 0.05); else cal.style.opacity = '0';
  // ti trovano → toccano → WhatsApp
  const pj = projetar(lj.p.x, lj.p.y + LOTE * 0.4, lj.p.z);
  const tc1 = t >= T[4] && t < T[5] && tocco(t, E.toccano - 0.05, pj);
  const sc = $('#scheda');
  mostrar(sc, t, E.toccano + 0.1, T[5], 30);
  sc.querySelector('.wa').style.transform = `scale(${batida(t, E.whatsapp - 0.1)})`;
  const ch = $('#chat');
  mostrar(ch, t, E.whatsapp - 0.05, T[5], 40);
  for (const e of etichette) {
    if (!e.vis(t)) { e.el.style.opacity = '0'; continue; }
    const p = projetar(e.p.x, e.y, e.p.z), s = ressalto(fase(t, e.ini(t), 0.32));
    e.el.style.opacity = p.ok ? '1' : '0';
    e.el.style.transform = `translate(${p.x - e.el.offsetWidth / 2}px, ${p.y - e.el.offsetHeight}px) scale(${s})`;
  }
  // passos
  const pa = $('#passi');
  mostrar(pa, t, T[5], T[6], 30);
  const ps = pa.querySelectorAll('.p');
  pulo(ps[0], t, E.sito19 - 0.05); pulo(ps[1], t, E.negozio20 - 0.05); pulo(ps[2], t, E.scegli - 0.05);
  ps[1].classList.toggle('lampo', t >= E.negozio20 && t < E.scegli);
  const r1 = ps[1].getBoundingClientRect();
  const tc2 = !tc1 && t >= T[5] && t < T[6] && tocco(t, E.negozio20 - 0.05, { x: r1.left + r1.width * 0.75, y: r1.top + r1.height / 2 });
  // like + comentário
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[6], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  const tc3 = !tc1 && !tc2 && t >= T[6] && t < E.scrivi + 0.5 && tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  if (!tc1 && !tc2 && !tc3) $('#tocco').style.opacity = '0';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${420 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  const cm = $('#comm');
  mostrar(cm, t, E.scrivi - 0.05, R.durata - 0.35);
  cm.querySelector('.txt').textContent = digita(t, E.commenti, 1.3, 'Ho una pizzeria a Bari! 🍕');
  cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'stamp', { vol: 0.5 }); add(0.03, 'flap', { vol: 0.55 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  VOLI.forEach((v, i) => { if (i % 2 === 0) add(E.volantini - 0.2 + v.atraso, 'flap', { vol: 0.25 }); });
  add(E.ottanta - 0.05, 'coin', { vol: 0.6 }); add(E.ottanta, 'stamp', { vol: 0.7 });
  add(E.p3 - 0.05, 'pop', { vol: 0.6, tono: 0.8 });
  add(E.cestino - 0.55, 'whoosh', { vol: 0.5, dur: 0.5 }); add(E.cestino - 0.04, 'boom', { vol: 0.8 }); add(E.cestino - 0.03, 'stamp', { vol: 0.9 });
  add(E.post, 'notifica', { vol: 0.5 });
  for (let t = E.post + 0.2, k = 0; t < E.budget + 0.35; t += 0.12, k++) add(t, 'tick', { vol: 0.16, tono: 1.3 - k * 0.03 });
  add(E.sparisci - 0.36, 'silenzio', { dur: 0.3 }); add(E.sparisci - 0.04, 'boom', { vol: 0.7 }); add(E.sparisci - 0.03, 'stamp', { vol: 0.85 }); add(E.sparisci + 0.05, 'whoosh', { vol: 0.4, dur: 0.4 });
  add(T[1] + 0.02, 'scintilla', { vol: 0.5 }); add(E.mappa7, 'ding', { vol: 0.45, tono: 1.2 });
  add(E.prezzo - 0.36, 'silenzio', { dur: 0.3 }); add(E.prezzo - 0.06, 'boom', { vol: 0.8 }); add(E.prezzo - 0.05, 'stamp', { vol: 0.9 }); add(E.prezzo + 0.05, 'coin', { vol: 0.6 });
  add(E.trenta - 0.05, 'pop', { vol: 0.55, tono: 1.1 }); add(E.sempre - 0.04, 'stamp', { vol: 0.85 }); add(E.li, 'ding', { vol: 0.5, tono: 1.3 });
  for (let t = T[2] + 0.1, k = 0; t < E.tremila + 0.4; t += 0.07, k++) add(t, 'tick', { vol: 0.18, tono: 0.9 + k * 0.04 });
  add(E.tremila + 0.38, 'boom', { vol: 0.7 }); add(E.tremila + 0.4, 'stamp', { vol: 0.8 });
  for (let t = E.p12, k = 0; t < E.milioni; t += 0.07, k++) add(t, 'tick', { vol: 0.17, tono: 0.85 + k * 0.03 });
  add(E.milioni - 0.4, 'silenzio', { dur: 0.3 }); add(E.milioni - 0.04, 'boom', { vol: 0.85 }); add(E.milioni - 0.03, 'stamp', { vol: 0.9 }); add(E.visual, 'scintilla', { vol: 0.45 });
  add(T[3] + 0.05, 'whoosh', { vol: 0.45, dur: 0.4 }); add(E.reel, 'notifica', { vol: 0.6 }); add(E.date - 0.05, 'pop', { vol: 0.6, tono: 1.15 }); add(E.dedicate, 'ding', { vol: 0.45, tono: 1.3 });
  add(E.trovano - 0.05, 'stamp', { vol: 0.7 }); add(E.toccano - 0.05, 'tap', { vol: 0.8 }); add(E.toccano + 0.1, 'pop', { vol: 0.6, tono: 1.1 });
  add(E.whatsapp - 0.05, 'notifica', { vol: 0.7 }); add(E.whatsapp + 0.1, 'coin', { vol: 0.45 });
  add(E.sito19 - 0.05, 'tasto', { vol: 0.6 }); add(E.sito19, 'pop', { vol: 0.45 }); add(E.negozio20 - 0.05, 'tap', { vol: 0.8 }); add(E.negozio20, 'pop', { vol: 0.5, tono: 1.1 });
  add(E.scegli - 0.05, 'tasto', { vol: 0.6, tono: 1.2 }); add(E.scegli, 'pop', { vol: 0.45, tono: 1.2 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  for (let i = 0; i < 10; i++) add(E.commenti + i * 0.13, 'tasto', { vol: 0.4, tono: 1 + (i % 3) * 0.08 });
  add(R.durata - 0.7, 'riser', { dur: 0.65, vol: 0.35 });
  return s.sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  if (VIETATI.has(R.negozio)) throw new Error('loja vetada em reels');
  const c = D.commerci.find(x => x.nome === R.negozio && (x.prodotto ?? 'negozio') === 'negozio');
  if (!c) throw new Error(`${R.negozio} não está no mapa`);
  lj = { c, p: citta.posCommercio(c), az: posLote(c.lote).rot === 0 ? 0 : Math.PI, em: EMOJI[c.tipo] ?? '🏪' };
  // cartão
  const sc = $('#scheda');
  sc.querySelector('.testa').style.background = c.colore || '#3FA9F5';
  sc.querySelector('.testa b').textContent = c.nome;
  const lg = sc.querySelector('.logo');
  if (c.logo) lg.style.backgroundImage = `url('${c.logo}')`; else lg.textContent = lj.em;
  sc.querySelector('.r1').textContent = curto(c.descrizione || '');
  sc.querySelector('.r2').textContent = `📍 ${c.luogo.nome}`;
  $('#voli').innerHTML = VOLI.map(v => `<div><b>PROMO!</b><i>${v.em}</i><s></s><s></s><s style="margin-right:60px"></s></div>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  const el = document.createElement('div'); el.className = 'cartello';
  el.innerHTML = `<div class="box"><b>${lj.em} ${esc(c.nome)}</b><em>📍 ${esc(c.luogo.nome).toUpperCase()}</em></div><div class="freccia"></div>`;
  $('#etichette').appendChild(el);
  etichette.push({ el, p: lj.p, y: lj.p.y + LOTE * 1.3, vis: t => (t >= T[1] + 0.5 && t < E.sempre - 0.05) || (t >= T[4] + 0.2 && t < E.toccano + 0.1), ini: t => (t < T[2] ? T[1] + 0.5 : T[4] + 0.2) });
  stampi = [
    ['🗑️ NEL<br><span class="r">CESTINO</span>', 330, 120, E.cestino - 0.05, T[0], -4],
    ['👻 E<br><span class="g">SPARISCI</span>', 900, 120, E.sparisci - 0.05, T[1], 4],
    ['📌 SEMPRE<br><span class="g">LÌ</span>', 820, 120, E.sempre - 0.05, T[2], -3],
    ['👀 TI<br><span class="g">TROVANO</span>', 330, 120, E.trovano - 0.05, E.toccano + 0.05, 3],
  ].map(([html, top, size, ini, fim, rot]) => { const d = document.createElement('div'); d.className = 'stamp forte'; d.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; d.innerHTML = html; $('#stampi').appendChild(d); return [d, ini, fim, rot]; });
  montarChaves();
  if (c.logo) await new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = c.logo; });
  await new Promise(ok => setTimeout(ok, 1500));
  if (R.copertina) {
    const cp = R.copertina;
    for (const b of [cp.alto, cp.basso].filter(Boolean)) {
      const d = document.createElement('div');
      d.className = 'forte';
      d.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;`;
      d.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
      document.body.appendChild(d);
    }
    for (const x of ['#stampi', '#fisso', '#titolo', '#tocco', '#scheda', '#chat', '#etichette', '#onda']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · loja ${c.nome}/${c.tipo}/${c.luogo.nome} · logo ${c.logo || '-'}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
