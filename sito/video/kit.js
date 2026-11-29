// Peças comuns dos gravadores 64 "affitto" e 65 "cinqueeuro": animações de texto, legenda, céu dia/noite,
// casa decorada de verdade (decori.js), cômodo 3D (interni.js), boneco andando/na Vespa e capa.
import * as THREE from 'three';
import { COR_MAR } from '../js/mappa.js';
import { LOTE } from '../js/citta.js';
import { ALTURA_NIVEL } from '../js/modelli.js';
import { costruisci as costruisciDeco } from '../js/decori.js';
import { modello, PEG } from '../js/interni.js';

export const $ = s => document.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const suave = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
export const ressalto = s => { const c = 1.9; return s <= 0 ? 0 : s >= 1 ? 1 : 1 + (c + 1) * Math.pow(s - 1, 3) + c * Math.pow(s - 1, 2); };
export const fase = (t, ini, dur) => clamp((t - ini) / dur);
export const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const batida = (t, ti) => (t >= ti && t < ti + 0.35 ? 1 + 0.25 * Math.sin(Math.PI * (t - ti) / 0.35) : 1);
// milhar à francesa: espaço inseparável (1 234)
export const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export function legenda(R, t) {
  const f = R.frasi.find(x => t >= x.ini && t < x.fim);
  const html = f && !R.copertina ? f.linee.map(l => l.filter(w => t >= w[1] && w[0]).map(w => w[2] ? `<span class="g">${esc(w[0])}</span>` : esc(w[0])).join(' ')).filter(Boolean).join('<br>') : '';
  const el = $('#sott'); if (el.innerHTML !== html) el.innerHTML = html;
}
export function mostrar(el, t, ini, fim, sobe = 30) {
  const ent = ressalto(fase(t, ini, 0.32)), sai = fase(t, fim - 0.2, 0.2), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - sai) : '0';
  if (vis) el.style.transform = `translateY(${(1 - Math.min(1, ent)) * sobe - sai * 40}px) scale(${0.85 + 0.15 * ent})`;
  return vis;
}
export function pulo(el, t, ini, base = '') {
  const k = ressalto(fase(t, ini, 0.3));
  el.style.opacity = t >= ini ? '1' : '0';
  el.style.transform = `${base} translateY(${(1 - Math.min(1, k)) * 30}px) scale(${0.5 + 0.5 * k})`;
}
export function carimbo(el, t, ini, fim, rot = -4) {
  const k = ressalto(fase(t, ini, 0.3)), vis = t >= ini && t < fim;
  el.style.opacity = vis ? String(1 - fase(t, fim - 0.2, 0.2)) : '0';
  if (vis) el.style.transform = `scale(${t < ini + 0.1 ? 1.6 - 0.6 * k : 1 + 0.035 * Math.sin((t - ini) * 10)}) rotate(${rot}deg)`;
}
// carimbos de texto grande: [[html, top, size, ini, fim, rot]]
export function criaCarimbi(lista) {
  return lista.map(([html, top, size, ini, fim, rot]) => {
    const el = document.createElement('div'); el.className = 'stamp forte';
    el.style.cssText = `top:${top}px;font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.18)}px`; el.innerHTML = html;
    $('#stampi').appendChild(el); return [el, ini, fim, rot];
  });
}
// flash branco nos cortes e amarelo nos impactos
export function velo(t, tagli, impatti, copertina) {
  const fl = Math.max(0, ...tagli.map(tc => (t >= tc ? 0.7 * (1 - fase(t, tc, 0.22)) : 0)), ...impatti.map(ti => (t >= ti ? 0.45 * (1 - fase(t, ti, 0.28)) : 0)));
  $('#velo').style.opacity = copertina ? '0' : String(fl);
  $('#velo').style.background = impatti.some(ti => t >= ti && t < ti + 0.3) ? '#FFE08A' : '#FFFFFF';
}
export function toque(t, lista) {
  const tc = $('#tocco');
  for (const [ti, alvo] of lista) {
    const k = fase(t, ti, 0.45);
    if (k <= 0 || k >= 1) continue;
    const a = alvo(); if (!a) continue;
    tc.style.left = `${a.x}px`; tc.style.top = `${a.y}px`; tc.style.opacity = String(1 - k); tc.style.transform = `scale(${0.4 + k})`;
    return;
  }
  tc.style.opacity = '0';
}
export const centro = el => { const r = el?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };

// ---------- céu: 0 = dia, 1 = noite (igual ao reel dozzina) ----------
const GIORNO = { mar: new THREE.Color(COR_MAR), terra: new THREE.Color('#ffffff'), ceu: 2.3, sol: 2.4, ceuC: new THREE.Color('#ffffff'), solC: new THREE.Color('#fff1dc') };
const NOTTE = { mar: new THREE.Color('#1B2E55'), terra: new THREE.Color('#7381A8'), ceu: 1.1, sol: 0.7, ceuC: new THREE.Color('#B9C6FF'), solC: new THREE.Color('#A9BBFF') };
export function ceu(mappa, citta, k) {
  const c = GIORNO.mar.clone().lerp(NOTTE.mar, k);
  mappa.scene.background.copy(c); mappa.scene.fog.color.copy(c); mappa.mar.material.color.copy(c);
  mappa.matTerreno.color.copy(GIORNO.terra.clone().lerp(NOTTE.terra, k));
  mappa.ceu.intensity = GIORNO.ceu + (NOTTE.ceu - GIORNO.ceu) * k; mappa.ceu.color.copy(GIORNO.ceuC.clone().lerp(NOTTE.ceuC, k));
  mappa.sol.intensity = GIORNO.sol + (NOTTE.sol - GIORNO.sol) * k; mappa.sol.color.copy(GIORNO.solC.clone().lerp(NOTTE.solC, k));
  mappa.notte = k > 0.6;
  citta.grupoNotte.visible = k > 0.6;
}

// casa decorada de verdade (a mesma montagem do site): sai do InstancedMesh da cidade e entra a versão decorada
export function decorare(D, citta, mappa, casa, extra) {
  const l = D.luoghi[casa.luogo];
  citta.nascoste.add(casa.conta); citta.cache.delete(l.id); citta.ultimo = null;
  const o = costruisciDeco(D, citta, () => !!mappa.notte, casa, { squadra: null, extra: new Set(extra) });
  citta.grupo.add(o.g);
  return { casa, l, o, p: citta.posCasa(casa), topo: casa.y + (o.pilha + 0.3) * LOTE, h: ALTURA_NIVEL[casa.livello] };
}

// ---------- cômodo 3D: itens [tipo, x, z, rot, tEntra (null = já está)] ----------
export function criaInterno(itens, W = 7, DD = 6) {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#DCEBFF');
  s.add(new THREE.HemisphereLight(0xffffff, 0xb0a48c, 2.2));
  const sol = new THREE.DirectionalLight(0xfff1dc, 1.6); sol.position.set(4, 8, 5); s.add(sol);
  const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); s.add(m); return m; };
  const pav = box(W, 0.12, DD, '#C8955C', 0, -0.06, 0);
  const righe = []; for (let k = 1; k < DD * 2; k++) righe.push(box(W, 0.005, 0.015, '#B07F4E', 0, 0.002, -DD / 2 + k * 0.5));
  const piastr = []; for (let k = 1; k < W; k++) piastr.push(box(0.02, 0.005, DD, '#D6D2C8', -W / 2 + k, 0.003, 0)); for (let k = 1; k < DD; k++) piastr.push(box(W, 0.005, 0.02, '#D6D2C8', 0, 0.003, -DD / 2 + k));
  const muri = [box(W + 0.15, 2.7, 0.15, '#FFF6E6', -0.075, 1.35, -DD / 2 - 0.075), box(0.15, 2.7, DD, '#FFF6E6', -W / 2 - 0.075, 1.35, 0)];
  box(W, 0.12, 0.04, '#FFFFFF', 0, 0.06, -DD / 2 + 0.02); box(0.04, 0.12, DD, '#FFFFFF', -W / 2 + 0.02, 0.06, 0);
  box(1.4, 1.1, 0.04, '#FFFFFF', W / 2 - 1.2, 1.75, -DD / 2 + 0.01); box(1.24, 0.94, 0.05, '#9ED1F2', W / 2 - 1.2, 1.75, -DD / 2 + 0.012);
  box(0.04, 2.0, 0.95, '#7A4A2A', -W / 2 + 0.01, 1.0, DD / 2 - 1.0);
  const items = itens.map(([t, x, z, r, te]) => {
    const m = modello(t); s.add(m);
    const [w0, d0] = PEG[t], [w, d] = r % 2 ? [d0, w0] : [w0, d0];
    const pos = PEG[t][2] === 'muro' ? [x + 0.5 - W / 2, 0, -DD / 2 + 0.05] : [x + w / 2 - W / 2, 0.001, z + d / 2 - DD / 2];
    m.position.set(...pos); m.rotation.y = r * Math.PI / 2;
    return { t, m, pos, te };
  });
  const cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 100);
  // ini = início da cena (zoom de entrada); marmo/azzurro = a partir de quando o piso/parede mudam (null = nunca)
  const aggiorna = (t, { ini = 0, marmo = null, azzurro = null } = {}) => {
    items.forEach(it => { const k = it.te == null ? 1 : t < it.te ? 0 : ressalto(fase(t, it.te, 0.3)); it.m.visible = k > 0.001; it.m.scale.setScalar(Math.max(0.001, k)); });
    const mm = marmo != null && t >= marmo, az = azzurro != null && t >= azzurro;
    pav.material.color.set(mm ? '#F3F1EC' : '#C8955C'); righe.forEach(r => { r.visible = !mm; }); piastr.forEach(r => { r.visible = mm; });
    muri.forEach(m => m.material.color.set(az ? '#9ED1F2' : '#FFF6E6'));
    const yaw = 0.55 + Math.sin(t * 0.25) * 0.25, R = 7 * 2.35 * (1.22 - 0.22 * suave(fase(t, ini, 1.0))), alt = 0.8;
    cam.position.set(Math.sin(yaw) * R * Math.cos(alt), R * Math.sin(alt), Math.cos(yaw) * R * Math.cos(alt));
    cam.lookAt(0.4, 0.1, 1.1); cam.updateMatrixWorld(true);
  };
  return { s, cam, aggiorna };
}

// ---------- capa: textos grandes por cima, o resto escondido ----------
export function copertina(R, esconder) {
  const cp = R.copertina; if (!cp) return;
  for (const b of [cp.alto, cp.basso].filter(Boolean)) {
    const d = document.createElement('div');
    d.className = 'forte';
    d.style.cssText = `position:absolute;left:20px;right:20px;top:${b.top}px;text-align:center;line-height:1.05;z-index:9`;
    d.innerHTML = b.linee.map(([txt, cor, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${cor ? ` class="${cor === true ? 'g' : cor}"` : ''}>${esc(txt)}</div>`).join('');
    document.body.appendChild(d);
  }
  for (const x of esconder) $$(x).forEach(e => { e.style.display = 'none'; });
}
