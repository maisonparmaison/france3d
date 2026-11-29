// Artes estáticas para o Instagram (carrossel 1080x1350 e stories 1080x1920) com o mapa 3D de verdade.
// window.arte(tipo, i) monta a cena e o texto; o script de captura (scratchpad social-cattura.mjs) tira a foto.
// tipos: 'sindaci' (i = 0 capa, 1..10 cartões, 11 chamada) · 'classifica' · 'natale' (abrir com ?natale=1) · 'negozio'
import { carregar } from '../js/dati.js';
import { Mappa } from '../js/mappa.js';
import { Citta, LOTE, posLote } from '../js/citta.js';
import { ALTURA_NIVEL } from '../js/modelli.js';
import { Decori } from '../js/decori.js';
import { $, ceu, esc, num } from './kit.js';
import { tipoDi } from '../js/commerci.js';

let D, mappa, citta, decori, SIND = [];
const ov = html => { $('#ov').innerHTML = html; };

async function iniciar() {
  D = await carregar('video');
  mappa = new Mappa($('#mappa'), D.geo, D.rilievo, D.imagem, { gravacao: true });
  citta = new Citta(mappa, D);
  decori = new Decori(D, mappa, citta, null);
  await Promise.all(['900 104px Nunito', '900 60px Nunito', '800 40px Nunito'].map(f => document.fonts.load(f)));
  const s = D.snap.cariche.sindaci ?? {};
  SIND = Object.entries(s).map(([istat, x]) => ({ istat, ...x, casa: D.porConta.get(x.conta) })).filter(x => x.casa).sort((a, b) => b.pts - a.pts).slice(0, 8);
  window.arte = arte; window.pronto = true;
}
function camera({ x, z, dist, az = 0, giu = 0 }) {
  mappa.redimensionar();
  mappa.az = az; mappa.dist = dist;
  mappa.alvo.x = x - Math.sin(az) * giu * dist; mappa.alvo.z = z - Math.cos(az) * giu * dist;
  mappa.atualizarCamera();
  citta.atualizar?.(true);
  mappa.atualizarCamera();
}
const paese = (d = 1, giu = 0.07) => { const b = D.geo.bbox; return { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 - (b.z1 - b.z0) * giu, dist: mappa.distPais() * d, az: 0 }; };
function suCasa(c, f = 1, az = null) {
  const pos = citta.posCasa(c), h = ALTURA_NIVEL[c.livello] * LOTE;
  decori.disegna(c, decori.unisci(c.conta, { squadra: null, extra: new Set() }));
  return { x: pos.x, z: pos.z, dist: (0.3 + h * 3.4) * f, az: az ?? (posLote(c.lote).rot === 0 ? 0.5 : Math.PI + 0.5), giu: 0.1 };
}
const render = () => { for (const a of decori.attive.values()) a.anima?.(1000); mappa.renderer.render(mappa.scene, mappa.camera); };

async function arte(tipo, i = 0) {
  ceu(mappa, citta, tipo === 'natale' ? 1 : 0);
  const cid = c => D.luoghi[c.luogo].nome;
  if (tipo === 'sindaci') {
    if (i === 0) {
      camera(paese(1.0));
      ov(`<div class="forte" style="position:absolute;left:30px;right:30px;top:90px;font-size:90px">LES 8 MAIRES<br><span class="g">LES PLUS FORTS</span><br>DE FRANCE 👑</div>
        <div style="position:absolute;left:0;right:0;bottom:70px;text-align:center"><span class="pill">📊 points de la semaine · fais défiler ➡️</span></div>`);
    } else if (i <= SIND.length) {
      const s = SIND[i - 1], c = s.casa;
      camera(suCasa(c, 1.05));
      ov(`<div class="rank">${i === 1 ? '1er' : `${i}e`}</div>
        <div class="forte" style="position:absolute;left:200px;right:30px;top:50px;font-size:62px;text-align:left">🏛️ MAIRE DE<br><span class="g">${esc(cid(c).toUpperCase())}</span></div>
        <div class="box" style="position:absolute;left:60px;right:60px;bottom:60px;padding:22px 30px;text-align:center">
          <div style="font-size:58px;font-weight:900;color:#152033">@${esc(c.conta)}</div>
          <div style="font-size:40px;font-weight:900;color:#5B6475;margin-top:6px">⭐ ${num(s.pts)} points cette semaine</div></div>`);
    } else {
      camera(paese(1.05));
      ov(`<div class="forte" style="position:absolute;left:30px;right:30px;top:200px;font-size:100px">TA<br>VILLE<br><span class="g">N'Y EST PAS ?</span></div>
        <div class="box" style="position:absolute;left:70px;right:70px;bottom:120px;padding:28px;text-align:center;font-size:50px;font-weight:900;color:#152033;line-height:1.2">💬 Commente ta ville<br>juste en dessous 👇<br><span style="color:#5B6475;font-size:38px">tu reçois ta maison 3D et dimanche<br>tu peux devenir maire</span></div>`);
    }
  } else if (tipo === 'classifica') {
    camera(paese(1.0, 0.02));
    const top = [...D.casas].sort((a, b) => b.sett - a.sett).slice(0, 5), med = ['🥇', '🥈', '🥉', '4e', '5e'];
    ov(`<div style="position:absolute;inset:0;background:rgba(21,32,51,.35)"></div>
      <div class="forte" style="position:absolute;left:30px;right:30px;top:170px;font-size:84px">QUI SERA<br><span class="g">PRÉSIDENT ?</span> 👑</div>
      <div class="box" style="position:absolute;left:60px;right:60px;top:520px;padding:22px 26px 30px">
        <div style="text-align:center;font-size:40px;font-weight:900;color:#fff;background:#D3252B;border-radius:22px;padding:10px">⏰ DIMANCHE 21 H · ON VOTE</div>
        ${top.map((c, k) => `<div class="rg"><b>${med[k]}</b><div class="n">@${esc(c.conta)}<small>📍 ${esc(cid(c))}</small></div><div class="v">${num(c.sett)}</div></div>`).join('')}</div>
      <div style="position:absolute;left:0;right:0;top:1500px;text-align:center"><span class="pill" style="font-size:46px">💬 Commente ta ville → tu entres dans la course</span></div>`);
  } else if (tipo === 'natale') {
    const L = D.luoghi.find(l => l.nome === 'Paris') ?? D.luoghi[0];
    camera({ x: L.x - LOTE, z: L.z, dist: 0.3, az: 0.9, giu: 0.04 });
    ov(`<div class="forte" style="position:absolute;left:30px;right:30px;top:170px;font-size:100px">🎄 NOËL<br>SUR LA CARTE</div>
      <div class="forte" style="position:absolute;left:30px;right:30px;top:440px;font-size:150px"><span class="g">DANS 2 JOURS</span></div>
      <div class="box" style="position:absolute;left:70px;right:70px;top:1370px;padding:26px;text-align:center;font-size:46px;font-weight:900;color:#152033;line-height:1.2">🏪 Tu as un commerce ?<br>Calendrier de l'Avent : <span style="color:#D3252B">24 places seulement</span><br><span style="font-size:38px;color:#5B6475">écris NOËL en message privé ✉️</span></div>`);
  } else if (tipo === 'negozio') {
    // commerce do dia: ?negozio=<id> na URL (padrão: o mais recente)
    const qid = new URLSearchParams(location.search).get('negozio');
    const cm = D.commerci.find(c => String(c.id) === qid) ?? D.commerci.at(-1);
    if (!cm) throw new Error('nenhum commerce no snapshot');
    const tp = tipoDi(cm.tipo);
    citta.posCommercio(cm);
    camera({ x: cm.x, z: cm.z, dist: 0.24, az: posLote(cm.lote).rot === 0 ? 0.4 : Math.PI + 0.4, giu: 0.03 });
    ov(`<div class="forte" style="position:absolute;left:30px;right:30px;top:170px;font-size:84px">🏪 COMMERCE<br><span class="g">DU JOUR</span></div>
      <div class="box" style="position:absolute;left:70px;right:70px;top:1260px;padding:26px;text-align:center">
        <div style="font-size:54px;font-weight:900;color:#152033;line-height:1.1">${esc(cm.nome)} ${tp[1]}</div>
        <div style="font-size:36px;font-weight:900;color:#5B6475;margin-top:6px">📍 ${esc(cm.luogo.nome)} · ${esc(tp[2].toLowerCase())}</div></div>
      <div style="position:absolute;left:0;right:0;top:1560px;text-align:center"><span class="pill" style="font-size:42px">➕ Ton commerce sur la carte · lien en bio</span></div>`);
  }
  await new Promise(r => setTimeout(r, 600));   // texturas (letreiros, logos)
  render();
  return { tipo, i, sindaci: SIND.length };
}

iniciar().catch(e => console.error('erro ao carregar', e));
