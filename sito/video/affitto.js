// Reel 64 "affitto" (para quem não joga): bilocale a Milano 300.000 € / affitto 1.000 € al mese → qui la tua casa costa meno di
// 10 € (990 💰 = "La tua casa", pacote de 9,99 €), una volta sola → dentro: divano, cucina, camino, pianoforte → fuori (noite):
// luci, corona, fuochi → niente mutuo, niente condominio → è tua per sempre → la vede tutta l'Italia → manda a chi cerca casa.
// Casa de demonstração SEM @ na tela. window.preparar/quadro/suoni; tudo depende só de t.
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE } from '../js/citta.js';
import * as THREE from 'three';
import { $, $$, clamp, suave, ressalto, fase, batida, num, legenda, mostrar, pulo, carimbo, criaCarimbi, velo, toque, centro, ceu, decorare, criaInterno, copertina } from './kit.js';

let D, mappa, citta, R, E, A, V = [], INT, chaves = [], stampi = [], TAGLI = [], IMP = [], toques = [];
const p = i => E[`p${i}`];
const v3 = new THREE.Vector3();
const projetar = (x, y, z) => { v3.set(x, y, z).project(mappa.camera); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  window.preparar = preparar; window.quadro = quadro; window.suoni = suoni;
}

// ---------- câmera ----------
function montarChaves() {
  const b = D.geo.bbox, alt = b.z1 - b.z0, dP = mappa.distPais();
  const paese = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - alt * 0.07, dist: dP, az: 0, giu: 0 };
  const Q = (az, perto, giu = 0.08) => ({ x: A.p.x, z: A.p.z, dist: clamp(0.45 + A.h * 0.075, 0.55, 1.2) * perto, az, giu });
  const cena = (ini, fim, a, c) => [[ini, a], [fim - 0.01, c]];
  const lista = [
    ...cena(0, p(4), Q(-0.95, 2.6, 0.02), Q(-0.45, 1.9, 0.02)),
    ...cena(p(4), p(6), Q(0.35, 1.08), Q(0.8, 0.86)),
    ...cena(p(6), p(9), Q(0.8, 0.86), Q(0.8, 0.86)),
    ...cena(p(9), p(14), Q(1.3, 0.82, 0.1), Q(2.5, 0.66, 0.1)),
    ...cena(p(14), p(15), { x: A.p.x, z: A.p.z, dist: dP * 0.28, az: 0.15, giu: 0 }, { ...paese, dist: dP * 0.95, az: 0 }),
    ...cena(p(15), R.durata, { ...paese, dist: dP * 0.95, az: 0 }, { ...paese, dist: dP * 0.86, az: 0.1 }),
  ];
  chaves = lista.sort((x, y) => x[0] - y[0]).map(([t, k]) => ({ t, k }));
}
function camera(t) {
  let i = 0;
  while (i < chaves.length - 2 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const s = b.t > a.t ? suave(clamp((t - a.t) / (b.t - a.t))) : 1;
  const A_ = a.k, B = b.k, l = (x, y) => x + (y - x) * s;
  const dist = Math.exp(l(Math.log(A_.dist), Math.log(B.dist)));
  const tremor = [[E.trecento, 0.35], [E.dieci, 0.4], [E.mutuo, 0.3], [E.condominio, 0.3], [E.sempre, 0.35]]
    .reduce((v, [ti, d]) => v + (t >= ti && t < ti + d ? 0.012 * (1 - (t - ti) / d) * Math.sin((t - ti) * 70) : 0), 0);
  const az = l(A_.az, B.az) + tremor, giu = l(A_.giu, B.giu), x = l(A_.x, B.x), z = l(A_.z, B.z);
  mappa.az = az; mappa.dist = dist * (1 + tremor);
  mappa.alvo.x = x - Math.sin(az) * giu * dist; mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
}

const SPESE = [0, 0.28, 0.56, 0.84].map((d, i) => ({ d, x: [170, 560, 300, 680][i], y: [1180, 1120, 1240, 1200][i] }));
const CORI = Array.from({ length: 16 }, (_, i) => ({ dx: ((i * 173) % 760) - 380, atraso: (i * 0.05) % 0.6, sobe: 380 + ((i * 89) % 420), em: ['🎉', '✨', '🔑', '💛'][i % 4] }));

function quadro(t) {
  const interno = t >= p(6) && t < p(9);
  const notte = t >= p(9) && t < p(14);
  if (!interno) { ceu(mappa, citta, notte ? 1 : 0); camera(t); }
  $('#vignetta').style.opacity = notte && !R.copertina ? '1' : '0';
  // a casa: normal → luci → corona → fuochi
  const qual = t < E.luci - 0.03 || t >= p(14) ? 0 : t < E.corona - 0.03 ? 1 : t < E.fuochi - 0.03 ? 2 : 3;
  V.forEach((v, i) => { v.o.g.visible = i === qual; v.o.anima(t * 1000); });
  velo(t, TAGLI, IMP, R.copertina);
  stampi.forEach(([el, ini, fim, rot]) => carimbo(el, t, ini, fim, rot));
  // rótulo "la tua casa"
  let tag = '';
  if (false) {
    const q = projetar(A.p.x, A.topo, A.p.z);
    if (q.ok) tag = `<div class="tg" style="left:${clamp(q.x, 260, 820).toFixed(0)}px;top:${clamp(q.y, 760, 1180).toFixed(0)}px">🏠 LA TUA CASA</div>`;
  }
  if ($('#tags').innerHTML !== tag) $('#tags').innerHTML = tag;
  // cartello: vendesi (contador) → affitto
  const ca = $('#cartello');
  if (t < p(4) && !R.copertina) {
    mostrar(ca, t, 0.02, p(4), 40);
    const aff = t >= E.affitto - 0.05;
    const h = ca.querySelector('.h'); h.textContent = aff ? 'AFFITTO' : 'VENDESI'; h.classList.toggle('aff', aff);
    ca.querySelector('.d').textContent = aff ? '🏢 Bilocale · Milano' : '🏢 Bilocale · Milano';
    const pr = ca.querySelector('.p');
    if (!aff) pr.innerHTML = `${num(300000 * (1 - Math.pow(1 - fase(t, E.trecento - 0.9, 1.1), 3)))} €`;
    else pr.innerHTML = t >= E.mille - 0.05 ? '1.000 €<small> /mese</small>' : '… €';
    const tav = ca.querySelector('.tav');
    tav.style.transform = `scale(${batida(t, E.trecento + 0.15) * batida(t, E.mille)}) rotate(${aff ? Math.sin(fase(t, E.affitto - 0.05, 0.6) * Math.PI * 3) * 6 * (1 - fase(t, E.affitto - 0.05, 0.6)) : 0}deg)`;
  } else ca.style.opacity = '0';
  $$('#spese i').forEach((el, i) => {
    const s = SPESE[i], dt = t - E.mille - s.d, vis = dt > 0 && t < p(4) && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 1.0, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${s.x}px, ${s.y - 260 * suave(fase(dt, 0, 1.4))}px) scale(${0.5 + 0.5 * ressalto(fase(dt, 0, 0.3))})`;
  });
  // preço: 300.000 € riscado → meno di 10 €
  const pz = $('#prezzo');
  if (t >= p(4) && t < p(6) && !R.copertina) {
    mostrar(pz, t, p(4) + 0.05, p(6), 30);
    pz.querySelector('.vecchio').style.setProperty('--k', String(suave(fase(t, E.meno - 0.25, 0.35))));
    const nv = pz.querySelector('.nuovo');
    if (t >= E.dieci - 0.05) pulo(nv, t, E.dieci - 0.05, `scale(${batida(t, E.dieci + 0.2)})`); else nv.style.opacity = '0';
  } else pz.style.opacity = '0';
  // chips: móveis (dentro) e decorações (fora)
  const chips = (sel, ini, fim, tempos) => {
    const box = $(sel), vis = t >= ini && t < fim && !R.copertina;
    box.style.opacity = vis ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
    [...box.children].forEach((c, i) => { if (vis && t >= tempos[i] - 0.05) pulo(c, t, tempos[i] - 0.05, `scale(${batida(t, tempos[i] + 0.15)})`); else c.style.opacity = '0'; });
  };
  chips('#mobili', p(7) - 0.1, p(9), [E.divano, E.cucina, E.camino, E.piano]);
  chips('#deco', E.luci - 0.1, p(11), [E.luci, E.corona, E.fuochi]);
  // niente mutuo / condominio
  const ni = $('#niente');
  if (t >= p(11) && t < p(13) && !R.copertina) {
    ni.style.opacity = String(1 - fase(t, p(13) - 0.2, 0.2)); ni.style.transform = 'none';
    [...ni.children].forEach((c, i) => {
      const ti = p(11) + i * 0.18; if (t >= ti) pulo(c, t, ti); else c.style.opacity = '0';
      const em = c.querySelector('em'), te = [E.mutuo, E.condominio][i] + 0.05;
      if (t >= te) { const k = ressalto(fase(t, te, 0.3)); em.style.opacity = '1'; em.style.transform = `scale(${t < te + 0.1 ? 1.8 - 0.8 * k : 1}) rotate(-8deg)`; } else em.style.opacity = '0';
    });
  } else ni.style.opacity = '0';
  // coriandoli em "per sempre"
  $$('#coriandoli i').forEach((el, i) => {
    const m = CORI[i], dt = t - E.sempre - m.atraso, vis = dt > 0 && dt < 1.3 && t < p(14) && !R.copertina;
    el.style.opacity = vis ? String(1 - fase(dt, 0.9, 0.4)) : '0';
    if (vis) el.style.transform = `translate(${500 + m.dx * suave(fase(dt, 0, 0.8))}px, ${900 - m.sobe * Math.sin(Math.min(1, dt / 1.1) * Math.PI)}px) rotate(${m.dx / 10}deg)`;
  });
  // contatti
  const cn = $('#contatti');
  if (t >= p(15) && !R.copertina) {
    mostrar(cn, t, p(15) + 0.05, R.durata - 0.15, 30);
    $$('#contatti .r').forEach((r, i) => {
      const ti = p(15) + 0.2 + i * 0.2, evI = [E.cerca, E.anni + 0.35][i];
      if (t >= ti) pulo(r, t, ti); else r.style.opacity = '0';
      const em = r.querySelector('em'), ok = t >= evI + 0.08;
      em.textContent = ok ? 'INVIATO ✅' : 'INVIA'; em.style.background = ok ? '#2E9B55' : '#3FA9F5'; em.style.transform = `scale(${batida(t, evI + 0.08)})`;
    });
  } else cn.style.opacity = '0';
  const ae = $('#aereo'), ka = fase(t, E.anni + 0.5, 0.55);
  ae.style.opacity = ka > 0 && ka < 1 && !R.copertina ? '1' : '0';
  if (ka > 0) ae.style.transform = `translate(${300 + ka * 800}px, ${900 - ka * 900}px) rotate(-20deg)`;
  toque(t, toques);
  legenda(R, t);
  if (interno) { INT.aggiorna(t, { ini: p(6), azzurro: E.dentro, marmo: E.vuoi }); mappa.renderer.render(INT.s, INT.cam); }
  else mappa.renderer.render(mappa.scene, mappa.camera);
  return true;
}

function suoni() {
  const s = [], add = (t, tipo, extra = {}) => s.push({ t, tipo, vol: 0.8, ...extra });
  add(0.02, 'pop', { vol: 0.6, tono: 0.85 }); add(0.05, 'flap', { vol: 0.5 });
  for (let k = 0; k < 14; k++) add(E.trecento - 0.9 + k * 0.08, 'tick', { vol: 0.25, tono: 1 + k * 0.03 });
  add(E.trecento + 0.15, 'stamp', { vol: 0.6 });
  add(E.affitto - 0.05, 'whoosh', { vol: 0.45, dur: 0.35 }); add(E.affitto, 'flap', { vol: 0.5 });
  SPESE.forEach((m, i) => add(E.mille + m.d, 'pop', { vol: 0.45, tono: 0.7 - i * 0.04 }));
  TAGLI.forEach(tc => { add(tc - 0.12, 'whoosh', { vol: 0.4, dur: 0.3 }); add(tc, 'pop', { vol: 0.3, tono: 0.7 }); });
  add(E.meno - 0.25, 'whoosh', { vol: 0.35, dur: 0.35 }); add(E.dieci - 0.05, 'ding', { vol: 0.7, tono: 1.25 }); add(E.dieci, 'coin', { vol: 0.55 });
  stampi.forEach(([, ini]) => add(ini, 'stamp', { vol: 0.55 }));
  [E.divano, E.cucina, E.camino, E.piano].forEach((ti, i) => { add(ti - 0.05, 'pop', { vol: 0.5, tono: 0.95 + i * 0.08 }); add(ti, 'select', { vol: 0.3, tono: 1 + i * 0.1 }); });
  add(E.divano + 0.15, 'pop', { vol: 0.35, tono: 1.2 });
  add(E.dentro, 'select', { vol: 0.4, tono: 1.1 }); add(E.vuoi, 'select', { vol: 0.4, tono: 1.25 });
  add(E.luci - 0.05, 'scintilla', { vol: 0.55 }); add(E.corona - 0.05, 'ding', { vol: 0.6, tono: 1.3 }); add(E.corona, 'scintilla', { vol: 0.4 });
  for (let x = E.fuochi; x < p(14) - 0.2; x += 0.62) add(x, 'fuoco', { vol: x === E.fuochi ? 0.6 : 0.3 });
  [0, 0.18].forEach((d, i) => add(p(11) + d, 'pop', { vol: 0.45, tono: 1 + i * 0.1 }));
  add(E.mutuo + 0.05, 'boom', { vol: 0.45 }); add(E.condominio + 0.05, 'boom', { vol: 0.45 });
  add(E.sempre, 'ding', { vol: 0.65, tono: 1.3 }); CORI.forEach((m, i) => { if (i % 4 === 0) add(E.sempre + m.atraso, 'pop', { vol: 0.3, tono: 1.1 + i * 0.03 }); });
  add(p(15) + 0.2, 'pop', { vol: 0.5, tono: 1.05 }); add(p(15) + 0.4, 'pop', { vol: 0.5, tono: 1.2 });
  [E.cerca, E.anni + 0.35].forEach((ti, i) => { add(ti, 'tap', { vol: 0.75 }); add(ti + 0.08, 'ding', { vol: 0.5, tono: 1.2 + i * 0.1 }); });
  add(E.anni + 0.5, 'whoosh', { vol: 0.6, dur: 0.5 });
  return s.filter(x => x.t >= 0 && x.t < R.durata - 0.05).sort((a, b) => a.t - b.t);
}

async function preparar(roteiro) {
  R = roteiro; E = R.eventi;
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  citta = new Citta(mappa, D);
  // casa de demonstração em Milano: média, sem cargo, sem decoração
  const k = D.snap.cariche ?? {};
  const cargos = new Set([k.presidente?.conta, ...Object.values(k.sindaci ?? {}).map(s => s.conta)]);
  const cand = D.casas.filter(c => D.luoghi[c.luogo].nome === R.citta && !cargos.has(c.conta) && c.livello >= 2 && c.livello <= 4 && !c.carica).sort((a, b) => b.tot - a.tot);
  if (!cand.length) throw new Error(`sem casa em ${R.citta}`);
  const casa = cand[Math.min(R.indice ?? 0, cand.length - 1)];
  V = [[], ['neon'], ['neon', 'corona'], ['neon', 'corona', 'fuochi']].map(ex => decorare(D, citta, mappa, casa, ex));
  A = V[0];
  citta.atualizar?.(true);
  INT = criaInterno([
    ['pianta', 0, 0, 0, null], ['quadro', 3, 0, 0, null], ['tappeto', 1, 2, 0, null], ['lampada', 6, 2, 0, null],
    ['divano', 0, 2, 1, E.divano], ['tavolino', 2, 3, 0, E.divano + 0.15], ['cucina', 4, 0, 0, E.cucina], ['camino', 1, 0, 0, E.camino], ['pianoforte', 4, 3, 0, E.piano],
  ]);
  montarChaves();
  TAGLI = [p(4), p(6), p(9), p(14), p(15)];
  IMP = [E.dieci, E.sempre];
  $('#spese').innerHTML = SPESE.map(() => '<i>−1.000 €</i>').join('');
  $('#coriandoli').innerHTML = CORI.map(m => `<i>${m.em}</i>`).join('');
  stampi = criaCarimbi([
    ['🔑 UNA VOLTA <span class="g">SOLA</span>', 1080, 108, E.volta - 0.05, p(6), -3],
    ['🔑 È TUA <span class="g">PER SEMPRE</span>', 330, 116, E.tua13 - 0.05, p(14), 3],
    ['👀 LA VEDE TUTTA<br><span class="g">L’ITALIA</span>', 300, 104, E.vede - 0.05, p(15), -3],
  ]);
  toques = [[E.cerca, () => centro($('#contatti .r em'))], [E.anni + 0.35, () => centro($$('#contatti .r em')[1])]];
  copertina(R, ['#stampi', '#fisso', '#tocco', '#contatti', '#aereo', '#coriandoli', '#cartello', '#spese', '#prezzo', '#mobili', '#deco', '#niente', '#tags']);
  console.log(`dati ${D.snap.dati_fino} · ${R.citta} · casa demo lote ${casa.lote} liv ${casa.livello}`);
  quadro(0);
  return { durata: R.durata, fps: 30 };
}

iniciar().catch(e => console.error('erro ao carregar', e));
