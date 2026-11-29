// Reel 55 "giochi" (lungo, spiega tutto) e 56 "giochi56" (corto, annuncio): il nuovo gioco «Indovina del giorno».
// Mostra lo schermo del gioco passo passo (link in bio → Giochi → @ → indizi → lista → risposta → codice nel commento),
// la classifica della settimana (+50/+30/+15, Campione con la casa che brilla) e i premi della serie (bandierina, stella, medaglia).
// La casa della dimostrazione è una casa vera di una città della lista, SENZA @ vero (l'etichetta dice «il_tuo_nome»).
// L'esempio di enigma è San Gimignano, che NON è nella lista degli enigmi del sito (niente spoiler).
import * as THREE from 'three';
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, posLote } from '../js/citta.js';
import { Decori } from '../js/decori.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
const fase = (t, ini, dur) => clamp((t - ini) / dur);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const batida = (t, ti) => (ti != null && t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);
const INF = 1e9;

let D, mappa, citta, decori, R, E, LUNGO, chaves, stampi = [], C, CP, SC, TAGLI = [], IMP = [];
const ev = k => E[k] ?? INF;
const p = i => E[`p${i}`] - 0.1;

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar;
  window.quadro = quadro;
  window.suoni = suoni;
}
const v3 = new THREE.Vector3();
function projetar(x, y, z) { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; }

// ---------- cenas ----------
function montarCenas() {
  const L = LUNGO ? [
    [0, 'intro'], [p(3), 'bio'], [p(5), 'barra'], [p(6), 'chi'], [p(8), 'gioco'], [p(14), 'esito'], [p(15), 'casa5'], [p(16), 'codice'],
    [p(20), 'podio'], [p(21), 'campione'], [p(23), 'giorni'], [p(24), 'premi'], [p(28), 'online'], [p(29), 'contatti'],
  ] : [
    [0, 'intro'], [p(2), 'barra'], [p(3), 'gioco'], [p(6), 'esito'], [p(7), 'casa5'], [p(8), 'podio'], [p(9), 'campione'], [p(11), 'giorni'],
    [p(12), 'premi'], [p(13), 'online'], [p(15), 'contatti'],
  ];
  SC = L.map(([ini, tipo], i) => ({ ini, tipo, fim: i < L.length - 1 ? L[i + 1][0] : R.durata }));
  TAGLI = SC.slice(1).map(s => s.ini);
  if (LUNGO) TAGLI.push(ev('casa2') - 0.3);
  TAGLI.sort((a, b) => a - b);
  IMP = [ev('cresce'), ev('cinque'), ev('campione'), ev('bandierina'), ev('stella'), ev('medaglia'), ev('online'), ev('solo')].filter(x => x < INF);
}
const cena = t => SC.find(s => t >= s.ini && t < s.fim) ?? SC[SC.length - 1];
const CASA_SC = new Set(['casa5', 'campione', 'premi']);

// ---------- câmera ----------
function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = (dist, az, giu = 0.1) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP * dist, az, giu });
  const az0 = (posLote(C.lote).rot === 0 ? 0 : Math.PI) + 0.45;
  const H = (dist, daz, giu = 0.1) => ({ x: CP.x, z: CP.z, dist, az: az0 + daz, giu });
  const lista = [];
  SC.forEach((s, i) => {
    const f = s.fim - 0.01, lado = i % 2 ? 1 : -1;
    if (s.tipo === 'intro' && LUNGO) {
      lista.push([0, paese(1.12, -0.08, 0.14)], [ev('casa2') - 0.31, paese(1.0, 0.05, 0.14)], [ev('casa2') - 0.3, H(0.46, -0.3, 0.1)], [f, H(0.36, 0.2, 0.08)]);
    } else if (s.tipo === 'casa5') lista.push([s.ini, H(0.42, 0.6, 0.09)], [f, H(0.33, 1.0, 0.08)]);
    else if (s.tipo === 'campione') lista.push([s.ini, H(0.42, -0.8, 0.09)], [f, H(0.34, -0.2, 0.08)]);
    else if (s.tipo === 'premi') lista.push([s.ini, H(0.44, 1.4, 0.16)], [f, H(0.38, 2.1, 0.16)]);
    else lista.push([s.ini, paese(1.12, 0.08 * lado, 0.14)], [f, paese(1.02, -0.05 * lado, 0.14)]);
  });
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A = a.k, B = b.k, l = (x, y) => x + (y - x) * s;
  const dist = Math.exp(l(Math.log(A.dist), Math.log(B.dist)));
  const tremor = IMP.reduce((v, ti) => v + (t >= ti && t < ti + 0.35 ? 0.013 * (1 - (t - ti) / 0.35) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A.az, B.az) + tremor, giu = l(A.giu, B.giu), x = l(A.x, B.x), z = l(A.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist;
  mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

// ---------- casa della dimostrazione ----------
let statoCasa = '';
function casa(t) {
  const lvl = Math.min(13, C.livello + (t >= ev('cresce') ? 2 : 0) + (t >= ev('cinque') + 0.25 ? 1 : 0));
  const ex = ['_'];
  if (t >= ev('campione') - 0.05) ex.push('campione_g');
  if (t >= ev('bandierina') - 0.05) ex.push('bandierina');
  if (t >= ev('stella') - 0.05) ex.push('stella');
  if (t >= ev('medaglia') - 0.05) ex.push('medaglia');
  const k = `${lvl}|${ex.join()}`;
  if (k !== statoCasa) { statoCasa = k; decori.disegna({ ...C, livello: lvl }, { squadra: null, extra: new Set(ex) }); }
  const a = decori.attive.get(C.conta); if (a) a.g.visible = true;   // a cidade pode não estar em citta.perto no 1º desenho
  for (const x of decori.attive.values()) x.anima(t * 1000);
}
const topoCasa = () => { const a = decori.attive.get(C.conta); return CP.y + ((a?.pilha ?? 0.5) + 0.3) * LOTE; };

// ---------- helpers de animação ----------
function legenda(t) {
  const f = R.frasi.find(x => t >= x.ini && t < x.fim);
  const html = f && !R.copertina ? f.linee.map(l => l.filter(w => t >= w[1] && w[0]).map(w => w[2] ? `<span class="g">${esc(w[0])}</span>` : esc(w[0])).join(' ')).filter(Boolean).join('<br>') : '';
  const el = $('#sott'); if (el.innerHTML !== html) el.innerHTML = html;
}
function mostrar(el, t, ini, fim, sobe = 30) {
  const ent = ressalto(fase(t, ini, 0.32)), sai = fase(t, fim - 0.2, 0.2), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - sai) : '0';
  if (vis) el.style.transform = `translateY(${(1 - Math.min(1, ent)) * sobe - sai * 40}px) scale(${0.85 + 0.15 * ent})`;
  return vis;
}
function pulo(el, t, ini, base = '') {
  const k = ressalto(fase(t, ini, 0.3));
  el.style.opacity = t >= ini ? '1' : '0';
  el.style.transform = `${base} translateY(${(1 - Math.min(1, k)) * 30}px) scale(${0.5 + 0.5 * k})`;
}
function carimbo(el, t, ini, fim, rot = -4) {
  const k = ressalto(fase(t, ini, 0.3)), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
  if (vis) el.style.transform = `scale(${t < ini + 0.1 ? 1.6 - 0.6 * k : 1 + 0.035 * Math.sin((t - ini) * 10)}) rotate(${rot}deg)`;
}
let toques = [];   // [t, () => {x, y}] — o círculo de toque
function toque(t) {
  const tc = $('#tocco');
  for (const [ti, alvo] of toques) {
    const k = fase(t, ti, 0.45);
    if (k <= 0 || k >= 1) continue;
    const a = alvo(); if (!a) continue;
    tc.style.left = `${a.x}px`; tc.style.top = `${a.y}px`; tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
    return;
  }
  tc.style.opacity = '0';
}
const centro = el => { const r = el?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
const digitar = (t, ini, fim, txt) => txt.slice(0, Math.round(txt.length * clamp((t - ini) / Math.max(0.1, fim - ini))));
const MONETE = Array.from({ length: 12 }, (_, i) => ({ dx: ((i * 173) % 640) - 320, atraso: (i * 0.05) % 0.5, sobe: 300 + ((i * 89) % 320), em: i % 3 ? '⭐' : '💰' }));

// ---------- pannello (#tel) ----------
const IND = ['Ha 14 torri medievali ancora in piedi.', 'La chiamano «la Manhattan del Medioevo».'];
let telTipo = '';
function telHtml(tipo) {
  if (tipo === 'chi') return `<h2>🎮 Giochi</h2><div class="sub">Gioca ogni giorno e fai crescere la tua casa</div>
    <div class="lbl">Chi sei? Scrivi il tuo @</div><div class="campo"><span>@</span><b class="tx"></b><i class="cur"></i></div>
    <div class="sug"><div class="on">@il_tuo_nome <small>📍 ${esc(R.citta_demo)}</small> 🏠✅</div></div>`;
  if (tipo === 'gioco') return `<div class="meter">⭐ <span class="mv">400</span></div><h2>🗺️ Indovina<br>del giorno</h2><div class="sub">Comune misterioso · 1 tentativo</div>
    <div class="indizio i1"><small>INDIZIO 1</small>${esc(IND[0])}</div><div class="indizio i2" style="display:none"><small>INDIZIO 2</small>${esc(IND[1])}</div>
    ${LUNGO ? '<div class="altro">💡 Un altro indizio <small>(−100)</small></div>' : ''}
    <div class="campo"><span>📍</span><b class="tx"></b><i class="cur"></i></div>
    <div class="sug"><div>San Gimignano <small>SI · Toscana</small></div><div>San Giovanni Rotondo <small>FG · Puglia</small></div></div>
    <div class="rispondi">Rispondi</div>`;
  if (tipo === 'esito') return `<div class="esito"><div class="big">✅ Esatto!</div><div class="c">Il comune era <b>San Gimignano</b> (SI)</div>
    <div class="q">${LUNGO ? '🟨🟩⬛' : '🟩⬛⬛'}</div><div class="p">⭐ +5 punti alla tua casa</div></div>`;
  if (tipo === 'codice') return '<div class="codice"><h2>🔑 Il tuo codice</h2><div class="k">CASA-1234</div><div class="sub">Commentalo sotto un nostro post (una volta sola)</div></div>';
  return '';
}
function tel(t, s) {
  const el = $('#tel'), tipo = ['chi', 'gioco', 'esito', 'codice'].includes(s.tipo) ? s.tipo : '';
  if (tipo !== telTipo) { telTipo = tipo; el.innerHTML = telHtml(tipo); }
  if (!tipo) { el.style.opacity = '0'; return; }
  mostrar(el, t, s.ini + 0.05, s.fim, 40);
  if (tipo === 'chi') {
    el.querySelector('.tx').textContent = digitar(t, ev('nome') - 0.25, ev('instagram') + 0.6, 'il_tuo_nome');
    el.querySelector('.cur').style.opacity = Math.floor(t * 3) % 2 ? '0' : '1';
    const sg = el.querySelector('.sug div');
    if (t >= ev('casa7') - 0.15) pulo(sg, t, ev('casa7') - 0.15, `scale(${batida(t, ev('casa7') + 0.35)})`); else sg.style.opacity = '0';
  } else if (tipo === 'gioco') {
    const tIni = LUNGO ? ev('scegli') - 0.1 : ev('indovina') - 0.1, tLista = LUNGO ? ev('lista') - 0.3 : ev('comune') - 0.1, tSel = LUNGO ? ev('lista') + 0.25 : ev('giorno') + 0.05;
    const tRisp = LUNGO ? ev('meno') + 0.65 : ev('tentativo') + 0.5;
    const i1 = el.querySelector('.i1'), i2 = el.querySelector('.i2');
    const tI1 = LUNGO ? ev('leggi') - 0.1 : ev('indizio') - 0.15;
    if (t >= tI1) pulo(i1, t, tI1); else i1.style.opacity = '0';
    if (LUNGO && t >= ev('altro') + 0.15) { i2.style.display = ''; pulo(i2, t, ev('altro') + 0.15); } else i2.style.display = 'none';
    const al = el.querySelector('.altro'); if (al) al.style.transform = `scale(${batida(t, ev('altro'))})`;
    const sel = t >= tSel;
    el.querySelector('.tx').textContent = sel ? 'San Gimignano' : digitar(t, tIni, tLista - 0.05, 'San Gi');
    el.querySelector('.cur').style.opacity = sel || Math.floor(t * 3) % 2 ? '0' : '1';
    const sug = el.querySelector('.sug');
    sug.style.display = sel ? 'none' : '';
    [...sug.children].forEach((d, i) => { if (t >= tLista + i * 0.12) pulo(d, t, tLista + i * 0.12); else d.style.opacity = '0'; d.classList.toggle('on', i === 0 && t >= tSel - 0.25); });
    const rp = el.querySelector('.rispondi');
    rp.textContent = sel ? 'Rispondi: San Gimignano' : 'Rispondi';
    rp.style.opacity = sel ? '1' : '0.35';
    rp.style.transform = `scale(${batida(t, tSel) * batida(t, tRisp)})`;
    const mv = el.querySelector('.mv'); mv.textContent = t >= ev('meno') ? '300' : '400';
    el.querySelector('.meter').style.transform = `scale(${batida(t, ev('meno'))})`;
    el.querySelector('.meter').style.background = t >= ev('meno') && t < ev('meno') + 0.6 ? '#FF8A80' : '';
  } else if (tipo === 'esito') {
    const q = el.querySelector('.q'), pp = el.querySelector('.p');
    q.style.transform = `scale(${0.5 + 0.5 * ressalto(fase(t, s.ini + 0.25, 0.3))})`;
    if (t >= s.ini + 0.45) pulo(pp, t, s.ini + 0.45); else pp.style.opacity = '0';
  } else if (tipo === 'codice') {
    el.querySelector('.k').style.transform = `rotate(-2deg) scale(${0.4 + 0.6 * ressalto(fase(t, ev('codice') - 0.1, 0.35))})`;
  }
}

// ---------- quadro ----------
function quadro(t) {
  camera(t);
  casa(t);
  const s = cena(t);
  const fl = Math.max(0, ...TAGLI.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...IMP.map(ti => (t >= ti ? 0.4 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = R.copertina ? '0' : String(fl);
  $('#velo').style.background = IMP.some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // passo numerato (só no longo)
  const ps = $('#passo'), nPasso = { bio: 1, barra: 1, chi: 2, gioco: 3, codice: 4 }[s.tipo];
  if (LUNGO && nPasso && !R.copertina) {
    const ini = SC.find(x => ({ bio: 1, barra: 1, chi: 2, gioco: 3, codice: 4 }[x.tipo]) === nPasso).ini;
    ps.textContent = nPasso; pulo(ps, t, ini + 0.05, `rotate(${-8 + Math.sin(t * 3) * 3}deg)`);
  } else ps.style.opacity = '0';
  // bio do Instagram + barra
  const bio = $('#bio'); if (s.tipo === 'bio') mostrar(bio, t, ev('link') - 0.25, s.fim, 40); else bio.style.opacity = '0';
  bio.querySelector('.lk').style.transform = `scale(${batida(t, ev('bio') + 0.1)})`;
  const br = $('#barra'); if (s.tipo === 'barra') mostrar(br, t, s.ini + 0.05, s.fim, 40); else br.style.opacity = '0';
  const tGi = LUNGO ? ev('giochi5') : ev('giochi2');
  br.querySelector('.gi').style.transform = `scale(${batida(t, tGi) * (t >= tGi ? 1.06 : 1)})`;
  br.querySelector('.gi').style.boxShadow = t >= tGi ? 'inset 0 0 0 6px #152033' : '';
  tel(t, s);
  // Instagram: comentário com o código
  const ig = $('#ig');
  if (s.tipo === 'codice' && mostrar(ig, t, ev('commento') - 0.3, s.fim, 40)) {
    const pub = t >= ev('post') + 0.2;
    ig.querySelector('.tx').textContent = pub ? 'Aggiungi un commento…' : digitar(t, ev('commento') - 0.1, ev('post') - 0.2, 'CASA-1234');
    ig.querySelector('.tx').style.color = pub ? '#9AA3AE' : '';
    const cm = ig.querySelector('.cm'); if (pub) pulo(cm, t, ev('post') + 0.2); else cm.style.opacity = '0';
    ig.querySelector('em').style.transform = `scale(${batida(t, ev('post'))})`;
  } else ig.style.opacity = '0';
  const cl = $('#collegato'); if (s.tipo === 'codice') mostrar(cl, t, ev('arrivano') - 0.15, p(19), 30); else cl.style.opacity = '0';
  cl.querySelector('span').style.transform = `scale(${batida(t, ev('arrivano') + 0.15)})`;
  // pódio
  const pd = $('#podio');
  if (s.tipo === 'podio') {
    pd.style.opacity = '1';
    const t0 = ev('tre') - 0.1, tp = ev('extra') - 0.25;
    [...pd.children].forEach((c, i) => {
      const ord = [1, 2, 0][i], ti = t0 + ord * 0.22;   // 3º, 2º, 1º
      if (t >= ti) pulo(c, t, ti); else c.style.opacity = '0';
      const pt = c.querySelector('.pt'), tpi = tp + [1, 0, 2][i] * 0.15;
      if (t >= tpi) pulo(pt, t, tpi, `scale(${batida(t, tpi + 0.1)})`); else pt.style.opacity = '0';
      if (t >= s.fim - 0.2) c.style.opacity = String(1 - fase(t, s.fim - 0.2, 0.2));
    });
  } else pd.style.opacity = '0';
  // etiqueta do Campione em cima da casa
  const et = $('#etichetta'), te = ev('campione') - 0.05;
  if (s.tipo === 'campione' && t >= te && !R.copertina) {
    const pa = projetar(CP.x, topoCasa(), CP.z), k = ressalto(fase(t, te, 0.35));
    et.style.opacity = pa.ok ? String(1 - (s.tipo === 'campione' ? fase(t, s.fim - 0.2, 0.2) : 0)) : '0';
    et.style.transform = `translate(${clamp(pa.x, 330, 750)}px, ${clamp(pa.y, 560, 1250)}px) scale(${(0.4 + 0.6 * k) * batida(t, ev('brilla'))})`;
  } else et.style.opacity = '0';
  // dias seguidos
  const gg = $('#giorni');
  if (s.tipo === 'giorni') {
    gg.style.opacity = String(1 - fase(t, s.fim - 0.2, 0.2));
    const t0 = s.ini + 0.15, passo = (s.fim - 0.35 - t0) / 7;
    [...gg.children].forEach((c, i) => {
      const ti = t0 + i * passo; if (t >= ti) pulo(c, t, ti); else c.style.opacity = '0';
      const ok = t >= ti + passo * 0.6; c.classList.toggle('ok', ok); c.textContent = ok ? '🔥' : String(i + 1);
    });
  } else gg.style.opacity = '0';
  // prêmios da série
  const pr = $('#premi');
  if (s.tipo === 'premi') {
    pr.style.opacity = '1';
    [ev('bandierina'), ev('stella'), ev('medaglia')].forEach((ti, i) => {
      const c = pr.children[i];
      c.style.display = ti < INF ? '' : 'none';
      if (t >= ti - 0.1) pulo(c, t, ti - 0.1, `rotate(${[-3, 2, -2][i]}deg) scale(${batida(t, ti + 0.15)})`); else c.style.opacity = '0';
      if (t >= s.fim - 0.2) c.style.opacity = String(1 - fase(t, s.fim - 0.2, 0.2));
    });
  } else pr.style.opacity = '0';
  // moedas saindo da casa (+5 e casa que cresce)
  const ms = [ev('cinque'), ev('cresce')].filter(x => x < INF);
  const pc = projetar(CP.x, topoCasa(), CP.z);
  [...$('#monete').children].forEach((el, i) => {
    const m = MONETE[i], t0 = ms.find(x => t >= x && t < x + 1.7), dt = t0 == null ? -1 : t - t0 - m.atraso, vis = dt > 0 && dt < 1.2 && CASA_SC.has(s.tipo) || (dt > 0 && dt < 1.2 && s.tipo === 'intro');
    el.style.opacity = vis ? String(1 - fase(dt, 0.8, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${pc.x - 42 + m.dx * suave(fase(dt, 0, 0.8))}px, ${pc.y - 60 - m.sobe * Math.sin(Math.min(1, dt / 1.0) * Math.PI)}px)`;
  });
  // compartilhar
  const ct = $('#contatti');
  if (s.tipo === 'contatti') {
    mostrar(ct, t, s.ini + 0.05, R.durata - 0.3, 30);
    const rows = [...ct.querySelectorAll('.r')], evI = LUNGO ? [ev('conoscere'), ev('italia')] : [ev('amico'), ev('sfidalo')];
    rows.forEach((r, i) => {
      const ti = s.ini + 0.3 + i * 0.25; if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI[i] + 0.12;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI[i] + 0.12)})`;
    });
  } else ct.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, (LUNGO ? ev('italia') : ev('sfidalo')) + 0.15, 0.6);
  ae.style.opacity = ka > 0 && ka < 1 ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t);
  legenda(t);
  mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

// ---------- som ----------
function suoni() {
  const s = [], add = (t, tipo, extra = {}) => { if (t < INF) s.push({ t, tipo, vol: 0.8, ...extra }); };
  add(0, 'pop', { vol: 0.6, tono: 0.8 }); add(0.05, 'stamp', { vol: 0.6 }); add(0.1, 'scintilla', { vol: 0.45 });
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc - 0.01, 'boom', { vol: 0.18 }); add(tc, 'pop', { vol: 0.32, tono: 0.7 }); });
  stampi.forEach(([, ini]) => { if (ini > 0.2) add(ini, 'stamp', { vol: 0.55 }); });
  for (const ti of IMP) add(ti, 'scintilla', { vol: 0.4 });
  for (const ti of [ev('cresce'), ev('cinque')]) { add(ti, 'coin', { vol: 0.7 }); MONETE.forEach((m, i) => { if (i % 3 === 0) add(ti + m.atraso, 'coin', { vol: 0.3, tono: 1.1 + i * 0.03 }); }); }
  add(ev('solo') - 0.04, 'boom', { vol: 0.6 });
  // toques
  for (const [ti] of toques) { add(ti, 'tap', { vol: 0.75 }); }
  // digitação
  const dig = (a, b, n) => { if (a >= INF || b >= INF) return; for (let i = 0; i < n; i++) add(a + (b - a) * i / n, 'tick', { vol: 0.22, tono: 1.1 + (i % 4) * 0.08 }); };
  if (LUNGO) { dig(ev('nome') - 0.25, ev('instagram') + 0.6, 11); dig(ev('scegli') - 0.1, ev('lista') - 0.35, 6); } else dig(ev('indovina') - 0.1, ev('comune') - 0.15, 6);
  dig(ev('commento') - 0.1, ev('post') - 0.2, 9);
  // aparições
  add(ev('link') - 0.25, 'pop', { vol: 0.55 }); add(ev('casa7') - 0.15, 'pop', { vol: 0.55, tono: 1.1 }); add(ev('casa7') + 0.35, 'ding', { vol: 0.45, tono: 1.2 });
  add(LUNGO ? ev('leggi') - 0.1 : ev('indizio') - 0.15, 'select', { vol: 0.55 }); add(ev('altro') + 0.15, 'select', { vol: 0.5, tono: 1.15 });
  add(ev('meno'), 'pop', { vol: 0.5, tono: 0.7 });
  const esito = SC.find(x => x.tipo === 'esito'); add(esito.ini + 0.05, 'ding', { vol: 0.7, tono: 1.25 }); add(esito.ini + 0.3, 'pop', { vol: 0.5, tono: 1.2 });
  add(ev('codice') - 0.1, 'pop', { vol: 0.6 }); add(ev('post') + 0.2, 'notifica', { vol: 0.6 }); add(ev('arrivano') + 0.1, 'ding', { vol: 0.55, tono: 1.3 });
  const pod = SC.find(x => x.tipo === 'podio'); add(pod.ini + 0.05, 'riser', { dur: 0.8, vol: 0.3 });
  [0, 1, 2].forEach(i => add(ev('tre') - 0.1 + i * 0.22, 'pop', { vol: 0.55, tono: 0.9 + i * 0.15 }));
  [0, 1, 2].forEach(i => add(ev('extra') - 0.25 + i * 0.15, 'coin', { vol: 0.5, tono: 1 + i * 0.1 }));
  add(ev('campione') - 0.05, 'ding', { vol: 0.6, tono: 1.1 }); add(ev('brilla'), 'scintilla', { vol: 0.5 });
  const gg = SC.find(x => x.tipo === 'giorni'), t0 = gg.ini + 0.15, passo = (gg.fim - 0.35 - t0) / 7;
  for (let i = 0; i < 7; i++) { add(t0 + i * passo, 'pop', { vol: 0.42, tono: 0.9 + i * 0.07 }); add(t0 + i * passo + passo * 0.6, 'tick', { vol: 0.3, tono: 1.3 }); }
  for (const k of ['bandierina', 'stella', 'medaglia']) { add(ev(k) - 0.1, 'pop', { vol: 0.6, tono: 1.1 }); add(ev(k) + 0.1, 'ding', { vol: 0.45, tono: 1.3 }); }
  const ct = SC.find(x => x.tipo === 'contatti'); add(ct.ini + 0.3, 'pop', { vol: 0.5, tono: 1.05 }); add(ct.ini + 0.55, 'pop', { vol: 0.5, tono: 1.2 });
  (LUNGO ? [ev('conoscere'), ev('italia')] : [ev('amico'), ev('sfidalo')]).forEach((ti, i) => add(ti + 0.12, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }));
  add((LUNGO ? ev('italia') : ev('sfidalo')) + 0.15, 'whoosh', { vol: 0.6, dur: 0.6 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

// ---------- preparar ----------
function scegliCasa() {
  for (const nome of R.demo_citta) {
    const l = D.luoghi.find(x => x.nome === nome);
    if (!l || l.casas.length < 4) continue;
    const cs = l.casas.map(i => D.casas[i]).filter(c => c.livello <= 2 && !c.carica).sort((a, b) => a.livello - b.livello || a.lote - b.lote);
    if (cs.length) return { c: cs[Math.min(2, cs.length - 1)], l };
  }
  throw new Error('nessuna città demo con case');
}
async function preparar(roteiro) {
  R = roteiro; E = R.eventi; LUNGO = R.variante === 'lungo';
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  decori = new Decori(D, mappa, citta, null);
  const sc = scegliCasa();
  C = sc.c; R.citta_demo = sc.l.nome;
  CP = citta.posCasa(C);
  citta.evidenzia?.(C);   // anel vermelho: «questa è la tua casa»
  montarCenas();
  // pódio: 2º, 1º, 3º
  $('#podio').innerHTML = [['🥈', '2°', 380, '#D9DEE6', '+30'], ['🥇', '1°', 520, '#FFD45E', '+50'], ['🥉', '3°', 280, '#E9B38A', '+15']]
    .map(([m, n, h, cor, pt]) => `<div><div class="m">${m}</div><span class="pt">${pt}</span><div class="col" style="height:${h}px;background:${cor}">${n}</div></div>`).join('');
  $('#giorni').innerHTML = Array.from({ length: 7 }, (_, i) => `<i>${i + 1}</i>`).join('');
  $('#monete').innerHTML = MONETE.map(m => `<i>${m.em}</i>`).join('');
  const st = LUNGO ? [
    ['🎮 NOVITÀ:<br><span class="g">SI GIOCA!</span>', 260, 140, 0, ev('casa2') - 0.32, -3],
    ['🏠 LA TUA CASA<br><span class="g">CRESCE</span>', 220, 116, ev('casa2') - 0.3, p(3), 3],
    ['👇 ECCO COME<br><span class="g">FUNZIONA</span>', 330, 124, p(3) + 0.05, ev('link') - 0.25, -3],
    ['☝️ 1 SOLO<br><span class="g">TENTATIVO</span>', 1010, 104, ev('solo') - 0.05, p(12), -4],
    ['⭐ +5 <span class="g">PUNTI</span>', 230, 150, ev('cinque') - 0.05, p(16), 3],
    ['☝️ UNA VOLTA <span class="g">SOLA</span>', 1170, 84, p(19), p(20), -3],
    ['📅 OGNI <span class="g">DOMENICA</span>', 170, 100, ev('domenica') - 0.05, p(21), 3],
    ['✨ LA CASA <span class="g">BRILLA</span>', 230, 120, ev('brilla') - 0.05, p(23), -3],
    ['🔥 TUTTI I <span class="g">GIORNI</span>', 600, 120, ev('tutti') - 0.05, p(24), 3],
    ['🗺️ ENIGMA #1<br><span class="g">È ONLINE!</span>', 420, 140, p(28) + 0.05, p(29), -3],
  ] : [
    ['🎮 NOVITÀ:<br><span class="g">SI GIOCA!</span>', 330, 150, 0, p(2), -3],
    ['☝️ 1 SOLO<br><span class="g">TENTATIVO</span>', 1010, 104, ev('solo') - 0.05, p(6), -4],
    ['⭐ +5 <span class="g">PUNTI</span>', 230, 150, ev('cinque') - 0.05, p(8), 3],
    ['🏆 I 3 PIÙ <span class="g">BRAVI</span>', 170, 100, ev('tre') - 0.05, p(9), 3],
    ['✨ LA CASA <span class="g">BRILLA</span>', 230, 120, ev('brilla') - 0.05, p(11), -3],
    ['🔥 7 GIORNI <span class="g">DI FILA</span>', 600, 112, ev('sette') - 0.05, p(12), 3],
    ['🗺️ ENIGMA #1<br><span class="g">È ONLINE!</span>', 420, 140, p(13) + 0.05, ev('indovini14') - 0.05, -3],
    ['🤔 LO <span class="g">INDOVINI?</span>', 440, 150, ev('indovini14') - 0.05, p(15), 3],
  ];
  stampi = st.map(([html, top, size, ini, fim, rot]) => { const el = document.createElement('div'); el.className = 'stamp forte'; el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html; $('#stampi').appendChild(el); return [el, ini, fim, rot]; });
  // toques (posição lida do elemento na hora)
  const q = s => () => centro(document.querySelector(s));
  toques = LUNGO ? [
    [ev('bio') + 0.05, q('#bio .lk')], [ev('giochi5') - 0.1, q('#barra .gi')], [ev('casa7') + 0.3, q('#tel .sug div')],
    [ev('lista') + 0.05, q('#tel .sug div')], [ev('altro') - 0.1, q('#tel .altro')], [ev('meno') + 0.55, q('#tel .rispondi')], [ev('post') - 0.1, q('#ig em')],
    [ev('conoscere'), () => centro($('#contatti .r em'))], [ev('italia'), () => centro($$('#contatti .r em')[1])],
  ] : [
    [ev('giochi2') - 0.1, q('#barra .gi')], [ev('giorno') - 0.1, q('#tel .sug div')], [ev('tentativo') + 0.4, q('#tel .rispondi')],
    [ev('amico'), () => centro($('#contatti .r em'))], [ev('sfidalo'), () => centro($$('#contatti .r em')[1])],
  ];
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
    for (const x of ['#stampi', '#fisso', '#tocco', '#passo', '#monete', '#contatti', '#aereo']) $(x).style.display = 'none';
  }
  console.log(`dati ${D.snap.dati_fino} · casa demo ${C.conta} (${R.citta_demo}, liv ${C.livello}, lote ${C.lote}) · ${SC.length} cene`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}
const $$ = s => [...document.querySelectorAll(s)];

iniciar().catch(e => console.error('erro ao carregar', e));
