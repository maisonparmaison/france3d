// Interface: busca, abas, painéis (casa, cidade, região, Palazzo, classifica, tabellone, senza padrone, come funziona).
import { REGOLE, NOMI_CARICHE, DESCR_CARICHE, FONTI, COME_GUADAGNARE, num, punti, dataBreve, dataLunga, ora, nataleAttivo } from './regole.js';
import { contaNegozio } from './statnegozi.js';
import { iconaLivello } from './icone.js';
import { Fotografo } from './foto.js';
import { immagineCasa, immagineFondazione, immagineCitta, PERFIL } from './storie.js';
import { tipoDi, linkWhatsapp } from './commerci.js';
import { raggiunti, prossimo, inaugurazioni, sogliaDi } from './traguardi.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9._ ']/g, '').trim();
const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem storage */ } };

export class UI {
  constructor(D, mappa, citta, etichette, festa = null, decori = null) {
    this.D = D; this.mappa = mappa; this.citta = citta; this.et = etichette; this.festa = festa; this.decori = decori;
    this.painel = $('#pannello');
    this.conteudo = $('#pannello-contenuto');
    this.minha = ler('minha_casa');
    if (this.minha && !D.porConta.has(this.minha)) this.minha = null;
    this.et.destaque = this.minha;
    this.mandatoFim = Date.parse(D.snap.mandato.fine);
    this.fot = new Fotografo(mappa, citta);

    this.ligarBusca();
    this.ligarAbas();
    this.ligarPainel();
    this.ligarChips();
    this.ligarControles();
    this.rodape();
    if (D.snap.demo) $('#avviso-demo').hidden = false;
    setInterval(() => { const c = $('#conto'); if (c) c.textContent = this.contagem(); }, 1000);
    this.rota(location.hash.slice(1));
    addEventListener('hashchange', () => this.rota(location.hash.slice(1)));
  }

  // voa deixando o ponto fora da área coberta pelo painel
  focar(x, z, dist, az) {
    const k = innerWidth >= 900 ? [-0.32, 0] : [0, 0.13];   // [lateral, para a câmera]
    const dx = Math.cos(az) * k[0] * dist + Math.sin(az) * k[1] * dist;
    const dz = -Math.sin(az) * k[0] * dist + Math.cos(az) * k[1] * dist;
    this.mappa.voar({ x: x + dx, z: z + dz, dist, az });
  }

  // ---------- painel ----------
  abrir(html, aba = null) {
    this.selez = null;          // outro painel: casa deixa de estar selecionada (casa() regrava depois)
    this.botaoCasa();
    this.conteudo.innerHTML = html;
    this.painel.hidden = false;
    this.painel.classList.remove('mini');
    this.painel.scrollTop = 0;
    this.conteudo.scrollTop = 0;
    const atual = this.conteudo.querySelector('.scala .attuale');
    if (atual) atual.parentElement.scrollLeft = atual.offsetLeft - atual.parentElement.clientWidth / 2 + atual.clientWidth / 2;
    document.querySelectorAll('#schede button').forEach(b => b.classList.toggle('attiva', b.dataset.aba === (aba ?? '')));
  }
  fechar() {
    this.decori?.chiudi();
    this.painel.hidden = true;
    this.citta.evidenzia(null);
    this.selez = null;
    this.botaoCasa();
    document.querySelectorAll('#schede button').forEach(b => b.classList.toggle('attiva', b.dataset.aba === 'mappa'));
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  ligarPainel() {
    this.painel.querySelector('.chiudi').onclick = () => this.fechar();
    this.painel.querySelector('.maniglia').onclick = () => this.painel.classList.toggle('mini');
    // ações dentro dos painéis (delegadas)
    this.painel.addEventListener('click', e => {
      const t = e.target.closest('button, [data-casa], [data-luogo], [data-regione], [data-comune], [data-commercio]');
      if (!t) return;
      const d = t.dataset;
      if (d.casa) this.casa(this.D.porConta.get(d.casa));
      else if (d.luogo) this.luogo(this.D.luoghi[+d.luogo]);
      else if (d.regione) this.regione(this.D.regPorCod.get(d.regione));
      else if (d.comune) this.comuneVuoto(this.D.comunePorIstat.get(d.comune));
      else if (d.commercio) { const cm = this.D.commerci.find(x => x.id === d.commercio); if (cm) { const p = this.citta.posCommercio?.(cm); if (p) this.focar(p.x, p.z, 0.4, 0.6); this.commercio(cm); } }
      else if ('minha' in d) this.definirMinha(d.minha);
      else if (d.storia) this.storiaCasa(this.D.porConta.get(d.storia));
      else if (d.atto) this.attoFondazione(this.D.luoghi[+d.atto]);
      else if ('condividi' in d) this.condividir(d.condividi);
      else if ('copia' in d) this.copiarConvite(t);
      else if (d.dp) this.decori?.azione(t);
      else if (d.ms) this.missioni?.azione(t);
      else if (d.ct) this.conto?.azione(t);
      else if (d.passeggia) this.passeggio?.avvia(d.passeggia);
      else if (d.interni) { const [a, conta] = [d.interni.slice(0, d.interni.indexOf(':')), d.interni.slice(d.interni.indexOf(':') + 1)]; if (a === 'compra') this.interni?.compraCasa(conta); else this.interni?.apri(conta); }
      else if (d.decora) this.decori?.apri(d.decora, d.modo);
      else if (d.ir) this.rota(d.ir);
    });
  }

  aviso(txt) {
    let t = $('#avviso');
    if (!t) { t = document.createElement('div'); t.id = 'avviso'; document.body.appendChild(t); }
    t.textContent = txt;
    t.classList.add('on');
    clearTimeout(this._av);
    this._av = setTimeout(() => t.classList.remove('on'), 2600);
  }

  rota(r) {
    const mapa = { palazzo: () => this.palazzo(), classifica: () => this.classifica(), tabellone: () => this.tabellone(), negozi: () => this.negozi(), senzapadrone: () => this.senzaPadrone(), fiamme: () => this.fiamme(), 'come-funziona': () => this.comeFunziona(), video: () => this.video(), decora: () => this.decori?.aperto && this.decori.home(), derby: () => this.derby(), meta: () => this.meta(), giochi: () => this.missioni?.home(), conto: () => this.conto?.apri() };
    if (mapa[r]) mapa[r]();
  }

  // ---------- abas, chips, controles ----------
  ligarAbas() {
    document.querySelectorAll('#schede button').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.aba;
      if (a === 'mappa') this.fechar();
      else this.rota(a);
    }));
    // no celular as abas rolam de lado: o degradê na direita some quando chega ao fim
    const sc = $('#schede'), fim = () => sc.classList.toggle('fine', sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 4);
    sc.addEventListener('scroll', fim, { passive: true }); addEventListener('resize', fim); fim();
    $('#aiuto').onclick = () => this.comeFunziona();
    $('#fai-video').onclick = () => this.video();
  }
  // chips sob a busca: um de cada vez, em rodízio
  ligarChips() {
    const D = this.D, agora = Date.now(), caixa = $('#chips'), lista = [];
    this.emFiamme = D.casas.filter(c => c.fiamme > agora / 1000).sort((a, b) => b.tot - a.tot);
    const add = (id, html, fn) => {
      let b = document.getElementById(id);
      if (!b) { b = document.createElement('button'); b.id = id; b.type = 'button'; b.className = 'chip'; caixa.appendChild(b); }
      b.innerHTML = html; b.onclick = fn; b.hidden = true;
      lista.push(b);
    };
    // festas do dia (padroeiro, eleição, Ferragosto...) vêm primeiro
    for (const [i, txt] of (this.festa?.avvisi ?? []).entries()) add(`chip-festa-${i}`, esc(txt), () => {
      const f = this.festa, pres = D.snap.cariche.presidente;
      if (txt.startsWith('🏛') && pres) return this.casa(D.porConta.get(pres.conta));
      if (f.patronoOggi && txt.includes(f.patronoOggi.nome)) return f.patronoOggi.luogo ? this.luogo(f.patronoOggi.luogo) : this.comuneVuoto(f.patronoOggi);
      this.mappa.verPais();
    });
    // patrocínios de Natal (data/natale.json): o dia do Avvento e o sponsor oficial
    const nat = D.natale ?? {}, oggiRoma = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
    const avv = D.commerci.find(cm => cm.id === nat.avvento?.[oggiRoma]);
    if (avv && nataleAttivo()) add('chip-avvento', `🎁 <b>Avent ${Number(oggiRoma.slice(8))}/${Number(oggiRoma.slice(5, 7))}</b> : aujourd’hui offert par <b>${esc(avv.nome)}</b> · ${esc(avv.luogo.nome)} · trésor ×${nat.bonus ?? 2}`, () => this.commercio(avv));
    const spo = D.commerci.find(cm => cm.id === nat.sponsor?.id);
    if (spo && nataleAttivo()) add('chip-sponsor', `🎄 Noël sur la carte est offert par <b>${esc(spo.nome)}</b>`, () => this.commercio(spo));
    this.doppio = (D.snap.doppi ?? []).find(d => agora >= Date.parse(d.da) && agora < Date.parse(d.a)) ?? null;
    if (this.doppio) add('chip-doppi', `⚡ <b>Points doublés</b> ${this.doppio.tipi.includes('storia') ? 'dans les stories ' : ''}jusqu’à ${ora(Date.parse(this.doppio.a))}`, () => this.comeFunziona());
    this.speciale = (D.snap.speciali ?? []).find(s => agora >= Date.parse(s.da) && agora < Date.parse(s.a)) ?? null;
    if (this.speciale && !this.speciale.recluta) add('chip-speciale', `🎃 <b>Aujourd’hui seulement</b> : chaque ami différent sans maison que tu identifies = <b>+${this.speciale.tag_nuovo}</b>`, () => this.comeFunziona());
    this.bannerEvento();
    if (this.emFiamme.length) add('chip-fiamme', `🔥 <b>${num(this.emFiamme.length)}</b> ${this.emFiamme.length === 1 ? 'maison en feu' : 'maisons en feu'} en ce moment`, () => this.fiamme());
    const dz = D.snap.derby;
    if (dz) add('chip-derby', `⚔️ ${esc(D.comunePorIstat.get(dz.a).nome)} <b>${num(dz.pts_a)}</b> – <b>${num(dz.pts_b)}</b> ${esc(D.comunePorIstat.get(dz.b).nome)}`, () => this.derby());
    // traguardi: inaugurações das últimas 24 h (as maiores primeiro) e a corrida pelo primeiro grande prédio da França
    const desde = Date.parse(D.snap.dati_fino) - 24 * 3600e3;
    inaugurazioni(D).lista.filter(f => f.ts >= desde).sort((a, b) => b.t.casas - a.t.casas).slice(0, 2)
      .forEach((f, k) => add(`chip-inaug-${k}`, `🎉 <b>${esc(f.l.nome)}</b> a inauguré ${esc(f.t.art)} !`, () => this.luogo(f.l)));
    const corsa = ['ospedale', 'stadio'].find(id => !D.luoghi.some(l => l.case >= sogliaDi(id)));
    if (corsa && D.luoghi.length >= 2) {   // mapa vazio (antes do 1º comentário): sem corrida
      const [a, b] = [...D.luoghi].sort((x, y) => y.case - x.case), s = sogliaDi(corsa), t = REGOLE.traguardi.find(x => x[0] === corsa);
      add('chip-corsa', `${t[2]} Premier ${esc(t[3].toLowerCase())} de France : <b>${esc(a.nome)}</b> ${num(a.case)} · <b>${esc(b.nome)}</b> ${num(b.case)} / ${num(s)}`, () => this.luogo(a));
    }
    if (REGOLE.missioni?.attive) add('chip-giochi', `🎮 <b>Nouveau jeu</b> : devine la commune du jour`, () => this.rota('giochi'));
    const meta = this.metaCase();
    add('chip-meta', `🎯 <b>${num(D.casas.length)}</b> / ${num(meta)} maisons`, () => this.meta());
    // celular: um chip por vez, em rodízio; tela larga: até 3 juntos (rodando os seguintes)
    let i = 0;
    const girar = () => {
      const juntos = innerWidth >= 900 ? Math.min(3, lista.length) : 1;
      lista.forEach((b, k) => { b.hidden = !Array.from({ length: juntos }, (_, j) => (i + j) % lista.length).includes(k); });
      i = (i + juntos) % lista.length;
    };
    girar();
    clearInterval(this._chips);
    if (lista.length > 1) this._chips = setInterval(girar, 4500);
  }
  metaCase() { const p = REGOLE.meta_passo; return Math.ceil((this.D.casas.length + 1) / p) * p; }
  ligarControles() {
    $('#zoom-piu').onclick = () => this.mappa.zoom(0.45);
    $('#zoom-meno').onclick = () => this.mappa.zoom(2.2);
    $('#vedi-paese').onclick = () => { this.mappa.verPais(); };
    // girar a câmera no PC (no celular: dois dedos): botões ⟲ ⟳, teclas Q/E; botão direito ou Shift + arrastar também gira
    const ruota = s => { const m = this.mappa; m.voar({ x: m.alvo.x, z: m.alvo.z, dist: m.dist, az: m.az + s * Math.PI / 6 }, 450); };
    $('#ruota-sx').onclick = () => ruota(-1);
    $('#ruota-dx').onclick = () => ruota(1);
    addEventListener('keydown', e => {
      if (this.mappa.passeggio || /input|textarea|select/i.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'q') ruota(-1);
      else if (k === 'e') ruota(1);
    });
    // 🏠: volta à casa selecionada (qualquer uma); sem seleção, à minha casa
    $('#vai-casa').onclick = () => {
      if (this.selez) { const p = this.citta.posCasa(this.selez); this.focar(p.x, p.z, 0.6, 0.62); }
      else if (this.minha) this.casa(this.D.porConta.get(this.minha));
    };
    this.botaoCasa();
  }
  botaoCasa() {
    const b = $('#vai-casa');
    if (!b) return;
    const alvo = this.selez?.conta ?? this.minha;
    b.hidden = !alvo;
    const txt = !alvo ? 'Aller à ma maison' : alvo === this.minha ? 'Retour à ma maison' : `Retour à la maison de @${alvo}`;
    b.title = txt;
    b.setAttribute('aria-label', txt);
  }
  rodape() {
    const s = this.D.snap, t = Date.parse(s.dati_fino);
    // curto para caber numa linha no celular (em duas, a de cima some atrás das abas); a versão fica no title
    const v = $('#versione');
    v.textContent = `Mis à jour à ${ora(t)} le ${dataBreve(t)}`;
    v.title = s.versao;
  }

  // ---------- busca ----------
  ligarBusca() {
    const D = this.D, q = $('#q'), res = $('#risultati');
    this.idxContas = D.casas.map(c => [c.conta.toLowerCase(), c]).sort((a, b) => b[1].tot - a[1].tot);
    this.idxComuni = D.comuni.map(c => [norm(c.nome), c]).sort((a, b) => (b[1].luogo?.case ?? -1) - (a[1].luogo?.case ?? -1) || b[1].pop - a[1].pop);
    this.idxReg = D.regioni.map(r => [norm(r.nome), r]);
    const mostrar = () => {
      const bruto = q.value.trim(), t = bruto.replace(/^@/, '');
      if (t.length < 2) { res.hidden = true; return; }
      res.innerHTML = this.sugestoes(t, bruto.startsWith('@')) || '<div class="vuoto">Aucun résultat. Tu as déjà commenté ta ville ?</div>';
      res.hidden = false;
    };
    q.addEventListener('input', mostrar);
    q.addEventListener('focus', mostrar);
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#cerca, #risultati')) res.hidden = true; });
    $('#cerca').addEventListener('submit', e => {
      e.preventDefault();
      const primeiro = res.querySelector('[data-r]');
      if (primeiro) primeiro.click(); else mostrar();
    });
    res.addEventListener('click', e => {
      const t = e.target.closest('[data-r]');
      if (!t) return;
      const [tipo, id] = t.dataset.r.split(':');
      res.hidden = true; q.blur();
      if (tipo === 'c') this.casa(D.porConta.get(id));
      else if (tipo === 'm') { const c = D.comunePorIstat.get(id); c.luogo ? this.luogo(c.luogo) : this.comuneVuoto(c); }
      else if (tipo === 'r') this.regione(D.regPorCod.get(id));
    });
  }
  sugestoes(t, contaPrimeiro) {
    const lc = t.toLowerCase(), n = norm(t), out = [];
    for (const [k, c] of this.idxContas) { if (k.startsWith(lc)) out.push(c); if (out.length >= 5) break; }
    const com = [];
    for (const [k, c] of this.idxComuni) { if (k.startsWith(n)) com.push(c); if (com.length >= 5) break; }
    const reg = this.idxReg.filter(([k]) => k.startsWith(n)).map(([, r]) => r).slice(0, 2);
    const D = this.D;
    const contas = out.map(c => `<button data-r="c:${esc(c.conta)}"><b>@${esc(c.conta)}</b><small>${esc(D.luoghi[c.luogo].nome)} · ${punti(c.tot)}</small></button>`);
    const lugares = [
      ...reg.map(r => `<button data-r="r:${r.cod}"><b>🗺 ${esc(r.nome)}</b><small>${num(r.case)} maisons</small></button>`),
      ...com.map(c => `<button data-r="m:${c.istat}"><b>📍 ${esc(c.nome)} <small>(${esc(c.sigla)})</small></b><small>${esc(D.regPorCod.get(c.reg).nome)} · ${c.luogo ? `${num(c.luogo.case)} ${c.luogo.case === 1 ? 'maison' : 'maisons'}` : 'encore aucune maison'}</small></button>`),
    ];
    return (contaPrimeiro ? [...contas, ...lugares] : [...lugares, ...contas]).join('');
  }

  // ---------- helpers de conteúdo ----------
  cargoTexto(c) {
    if (!c?.carica) return '';
    const k = c.carica;
    if (k.tipo === 'presidente') return NOMI_CARICHE.presidente;
    if (k.regione) return `${NOMI_CARICHE[k.tipo]} · ${this.D.regPorCod.get(k.regione).nome}`;
    return `${NOMI_CARICHE[k.tipo]} de ${this.D.comunePorIstat.get(k.comune).nome}`;
  }
  linhaRank(c, i, extra = '') {
    const l = this.D.luoghi[c.luogo], fogo = c.fiamme > Date.now() / 1000;
    const TAG = { presidente: 'PRÉSIDENT(E)', senatore: 'SÉNATEUR', presidente_regione: 'PRÉS. RÉGION', deputato: 'DÉPUTÉ(E)', sindaco: 'MAIRE', consigliere: 'CONSEILLER' };
    const tag = c.carica ? `<span class="tag-carica c-${c.carica.tipo}">${TAG[c.carica.tipo] ?? ''}</span> · ` : '';
    return `<li data-casa="${esc(c.conta)}"${c.conta === this.minha ? ' class="mia"' : ''}><span class="pos">${i + 1}</span><span class="ico-liv">${iconaLivello(c.livello)}</span><span class="quem"><b>${fogo ? '🔥 ' : ''}@${esc(c.conta)}</b><small>${tag}${esc(l.nome)}${extra}</small></span><span class="pts">${num(c.sett)}</span></li>`;
  }
  contagem() {
    let s = Math.max(0, Math.floor((this.mandatoFim - Date.now()) / 1000));
    const g = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600); s %= 3600;
    const m = Math.floor(s / 60); s %= 60;
    return `${g} j ${h} h ${String(m).padStart(2, '0')} min ${String(s).padStart(2, '0')} s`;
  }
  fimMandato() { return `${dataLunga(this.mandatoFim)}, ${ora(this.mandatoFim)}`; }

  // ---------- casa ----------
  casa(c, voar = true) {
    if (!c) return;
    if (this.decori?.ed) this.decori.chiudi();   // tocou outra casa no meio da prévia: desfaz
    const D = this.D, l = D.luoghi[c.luogo], r = l.regione, niv = REGOLE.livelli;
    if (voar) { const p = this.citta.posCasa(c); this.focar(p.x, p.z, 0.6, 0.62); }
    this.et.destaque = c.conta;
    this.citta.evidenzia(c);
    const agora = Date.now() / 1000, fogo = c.fiamme > agora;
    const prox = niv[c.livello + 1];
    const pct = prox ? Math.round(100 * (c.tot - niv[c.livello].min) / (prox.min - niv[c.livello].min)) : 100;
    const fondatore = l.fondatore === c.conta;
    const tot = c.fonti.reduce((a, b) => a + b, 0);
    const barra = FONTI.map(([k, , cor], i) => c.fonti[i] ? `<i style="width:${(100 * c.fonti[i] / tot).toFixed(2)}%;background:${cor}" title="${k}"></i>` : '').join('');
    const legenda = FONTI.map(([, nome, cor], i) => c.fonti[i] ? `<div class="leg"><i style="background:${cor}"></i><span>${nome}</span><b>+${num(c.fonti[i])}</b></div>` : '').join('');
    const eMinha = this.minha === c.conta;
    this.abrir(`
      <div class="tag-luogo" data-luogo="${l.id}">📍 ${esc(l.nome)} · ${esc(r.nome)}</div>
      <h2 class="conta">@${esc(c.conta)}</h2>
      <div class="sub">maison n° ${num(c.lote + 1)} de ${esc(l.nome)} · depuis le ${dataBreve(c.ts)}</div>
      <div class="badges">
        ${fondatore ? `<span class="badge fond">★ Fondateur/Fondatrice de ${esc(l.nome)}</span>` : ''}
        ${c.fonti[8] > 0 ? '<span class="badge mec">🏅 Mécène · a un commerce sur la carte</span>' : ''}
        ${(inaugurazioni(this.D).porEroe.get(c.conta) ?? []).map(f => `<span class="badge eroe">🏗️ A construit ${esc(f.t.art)} de ${esc(f.l.nome)}</span>`).join('')}
        ${c.carica ? `<span class="badge car c-${c.carica.tipo}">🏛 ${esc(this.cargoTexto(c))}</span>` : ''}
        ${fogo ? `<span class="badge fuoco">🔥 en feu jusqu’à ${ora(c.fiamme * 1000)}</span>` : ''}
        ${this.decori?.badge(c) ?? ''}${this.missioni?.badge(c) ?? ''}
      </div>
      ${this.cartaCasa(c)}
      ${this.cartaPasseggia(`casa:${c.conta}`, `Promène-toi dans ${l.nome} en partant de cette maison`)}
      <div class="cresce">
        <div class="cresce-topo"><b>Ta maison · niveau ${c.livello + 1} sur ${niv.length}</b><span>${esc(niv[c.livello].nome)}</span></div>
        <div class="scala">${niv.map((n, i) => `<div class="gradino ${i < c.livello ? 'passato' : i === c.livello ? 'attuale' : 'futuro'}">${iconaLivello(i)}<small>${esc(n.nome)}</small></div>`).join('')}</div>
        <div class="progresso"><i style="width:${pct}%"></i></div>
        <div class="prossimo">${prox ? `Encore <b>${punti(prox.min - c.tot)}</b> pour : ${esc(prox.nome)}` : 'Tu es au sommet de la carte ! 👑'}</div>
      </div>
      <h3>D’où viennent tes points <small>(${num(tot)} au total)</small></h3>
      <div class="pila">${barra}</div>
      <div class="legenda">${legenda}</div>
      <div class="linha"><span>Points du mandat ${D.snap.mandato.n}</span><span><b>${num(c.sett)}</b> · n° ${num(c.pos)} en France</span></div>
      <div class="linha"><span>Mandat</span><span>${c.carica ? esc(this.cargoTexto(c)) : '—'}</span></div>
      <div class="linha"><span>Série</span><span>${c.serie ? `🔥 <b>${num(c.serie)}</b> ${c.serie === 1 ? 'jour' : 'jours d’affilée'}` : 'commente aujourd’hui pour commencer'}</span></div>
      <button class="storia" data-storia="${esc(c.conta)}">📸 Mets ta maison en story<small>identifie @${PERFIL} : +${REGOLE.punti.storia * (this.doppio?.tipi.includes('storia') ? 2 : 1)} points${this.doppio ? ' (doublés aujourd’hui !)' : ''} (1 fois par jour) et ta maison en feu 24 h</small></button>
      <h3>Comment gagner plus de points</h3>
      <div class="azioni">${COME_GUADAGNARE(REGOLE.punti).filter(([k]) => k !== 'casa').map(([k, nome, txt]) => `<div class="azione"><i style="background:${FONTI.find(f => f[0] === k)[2]}"></i><div><b>${nome}</b><small>${txt}</small></div></div>`).join('')}</div>
      <div class="bottoni">
        <button class="sec" data-luogo="${l.id}">voir ${esc(l.nome)}</button>
        ${eMinha ? '<button class="sec" data-minha="">ce n’est pas ma maison</button>' : `<button data-minha="${esc(c.conta)}">c’est ma maison 🏠</button>`}
      </div>
      ${this.decori?.bottone(c, eMinha) ?? ''}`);
    this.selez = c;
    this.botaoCasa();
  }
  // cartão da casa con interni (interni.js): o dono entra/compra, os outros visitam se já estiver arredata
  // cartão "La tua casa" (um só, limpo): a própria casa = 🎨 Fuori + 🛋️ Dentro (990 💰 uma vez, para sempre) e, discreto,
  // villa/castelo; casa de outra pessoa = 👀 Guarda dentro (se arredata) + 🎁 Regala una decorazione (490/990 💰)
  cartaCasa(c) {
    const it = this.interni, ct = this.conto, dec = this.decori; if (!it) return '';
    const p = ct?.p, cfg = ct?.cfg, mio = p?.conta === c.conta, haCasa = (p?.oggetti ?? []).includes('interni');
    const k = esc(c.conta);
    if (p?.proprietario && !mio) return `<div class="ms-card in-card nuova"><span class="ms-ic">🛠️</span><div class="ms-tx"><b>Essaie cette maison</b><small>Réservé au propriétaire : intérieur, extérieur, villa et château d’essai. La maison de @${k} ne change pas.</small></div><button data-ct="prova" data-v="${k}">Essayer</button></div>`;
    if (mio || (!p && this.minha === c.conta)) {
      const prezzo = num(cfg?.interni?.prezzo ?? 990);
      const corpo = !p ? `<small>Décore-la dedans et dehors · ${prezzo} 💰 · pour toujours</small><div class="casa-duo"><button data-ct="accedi">👤 Connexion</button></div>`
        : haCasa ? `<small>Elle est à toi pour toujours : change-la quand tu veux.</small><div class="casa-duo"><button data-dp="fuori" data-v="${k}">🎨 Dehors</button><button data-interni="entra:${k}">🛋️ Dedans</button></div>`
        : `<small>5 pièces à meubler + la façade, pour toujours · 10 meubles offerts</small><div class="casa-duo"><button data-dp="fuori" data-v="${k}">🎨 Essayer dehors</button><button data-interni="compra:${k}">🔑 ${prezzo} 💰</button></div>`;
      let extra = '';
      if (p && cfg) {
        const own = new Set(p.oggetti ?? []), cat = id => cfg.catalogo?.find(x => x.id === id && x.vendita), cm = ct.castelloMio(), chip = [];
        if (cat('villa') && !own.has('villa') && !own.has('castello')) chip.push(`<button class="sec" data-ct="compra" data-item="villa">🏡 Villa · ${num(cat('villa').prezzo)}</button>`);
        if (cat('castello') && !own.has('castello') && cm && !cm.chi) chip.push(`<button class="sec" data-ct="compra" data-item="castello">🏰 Château · libre !</button>`);
        if (chip.length) extra = `<div class="casa-duo piu">${chip.join('')}</div>`;
      }
      return `<div class="ms-card in-card casa-card"><span class="ms-ic">🏠</span><div class="ms-tx"><b>Ta maison</b>${corpo}${extra}</div></div>`;
    }
    let out = '';
    if (it.ha(c.conta)) out += `<div class="ms-card in-card"><span class="ms-ic">👀</span><div class="ms-tx"><b>Regarde dedans</b><small>La maison de @${k} est meublée</small></div><button data-interni="vedi:${k}">Entrer</button></div>`;
    if (dec && !dec.prop.case.has(c.conta)) out += `<button class="regalo-btn" data-decora="${k}">🎁 Offre une décoration · ${num(dec.prezzoRegalo())} 💰</button>`;
    return out;
  }
  // cartão "🚶 Passeggia" (passeggio.js); grátis com conta
  cartaPasseggia(alvo, txt) {
    if (!this.passeggio) return '';
    const dentro = !!this.conto?.p;
    return `<div class="ms-card ps-card"><span class="ms-ic">🚶</span><div class="ms-tx"><b>Balade <span class="ps-new">NOUVEAU</span></b><small>${esc(txt)}${dentro ? '' : ' · il faut un compte (gratuit)'}</small></div><button data-passeggia="${esc(alvo)}">${this.passeggio.ativo ? 'Aller ici' : 'Commencer'}</button></div>`;
  }
  definirMinha(conta) {
    this.minha = conta || null;
    gravar('minha_casa', conta || '');
    this.et.destaque = this.minha;
    this.botaoCasa();
    if (conta) { this.aviso('C’est fait ! Le bouton 🏠 te ramène ici.'); this.casa(this.D.porConta.get(conta), false); }
    else this.fechar();
  }

  // ---------- cidade ----------
  // traguardi: próxima meta (barra) + prédios já inaugurados, com quem trouxe a casa que completou cada um
  traguardiCitta(l) {
    const p = prossimo(l), fatti = raggiunti(this.D, l);
    const pct = p ? Math.min(100, Math.round(100 * l.case / p.casas)) : 100;
    return `
      <h3>🏗️ Chantiers de ${esc(l.nome)}</h3>
      ${p ? `<div class="carta traguardo"><b>${p.emoji} ${esc(p.nome)}</b> à ${num(p.casas)} maisons · encore <b>${num(p.casas - l.case)}</b><div class="progresso"><i style="width:${pct}%"></i></div><small>Celui ou celle qui apporte la ${num(p.casas)}ᵉ maison construit ${esc(p.art)} de ${esc(l.nome)} : son nom reste pour toujours.</small></div>` : ''}
      ${fatti.length ? `<ol class="ranking traguardi">${[...fatti].reverse().map(f => `<li${f.eroe ? ` data-casa="${esc(f.eroe)}"` : ''}><span class="em">${f.t.emoji}</span><span class="quem"><b>${esc(f.t.nome)}</b><small>inauguré le ${dataBreve(f.ts)}${f.eroe ? ` · 🏗️ @${esc(f.eroe)}, la ${num(f.t.casas)}ᵉ maison` : ''}</small></span></li>`).join('')}</ol>` : ''}`;
  }
  luogo(l, voar = true) {
    if (!l) return;
    const D = this.D, k = D.snap.cariche;
    if (voar) this.focar(l.x, l.z, Math.min(5, 0.9 + Math.sqrt(l.case) * 0.075), 0.55);
    const sindaco = k.sindaci[l.comune.istat], cons = k.consiglieri[l.comune.istat] ?? [];
    const casas = l.casas.map(i => D.casas[i]).sort((a, b) => b.sett - a.sett || a.ts - b.ts);
    this.abrir(`
      <h2>⚑ ${esc(l.nome)}</h2>
      <div class="sub"><span data-regione="${l.regione.cod}" class="link">${esc(l.regione.nome)}</span> · ${num(l.case)} ${l.case === 1 ? 'maison' : 'maisons'} · ${num(l.comune.pop)} habitants</div>
      ${this.cartaPasseggia(`luogo:${l.id}`, `Promène-toi dans les rues de ${l.nome}, entre maisons et commerces`)}
      <div class="carta fond" data-casa="${esc(l.fondatore)}">★ <b>Fondateur/Fondatrice : @${esc(l.fondatore)}</b><small>la première maison de ${esc(l.nome)}, le ${dataBreve(l.fondatore_ts)} · pour toujours</small></div>
      <h3>Mairie de ${esc(l.nome)}</h3>
      <div class="linha"><span>Maire</span><span>${sindaco ? `<a data-casa="${esc(sindaco.conta)}">@${esc(sindaco.conta)}</a> · élu(e) dimanche · ${num(sindaco.pts)} pts` : 'élu(e) dimanche à 21 h'}</span></div>
      <div class="linha"><span>🏁 Prochaine élection</span><span>${casas[0]?.sett ? `en tête <a data-casa="${esc(casas[0].conta)}">@${esc(casas[0].conta)}</a> · ${punti(casas[0].sett)}` : 'personne n’a encore de points cette semaine'}</span></div>
      <div class="linha col"><span>Conseillers municipaux (${cons.length}/${REGOLE.posti.consiglieri})</span><span class="chips-mini">${cons.map(x => `<a data-casa="${esc(x.conta)}">@${esc(x.conta)}</a>`).join('') || '—'}</span></div>
      ${this.traguardiCitta(l)}
      <h3>Classement de ${esc(l.nome)} <small>(points du mandat)</small></h3>
      <ol class="ranking">${casas.slice(0, 10).map((c, i) => this.linhaRank(c, i)).join('')}</ol>
      <div class="bottoni"><button data-condividi="luogo:${l.id}">📸 Partage ${esc(l.nome)}</button><button class="sec" data-atto="${l.id}">📜 Acte de fondation</button></div>
      ${this.attivitaCitta(l)}`);
  }
  // comércios da cidade + convite para anunciar
  attivitaCitta(l) {
    const lista = l.commerci ?? [];
    return `
      <h3>🏪 Commerces à ${esc(l.nome)}</h3>
      ${lista.length ? `<ol class="ranking citta">${lista.map(cm => { const [, e, t] = tipoDi(cm.tipo); return `<li data-commercio="${esc(cm.id)}"><span class="pos">${e}</span><span class="quem"><b>${esc(cm.nome)}</b><small>${esc(t)}${cm.prodotto === 'cartellone' ? ' · panneau' : ''}</small></span></li>`; }).join('')}</ol>` : ''}
      <div class="carta meta"><b>${lista.length ? 'Toi aussi, tu veux y être ?' : `Encore aucun commerce à ${esc(l.nome)} : le premier se voit plus !`}</b><small>Une boutique en 3D avec ton nom, ton logo et ton WhatsApp, ici en ville. Elle est vue par tous ceux qui cherchent leur maison à ${esc(l.nome)}.</small>
      <div class="bottoni"><a class="botao" href="negozio.html?citta=${l.comune.istat}">🏪 Ta boutique à ${esc(l.nome)}</a><a class="botao sec" href="negozio.html?prodotto=cartellone&citta=${l.comune.istat}">📣 Panneau</a></div></div>`;
  }
  comuneVuoto(c) {
    if (!c) return;
    if (c.luogo) return this.luogo(c.luogo);
    this.mappa.voar({ x: c.x, z: c.z, dist: 14, az: 0.3 });
    const r = this.D.regPorCod.get(c.reg);
    this.abrir(`
      <h2>🪧 Terrain libre à ${esc(c.nome)}</h2>
      <div class="sub">${esc(r.nome)} · ${num(c.pop)} habitants · encore aucune maison</div>
      <div class="carta meta"><b>Deviens le fondateur ou la fondatrice de ${esc(c.nome)} !</b><small>Commente <b>${esc(c.nome)} ${esc(c.sigla)}</b> sous le dernier post de @${PERFIL} : la première maison de la ville sera à toi, pour toujours.</small></div>
      <p class="nota">Tu connais quelqu’un de ${esc(c.nome)} ? Identifie-le dans les commentaires : s’il arrive, tu gagnes +${REGOLE.punti.recluta} points.</p>`);
  }

  // ---------- lote livre, outdoor e comércios ----------
  convite(l) {
    const url = `${location.origin}${location.pathname}?luogo=${encodeURIComponent(l.nome)}&da=invito`;
    return `Viens habiter à ${l.nome} ! 🏠 Commente « ${l.nome} ${l.comune.sigla} » sous le dernier post de @${PERFIL} et reçois ta maison avec ton @ sur la carte 3D de la France : ${url}`;
  }
  lotto(a) {
    const l = a.luogo;
    this.abrir(`
      <h2>🏡 Terrain libre à ${esc(l.nome)}</h2>
      <div class="sub">${esc(l.regione.nome)} · ${num(l.case)} ${l.case === 1 ? 'maison' : 'maisons'} · ${a.stato === 'lavori' ? 'travaux en cours' : 'à vendre'}</div>
      <div class="carta meta"><b>${a.ordem === 0 ? `Ici habitera le prochain voisin de ${esc(l.nome)}.` : 'Ce terrain attend ton ami.'}</b><small>Identifie un ami dans les commentaires du dernier post de @${PERFIL}. S’il commente « ${esc(l.nome)} ${esc(l.comune.sigla)} », sa maison naît ici et tu gagnes <b>+${REGOLE.punti.recluta} points</b>.</small></div>
      <h3>Invitation prête à envoyer</h3>
      <textarea class="convite" readonly rows="4">${esc(this.convite(l))}</textarea>
      <div class="bottoni"><button data-copia>📋 Copier l’invitation</button><button class="sec" data-luogo="${l.id}">voir ${esc(l.nome)}</button></div>
      <p class="nota">Les terrains libres ne sont qu’un dessin : ils ne comptent pas comme maisons et n’ont pas de propriétaire tant que personne ne commente.</p>`);
  }
  copiarConvite(botao) {
    const ta = this.conteudo.querySelector('textarea.convite');
    if (!ta) return;
    const ok = () => { botao.textContent = '✅ Copié ! Colle-le dans un commentaire ou sur WhatsApp'; };
    if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(ok, () => { ta.select(); });
    else { ta.select(); try { document.execCommand('copy'); ok(); } catch { /* seleção manual */ } }
  }
  pubblicita(l) {
    this.abrir(`
      <h2>📣 Espace publicitaire à ${esc(l.nome)}</h2>
      <div class="sub">${esc(l.regione.nome)} · ${num(l.case)} maisons · panneau libre</div>
      <div class="carta meta"><b>Ta marque ici, en 3D.</b><small>Ce panneau est vu par tous ceux qui cherchent leur maison à ${esc(l.nome)} et aux alentours. Mets ton nom, un message et ton logo : en un clic, tes clients t’écrivent sur WhatsApp.</small></div>
      <div class="bottoni"><a class="botao" href="negozio.html?prodotto=cartellone&citta=${l.comune.istat}">Réserver le panneau</a><a class="botao sec" href="negozio.html?citta=${l.comune.istat}">🏪 Une boutique en ville</a></div>
      <p class="nota">Chaque commerce est vérifié avant d’apparaître sur la carte.</p>`);
  }
  commercio(cm) {
    if (!cm) return;
    const l = cm.luogo, [, emoji, tipo] = tipoDi(cm.tipo);
    const wa = linkWhatsapp(cm.whatsapp, `Bonjour ! Je vous ai trouvés sur France Maison par Maison 🏠`);
    const ig = cm.instagram ? `https://instagram.com/${encodeURIComponent(cm.instagram)}` : null;
    this.abrir(`
      <div class="tag-luogo" data-luogo="${l.id}">📍 ${esc(l.nome)} · ${esc(l.regione.nome)}</div>
      <h2>${emoji} ${esc(cm.nome)}</h2>
      <div class="sub">${esc(tipo)}${cm.prodotto === 'cartellone' ? ' · panneau' : ''}</div>
      ${cm.logo ? `<img class="logo-commercio" src="${esc(cm.logo)}" alt="">` : ''}
      ${cm.descrizione ? `<p class="intro">${esc(cm.descrizione)}</p>` : ''}
      <div class="bottoni">
        ${wa ? `<a class="botao" data-traccia="wa" href="${esc(wa)}" target="_blank" rel="noopener">💬 Écrire sur WhatsApp</a>` : ''}
        ${ig ? `<a class="botao sec" data-traccia="ig" href="${esc(ig)}" target="_blank" rel="noopener">📸 @${esc(cm.instagram)}</a>` : ''}
      </div>
      ${cm.giocatore && this.D.porConta.get(cm.giocatore) ? `<div class="carta fond" data-casa="${esc(cm.giocatore)}">🏅 <b>Mécène : @${esc(cm.giocatore)}</b><small>la maison de celui ou celle qui a mis ce commerce sur la carte</small></div>` : ''}
      <p class="nota">Commerce sur la carte de ${esc(l.nome)}. <a href="negozio.html?citta=${l.comune.istat}">Toi aussi, tu veux le tien ?</a></p>`);
    contaNegozio(cm.id, 'apri');
    document.querySelectorAll('[data-traccia]').forEach(a => a.addEventListener('click', () => contaNegozio(cm.id, a.dataset.traccia), { once: true }));
  }

  // aba Vetrina: cartelloni em destaque no topo + todos os comércios, com filtros, busca e "vicino a me" (pela casa marcada como minha)
  negozi(filtro = 'tutti', busca = '') {
    const D = this.D, minha = this.minha && D.porConta.get(this.minha), base = minha && D.luoghi[minha.luogo];
    const cartellone = cm => cm.prodotto === 'cartellone';
    // o plano acompanha o tamanho da cidade: metropoli antes de città antes de borgo
    let lista = [...D.commerci].sort((a, b) => b.luogo.comune.pop - a.luogo.comune.pop);
    if (filtro === 'cartelloni') lista = lista.filter(cartellone);
    if (filtro === 'negozi') lista = lista.filter(cm => !cartellone(cm));
    if (filtro === 'vicino' && base) lista.sort((a, b) => Math.hypot(a.luogo.x - base.x, a.luogo.z - base.z) - Math.hypot(b.luogo.x - base.x, b.luogo.z - base.z));
    const n = norm(busca);
    if (n) lista = lista.filter(cm => norm(`${cm.nome} ${cm.luogo.nome} ${tipoDi(cm.tipo)[2]}`).includes(n));
    const evidenza = filtro === 'tutti' && !n ? lista.filter(cartellone) : [];
    // Natale: "Mercatino di Natale" no topo (lojas com patrocínio de Natal; a do Avvento de hoje primeiro)
    const oggiRoma = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), avvId = D.natale?.avvento?.[oggiRoma];
    const mercatino = filtro === 'tutti' && !n && nataleAttivo() ? lista.filter(cm => cm.natale && !cartellone(cm)).sort((a, b) => (b.id === avvId) - (a.id === avvId)) : [];
    const resto = lista.filter(cm => !evidenza.includes(cm) && !mercatino.includes(cm));
    const mini = (cm, e) => `<span class="mini">${cm.logo ? `<img src="${esc(cm.logo)}" alt="" loading="lazy">` : e}</span>`;
    const carta = cm => {
      const [, e, t] = tipoDi(cm.tipo);
      return `<div class="ev" data-commercio="${esc(cm.id)}">${mini(cm, e)}<span class="quem"><b>${esc(cm.nome)}</b>${cm.testo ? `<i>${esc(cm.testo)}</i>` : ''}<small>${esc(t)} · 📍 ${esc(cm.luogo.nome)}</small></span><span class="visita">voir</span></div>`;
    };
    const riga = cm => {
      const [, e, t] = tipoDi(cm.tipo);
      const km = filtro === 'vicino' && base ? ` · ${num(Math.round(Math.hypot(cm.luogo.x - base.x, cm.luogo.z - base.z)))} km` : '';
      return `<li data-commercio="${esc(cm.id)}">${mini(cm, e)}<span class="quem"><b>${esc(cm.nome)}</b><small>${cartellone(cm) ? '📣 panneau · ' : ''}${esc(t)} · ${esc(cm.luogo.nome)}${km}</small></span><span class="visita">visiter</span></li>`;
    };
    const filtri = [['tutti', 'tous'], ['cartelloni', '📣 panneaux'], ['negozi', '🏪 boutiques'], ['vicino', 'près de chez moi']];
    this.abrir(`
      <h2>🛍️ La vitrine de la carte</h2>
      <div class="sub">${num(D.commerci.length)} ${D.commerci.length === 1 ? 'vrai commerce' : 'vrais commerces'} sur la carte</div>
      <div class="filtri">${filtri.map(([k, r]) => `<button data-filtro="${k}" class="${filtro === k ? 'on' : ''}">${r}</button>`).join('')}</div>
      ${filtro === 'vicino' && !base ? '<p class="nota">Pour voir les boutiques proches, cherche ta maison et touche « c’est ma maison ».</p>' : ''}
      <input class="cerca-negozi" type="search" placeholder="cherche une boutique, une ville ou un type" value="${esc(busca)}">
      ${mercatino.length ? `<h3 class="tit-evidenza">🎄 Marché de Noël</h3><ol class="ranking negozi natale">${mercatino.map(cm => riga(cm).replace('<span class="visita">', cm.id === avvId ? '<span class="avv">🎁 aujourd’hui</span><span class="visita">' : '<span class="visita">')).join('')}</ol>` : ''}
      ${evidenza.length ? `<h3 class="tit-evidenza">📣 À la une</h3><div class="evidenza">${evidenza.map(carta).join('')}<a class="botao tratteggiato" href="negozio.html?prodotto=cartellone">＋ ton panneau ici</a></div>` : ''}
      ${resto.length ? `${evidenza.length ? '<h3 class="tit-evidenza">🏪 Boutiques</h3>' : ''}<ol class="ranking negozi">${resto.map(riga).join('')}</ol>` : evidenza.length ? '' : `<p class="nota">${D.commerci.length ? (filtro === 'cartelloni' && !n ? 'Encore aucun panneau : le premier se voit plus !' : 'Aucun commerce avec ce nom.') : 'Encore aucune boutique : la première se voit plus !'}</p>`}
      <a class="botao tratteggiato" href="negozio.html">＋ mets ton commerce sur la carte</a>
      <p class="nota">Publicité. Les boutiques sur la carte sont symboliques : elles n’indiquent pas l’adresse réelle de chaque commerce.</p>`, 'negozi');
    this.conteudo.querySelectorAll('[data-filtro]').forEach(b => { b.onclick = () => this.negozi(b.dataset.filtro, this.conteudo.querySelector('.cerca-negozi').value); });
    const inp = this.conteudo.querySelector('.cerca-negozi');
    inp.oninput = () => {
      const v = inp.value, pos = inp.selectionStart;
      this.negozi(filtro, v);
      const novo = this.conteudo.querySelector('.cerca-negozi');
      novo.focus(); novo.setSelectionRange(pos, pos);
    };
  }

  // ---------- região ----------
  regione(r) {
    if (!r) return;
    const D = this.D, k = r.carica ?? {}, guerra = D.snap.cariche.guerra, pos = guerra.findIndex(g => g.cod === r.cod) + 1;
    const luoghi = D.luoghi.filter(l => l.regione === r).sort((a, b) => b.case - a.case);
    const ext = luoghi.length ? luoghi.reduce((m, l) => Math.max(m, Math.hypot(l.x - r.lx, l.z - r.lz)), 0) : 60;
    this.mappa.voar({ x: r.lx, z: r.lz, dist: Math.min(900, Math.max(140, ext * 3.2)), az: 0 });
    this.abrir(`
      <h2>🗺 ${esc(r.nome)}</h2>
      <div class="sub">${num(r.case)} maisons dans ${num(r.luoghi)} communes sur ${num(r.comuni)} · n° ${pos} dans la guerre des régions</div>
      <h3>Conseil régional</h3>
      <div class="linha"><span>${NOMI_CARICHE.presidente_regione}</span><span>${k.presidente ? `<a data-casa="${esc(k.presidente.conta)}">@${esc(k.presidente.conta)}</a> · ${num(k.presidente.pts)} pts` : '—'}</span></div>
      <div class="linha col"><span>Sénateurs/Sénatrices (${(k.senatori ?? []).length}/${REGOLE.posti.senatoriPerRegione})</span><span class="chips-mini">${(k.senatori ?? []).map(x => `<a data-casa="${esc(x.conta)}">@${esc(x.conta)}</a>`).join('') || '—'}</span></div>
      <div class="linha col"><span>Député(e)s (${(k.deputati ?? []).length})</span><span class="chips-mini">${(k.deputati ?? []).map(x => `<a data-casa="${esc(x.conta)}">@${esc(x.conta)}</a>`).join('') || '—'}</span></div>
      <h3>Les villes avec le plus de maisons</h3>
      <ol class="ranking citta">${luoghi.slice(0, 10).map((l, i) => `<li data-luogo="${l.id}"><span class="pos">${i + 1}</span><span class="quem"><b>${esc(l.nome)}</b><small>fondée par @${esc(l.fondatore)}</small></span><span class="pts">${num(l.case)}</span></li>`).join('')}</ol>`);
  }

  // ---------- Palazzo ----------
  palazzo() {
    const D = this.D, k = D.snap.cariche, p = k.presidente, pc = p && D.porConta.get(p.conta);
    const max = k.guerra[0]?.pts || 1;
    this.abrir(`
      <h2>🏛 Palais de l’Élysée</h2>
      <div class="sub">Mandat ${D.snap.mandato.n} · se termine ${this.fimMandato()} (heure de Paris)</div>
      <div class="conto"><span id="conto">${this.contagem()}</span><small>avant la fin du mandat</small></div>
      <h3>${NOMI_CARICHE.presidente}</h3>
      ${pc ? `<div class="carta pres"><b class="grande">@${esc(pc.conta)}</b><small>${esc(D.luoghi[pc.luogo].nome)}, ${esc(D.luoghi[pc.luogo].regione.nome)} · élu(e) dimanche (mandat ${p.eletto_nel_mandato}) avec ${num(p.pts_elezione)} points · ${num(pc.sett)} points cette semaine</small><button data-casa="${esc(pc.conta)}">voir la maison</button></div>` : '<div class="carta meta"><b>Encore aucun Président</b><small>Le premier Président de la République sera élu dimanche à 21 h avec les points de cette semaine.</small></div>'}
      <div class="elezione">🏁 Prochaine élection : ${k.leader ? `en tête <a data-casa="${esc(k.leader.conta)}">@${esc(k.leader.conta)}</a> avec ${punti(k.leader.pts)}` : 'personne n’a encore de points'} · fin ${this.fimMandato()}</div>
      <h3>Guerre des régions <small>(points du mandat)</small></h3>
      <div class="guerra">${k.guerra.map((g, i) => `<div class="riga" data-regione="${g.cod}"><span>${i + 1}. ${esc(D.regPorCod.get(g.cod).nome)}</span><b>${num(g.pts)}</b><i style="width:${(100 * g.pts / max).toFixed(1)}%"></i></div>`).join('')}</div>
      <h3>Présidents de Région</h3>
      <ol class="ranking">${D.regioni.map((r, i) => r.carica?.presidente ? `<li data-casa="${esc(r.carica.presidente.conta)}"><span class="pos">🏛</span><span class="quem"><b>@${esc(r.carica.presidente.conta)}</b><small>${esc(r.nome)}</small></span><span class="pts">${num(r.carica.presidente.pts)}</span></li>` : '').join('')}</ol>
      <a class="botao segui" href="https://www.instagram.com/francemaisonparmaison/" target="_blank" rel="noopener">📲 Suis @${PERFIL} pour savoir qui gagne dimanche</a>
      <p class="nota">Jeu apolitique : les mandats sont fictifs, juste pour jouer.</p>`, 'palazzo');
  }

  // classificação com abas: cidade, região ou França inteira
  classifica(ambito = 'italia', id = null) {
    const D = this.D, mia = this.minha && D.porConta.get(this.minha);
    const top = [...D.luoghi].sort((a, b) => b.case - a.case);
    let lista = D.ranking, titolo = 'France', n = D.casas.length;
    if (ambito === 'citta' && !top.length) ambito = 'italia';   // mapa vazio: ainda não há cidade para escolher
    if (ambito === 'citta') {
      const l = D.luoghi[id ?? (mia ? mia.luogo : top[0].id)];
      id = l.id; titolo = l.nome; n = l.case;
      lista = l.casas.map(i => D.casas[i]).sort((a, b) => b.sett - a.sett || a.ts - b.ts);
    } else if (ambito === 'regione') {
      const r = D.regPorCod.get(id ?? (mia ? D.luoghi[mia.luogo].regione.cod : D.regioni[0].cod));
      id = r.cod; titolo = r.nome; n = r.case;
      lista = D.ranking.filter(c => D.luoghi[c.luogo].regione === r);
    }
    const agora = Date.now() / 1000, fuoco = lista.filter(c => c.fiamme > agora).length;
    const scelta = ambito === 'citta'
      ? `<select class="scegli" data-ambito="citta">${(mia ? [D.luoghi[mia.luogo]] : []).concat(top.slice(0, 300)).filter((l, i, a) => a.indexOf(l) === i).map(l => `<option value="${l.id}"${l.id === id ? ' selected' : ''}>${esc(l.nome)} (${num(l.case)})</option>`).join('')}</select>`
      : ambito === 'regione' ? `<select class="scegli" data-ambito="regione">${D.regioni.map(r => `<option value="${r.cod}"${r.cod === id ? ' selected' : ''}>${esc(r.nome)}</option>`).join('')}</select>` : '';
    const posMia = mia ? lista.indexOf(mia) : -1;
    this.abrir(`
      <h2>🏆 Classement</h2>
      <div class="sub">Mandat ${D.snap.mandato.n} · fin ${this.fimMandato()} (heure de Paris)</div>
      <div class="ambiti">${[['citta', 'Ville', 'choisir'], ['regione', 'Région', 'choisir'], ['italia', 'France', 'tout le pays']].map(([k, t, s]) => `<button data-ambito-tab="${k}" class="${k === ambito ? 'on' : ''}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>
      ${scelta}
      <div class="rk-testa"><b>${esc(titolo)}</b> <small>${num(n)} maisons</small>${fuoco ? `<span class="rk-fuoco" data-ir="fiamme">🔥 ${num(fuoco)} en feu</span>` : ''}</div>
      <div class="rk-col"><span>position · @ · mandat</span><span>points du mandat</span></div>
      <ol class="ranking">${lista.slice(0, 100).map((c, i) => this.linhaRank(c, i)).join('') || '<p class="nota">Personne n’a encore de points ici.</p>'}</ol>
      <p class="nota">Points du mandat ${D.snap.mandato.n} (du dimanche 21 h au dimanche 21 h, heure de Paris). Égalité : la maison la plus ancienne gagne.</p>
      <div class="rk-piede">${mia ? (posMia >= 0 ? `<span data-casa="${esc(mia.conta)}">Toi : <b>n° ${num(posMia + 1)}</b> ici · ${punti(mia.sett)}</span>` : `<span data-casa="${esc(mia.conta)}">Ta maison n’est pas dans ce classement</span>`) : 'Et toi ? <a data-ir="cerca">Cherche ta maison</a> et touche « c’est ma maison » pour te voir ici'}</div>`, 'classifica');
    this.conteudo.querySelectorAll('[data-ambito-tab]').forEach(b => { b.onclick = () => this.classifica(b.dataset.ambitoTab); });
    const sel = this.conteudo.querySelector('.scegli');
    if (sel) sel.onchange = () => this.classifica(sel.dataset.ambito, sel.dataset.ambito === 'citta' ? +sel.value : sel.value);
    const cerca = this.conteudo.querySelector('[data-ir="cerca"]');
    if (cerca) cerca.onclick = e => { e.stopPropagation(); this.fechar(); $('#q').focus(); };
  }

  tabellone() {
    const D = this.D, k = D.snap.contatori, top = [...D.luoghi].sort((a, b) => b.case - a.case).slice(0, 50);
    const popTot = D.comuni.reduce((s, c) => s + c.pop, 0), popCasa = D.luoghi.reduce((s, l) => s + l.comune.pop, 0);
    const regioniCasa = D.regioni.filter(r => r.case > 0).length, agora = Date.now() / 1000;
    const pct = v => `${(100 * v).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
    const conSindaco = Object.keys(D.snap.cariche.sindaci ?? {}).length;
    this.abrir(`
      <h2>📊 Tableau de bord</h2>
      <div class="sub">La carte en ce moment · ${esc(D.snap.versao)}</div>
      <div class="segna"><b>${num(k.case)}</b><small>maisons sur la carte</small></div>
      <div class="tessere">
        <div><b>${num(D.luoghi.length)}</b><small>villes</small></div>
        <div><b>${regioniCasa}/${D.regioni.length}</b><small>régions</small></div>
        <div><b>${pct(D.luoghi.length / D.comuni.length)}</b><small>des communes</small></div>
        <div><b>${pct(popCasa / popTot)}</b><small>des habitants*</small></div>
      </div>
      <div class="bottoni"><button data-condividi="tabellone">📤 Partager le tableau</button></div>
      <div class="linha"><span>Commentaires lus</span><span>${num(k.commenti)}</span></div>
      <div class="linha"><span>Comptes qui ont commenté</span><span>${num(k.contas)}</span></div>
      <div class="linha"><span>Fondateurs et fondatrices</span><span>${num(D.luoghi.length)}</span></div>
      <div class="linha"><span>Abonnés</span><span>${num(k.follower)}</span></div>
      <div class="linha"><span>Maisons en feu 🔥</span><span>${num(D.casas.filter(c => c.fiamme > agora).length)}</span></div>
      <div class="linha"><span>Communes avec un(e) maire</span><span>${num(conSindaco)} sur ${num(D.comuni.length)}</span></div>
      <h3>🏙 Les villes avec le plus de maisons</h3>
      <ol class="ranking citta">${top.map((l, i) => `<li data-luogo="${l.id}"><span class="pos">${i + 1}</span><span class="quem"><b>${esc(l.nome)}</b><small>${esc(l.regione.nome)}</small></span><span class="pts">${num(l.case)}</span></li>`).join('')}</ol>
      <h3>📰 Les dernières nouvelles de la carte</h3>
      <div class="notizie">${this.notizie()}</div>
      <p class="nota">* vit dans une commune qui a déjà au moins une maison (population INSEE). Une maison par compte : répéter le commentaire ne compte pas.</p>`, 'tabellone');
  }

  notizie() {
    const D = this.D, nomeCom = ist => esc(D.comunePorIstat.get(ist)?.nome ?? '?'), quem = c => `<a data-casa="${esc(c)}">@${esc(c)}</a>`;
    const fa = ts => { const m = Math.round((Date.parse(D.snap.dati_fino) - Date.parse(ts)) / 60000); return m < 60 ? `il y a ${Math.max(1, m)} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
    const txt = e => ({
      citta_fondata: () => `🏁 ${quem(e.fondatore)} a fondé <b>${nomeCom(e.luogo)}</b>`,
      disputa: () => `⚔️ Fondation disputée à <b>${nomeCom(e.luogo)}</b> : ${quem(e.fondatore)} a battu ${quem(e.secondo)} de ${e.differenza_s} secondes`,
      livello: () => `🏗️ La maison de ${quem(e.conta)} est devenue : <b>${esc(REGOLE.livelli[e.livello].nome)}</b>`,
      presidente_eletto: () => `🏛 ${quem(e.conta)} a été élu(e) ${NOMI_CARICHE.presidente} avec ${punti(e.pts)}`,
    }[e.tipo]?.() ?? '');
    return (D.snap.eventi ?? []).slice(0, 20).map(e => `<div class="notizia"><span>${txt(e)}</span><small>${fa(e.ts)}</small></div>`).join('') || '<p class="nota">Encore aucune nouvelle.</p>';
  }

  derby() {
    const D = this.D, dz = D.snap.derby;
    if (!dz) return;
    const [a, b] = [D.comunePorIstat.get(dz.a), D.comunePorIstat.get(dz.b)];
    const tot = dz.pts_a + dz.pts_b || 1, pa = Math.round(100 * dz.pts_a / tot);
    const top = c => (c.luogo?.casas ?? []).map(i => D.casas[i]).sort((x, y) => y.sett - x.sett).slice(0, 5);
    const lado = c => `<h3>Qui pousse ${esc(c.nome)}</h3><ol class="ranking">${top(c).map((x, i) => this.linhaRank(x, i)).join('')}</ol>`;
    this.abrir(`
      <h2>⚔️ Le derby de la semaine</h2>
      <div class="sub">Mandat ${D.snap.mandato.n} · fin ${this.fimMandato()} (heure de Paris)</div>
      <div class="derby">
        <div data-luogo="${a.luogo?.id}"><b>${esc(a.nome)}</b><span>${num(dz.pts_a)}</span></div>
        <em>VS</em>
        <div data-luogo="${b.luogo?.id}"><b>${esc(b.nome)}</b><span>${num(dz.pts_b)}</span></div>
      </div>
      <div class="barra-derby"><i style="width:${pa}%"></i></div>
      <div class="carta meta"><b>Tu es de ${esc(a.nome)} ou de ${esc(b.nome)} ?</b><small>Commente sous le dernier post de @${PERFIL} : chaque point que tu fais cette semaine va à ta ville.</small></div>
      ${lado(a)}${lado(b)}`);
  }

  meta() {
    const D = this.D, alvo = this.metaCase(), n = D.casas.length, pct = Math.round(100 * n / alvo);
    const com = D.luoghi.length, ital = 66_000_000;   // França metropolitana (INSEE)
    this.abrir(`
      <h2>🎯 Prochain objectif</h2>
      <div class="sub">Tous ensemble : chaque commentaire avec ta ville est une maison de plus</div>
      <div class="conto"><span>${num(n)} / ${num(alvo)}</span><small>maisons sur la carte</small></div>
      <div class="progresso grande"><i style="width:${pct}%"></i></div>
      <p class="intro">Encore <b>${num(alvo - n)}</b> maisons. Identifie un ami qui n’a pas encore de maison : quand il arrive, tu gagnes <b>+${REGOLE.punti.recluta} points</b>.</p>
      <div class="linha"><span>Villes avec au moins une maison</span><span><b>${num(com)}</b> sur ${num(D.comuni.length)}</span></div>
      <div class="linha"><span>Une maison pour chaque Français</span><span>on en est à <b>${(100 * n / ital).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} %</b> 😅</span></div>
      <div class="bottoni"><button data-ir="senzapadrone">🏚 Voir les villes à prendre</button></div>`);
  }

  // ---------- imagens para a story ----------
  async mostrarImagem(titulo, nome, gerar, texto) {
    this.abrir(`<h2>📸 ${esc(titulo)}</h2><div class="sub">Je prépare l’image…</div><div class="anteprima vuota"><div class="palla"></div></div>`);
    let blob;
    try {
      await new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30)));
      const canvas = await gerar();
      blob = await new Promise(ok => canvas.toBlob(ok, 'image/png'));
    } catch (e) {
      console.error(e);
      this.abrir(`<h2>📸 ${esc(titulo)}</h2><div class="sub">Oups, je n’ai pas réussi à créer l’image. Réessaie.</div>`);
      return;
    }
    const url = URL.createObjectURL(blob), file = new File([blob], nome, { type: 'image/png' });
    const podeCompartilhar = !!navigator.canShare?.({ files: [file] });
    this.abrir(`
      <h2>📸 ${esc(titulo)}</h2>
      <div class="sub">Partage-la en story et identifie <b>@${PERFIL}</b></div>
      <img class="anteprima" src="${url}" alt="${esc(titulo)}">
      <div class="bottoni">
        ${podeCompartilhar ? '<button id="img-condividi">📤 Partager</button>' : ''}
        <a class="botao ${podeCompartilhar ? 'sec' : ''}" href="${url}" download="${esc(nome)}">⬇️ Télécharger</a>
      </div>
      <p class="nota">Dans la story, ajoute le lien vers la carte et identifie @${PERFIL} : tu reçois les points à la prochaine mise à jour.</p>`);
    $('#img-condividi')?.addEventListener('click', () => navigator.share({ files: [file], text: texto }).catch(() => {}));
  }
  storiaCasa(c) {
    if (!c) return;
    this.mostrarImagem('Ta maison en story', `maison-${c.conta}.png`, () => immagineCasa(this.fot, this.citta, this.D, c), `Ma maison sur France Maison par Maison ! @${PERFIL}`);
  }
  attoFondazione(l) {
    if (!l) return;
    this.mostrarImagem(`Acte de fondation de ${l.nome}`, `fondation-${l.nome}.png`, () => immagineFondazione(this.fot, this.citta, this.D, l), `${l.nome} a été fondée par @${l.fondatore} sur France Maison par Maison ! @${PERFIL}`);
  }

  senzaPadrone() {
    const D = this.D, vuoti = D.comuni.filter(c => !c.luogo).sort((a, b) => b.pop - a.pop);
    this.abrir(`
      <h2>🏚 Villes à prendre</h2>
      <div class="sub"><b>${num(vuoti.length)}</b> communes sur ${num(D.comuni.length)} n’ont encore aucune maison</div>
      <div class="carta meta"><b>La première maison d’une ville appartient à son fondateur, pour toujours.</b><small>Commente la ville et son département (ex. : Lyon 69) sous le dernier post de @${PERFIL}. Tu connais quelqu’un de là-bas ? Identifie-le : +${REGOLE.punti.recluta} points s’il arrive.</small></div>
      <h3>Les plus grandes villes encore vides</h3>
      <ol class="ranking citta">${vuoti.slice(0, 40).map((c, i) => `<li data-comune="${c.istat}"><span class="pos">${i + 1}</span><span class="quem"><b>${esc(c.nome)} <small>(${esc(c.sigla)})</small></b><small>${esc(D.regPorCod.get(c.reg).nome)}</small></span><span class="pts">${num(c.pop)} hab.</span></li>`).join('')}</ol>`, 'senzapadrone');
  }

  fiamme() {
    this.abrir(`
      <h2>🔥 En feu en ce moment</h2>
      <div class="sub">Maisons avec une story qui identifie @${PERFIL} dans les dernières ${REGOLE.fiamme_h} heures</div>
      <ol class="ranking">${this.emFiamme.slice(0, 100).map((c, i) => this.linhaRank(c, i, ` · jusqu’à ${ora(c.fiamme * 1000)}`)).join('')}</ol>
      <p class="nota">Mets ta maison en story et identifie @${PERFIL} : +${REGOLE.punti.storia} points et ta maison en feu pendant ${REGOLE.fiamme_h} heures.</p>`);
  }

  // regra do dia "porta un amico" (speciali com recluta): faixa fixa sob a busca com contagem regressiva
  // (até o início e depois até o fim); some sozinha quando acaba
  bannerEvento() {
    const agora = Date.now(), el = $('#evento');
    const s = this.eventoAmico = (this.D.snap.speciali ?? []).find(x => x.recluta && agora < Date.parse(x.a)) ?? null;
    clearInterval(this.cdEvento);
    el.hidden = !s;
    if (!s) return;
    const da = Date.parse(s.da), a = Date.parse(s.a);
    el.innerHTML = `<b>${esc(s.titolo ?? s.nome)}</b><span class="cd"></span><small>+${s.tag_nuovo} pour chaque ami sans maison que tu identifies · +${s.recluta} pour toi et +${s.benvenuto} pour lui quand il reçoit sa maison</small>`;
    el.onclick = () => this.evento();
    const hms = ms => [3600e3, 60e3, 1e3].map((u, i) => String(Math.floor(ms / u) % (i ? 60 : 100)).padStart(2, '0')).join(':');
    const tick = () => {
      const t = Date.now();
      if (t >= a) { el.hidden = true; clearInterval(this.cdEvento); return; }
      el.querySelector('.cd').textContent = t < da ? `ça commence dans ⏳ ${hms(da - t)}` : `ça se termine dans ⏳ ${hms(a - t)}`;
    };
    tick();
    this.cdEvento = setInterval(tick, 1000);
  }
  evento() {
    const s = this.eventoAmico;
    if (!s) return;
    const iniziato = Date.now() >= Date.parse(s.da), cl = s.classifica ?? [];
    this.abrir(`
      <h2>${esc(s.titolo ?? s.nome)}</h2>
      <div class="sub">${iniziato ? 'jusqu’à minuit (heure de Paris)' : `de ${ora(Date.parse(s.da))} à minuit (heure de Paris)`}</div>
      <div class="carta meta"><b>Identifie dans les commentaires un ami qui n’a pas encore de maison : +${s.tag_nuovo} points.</b><small>S’il commente sa ville et reçoit sa maison : <b>+${s.recluta}</b> pour toi et <b>+${s.benvenuto}</b> pour lui. Seul le premier qui l’identifie compte, jusqu’à ${s.tag_giorno_max} amis chacun ; ceux qui ont déjà une maison ne comptent pas. Les points comptent aussi pour les élections de dimanche.</small></div>
      ${s.premio ? `<p class="intro">🏆 ${esc(s.premio)}</p>` : ''}
      <h3>🤝 Qui a amené le plus d’amis aujourd’hui${s.entrati ? ` · ${num(s.entrati)} arrivés` : ''}</h3>
      ${cl.length ? `<ol class="ranking">${cl.map((x, i) => `<li data-casa="${esc(x.conta)}"><span class="pos">${i + 1}</span><span class="quem"><b>@${esc(x.conta)}</b><small>${num(x.n)} ${x.n === 1 ? 'ami arrivé' : 'amis arrivés'}</small></span></li>`).join('')}</ol>` : `<p class="nota">${iniziato ? 'Personne pour l’instant : le premier ami qui arrive te met en tête !' : 'Le classement démarre à ' + ora(Date.parse(s.da)) + '.'}</p>`}
      <p class="nota">Le classement se met à jour avec la carte, toutes les quelques minutes.</p>`);
  }

  comeFunziona() {
    const P = REGOLE.punti;
    this.abrir(`
      <h2>Comment ça marche ?</h2>
      <div class="sub">commente ta ville et ton département (ex. : Lyon 69) sous un post de @${PERFIL} : ta maison apparaît avec ton @</div>
      <h3>1. Ta maison grandit</h3>
      <p class="intro">Avec tes points, ta maison grandit sur la carte : de la maisonnette au château. Chaque point compte pour toujours : ta maison ne rapetisse jamais.</p>
      <div class="scala lista">${REGOLE.livelli.map((n, i) => `<div class="gradino">${iconaLivello(i)}<small>${esc(n.nome)}</small><b>${num(n.min)}+</b></div>`).join('')}</div>
      <h3>2. Les mandats</h3>
      <p class="intro">Les mandats se gagnent chaque semaine avec les points du mandat (du dimanche 21 h au dimanche 21 h, heure de Paris). Ceux qui font le plus de points gouvernent, de haut en bas, un mandat par personne. Le Président de la République et les maires sont élus le dimanche à 21 h et gouvernent toute la semaine ; les autres mandats se gagnent en direct.</p>
      <ol class="ranking cariche">${REGOLE.cariche.map(k => `<li><span class="quem"><b>${NOMI_CARICHE[k]}</b><small>${DESCR_CARICHE[k]}</small></span></li>`).join('')}</ol>
      <h3>3. Comment gagner des points</h3>
      ${this.speciale?.recluta ? `<p class="intro">🤝 <b>${esc(this.speciale.nome)}</b>, jusqu’à ${ora(Date.parse(this.speciale.a))} : chaque ami sans maison que tu identifies en premier vaut <b>+${this.speciale.tag_nuovo}</b> (jusqu’à ${this.speciale.tag_giorno_max}) ; s’il reçoit sa maison, <b>+${this.speciale.recluta}</b> pour toi et <b>+${this.speciale.benvenuto}</b> pour lui.</p>` : ''}
      ${this.speciale && !this.speciale.recluta ? `<p class="intro">🎃 <b>${esc(this.speciale.nome ?? 'Règle du jour')}</b>, jusqu’à ${ora(Date.parse(this.speciale.a))} : commente autant que tu veux, mais chaque ami identifié ne compte qu’une fois (un nom répété ne vaut rien). Chaque ami différent qui n’a pas encore de maison vaut <b>+${this.speciale.tag_nuovo}</b>.${this.doppio ? ' Et aujourd’hui, les points sont doublés !' : ''} Partage le post en story.</p>` : ''}
      <div class="azioni">${COME_GUADAGNARE(P).map(([k, nome, txt]) => `<div class="azione"><i style="background:${FONTI.find(f => f[0] === k)[2]}"></i><div><b>${nome}</b><small>${txt}</small></div></div>`).join('')}</div>
      <h3>4. La story</h3>
      <p class="intro">Mets ta maison en story et identifie @${PERFIL} : +${P.storia} points (1 fois par jour) et ta maison en feu pendant 24 heures. Sur la carte, cherche ton @ et touche « Mets ta maison en story » : on te donne l’image toute prête.</p>
      <div class="bottoni">${this.minha ? `<button data-casa="${esc(this.minha)}">aller à ma maison</button>` : '<button data-ir="cerca">chercher ma maison</button>'}</div>
      <a class="botao segui" href="https://www.instagram.com/francemaisonparmaison/" target="_blank" rel="noopener">📲 Suis @${PERFIL} pour ne rater ni les élections ni les nouveautés</a>
      <p class="nota">Le fondateur ou la fondatrice d’une ville l’est pour toujours ; les mandats se gagnent chaque semaine. Personne ne peut acheter un mandat : les points de ceux qui mettent un commerce sur la carte font grandir la maison, mais ne comptent pas pour les élections. Jeu apolitique : les mandats sont fictifs, juste pour jouer. <a href="privacy.html" target="_blank" rel="noopener">Règles et confidentialité</a>.</p>`);
    const b = this.conteudo.querySelector('[data-ir="cerca"]');
    if (b) b.onclick = () => { this.fechar(); $('#q').focus(); };
  }

  video() {
    this.abrir(`
      <h2>Tu veux faire des vidéos comme ça ? 🎬</h2>
      <div class="sub">Cartes 3D, maisons qui grandissent, villes qui se remplissent : on prépare un outil pour créer des vidéos comme les nôtres.</div>
      <form id="lista-attesa" class="modulo">
        <label>Ton e-mail<input type="email" name="email" required placeholder="nom@exemple.fr"></label>
        <label>Ton Instagram (facultatif)<input name="conta" placeholder="@ton_compte"></label>
        <button type="submit">Préviens-moi en premier</button>
      </form>
      <p class="nota">On utilise ton e-mail uniquement pour te prévenir. <a href="privacy.html#lista" target="_blank" rel="noopener">Confidentialité</a></p>`);
    $('#lista-attesa').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target), b = e.target.querySelector('button');
      b.disabled = true;
      try {
        const r = await fetch('api/lista.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.get('email'), conta: f.get('conta'), origem: 'video' }) });
        const j = await r.json().catch(() => ({}));
        if (!j.ok) throw new Error(j.erro || 'Impossible d’enregistrer. Réessaie.');
        gravar('lista_attesa', f.get('email'));
        this.abrir('<h2>C’est noté ! On te prévient en premier. 🎉</h2><div class="sub">En attendant, cherche ta maison sur la carte.</div>');
      } catch (err) {
        b.disabled = false;
        this.aviso(err.message);
      }
    };
  }

  condividir(o) {
    if (o.startsWith('luogo:')) {
      const l = this.D.luoghi[+o.split(':')[1]];
      return this.mostrarImagem(`Partage ${l.nome}`, `ville-${l.nome}.png`, () => immagineCitta(this.fot, this.citta, this.D, l), `Regarde ${l.nome} sur France Maison par Maison ! @${PERFIL} ${location.origin}${location.pathname}?da=citta`);
    }
    const url = location.origin + location.pathname;
    const txt = o === 'tabellone' ? `Les villes avec le plus de maisons sur France Maison par Maison. Et la tienne ? ${url}?da=tabellone#tabellone` : `Regarde ${this.D.luoghi[+o.split(':')[1]].nome} sur France Maison par Maison : ${url}?da=citta`;
    if (navigator.share) navigator.share({ text: txt }).catch(() => {});
    else navigator.clipboard?.writeText(txt).then(() => this.aviso('Lien copié !'), () => this.aviso(txt));
  }
}
