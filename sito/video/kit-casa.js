// Peças dos gravadores 67 "tour" e 68 "millecrediti": a casa v2 do site (js/interni.js) desenhada no renderer do mapa
// e a rua com boneco/veículos/baú. Tudo depende só de t (sem requestAnimationFrame).
import * as THREE from 'three';
import { Interni, STANZE } from '../js/interni.js';
import { LOTE } from '../js/citta.js';
import { costruisci, animaAcc } from '../js/personaggio.js';
import { costruisciVeicolo, SEDUTO } from '../js/veicoli.js';
import { forziere } from '../js/tesori.js';
import { clamp, suave } from './kit.js';

export const STANZA = Object.fromEntries(STANZE.map(s => [s.id, s]));
export const H = LOTE * 0.3;

// ---------- casa ----------
// arredi: { stanza: [tipos] } além dos presentes; muro: [[tipo, stanza]]
export async function creaCasa(mappa, D, arredi = {}, muro = []) {
  const cfg = await (await fetch('data/crediti.json')).json();
  const it = Object.create(Interni.prototype);
  Object.assign(it, { D, ui: { conto: { cfg } }, elenco: new Set(), W: 14, Dd: 10, edita: false, conta: 'demo', r: mappa.renderer, cam: new THREE.PerspectiveCamera(42, 1080 / 1920, 0.05, 200), ray: new THREE.Raycaster(), tasti: new Set(), vel: 0, sel: null, passo: null, vista: 'alto', pareti: 'auto' });
  it.dati = it.normalizza(null); it.des = null;
  it.montarCena();
  it.modificato = () => {};
  for (const [st, l] of Object.entries(arredi)) for (const t of l) { const q = it.postoLibero(t, st); if (q) it.ogg.push(it.nuovo(t, ...q)); }
  for (const [t, st] of muro) { const q = it.postoMuro(t, st); if (q) it.ogg.push(it.nuovo(t, ...q)); }
  mappa.renderer.setSize(1080, 1920, false);
  return it;
}
export const camStanza = (it, id, yaw, k = 1.05) => { const s = STANZA[id]; return { tx: s.x + s.w / 2 - 7, tz: s.z + s.d / 2 - 5, dist: it.distPer(Math.max(s.w, s.d)) * k, yaw, pitch: 1.0, fov: 42 }; };
export const camTutta = (it, yaw, k = 0.92) => ({ tx: 1.6, tz: 1.6, yaw, pitch: 1.0, dist: it.distPer(14) * k, fov: 42 });
// desenha a casa com a câmera dada ({tx,tz,yaw,pitch,dist,fov} ou {ex,ez,lyaw,lpitch,fov} + dentro:true)
export function disegnaCasa(it, cam) {
  it.vista = cam.dentro ? 'dentro' : 'alto';
  const { dentro, ...c } = cam; void dentro;
  Object.assign(it.des, c); it.cur = { ...it.des };
  it.aperto = true; it._t = performance.now(); it.loop(it._t); cancelAnimationFrame(it._raf); it.aperto = false;
}
const v3 = new THREE.Vector3();
export const proiettaCasa = (it, x, y, z) => { v3.set(x, y, z).project(it.cam); return { x: (v3.x + 1) / 2 * 1080, y: (1 - v3.y) / 2 * 1920, ok: v3.z < 1 && v3.z > -1 }; };
export const trova = (it, tipo) => it.ogg.find(o => o.t === tipo);

// ---------- rua ----------
export function creaRua(mappa, citta, L) {
  const pgs = {
    base: { c: 'uomo', pelle: 1, capelli: 'ciuffo', colCap: 1, maglia: 0, pant: 0, gonna: false, acc: [] },
    cane: { c: 'uomo', pelle: 1, capelli: 'ciuffo', colCap: 1, maglia: 0, pant: 0, gonna: false, acc: ['cane', 'occhiali', 'cappello'] },
    natale: { c: 'uomo', pelle: 1, capelli: 'ciuffo', colCap: 1, maglia: 0, pant: 0, gonna: false, acc: ['natale', 'aura'] },
  };
  const omini = Object.fromEntries(Object.entries(pgs).map(([k, pg]) => { const o = costruisci(pg, H); o.visible = false; mappa.scene.add(o); return [k, o]; }));
  const mezzi = Object.fromEntries(['bici', 'vespa', 'auto'].map(id => { const m = costruisciVeicolo(id, H); m.visible = false; mappa.scene.add(m); return [id, m]; }));
  const baule = forziere(); baule.rotation.y = -Math.PI / 2; baule.visible = false; mappa.scene.add(baule);
  let ultimo = null;
  const R = {
    omini, mezzi, baule, L,
    nascondi() { Object.values(omini).forEach(o => { o.visible = false; }); Object.values(mezzi).forEach(m => { m.visible = false; }); baule.visible = false; },
    reset() { ultimo = null; },
    // sc = { t0, t1, A, B, chi, mezzo, yaw, d, alt, giro, ferma, olha }
    camera(t, sc) {
      const kt = clamp((t - sc.t0) / (sc.t1 - sc.t0)), k = sc.ferma ? suave(clamp(kt / sc.ferma)) : kt;
      const x = sc.A.x + (sc.B.x - sc.A.x) * k, z = sc.A.z + (sc.B.z - sc.A.z) * k;
      if (!ultimo || Math.hypot(ultimo.x - x, ultimo.z - z) > 0.25) { ultimo = { x, z }; mappa.alvo.set(x, L.hc, z); mappa.dist = 0.45; citta.atualizar(true); }
      const c = mappa.camera;
      c.fov = 58; c.near = 0.0015; c.far = 9; mappa.mar.visible = false; mappa.scene.fog.near = 0.35; mappa.scene.fog.far = 2.6;
      const dir = Math.atan2(sc.B.x - sc.A.x, sc.B.z - sc.A.z), andou = Math.hypot(sc.B.x - sc.A.x, sc.B.z - sc.A.z) * k, fermo = sc.ferma && kt >= sc.ferma;
      const o = omini[sc.chi ?? 'base'], a = o.userData, mz = typeof sc.mezzo === 'function' ? sc.mezzo(t) : sc.mezzo, sed = SEDUTO[mz];
      o.visible = !mz || !!sed;
      if (mz) {
        const m = mezzi[mz]; m.visible = true; m.position.set(x, L.hc + 0.0009, z); m.rotation.y = dir;
        for (const r of m.userData.ruote) r.rotation.x = andou / m.userData.raggio;
        if (sed) {
          o.position.set(x + Math.sin(dir) * sed.z * H, L.hc + 0.0009 + sed.y * H, z + Math.cos(dir) * sed.z * H); o.rotation.y = dir;
          const ped = sed.gambe === 'pedala' ? Math.sin(andou / (H * 0.4) * Math.PI) * 0.5 : 0;
          a.pe.rotation.x = -1.25 + ped; a.pd.rotation.x = -1.25 - ped; a.be.rotation.x = -1.1; a.bd.rotation.x = -1.1;
          if (a.cane) a.cane.visible = false;
        }
      } else {
        const fa = fermo ? 0 : andou / (H * 0.55), sw = Math.sin(fa * Math.PI) * 0.7;
        o.position.set(x, L.hc + 0.0009 + (fermo ? 0 : Math.abs(Math.sin(fa * Math.PI)) * H * 0.04), z);
        o.rotation.y = sc.olha != null && fermo ? sc.olha : dir;
        a.pe.rotation.x = sw; a.pd.rotation.x = -sw; a.be.rotation.x = -sw * 0.8; a.bd.rotation.x = sw * 0.8;
        if (a.cane) a.cane.visible = true;
      }
      animaAcc(o, t * 1000);
      const yaw = sc.yaw + (t - sc.t0) * (sc.giro ?? 0), d = LOTE * (sc.d ?? 1.6), al = LOTE * (sc.alt ?? 1.1);
      c.position.set(x + Math.sin(yaw) * d, L.hc + al, z + Math.cos(yaw) * d);
      c.lookAt(x - Math.sin(yaw) * LOTE * 0.4, L.hc + H * 0.6, z - Math.cos(yaw) * LOTE * 0.4);
      c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    },
  };
  return R;
}
