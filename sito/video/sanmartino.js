// Reel 45 "sanmartino" (11/11): interação — oggi è San Martino; lenda do manto cortado em dois (🏇 + 🥶, tesoura, metade vai pro homem);
// sole = estate di San Martino; sulla mappa fai lo stesso: 2.726 comuni senza casa (pontos vermelhos), amici al freddo; tagga un amico →
// se scrive la sua città la casa nasce → +25 punti; 1 amico = 1 casa = +25; più amici più punti; fallo oggi; like + tagga un amico.
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta } from '../js/citta.js';
import { ALTURA_NIVEL } from '../js/modelli.js';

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

let D, mappa, citta, R, E, chaves, stampi = [], VUOTI = [], DEMO, DEMOc;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
// cortes: leggenda · sole · sulla mappa · 2.726 · amici al freddo · taggane · casa nasce · 1 amico = · fallo oggi · like
const TAGLI = () => [E.p1, E.p2, E.p3, E.p4, E.p5, E.p6, E.p7, E.p9, E.p11, E.p12].map(x => x - 0.1);
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.12) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const Q = (o, az, perto = 1, giu = 0.2) => ({ x: o.p.x, z: o.p.z, dist: clamp(0.45 + o.h * 0.075, 0.55, 1.2) * perto, az, giu });
  const C = (c, dist, az, giu = 0.14) => ({ x: c.x, z: c.z, dist: dP * dist, az, giu });
  const T = TAGLI();
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const ABRE = paese(1.05, -0.1);
  const lista = [
    ...cena(0, T[0], ABRE, paese(0.92, 0.06)),
    ...cena(T[0], T[1], paese(0.9, 0.1, 0.12), paese(0.82, -0.05, 0.12)),
    ...cena(T[1], T[2], paese(0.85, -0.1, 0.12), paese(0.95, 0.12, 0.12)),
    ...cena(T[2], T[3], Q(DEMO, -0.3, 3.8, 0.15), Q(DEMO, 0.2, 2.7, 0.15)),
    ...cena(T[3], T[4], paese(1.0, -0.1, 0.1), paese(0.9, 0.1, 0.1)),
    ...cena(T[4], T[5], paese(0.92, 0.15, 0.12), paese(0.84, 0.0, 0.12)),
    ...cena(T[5], T[6], Q(DEMO, 0.6, 4.2, 0.3), Q(DEMO, 0.9, 3.6, 0.3)),
    ...cena(T[6], T[7], Q(DEMO, -0.4, 2.6, 0.12), Q(DEMO, 0.3, 1.7, 0.12)),
    ...cena(T[7], T[8], paese(0.95, -0.12, 0.15), paese(0.85, 0.1, 0.15)),
    ...cena(T[8], T[9], paese(0.9, 0.18, 0.15), paese(0.82, 0.02, 0.15)),
    [T[9], paese(0.85, 0.2, 0.15)], [R.durata - 0.8, paese(0.8, 0.05, 0.15)], [R.durata - 0.01, ABRE],
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
const IMPACTOS = () => [E.martino0, E.taglio, E.meta, E.sole, E.stesso, E.n2726, E.freddo5, E.nasce, E.n25a, E.n25b, E.fai, E.fallo, E.like];
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (p, q) => p + (q - p) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const tremor = IMPACTOS().reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}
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
  if (k <= 0 || k >= 1) { tc.style.opacity = '0'; return; }
  tc.style.left = `${alvo.x}px`; tc.style.top = `${alvo.y}px`;
  tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
}
const CUORI = Array.from({ length: 16 }, (_, i) => ({ atraso: (i * 0.07) % 0.9, dx: ((i * 137) % 600) - 300, sobe: 500 + ((i * 71) % 400), giro: ((i * 53) % 50) - 25 }));
const FOGLIE = Array.from({ length: 14 }, (_, i) => ({ x: 30 + ((i * 263) % 1020), atraso: (i * 0.19) % 2.4, vel: 260 + ((i * 97) % 220), giro: ((i * 71) % 360), e: ['🍂', '🍁', '🍂', '🌰'][i % 4] }));
const NEVE = Array.from({ length: 16 }, (_, i) => ({ x: 40 + ((i * 263) % 1000), atraso: (i * 0.13) % 1.2, vel: 380 + ((i * 97) % 260), giro: ((i * 71) % 360) }));
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 700) - 350, atraso: (i * 0.05) % 0.5, sobe: 260 + ((i * 89) % 300) }));
// quando caem folhas: abertura, sole, fallo oggi
const fogliaAtiva = t => { const T = TAGLI(); return (t < T[0]) || (t >= E.sole - 0.2 && t < T[2]) || (t >= T[8] && t < T[9]); };

function disegnaPunti(t) {
  const T = TAGLI(), cv = $('#punti'), g = cv.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  if (t < T[3] || t >= T[4]) return;
  g.globalAlpha = fase(t, T[3], 0.3) * (1 - fase(t, T[4] - 0.2, 0.2));
  const pulsa = 1 + 0.35 * Math.max(0, Math.sin((t - E.n2726) * 6));
  g.fillStyle = '#E0473C';
  const n = Math.floor(VUOTI.length * fase(t, T[3] + 0.1, 1.2));
  for (let i = 0; i < n; i++) {
    const c = VUOTI[i], p = projetar(c.x, c.y, c.z);
    if (!p.ok || p.x < -10 || p.x > 1090 || p.y < -10 || p.y > 1930) continue;
    g.beginPath(); g.arc(p.x, p.y, 4.5 * pulsa, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}

function quadro(t) {
  camera(t);
  const T = TAGLI();
  const fl = Math.max(...T.map(tc => (t >= tc ? 0.75 * (1 - fase(t, tc, 0.22)) : 0)), ...IMPACTOS().map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = String(fl);
  $('#velo').style.background = IMPACTOS().some(ti => t >= ti && t < ti + 0.3) ? '#FFC93C' : '#FFFFFF';
  // tinta: frio (lenda / amigos) → quente (sole)
  const ti = $('#tinta');
  const frio = (t >= E.freddo - 0.3 && t < E.sole - 0.2) || (t >= T[4] && t < T[5]);
  const quente = t >= E.sole - 0.2 && t < T[2];
  if (frio) { ti.style.background = 'rgba(70,120,200,.38)'; ti.style.opacity = String(t < T[1] ? fase(t, E.freddo - 0.3, 0.5) : fase(t, T[4], 0.3) * (1 - fase(t, T[5] - 0.2, 0.2))); }
  else if (quente) { ti.style.background = 'rgba(255,180,70,.32)'; ti.style.opacity = String(fase(t, E.sole - 0.2, 0.5) * (1 - fase(t, T[2] - 0.2, 0.2))); }
  else ti.style.opacity = '0';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // título
  const tit = $('#titolo');
  const cenas = [[0.05, T[0], ['OGGI È', 'SAN MARTINO 🍂']], [E.estate - 0.1, T[2], ["L'ESTATE DI", 'SAN MARTINO']], [T[8], T[9], ['🍂 FALLO', 'OGGI!']]];
  const cn = cenas.find(([a, b]) => t >= a && t < b);
  if (cn) { mostrar(tit, t, cn[0], cn[1], 20); tit.querySelector('.t1').textContent = cn[2][0]; tit.querySelector('.t2').textContent = cn[2][1]; } else tit.style.opacity = '0';
  tit.querySelector('.t2').style.transform = `scale(${batida(t, E.martino0) * batida(t, E.martino2) * batida(t, E.oggi11)})`;
  mostrar($('#chip'), t, 0.7, T[0], 20);
  // folhas / neve
  [...$('#foglie').children].forEach((el, i) => {
    const f = FOGLIE[i], dt = (t + f.atraso) % 3.2, vis = fogliaAtiva(t);
    el.textContent = f.e;
    el.style.opacity = vis ? String(Math.min(1, dt * 3)) : '0';
    if (vis) el.style.transform = `translate(${f.x + 60 * Math.sin(dt * 2 + i)}px, ${-80 + dt * f.vel * 2}px) rotate(${f.giro + dt * 120}deg)`;
  });
  const nevica = (t >= E.freddo - 0.2 && t < E.sole - 0.2) || (t >= E.freddo5 - 0.3 && t < T[5]);
  [...$('#neve').children].forEach((el, i) => {
    const n = NEVE[i], dt = (t + n.atraso) % 4;
    el.style.opacity = nevica ? '0.95' : '0';
    if (nevica) el.style.transform = `translate(${n.x + 30 * Math.sin(dt * 2 + i)}px, ${-80 + dt * n.vel}px) rotate(${n.giro + dt * 90}deg)`;
  });
  // lenda: Martino + homem + manto cortado
  const sc = $('#scena');
  mostrar(sc, t, T[0] + 0.05, T[1], 30);
  const uomo = sc.querySelector('.uomo'), mar = sc.querySelector('.martino');
  const contente = t >= E.meta + 0.2;
  uomo.firstChild.textContent = contente ? '😊' : '🥶';
  uomo.querySelector('small').textContent = contente ? 'AL CALDO' : 'AL FREDDO';
  uomo.style.transform = `translateX(${!contente && t >= E.uomo - 0.1 ? Math.sin(t * 60) * 5 : 0}px) scale(${batida(t, E.uomo) * batida(t, E.meta + 0.2)})`;
  uomo.style.opacity = t >= E.uomo - 0.15 ? '1' : '0';
  mar.style.transform = `scale(${batida(t, E.leggenda + 0.8)})`;
  const ma = sc.querySelector('#mantello'), fb = sc.querySelector('#forbici');
  ma.style.opacity = t >= E.mantello - 0.6 ? '1' : t >= T[0] + 0.3 ? '1' : '0';
  const kt = fase(t, E.taglio - 0.1, E.mantello - E.taglio + 0.3);
  ma.querySelector('.taglio').style.opacity = t >= E.taglio - 0.1 && t < E.meta ? '1' : '0';
  ma.querySelector('.taglio').style.clipPath = `inset(0 0 ${100 - kt * 100}% 0)`;
  fb.style.opacity = t >= E.taglio - 0.15 && t < E.meta ? '1' : '0';
  fb.style.top = `${120 + kt * 460}px`;
  fb.style.transform = `rotate(180deg) scale(${1 + 0.1 * Math.sin(t * 30)})`;
  const km = suave(fase(t, E.meta - 0.15, 0.6));
  ma.querySelector('.b').style.transform = `translateX(${km * 240}px) translateY(${km * 40}px) rotate(${km * 12}deg) scale(${1 - 0.2 * km})`;
  ma.querySelector('.a').style.transform = `translateX(${-km * 60}px)`;
  // sol
  const so = $('#sole');
  if (t >= E.sole - 0.2 && t < T[2]) { const k = suave(fase(t, E.sole - 0.2, 0.8)); so.style.opacity = String(1 - fase(t, T[2] - 0.2, 0.2)); so.style.top = `${1100 - k * 560}px`; so.style.transform = `rotate(${t * 30}deg) scale(${batida(t, E.sole)})`; }
  else if (t >= T[8] && t < T[9]) { so.style.opacity = String(1 - fase(t, T[9] - 0.2, 0.2)); so.style.top = '700px'; so.style.transform = `rotate(${t * 30}deg) scale(${0.7 * batida(t, E.martino11)})`; }
  else so.style.opacity = '0';
  // 2.726 comuni
  disegnaPunti(t);
  const cvu = $('#cvuoti');
  mostrar(cvu, t, E.n2726 - 0.2, T[4], 30);
  cvu.querySelector('span').innerHTML = `${num(conta(t, E.n2726 - 0.2, 0.9, R.vuoti))}<small>COMUNI SENZA NEMMENO UNA CASA</small>`;
  cvu.querySelector('span').style.transform = `scale(${batida(t, E.n2726 + 0.7)})`;
  // amici al freddo
  [...$('#amici').children].forEach((el, i) => {
    const ini = E.amici5 - 0.15 + i * 0.12;
    if (t >= ini && t < T[5]) { pulo(el, t, ini, `translateX(${t >= E.freddo5 - 0.05 ? Math.sin(t * 55 + i) * 5 : 0}px)`); el.style.opacity = String(1 - fase(t, T[5] - 0.2, 0.2)); } else el.style.opacity = '0';
  });
  // comentário marcando + resposta do amigo
  const cm = $('#comm'), rp = $('#risp');
  mostrar(cm, t, E.taggane - 0.1, T[7], 30);
  const tx1 = digita(t, E.taggane + 0.1, 1.0, '@il_tuo_amico vieni sulla mappa! 🏠');
  cm.querySelector('.txt').innerHTML = esc(tx1).replace(/^(@\S*)/, '<span class="tag">$1</span>');
  cm.querySelector('.cur').style.opacity = t < E.scrive && Math.sin(t * 12) > 0 ? '1' : '0';
  mostrar(rp, t, E.scrive - 0.2, T[7], 30);
  rp.querySelector('.txt').textContent = digita(t, E.scrive, 0.6, 'Bari, Puglia 🏠');
  rp.querySelector('.cur').style.opacity = t < E.nasce && Math.sin(t * 12) > 0 ? '1' : '0';
  // casa nasce + etiqueta
  const et = $('#etichetta');
  if (t >= E.nasce - 0.1 && t < E.n25a - 0.2) {
    const p = projetar(DEMO.p.x, DEMO.topo, DEMO.p.z), k = ressalto(fase(t, E.nasce - 0.1, 0.35));
    et.style.opacity = p.ok ? String(1 - fase(t, E.n25a - 0.4, 0.2)) : '0';
    et.style.transform = `translate(${clamp(p.x, 360, 720)}px, ${clamp(p.y - 30, 1080, 1260)}px) scale(${(0.4 + 0.6 * k) * batida(t, E.nasce)})`;
  } else et.style.opacity = '0';
  const c25 = $('#c25');
  mostrar(c25, t, E.n25a - 0.2, T[7], 30);
  c25.querySelector('span').innerHTML = `⭐ +${Math.round(conta(t, E.n25a - 0.2, 0.5, 25))}<small>PUNTI PER TE</small>`;
  c25.querySelector('span').style.transform = `scale(${batida(t, E.n25a + 0.3)})`;
  [...$('#monete').children].forEach((el, i) => {
    const m = MONETE[i], dt = t - E.n25a - m.atraso, vis = dt > 0 && dt < 1.2 && t < T[7];
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${510 + m.dx * suave(fase(dt, 0, 0.8))}px, ${980 - m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // equação 1 amico = 1 casa = +25
  const eqEv = [E.amico9, E.casa9 - 0.3, E.casa9, E.n25b - 0.2, E.n25b];
  [...$('#eq').children].forEach((el, i) => {
    const ini = eqEv[i] - 0.12;
    if (t >= ini && t < E.amici10 - 0.1) { pulo(el, t, ini, `scale(${i === 4 ? batida(t, E.n25b + 0.2) : 1})`); el.style.opacity = String(1 - fase(t, E.amici10 - 0.3, 0.2)); } else el.style.opacity = '0';
  });
  // più amici, più punti
  const mo = $('#molti');
  mostrar(mo, t, E.amici10 - 0.1, T[8], 30);
  const nAm = t < E.piu10 ? 1 : t < E.fai - 0.2 ? 3 : 5;
  mo.querySelector('.fila').textContent = '👤'.repeat(nAm);
  mo.querySelector('.tot').textContent = `⭐ +${nAm * 25} PUNTI`;
  mo.querySelector('.tot').style.transform = `scale(${batida(t, E.piu10) * batida(t, E.fai - 0.2)})`;
  // like + comentário final
  const lk = $('#like'), cu = lk.querySelector('.cuore');
  mostrar(lk, t, T[9], R.durata - 0.35, 30);
  cu.textContent = t >= E.like ? '❤️' : '🤍';
  cu.style.transform = `scale(${t >= E.like ? batida(t, E.like) : 1})`;
  const rc = cu.getBoundingClientRect();
  if (t >= T[9]) tocco(t, E.like - 0.12, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); else $('#tocco').style.opacity = '0';
  if (t >= T[9]) {
    cm.style.top = '820px';
    mostrar(cm, t, E.tagga - 0.2, R.durata - 0.35, 30);
    const tx2 = digita(t, E.tagga - 0.05, 1.0, '@amico 🤝 metà mantello per te!');
    cm.querySelector('.txt').innerHTML = esc(tx2).replace(/^(@\S*)/, '<span class="tag">$1</span>');
    cm.querySelector('.cur').style.opacity = Math.sin(t * 12) > 0 ? '1' : '0';
  } else cm.style.top = '400px';
  [...$('#cuori').children].forEach((el, i) => {
    const c = CUORI[i], dt = t - E.like - c.atraso, vis = dt > 0 && dt < 1.5;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.5)) : '0';
    if (vis) el.style.transform = `translate(${490 + c.dx * suave(fase(dt, 0, 0.6))}px, ${400 - c.sobe * suave(fase(dt, 0, 1.5))}px) rotate(${c.giro}deg) scale(${0.6 + 0.6 * ressalto(fase(dt, 0, 0.3))})`;
  });
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  const T = TAGLI();
  add(0, 'whoosh', { vol: 0.4, dur: 0.5 }); add(0.05, 'vento', { dur: 1.8, vol: 0.3 }); add(E.martino0, 'ding', { vol: 0.5, tono: 1.1 }); add(0.7, 'pop', { vol: 0.45 });
  T.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.42, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.2 }); add(tc, 'pop', { vol: 0.34, tono: 0.7 }); });
  add(T[0] + 0.05, 'flap', { vol: 0.5 }); add(E.uomo - 0.1, 'pop', { vol: 0.5, tono: 0.9 }); add(E.freddo - 0.3, 'vento', { dur: 2.4, vol: 0.5 });
  for (let i = 0; i < 6; i++) add(E.taglio - 0.1 + i * 0.16, 'tasto', { vol: 0.45, tono: 0.7 + (i % 2) * 0.1 });
  add(E.meta - 0.15, 'whoosh', { vol: 0.55, dur: 0.5 }); add(E.meta + 0.2, 'ding', { vol: 0.55, tono: 1.2 }); add(E.meta + 0.25, 'scintilla', { vol: 0.5 });
  add(E.sole - 0.2, 'riser', { dur: 0.7, vol: 0.4 }); add(E.sole + 0.1, 'scintilla', { vol: 0.6 }); add(E.estate, 'ding', { vol: 0.5, tono: 1.3 });
  add(E.stesso - 0.04, 'stamp', { vol: 0.8 });
  add(T[3] + 0.1, 'scintilla', { vol: 0.35, tono: 0.7 });
  for (let t = E.n2726 - 0.2, j = 0; t < E.n2726 + 0.7; t += 0.06, j++) add(t, 'tick', { vol: 0.2, tono: 0.9 + (j % 10) * 0.05 });
  add(E.n2726 + 0.7, 'boom', { vol: 0.5 });
  [0, 1, 2, 3].forEach(i => add(E.amici5 - 0.15 + i * 0.12, 'pop', { vol: 0.45, tono: 0.9 + i * 0.08 }));
  add(E.freddo5 - 0.3, 'vento', { dur: 1.6, vol: 0.45 });
  add(E.taggane - 0.1, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 12; i++) add(E.taggane + 0.1 + i * 0.08, 'tasto', { vol: 0.34, tono: 1 + (i % 3) * 0.08 });
  add(E.scrive - 0.2, 'notifica', { vol: 0.45, tono: 1.2 });
  for (let i = 0; i < 7; i++) add(E.scrive + i * 0.085, 'tasto', { vol: 0.34, tono: 1.1 + (i % 3) * 0.08 });
  add(E.nasce - 0.1, 'pop', { vol: 0.7, tono: 1.1 }); add(E.nasce, 'scintilla', { vol: 0.55 }); add(E.mappa7, 'ding', { vol: 0.45, tono: 1.2 });
  for (let t = E.n25a - 0.2, j = 0; t < E.n25a + 0.3; t += 0.06, j++) add(t, 'tick', { vol: 0.22, tono: 1 + (j % 6) * 0.06 });
  add(E.n25a + 0.3, 'coin', { vol: 0.7 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(E.n25a + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  [E.amico9, E.casa9, E.n25b].forEach((ti, i) => add(ti - 0.12, 'pop', { vol: 0.55, tono: 1 + i * 0.12 }));
  add(E.n25b + 0.2, 'coin', { vol: 0.65 });
  add(E.piu10, 'coin', { vol: 0.6, tono: 1.1 }); add(E.fai - 0.2, 'coin', { vol: 0.7, tono: 1.25 }); add(E.fai, 'scintilla', { vol: 0.45 });
  add(E.fallo - 0.04, 'boom', { vol: 0.7 }); add(E.fallo - 0.03, 'stamp', { vol: 0.8 }); add(E.martino11, 'ding', { vol: 0.5, tono: 1.15 });
  add(E.like - 0.12, 'tap', { vol: 0.8 }); add(E.like, 'pop', { vol: 0.8, tono: 1.2 }); add(E.like + 0.02, 'scintilla', { vol: 0.5 });
  CUORI.forEach((c, i) => { if (i % 3 === 0) add(E.like + c.atraso, 'pop', { vol: 0.25, tono: 1.2 + (i % 4) * 0.08 }); });
  add(E.tagga - 0.2, 'notifica', { vol: 0.5 });
  for (let i = 0; i < 12; i++) add(E.tagga - 0.05 + i * 0.08, 'tasto', { vol: 0.34, tono: 1 + (i % 3) * 0.08 });
  return s.filter(x => x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  citta.atualizar?.(true);
  const l = D.luoghi.find(x => x.nome === R.demo_citta);
  if (!l) throw new Error(`${R.demo_citta} sem casas`);
  const casa = D.porConta.get(l.fondatore), p = citta.posCasa(casa);
  DEMO = { casa, p, h: ALTURA_NIVEL[casa.livello], topo: mappa.altura(p.x, p.z) + 0.08 };
  DEMOc = { x: l.x, z: l.z };
  VUOTI = D.comuni.filter(c => !c.luogo).map(c => ({ x: c.x, z: c.z, y: mappa.altura(c.x, c.z) + 0.02 }));
  for (let i = VUOTI.length - 1; i > 0; i--) { const j = (i * 7919) % (i + 1); [VUOTI[i], VUOTI[j]] = [VUOTI[j], VUOTI[i]]; }
  $('#foglie').innerHTML = FOGLIE.map(() => '<i></i>').join('');
  $('#neve').innerHTML = NEVE.map(() => '<i>❄️</i>').join('');
  $('#monete').innerHTML = MONETE.map(() => '<i>🪙</i>').join('');
  $('#amici').innerHTML = ['🧑', '👩', '🧔', '👧'].map(a => `<div><b>${a}</b><small>❄️ SENZA CASA</small></div>`).join('');
  $('#cuori').innerHTML = CUORI.map((_, i) => `<i>${['❤️', '💛', '🧡', '💖'][i % 4]}</i>`).join('');
  const T = TAGLI();
  stampi = [
    ['🤝 FAI LO <span class="g">STESSO</span>', 330, 120, E.stesso - 0.05, T[3], -3],
    ['🥶 AL <span class="g">FREDDO</span>', 760, 120, E.freddo5 - 0.05, T[5], 3],
  ].map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#cuori', '#titolo', '#chip', '#scena', '#cvuoti', '#amici', '#comm', '#risp', '#c25', '#eq', '#molti', '#like', '#etichetta', '#neve']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · demo ${l.nome} liv ${casa.livello} · vuoti ${VUOTI.length}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
