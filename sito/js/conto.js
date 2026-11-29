// Conta do site (botão no topo à esquerda): entrar com e-mail + código (sem senha), ligar o Instagram com o código
// CASA-1234, crediti 💰 do dia (pegos sozinhos ao abrir o site) e vitrine do que vai estar à venda.
// Servidor: api/conto.php (sessão por cookie httpOnly). Preços e pacotes: data/crediti.json.
import { PERFIL } from './storie.js';
import { EditorPersonaggio } from './personaggio.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = v => Number(v).toLocaleString('fr-FR').replace(/ /g, ' ');
const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem storage */ } };
const NOVITA = 'conto-v1';
const TIPI = { giornaliero: '🎁 Crédits du jour', serie: '🔥 Bonus jours d’affilée', ricarica: '💳 Recharge', bonus_ricarica: '🎁 Bonus première recharge', rimborso: '↩️ Remboursement', regalo: '🎁 Cadeau', acquisto: '🛍️ Achat', tesoro: '🧭 Trésor trouvé', regalo_deco: '🎁 Décoration offerte' };

export class Conto {
  constructor(D, ui) {
    this.D = D; this.ui = ui;
    this.p = null;              // perfil (null = fora)
    this.cfg = null;            // data/crediti.json
    this.email = '';            // e-mail digitado (passo do código)
    this.passo = 'email';
    this.editor = new EditorPersonaggio(ui, this);
    this.bt = $('#mio-conto');
    this.bt.onclick = () => this.apri();
    this.bt.classList.toggle('novita', ler('conto_visto') !== NOVITA);
    this.desenharBotao();
    this.iniciar();
  }

  async iniciar() {
    const v = document.querySelector('meta[name="versione"]')?.content ?? '';
    fetch(`data/crediti.json?v=${v}`).then(r => r.json()).then(j => { this.cfg = j; }).catch(() => {});
    try { this.p = (await this.api('io')).profilo; } catch { this.p = null; }
    await this.depoisDeEntrar(location.hash === '#conto');
  }

  async api(a, extra = {}) {
    let j = null;
    try {
      const r = await fetch('api/conto.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a, ...extra }) });
      j = await r.json();
    } catch { throw new Error('Pas de connexion. Réessaie dans un instant.'); }
    if (j?.uscito) { this.p = null; this.desenharBotao(); }
    if (!j?.ok) throw new Error(j?.erro || 'Quelque chose s’est mal passé. Réessaie.');
    return j;
  }

  // entrou (ou abriu o site já logado): pega os créditos do dia sozinho e ajuda os jogos com o @
  async depoisDeEntrar(abrir) {
    this.desenharBotao();
    if (this.p?.proprietario) { await this.ui.decori?.ricaricaProprieta(); if (abrir) this.apri(); return; }   // dono: sem prêmio e sem @ automático nos jogos
    if (this.p?.conta && this.ui.missioni && !this.ui.missioni.conta && this.D.porConta.has(this.p.conta)) this.ui.missioni.conta = this.p.conta;
    if (this.p?.conta && !this.p.premio_oggi) await this.premio(true);
    if (abrir) this.apri();
  }
  async premio(silenzioso = false) {
    try {
      const j = await this.api('premio');
      this.p = j.profilo;
      this.desenharBotao();
      if (j.premio) this.ui.aviso(`🎁 +${j.premio.crediti} 💰${j.premio.bonus ? ' (bonus !)' : ''} · 🔥 ${j.premio.serie} ${j.premio.serie === 1 ? 'jour' : 'jours d’affilée'}`);
      if (!silenzioso) this.apri();
    } catch (e) { if (!silenzioso) this.ui.aviso(e.message); }
  }

  desenharBotao() {
    const p = this.p;
    this.bt.innerHTML = p ? `💰 <b>${n(p.saldo)}</b>` : '👤 <b>Connexion</b>';
    this.bt.setAttribute('aria-label', p ? `Ton compte : ${p.saldo} crédits` : 'Connecte-toi à ton compte');
    this.bt.classList.toggle('dentro', !!p);
  }

  // ---------- telas ----------
  apri() {
    gravar('conto_visto', NOVITA); this.bt.classList.remove('novita');
    if (location.hash !== '#conto') history.replaceState(null, '', '#conto');
    this.ui.abrir(this.p ? this.htmlConta() : this.htmlEntra(), null);
    const foco = $(this.p ? '#ct-conta' : this.passo === 'email' ? '#ct-email' : '#ct-cod');
    if (foco && !this.p) setTimeout(() => foco.focus(), 50);
    $('#ct-email')?.addEventListener('keydown', e => { if (e.key === 'Enter') this.azione({ dataset: { ct: 'codice' } }); });
    $('#ct-cod')?.addEventListener('input', e => { if (e.target.value.replace(/\D/g, '').length === 6) this.azione({ dataset: { ct: 'entra' } }); });
    $('#ct-conta')?.addEventListener('keydown', e => { if (e.key === 'Enter') this.azione({ dataset: { ct: 'collega' } }); });
  }

  htmlEntra() {
    const vantaggi = `<div class="ct-vantaggi"><div>💰 <b>Crédits gratuits</b> chaque jour où tu te connectes</div><div>🔥 <b>Bonus</b> si tu viens tous les jours (+20 au 7ᵉ jour, +100 au 30ᵉ)</div><div>🚶 <b>Promène-toi</b> dans les rues de ta ville</div><div>🔑 <b>Entre dans ta maison</b> et meuble-la</div><div>🏰 Villas, châteaux, 🚲 vélo, 🛵 scooter et 🏎️ voiture</div></div>`;
    if (this.passo === 'codice') return `<h2>📩 Regarde tes e-mails</h2>
      <div class="sub">On a envoyé un code à 6 chiffres à <b>${esc(this.email)}</b></div>
      <div class="ms-campo ct-cod"><input id="ct-cod" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456" aria-label="Code"></div>
      <div class="bottoni"><button data-ct="entra">✅ Valider</button><button class="sec" data-ct="indietro">✏️ Changer d’e-mail</button></div>
      <div class="ct-sicuro">⏳ Il peut arriver au bout de <b>1–2 minutes</b>. Regarde aussi dans les <b>Spams</b> et les <b>Promotions</b>. Le code est valable 30 minutes : si tu en reçois deux, les deux fonctionnent.</div>
      <p class="nota">Toujours rien ? <button class="ct-link" data-ct="codice" id="ct-rimanda">Renvoie-le-moi</button></p>`;
    return `<h2>👤 Ton compte</h2>
      <div class="sub">Connecte-toi avec ton e-mail : on t’envoie un code. Pas de mot de passe à retenir.</div>
      ${vantaggi}
      <div class="ms-campo"><input id="ct-email" type="email" autocomplete="email" inputmode="email" placeholder="ton.adresse@email.fr" value="${esc(this.email)}" aria-label="E-mail"></div>
      <div class="bottoni"><button data-ct="codice">📩 Envoie-moi le code</button></div>
      <div class="ct-sicuro">🔒 <b>Connexion sécurisée sans mot de passe :</b> personne ne peut entrer sans le code qui arrive sur ton e-mail. On te prévient à chaque nouvelle connexion.</div>
      <p class="nota">On utilise ton e-mail uniquement pour te connecter et pour les reçus. <a href="privacy.html#account" class="link">Confidentialité</a> · <a href="termini.html" class="link">Règles des crédits</a></p>`;
  }

  htmlConta() {
    const p = this.p, g = this.cfg?.giornaliero ?? { base: 2, serie: [[30, 100], [7, 20]] };
    // próximo bônus de série
    const prox = (g.serie ?? []).map(([ogni, extra]) => ({ giorno: Math.ceil((p.serie + 1) / ogni) * ogni, extra })).sort((a, b) => a.giorno - b.giorno)[0];
    let premio;
    if (!p.conta || p.proprietario) premio = '';
    else if (p.premio_oggi) premio = `<div class="ms-serie">✅ Crédits du jour récupérés · 🔥 <b>${p.serie} ${p.serie === 1 ? 'jour' : 'jours d’affilée'}</b>${prox ? `<br><small>Reviens demain : au ${prox.giorno}ᵉ jour d’affilée, tu reçois <b>+${prox.extra} 💰</b> en plus.</small>` : ''}</div>`;
    else premio = `<div class="ms-card"><span class="ms-ic">🎁</span><div class="ms-tx"><b>Crédits du jour</b><small>+${g.base} 💰 chaque jour où tu te connectes</small></div><button data-ct="premio">Récupérer</button></div>`;
    let ig;
    if (p.proprietario) ig = `<div class="ms-codice">🛠️ <b>Compte du propriétaire</b> (test) : crédits de test, pas d’e-mail, pas de cadeau du jour.
        Villa, château et maison avec intérieur restent à toi seul : ils n’occupent pas le château de la région et ne touchent pas la maison du joueur.
        <br>Maison en test : <b>${p.conta ? `@${esc(p.conta)}` : 'aucune'}</b></div>
        <div class="ms-chi"><label for="ct-conta">Teste avec la maison de n’importe quel @ (le joueur ne perd rien)</label>
        <div class="ms-campo"><span>@</span><input id="ct-conta" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="nom_instagram" value=""></div>
        <div class="bottoni"><button data-ct="collega">Utiliser cette maison</button></div></div>`;
    else if (p.conta) ig = `<div class="ms-ok">📸 Instagram relié : <b>@${esc(p.conta)}</b></div>`;
    else if (p.attesa) ig = `<div class="ms-codice">📸 Pour relier <b>@${esc(p.attesa.conta)}</b>, commente ce code sous un de nos posts Instagram :<br>
        <span class="cod">${esc(p.attesa.codice)}</span><br><small>D’ici 30 minutes environ, ton compte se relie tout seul et tu reçois les crédits du jour.</small>
        <button data-ct="copia">📋 Copier le code et ouvrir Instagram</button></div>
        <div class="bottoni"><button class="sec" data-ct="io">🔄 Vérifier</button><button class="sec" data-ct="scollega">✏️ Changer de @</button></div>`;
    else ig = `<div class="ms-chi"><label for="ct-conta">📸 Relie ton Instagram pour recevoir des crédits chaque jour</label>
        <div class="ms-campo"><span>@</span><input id="ct-conta" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="ton_nom" value="${esc(this.ui.minha ?? '')}"></div>
        <div class="bottoni"><button data-ct="collega">Relier</button></div><small class="ct-mini">Il faut une maison sur la carte avec ce nom.</small></div>`;
    // loja: o que tem "vendita" compra direto daqui; o resto aparece como "presto"
    const own = new Set(p.oggetti ?? []);
    const cast = this.castelloMio();
    const cat = (this.cfg?.catalogo ?? []).filter(x => x.id !== 'decora').map(x => {
      const tua = own.has(x.id), ora = !!x.vendita;
      let nota = x.nota ? esc(x.nota) : '', bt = '';
      if (x.id === 'castello' && ora && !tua) {
        if (!p.conta) nota = 'Relie ton Instagram : le château va sur ta maison';
        else if (cast?.chi) nota = `🔒 Le château de la région ${esc(cast.regione)} appartient déjà à @${esc(cast.chi)}`;
        else if (cast) nota = `🔓 Le château de la région ${esc(cast.regione)} est encore libre !`;
      }
      if (ora && !tua && (!(x.id === 'castello' && cast?.chi) || p.proprietario)) bt = `<button data-ct="compra" data-item="${x.id}">Acheter</button>`;
      if (x.id === 'interni' && tua) bt = `<button class="sec" data-ct="miacasa">Entrer</button>`;
      return `<div class="ct-item${ora ? ' ora' : ''}${tua ? ' tua' : ''}"><span>${x.icona}</span><b>${esc(x.nome)}</b><em>${tua ? '✅ À toi' : `${n(x.prezzo)} 💰${ora ? '' : ' · bientôt'}`}</em>${nota ? `<small>${nota}</small>` : ''}${bt}</div>`;
    }).join('');
    const pac = (this.cfg?.pacchetti ?? []).map(x => {
      const pieno = (this.cfg?.mobili ?? []).filter(m => x.mobili.includes(m.id)).reduce((s, m) => s + m.prezzo, 0), tutti = x.mobili.every(m => own.has(`mob_${m}`));
      return `<div class="ct-item ora${tutti ? ' tua' : ''}"><span>${x.icona}</span><b>${esc(x.nome)}</b><em>${tutti ? '✅ À toi' : `<s>${n(pieno)}</s> ${n(x.prezzo)} 💰`}</em><small>${x.mobili.length} meubles · pour la maison avec intérieur</small>${tutti ? '' : `<button data-ct="compra" data-item="pac_${x.id}">Acheter</button>`}</div>`;
    }).join('');
    // primeira recarga: crediti em dobro (até o teto) — mostra quanto vem de presente em cada pacote
    const pr = p.prima_ricarica ? this.cfg?.prima_ricarica : null, regalo = x => (pr ? Math.min(pr.max ?? Infinity, Math.round(x.crediti * pr.bonus / 100)) : 0);
    const banner = pr ? `<div class="ct-prima">🎁 <b>Première recharge : crédits DOUBLÉS</b><small>Seulement la première fois · jusqu’à +${n(pr.max)} 💰 offerts</small></div>` : '';
    // o que cada pacote compra (com o bônus): até 3 coisas que a pessoa ainda não tem, das mais caras para as mais baratas
    const VALE = [['castello', '🏰', 'Château'], ['villa', '🏡', 'Villa'], ['interni', '🏠', 'Ta maison'], ['sportiva', '🏎️', 'Sportive'], ['auto', '🚗', 'Voiture'], ['vespa', '🛵', 'Scooter'], ['bici', '🚲', 'Vélo']];
    const prezzoDi = id => this.cfg?.catalogo?.find(c => c.id === id)?.prezzo ?? Infinity;
    const vale = tot => { const out = []; let resto = tot + (p.saldo ?? 0); for (const [id, ic, nome] of VALE) { if (own.has(id) || out.length >= 3) continue; const pz = prezzoDi(id); if (pz <= resto) { out.push(`${ic} ${nome}`); resto -= pz; } } return out.join(' + '); };
    // veio de "ti mancano X 💰": destaca o menor pacote que resolve aquela compra
    const serve = this._serve, pacchiOk = (this.cfg?.pacchi ?? []).filter(x => x.checkout);
    const giusto = serve ? pacchiOk.find(x => x.crediti + regalo(x) >= serve.manca) : null;
    const tastoPacco = x => {
      const tot = x.crediti + regalo(x), cosa = giusto === x ? `✅ Suffit pour : ${esc(serve.nome)}` : vale(tot);
      return `<button data-ct="ricarica" data-pacco="${x.id}" class="${giusto === x ? 'giusto' : ''}">${x.etichetta ? `<i>${esc(x.etichetta)}</i>` : ''}<b>${n(x.crediti)} 💰</b>${regalo(x) ? `<em class="dono">+${n(regalo(x))} 🎁</em>` : ''}<span>${String(x.prezzo).replace('.', ',')} €</span>${x.bonus ? `<small>+${x.bonus}%</small>` : ''}${cosa ? `<u>= ${cosa}</u>` : ''}</button>`;
    };
    const fiducia = `<div class="ct-fiducia">🔒 Paiement sécurisé avec Stripe · 💳 Carte bancaire, Apple Pay, Google Pay<br>⚡ Les crédits arrivent tout de suite · 🧾 Reçu par e-mail</div>
      ${p.conta ? `<label class="ct-grazie"><input type="checkbox" id="ct-grazie"${this._grazie ? ' checked' : ''}> 🙏 Remercie-moi dans votre reel avec mon @${esc(p.conta)}</label>` : ''}
      <p class="ct-mini">Tu es mineur ? Demande d’abord à un parent. Les crédits n’achètent ni points, ni votes, ni mandats.</p>`;
    // consentimento à execução imediata (Code de la consommation, art. L221-28, 13°): quadradinho aqui dentro, no lugar do confirm() do navegador
    const paga = `<div class="ct-paga" id="ct-paga" hidden><div class="ct-paga-tit"></div>
      <label class="ct-subito"><input type="checkbox" id="ct-subito"> ⚡ Je veux recevoir mes crédits tout de suite. Je reconnais qu’une fois reçus, je renonce à mon droit de rétractation (en cas de remboursement, les crédits sont retirés).</label>
      <button data-ct="paga" class="ct-paga-btn"></button></div>`;
    const pacchi = p.ricarica ? `<h3 class="ct-h" id="ct-ricarica">💳 Recharger des crédits</h3>${banner}${giusto ? `<div class="ct-serve">Il te manque <b>${n(serve.manca)} 💰</b> pour ${esc(serve.nome)}</div>` : ''}<div class="ct-pacchi">${pacchiOk.map(tastoPacco).join('')}</div>${paga}${fiducia}` : '';
    const mov = (p.ultimi ?? []).map(m => `<li><span>${TIPI[m.tipo] ?? (TIPI[String(m.tipo).replace('prova_', '')] ? `🛠️ ${TIPI[m.tipo.replace('prova_', '')]}` : esc(m.tipo))}</span><small>${new Date(m.em).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</small><b class="${m.delta < 0 ? 'neg' : ''}">${m.delta > 0 ? '+' : ''}${n(m.delta)}</b></li>`).join('');
    return `<h2>💰 Ton compte</h2><div class="sub">${esc(p.email)}</div>
      <div class="ct-saldo"><b>${n(p.saldo)}</b><span>💰 crédits</span></div>
      ${premio}${ig}
      <div class="ms-card"><span class="ms-ic">🧍</span><div class="ms-tx"><b>Ton personnage</b><small>${p.pg ? 'Change de look quand tu veux : c’est gratuit' : 'Crée-le : c’est lui qui se promène dans les villes'}</small></div><button data-ct="personaggio">${p.pg ? 'Modifier' : 'Créer'}</button></div>
      ${pacchi}
      <h3 class="ct-h">🛍️ Boutique</h3><p class="ct-mini">Ce que tu achètes est à toi pour toujours. 100 💰 = 1 €. Vêtements et accessoires : dans ton personnage.</p>
      <div class="ct-cat">${cat}</div>
      ${pac ? `<h3 class="ct-h">📦 Packs de meubles</h3><div class="ct-cat">${pac}</div>` : ''}
      ${mov ? `<h3 class="ct-h">📒 Historique</h3><ul class="ct-mov">${mov}</ul>` : ''}
      <div class="ct-sicuro">🔒 On t’envoie un e-mail à chaque nouvelle connexion et un reçu pour chaque recharge ou achat.</div>
      <div class="bottoni"><button class="sec" data-ct="esci">Se déconnecter</button><button class="sec" data-ct="esci_tutti">🔒 Se déconnecter de tous les appareils</button></div>
      <p class="nota">Les crédits ne permettent d’acheter ni points, ni votes, ni mandats. <a href="termini.html" class="link">Règles des crédits</a></p>`;
  }

  // castelo da região da casa do @: { regione, chi } (chi = dono, se já for de outra pessoa)
  castelloMio() {
    const c = this.D.porConta.get(this.p?.conta); if (!c) return null;
    const r = this.D.luoghi[c.luogo].regione, x = this.ui.decori?.prop?.castelli?.[r.cod];
    return { regione: r.nome.split('/')[0], chi: x?.conta && x.conta !== this.p.conta ? x.conta : null };
  }
  // abre a conta já na parte da recarga (pílula do mapa, "ti mancano N 💰")
  apriRicarica(msg = '', da = 'altro', serve = null) {
    this._da = da; this._serve = serve; this.traccia('apre', '', da);
    if (!this.p) { this.ui.aviso(msg || '💰 Connecte-toi à ton compte pour recharger tes crédits.'); this.apri(); return; }
    this.apri();
    setTimeout(() => $('#ct-ricarica')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    if (msg) this.ui.aviso(msg);
  }
  // contador do funil da recarga (api/conto.php "traccia"): nunca atrapalha o jogo se falhar
  traccia(ev, pacco = '', da = '') {
    try { fetch('api/conto.php', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 'traccia', ev, pacco, da }) }).catch(() => {}); } catch { /* sem rede */ }
  }
  // compra com créditos (todas as lojas passam por aqui): confirma, compra e, se faltar saldo, oferece a recarga. true = comprou
  async compra(item, nome, prezzo, dopo = '') {
    if (!this.p) { this.ui.aviso('Connecte-toi à ton compte pour acheter.'); this.apri(); return false; }
    const manca = prezzo - (this.p.saldo ?? 0);
    if (manca > 0) {
      if (this.p.ricarica && confirm(`${nome} coûte ${n(prezzo)} 💰 : il te manque ${n(manca)} 💰.\n\nTu veux recharger tes crédits ?`)) this.apriRicarica('', `manca_${String(item).slice(0, 8)}`, { nome, manca });
      else if (!this.p.ricarica) this.ui.aviso(`Il te manque ${n(manca)} 💰 pour ${nome}.`);
      return false;
    }
    if (!confirm(`Acheter ${nome} pour ${n(prezzo)} 💰 ?${dopo ? `\n${dopo}` : ''}\n\nIl te restera ${n(-manca)} 💰.`)) return false;
    try {
      this.p = (await this.api('compra', { item })).profilo;
      this.desenharBotao();
      this.ui.aviso(`🎉 ${nome} : c’est à toi !`);
      if (item === 'villa' || item === 'castello') await this.ui.decori?.ricaricaProprieta();
      return true;
    } catch (e) { this.ui.aviso(e.message); return false; }
  }

  // ---------- ações (ui.js delega os cliques com data-ct) ----------
  async azione(t) {
    const a = t.dataset.ct;
    try {
      if (a === 'codice') {
        const e = ($('#ct-email')?.value ?? this.email).trim();
        if (!e) return this.ui.aviso('Écris ton e-mail.');
        if (this.passo === 'codice' && this._attesa && Date.now() < this._attesa) return this.ui.aviso(`⏳ Attends encore ${Math.ceil((this._attesa - Date.now()) / 1000)} secondes et regarde aussi dans les spams.`);
        this.email = e;
        const j = await this.api('codice', { email: e });
        this.passo = 'codice';
        this._attesa = Date.now() + 60000;
        this.apri();
        if (j.dev_codice) { $('#ct-cod').value = j.dev_codice; console.log('code de test', j.dev_codice); }
        else this.ui.aviso(j.gia ? '📩 On vient de t’envoyer le code : attends une minute et regarde aussi dans les spams.' : '📩 Code envoyé ! Regarde aussi dans les spams.');
        // conta 60 s no botão "Renvoie-le-moi"
        clearInterval(this._timer);
        this._timer = setInterval(() => {
          const b = $('#ct-rimanda'), s = Math.ceil((this._attesa - Date.now()) / 1000);
          if (!b) return clearInterval(this._timer);
          if (s > 0) { b.disabled = true; b.textContent = `Renvoie-le-moi (${s})`; } else { b.disabled = false; b.textContent = 'Renvoie-le-moi'; clearInterval(this._timer); }
        }, 1000);
      } else if (a === 'indietro') { this.passo = 'email'; this.apri(); }
      else if (a === 'entra') {
        const c = ($('#ct-cod')?.value ?? '').replace(/\D/g, '');
        if (c.length !== 6) return this.ui.aviso('Le code a 6 chiffres.');
        if (this._entrando) return; this._entrando = true;
        try { const j = await this.api('entra', { email: this.email, codice: c }); this.p = j.profilo; this.passo = 'email'; } finally { this._entrando = false; }
        this.ui.aviso(this.p.saldo ? `Content de te revoir ! 💰 ${n(this.p.saldo)}` : 'Bienvenue ! 🎉');
        await this.depoisDeEntrar(true);
      } else if (a === 'io') { this.p = (await this.api('io')).profilo; await this.depoisDeEntrar(true); if (!this.p?.conta) this.ui.aviso('Pas encore : le robot vérifie les commentaires environ toutes les demi-heures.'); }
      else if (a === 'collega') {
        const c = ($('#ct-conta')?.value ?? '').trim().replace(/^@/, '').toLowerCase();
        if (!c) return this.ui.aviso('Écris ton nom Instagram.');
        this.p = (await this.api('collega', { conta: c })).profilo;
        await this.depoisDeEntrar(true);
      } else if (a === 'scollega') { this.p = (await this.api('scollega')).profilo; this.apri(); }
      else if (a === 'copia') {
        try { await navigator.clipboard.writeText(this.p.attesa.codice); this.ui.aviso('Code copié !'); } catch { this.ui.aviso(this.p.attesa.codice); }
        setTimeout(() => { location.href = `https://www.instagram.com/${PERFIL}/`; }, 900);
      } else if (a === 'premio') await this.premio(false);
      else if (a === 'personaggio') this.editor.apri();
      else if (a === 'accedi') this.apri();
      else if (a === 'prova' && this.p?.proprietario) {
        this.p = (await this.api('collega', { conta: t.dataset.v })).profilo;
        this.desenharBotao();
        await this.ui.decori?.ricaricaProprieta();
        const c = this.D.porConta.get(this.p.conta);
        if (c) this.ui.casa(c, false);
        this.ui.aviso(`🛠️ Tu testes maintenant la maison de @${this.p.conta}`);
      }
      else if (a === 'miacasa') { const c = this.D.porConta.get(this.p?.conta); if (c) this.ui.interni?.apri(c.conta); }
      else if (a === 'compra') {
        const id = t.dataset.item, pac = id.startsWith('pac_') ? (this.cfg?.pacchetti ?? []).find(x => `pac_${x.id}` === id) : null;
        const x = pac ?? (this.cfg?.catalogo ?? []).find(i => i.id === id);
        if (!x) return;
        const DOPO = { villa: 'Ta maison sur la carte devient une villa avec piscine, pour toujours.', castello: 'Ta maison devient le château de ta région, pour toujours. Un seul par région !',
          interni: 'Tu pourras la meubler et tout le monde pourra la visiter.' };
        const veic = x.velocita ? `Tu le trouves dans la balade : ${String(x.velocita).replace('.', ',')}× plus rapide et la route vers les villes voisines.` : '';
        const nome = id === 'castello' && this.castelloMio() ? `le Château de la région ${this.castelloMio().regione}` : x.nome;
        if (await this.compra(id, nome, x.prezzo, DOPO[id] ?? veic)) {
          this.apri();
          if (id === 'villa' || id === 'castello') { const c = this.D.porConta.get(this.p.conta); if (c) setTimeout(() => this.ui.casa(c), 600); }
        }
      }
      else if (a === 'ricarica') {
        // 1º passo: escolhe o pacote → aparece o resumo com o quadradinho de consenso e o botão de pagar (sem pop-up)
        const pacco = t.dataset.pacco, da = this._da ?? 'conto', x = (this.cfg?.pacchi ?? []).find(q => q.id === pacco);
        if (!x) return;
        this._pacco = pacco;
        this.traccia('pacco', pacco, da);
        document.querySelectorAll('.ct-pacchi button').forEach(b => b.classList.toggle('scelto', b === t));
        const pr = this.p?.prima_ricarica ? this.cfg?.prima_ricarica : null, dono = pr ? Math.min(pr.max ?? Infinity, Math.round(x.crediti * pr.bonus / 100)) : 0;
        const euro = `${String(x.prezzo).replace('.', ',')} €`, box = $('#ct-paga'); if (!box) return;
        box.querySelector('.ct-paga-tit').innerHTML = `<b>${n(x.crediti)} 💰</b>${dono ? ` <em class="dono">+${n(dono)} 🎁</em>` : ''} · <b>${euro}</b>`;
        box.querySelector('.ct-paga-btn').textContent = `🔒 Payer ${euro} avec Stripe`;
        box.classList.remove('avviso');
        box.hidden = false;
        setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      }
      else if (a === 'paga') {
        // consentimento à execução imediata (Code de la consommation, L221-28): sem o quadradinho não abre o pagamento
        const pacco = this._pacco, da = this._da ?? 'conto';
        if (!pacco) return;
        const box = $('#ct-paga');
        if (!$('#ct-subito')?.checked) {
          this.traccia('senza', pacco, da);
          box?.classList.remove('avviso'); void box?.offsetWidth; box?.classList.add('avviso');
          return this.ui.aviso('☝️ Coche la case pour recevoir tes crédits tout de suite.');
        }
        const grazie = !!$('#ct-grazie')?.checked; this._grazie = grazie;
        t.disabled = true;
        try { const j = await this.api('ricarica', { pacco, da, grazie, subito: true }); location.href = j.url; } finally { t.disabled = false; }
      }
      else if (a === 'esci_tutti') {
        if (!confirm('Tu veux te déconnecter de ton compte sur tous les téléphones et ordinateurs ? Pour revenir, il faudra un nouveau code par e-mail.')) return;
        await this.api('esci_tutti'); this.p = null; this.desenharBotao(); this.ui.fechar(); this.ui.aviso('🔒 Déconnecté de tous les appareils.');
      } else if (a === 'esci') { await this.api('esci'); this.p = null; this.desenharBotao(); this.ui.fechar(); this.ui.aviso('Tu es déconnecté de ton compte.'); }
    } catch (e) { this.ui.aviso(e.message); }
  }
}
