// Conta do site + PASS (botão no topo à esquerda). 03/12/2026: os crediti saíram.
// O jogo é aberto: andar, personagem e roupas são grátis e sem conta (o boneco fica salvo no aparelho).
// O pass (pagamento único na Stripe: 30/90 dias, data/crediti.json "pass") libera veículos, a casa por dentro e por fora,
// villa e castello. Só para pagar o pass é preciso entrar com e-mail + código (sem senha); o @ pode ir junto no pagamento.
// Servidor: api/conto.php (sessão por cookie httpOnly).
import { PERFIL } from './storie.js';
import { EditorPersonaggio } from './personaggio.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem storage */ } };
const euro = v => `${Number(v).toFixed(2).replace('.', ',')} €`;
const NOVITA = 'pass-v1';
const dataIt = iso => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

export class Conto {
  constructor(D, ui) {
    this.D = D; this.ui = ui;
    this.p = null;              // perfil (null = fora)
    this.cfg = null;            // data/crediti.json (catálogo, móveis, roupas, pass)
    this.email = '';            // e-mail digitado (passo do código)
    this.passo = 'email';
    this.scelta = null;         // oferta do pass escolhida antes de entrar
    this.editor = new EditorPersonaggio(ui, this);
    this.bt = $('#mio-conto');
    this.bt.onclick = () => this.apri();
    this.bt.classList.toggle('novita', ler('conto_visto') !== NOVITA);
    this.desenharBotao();
    this.iniciar();
  }

  async iniciar() {
    const v = document.querySelector('meta[name="versione"]')?.content ?? '';
    // 04/12: espera o crediti.json antes de abrir (#conto direto mostrava "le pass arrive bientôt" sem os preços)
    const cfg = fetch(`data/crediti.json?v=${v}`).then(r => r.json()).then(j => { this.cfg = j; }).catch(() => {});
    try { this.p = (await this.api('io')).profilo; } catch { this.p = null; }
    await cfg;
    await this.depoisDeEntrar(location.hash === '#conto' || location.hash === '#pass');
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

  // ---------- personagem: grátis, sem conta (salvo no aparelho; com conta também no servidor) ----------
  get pg() {
    if (this.p?.pg) return this.p.pg;
    try { return JSON.parse(ler('pg') ?? 'null'); } catch { return null; }
  }
  async salvaPg(pg) {
    gravar('pg', JSON.stringify(pg));
    if (this.p) { try { this.p = (await this.api('personaggio', { pg })).profilo; } catch { /* fica no aparelho */ } }
  }
  // @ da casa de quem joga: a conta ligada, senão o @ que a pessoa procurou no mapa
  get miaConta() { return this.p?.conta ?? (this.D.porConta.has(this.ui.minha) ? this.ui.minha : null); }

  // ---------- pass ----------
  get offerte() { return this.cfg?.pass?.offerte ?? []; }
  get passAperto() { return !!this.cfg?.pass?.aperto && this.offerte.some(o => o.checkout); }
  passAttivo() { return !!this.p?.pass?.attivo; }
  giorniPass() { const f = this.p?.pass?.fino; return f ? Math.max(0, Math.ceil((new Date(f) - Date.now()) / 864e5)) : 0; }

  async depoisDeEntrar(abrir) {
    this.desenharBotao();
    if (this.p?.proprietario) { await this.ui.decori?.ricaricaProprieta(); if (abrir) this.apri(); return; }   // dono: sem @ automático nos jogos
    if (this.p?.conta && this.ui.missioni && !this.ui.missioni.conta && this.D.porConta.has(this.p.conta)) this.ui.missioni.conta = this.p.conta;
    if (abrir) this.apri();
  }

  desenharBotao() {
    const g = this.giorniPass();
    this.bt.innerHTML = this.passAttivo() ? `⭐ <b>${this.p.proprietario ? 'Pass' : `${g} ${g === 1 ? 'jour' : 'jours'}`}</b>` : '⭐ <b>Pass</b>';
    this.bt.setAttribute('aria-label', this.passAttivo() ? 'Ton pass' : 'Pass : maison et véhicules');
    this.bt.classList.toggle('dentro', this.passAttivo());
  }

  // ---------- telas ----------
  apri() {
    gravar('conto_visto', NOVITA); this.bt.classList.remove('novita');
    if (location.hash !== '#conto') history.replaceState(null, '', '#conto');
    const login = !this.p && this.scelta;   // escolheu uma oferta sem conta: entra para pagar
    this.ui.abrir(this.p ? this.htmlConta() : login ? this.htmlEntra() : this.htmlPass(), null);
    if (login) {
      const foco = $(this.passo === 'email' ? '#ct-email' : '#ct-cod');
      if (foco) setTimeout(() => foco.focus(), 50);
    }
    $('#ct-email')?.addEventListener('keydown', e => { if (e.key === 'Enter') this.azione({ dataset: { ct: 'codice' } }); });
    $('#ct-cod')?.addEventListener('input', e => { if (e.target.value.replace(/\D/g, '').length === 6) this.azione({ dataset: { ct: 'entra' } }); });
    $('#ct-conta')?.addEventListener('keydown', e => { if (e.key === 'Enter') this.azione({ dataset: { ct: 'collega' } }); });
    if (this.p && this.scelta) setTimeout(() => this.mostraPaga(), 80);
  }
  // abre na parte do pass (veículo, casa, villa… tocados sem pass); motivo = o que a pessoa queria
  apriPass(motivo = '', da = 'altro') {
    this._da = da; this._motivo = motivo; this.traccia('pass_apre', '', da);
    this.apri();
    setTimeout(() => $('#ct-pass')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }
  apriRicarica(msg = '', da = 'altro') { this.apriPass(msg, da); }   // nome antigo (chamadas velhas)

  vantaggi() {
    return `<div class="ct-vantaggi">
      <div>🆓 <b>Gratuit pour tous :</b> promène-toi, crée ton personnage et change de vêtements quand tu veux</div>
      <div>⭐ <b>Avec le pass :</b></div>
      <div>🚲 Vélo, 🛵 scooter, 🚗 voiture et 🏎️ sportive : voyage d’une ville à l’autre</div>
      <div>🛋️ <b>Ta maison dedans :</b> 5 pièces et ${(this.cfg?.mobili ?? []).length || 70} meubles</div>
      <div>🎨 <b>Ta maison dehors :</b> en or, néon, couleurs de l’équipe</div>
      <div>🏡 Villa avec piscine et 🏰 le château de ta région</div></div>`;
  }
  // os botões do pass (30/90 dias, Payment Links da Stripe)
  htmlOfferte() {
    if (!this.passAperto) return `<div class="ct-prima">⭐ <b>Le pass arrive bientôt !</b><small>En attendant, promène-toi et crée ton personnage : tout est gratuit.</small></div>`;
    const bt = this.offerte.filter(o => o.checkout).map(o => `<button data-ct="offerta" data-off="${o.id}" class="${this.scelta === o.id ? 'scelto' : ''}">${o.etichetta ? `<i>${esc(o.etichetta)}</i>` : ''}<b>${o.giorni} jours</b><span>${euro(o.prezzo)}</span><u>${euro(o.prezzo / o.giorni).replace(' €', '')} € par jour</u></button>`).join('');
    return `<div class="ct-pacchi">${bt}</div>
      <div class="ct-fiducia">🔒 Paiement sécurisé avec Stripe · 💳 Carte bancaire, Apple Pay, Google Pay<br>⚡ Actif tout de suite · 🧾 Reçu par e-mail · 🔁 Aucun renouvellement automatique</div>
      <p class="ct-mini">Paiement unique : à la fin des jours, ta maison redevient normale sur la carte, mais tout ce que tu as meublé reste enregistré et revient quand tu renouvelles. Mineur ? Demande d’abord à un parent. Le pass ne donne ni points, ni votes, ni mandats.</p>`;
  }
  htmlPass() {
    return `<h2>⭐ Pass · maison et véhicules</h2>
      <div class="sub">${this._motivo ? esc(this._motivo) : 'Le jeu est gratuit. Le pass débloque ta maison et les véhicules.'}</div>
      ${this.vantaggi()}
      <div class="ms-card"><span class="ms-ic">🧍</span><div class="ms-tx"><b>Ton personnage</b><small>Gratuit, sans compte</small></div><button data-ct="personaggio">${this.pg ? 'Modifier' : 'Créer'}</button></div>
      <h3 class="ct-h" id="ct-pass">⭐ Choisis ton pass</h3>
      ${this.htmlOfferte()}
      <p class="nota">Tu as déjà le pass ? <button class="ct-link" data-ct="login">Connecte-toi avec ton e-mail</button> · <a href="termini.html" class="link">Règles du pass</a></p>`;
  }
  htmlEntra() {
    const o = this.offerte.find(x => x.id === this.scelta);
    const cosa = o ? `<div class="ct-prima">⭐ <b>Pass ${o.giorni} jours · ${euro(o.prezzo)}</b><small>Connecte-toi avec ton e-mail : c’est là qu’arrive le reçu, et il sert pour meubler ta maison.</small></div>` : '';
    if (this.passo === 'codice') return `<h2>📩 Regarde tes e-mails</h2>
      <div class="sub">On a envoyé un code à 6 chiffres à <b>${esc(this.email)}</b></div>
      <div class="ms-campo ct-cod"><input id="ct-cod" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456" aria-label="Code"></div>
      <div class="bottoni"><button data-ct="entra">✅ Valider</button><button class="sec" data-ct="indietro">✏️ Changer d’e-mail</button></div>
      <div class="ct-sicuro">⏳ Il peut arriver au bout de <b>1–2 minutes</b>. Regarde aussi dans les <b>Spams</b> et les <b>Promotions</b>. Le code est valable 30 minutes : si tu en reçois deux, les deux fonctionnent.</div>
      <p class="nota">Toujours rien ? <button class="ct-link" data-ct="codice" id="ct-rimanda">Renvoie-le-moi</button></p>`;
    return `<h2>👤 Connecte-toi avec ton e-mail</h2>
      <div class="sub">On t’envoie un code. Pas de mot de passe à retenir.</div>
      ${cosa}
      <div class="ms-campo"><input id="ct-email" type="email" autocomplete="email" inputmode="email" placeholder="ton.adresse@email.fr" value="${esc(this.email)}" aria-label="E-mail"></div>
      <div class="bottoni"><button data-ct="codice">📩 Envoie-moi le code</button><button class="sec" data-ct="annulla">Retour</button></div>
      <div class="ct-sicuro">🔒 <b>Connexion sécurisée sans mot de passe :</b> personne ne peut entrer sans le code qui arrive sur ton e-mail.</div>
      <p class="nota">On utilise ton e-mail uniquement pour te connecter et pour les reçus. <a href="privacy.html#account" class="link">Confidentialité</a> · <a href="termini.html" class="link">Règles du pass</a></p>`;
  }

  htmlConta() {
    const p = this.p, g = this.giorniPass();
    let stato;
    if (p.proprietario) stato = `<div class="ms-codice">🛠️ <b>Compte du propriétaire</b> (test) : pass toujours actif, pas d’e-mail.
        Villa, château et maison avec intérieur restent à toi seul : ils ne touchent pas la maison du joueur.
        <br>Maison en test : <b>${p.conta ? `@${esc(p.conta)}` : 'aucune'}</b></div>`;
    else if (this.passAttivo()) stato = `<div class="ct-saldo"><b>⭐ ${g}</b><span>${g === 1 ? 'jour' : 'jours'} de pass · jusqu’au ${dataIt(p.pass.fino)}</span></div>`;
    else stato = `<div class="ct-prima">⭐ <b>${p.pass?.fino ? `Ton pass s’est terminé le ${dataIt(p.pass.fino)}` : 'Tu n’as pas encore le pass'}</b><small>${p.pass?.fino ? 'Ta maison meublée est enregistrée : elle revient dès que tu renouvelles.' : 'Débloque ta maison dedans et dehors, et les véhicules.'}</small></div>`;
    let ig;
    if (p.proprietario) ig = `<div class="ms-chi"><label for="ct-conta">Teste avec la maison de n’importe quel @ (le joueur ne perd rien)</label>
        <div class="ms-campo"><span>@</span><input id="ct-conta" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="nom_instagram" value=""></div>
        <div class="bottoni"><button data-ct="collega">Utiliser cette maison</button></div></div>`;
    else if (p.conta) ig = `<div class="ms-ok">📸 Ta maison : <b>@${esc(p.conta)}</b>${this.passAttivo() ? ' <button class="ct-link" data-ct="miacasa">🔑 Entrer</button>' : ''}</div>`;
    else if (p.attesa) ig = `<div class="ms-codice">📸 Pour relier <b>@${esc(p.attesa.conta)}</b>, commente ce code sous un de nos posts Instagram :<br>
        <span class="cod">${esc(p.attesa.codice)}</span><br><small>Le robot lit les commentaires par tours : en général, ça prend <b>quelques heures</b>. Ensuite, ton compte se relie tout seul.</small>
        <button data-ct="copia">📋 Copier le code et ouvrir Instagram</button></div>
        <div class="bottoni"><button class="sec" data-ct="io">🔄 Vérifier</button><button class="sec" data-ct="scollega">✏️ Changer de @</button></div>`;
    else if (this.passAttivo()) ig = `<div class="ms-chi"><label for="ct-conta">📸 Relie ton Instagram pour meubler ta maison</label>
        <div class="ms-campo"><span>@</span><input id="ct-conta" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="ton_nom" value="${esc(p.pass?.conta ?? this.ui.minha ?? '')}"></div>
        <div class="bottoni"><button data-ct="collega">Relier</button></div><small class="ct-mini">Il faut une maison sur la carte avec ce nom.</small></div>`;
    else ig = '';
    const paga = `<div class="ct-paga" id="ct-paga" hidden><div class="ct-paga-tit"></div>
      ${p.conta || p.proprietario ? '' : `<div class="ms-chi"><label for="ct-pass-conta">🏠 Ta maison sur la carte (ton @ Instagram)</label>
        <div class="ms-campo"><span>@</span><input id="ct-pass-conta" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="ton_nom" value="${esc(p.attesa?.conta ?? p.pass?.conta ?? this.ui.minha ?? '')}"></div>
        <small class="ct-mini">Comme ça, ta maison se débloque dès que tu paies. Tu peux le laisser vide et la relier plus tard.</small></div>`}
      <label class="ct-subito"><input type="checkbox" id="ct-subito"> ⚡ Je veux le pass tout de suite. Je reconnais qu’une fois activé, je renonce à mon droit de rétractation (en cas de remboursement, le pass est retiré).</label>
      <button data-ct="paga" class="ct-paga-btn"></button></div>`;
    return `<h2>⭐ Ton pass</h2><div class="sub">${esc(p.email)}</div>
      ${stato}${ig}
      <div class="ms-card"><span class="ms-ic">🧍</span><div class="ms-tx"><b>Ton personnage</b><small>Vêtements et accessoires : tout est gratuit</small></div><button data-ct="personaggio">${this.pg ? 'Modifier' : 'Créer'}</button></div>
      ${p.proprietario ? '' : `<h3 class="ct-h" id="ct-pass">⭐ ${this.passAttivo() ? 'Ajouter des jours' : 'Choisis ton pass'}</h3>
      ${this._motivo ? `<div class="ct-serve">${esc(this._motivo)}</div>` : ''}
      ${this.passAttivo() ? '' : this.vantaggi()}
      ${this.htmlOfferte()}${paga}`}
      <div class="bottoni"><button class="sec" data-ct="esci">Se déconnecter</button><button class="sec" data-ct="esci_tutti">🔒 Se déconnecter de tous les appareils</button></div>
      <p class="nota"><a href="termini.html" class="link">Règles du pass</a></p>`;
  }
  // oferta escolhida (com conta): mostra o resumo, o @ e o quadradinho de consenso
  mostraPaga() {
    const o = this.offerte.find(x => x.id === this.scelta), box = $('#ct-paga');
    if (!o || !box) return;
    document.querySelectorAll('.ct-pacchi button').forEach(b => b.classList.toggle('scelto', b.dataset.off === o.id));
    box.querySelector('.ct-paga-tit').innerHTML = `⭐ <b>Pass ${o.giorni} jours</b> · <b>${euro(o.prezzo)}</b>${this.passAttivo() ? `<small>s’ajoute à tes ${this.giorniPass()} jours</small>` : ''}`;
    box.querySelector('.ct-paga-btn').textContent = `🔒 Payer ${euro(o.prezzo)} avec Stripe`;
    box.classList.remove('avviso');
    box.hidden = false;
    setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  }

  // castelo da região da casa do @: { regione, chi } (chi = dono, se já for de outra pessoa)
  castelloMio() {
    const c = this.D.porConta.get(this.p?.conta); if (!c) return null;
    const r = this.D.luoghi[c.luogo].regione, x = this.ui.decori?.prop?.castelli?.[r.cod];
    return { regione: r.nome.split('/')[0], chi: x?.conta && x.conta !== this.p.conta ? x.conta : null };
  }
  // contador do funil (api/conto.php "traccia"): nunca atrapalha o jogo se falhar
  traccia(ev, pacco = '', da = '') {
    try { fetch('api/conto.php', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 'traccia', ev, pacco, da }) }).catch(() => {}); } catch { /* sem rede */ }
  }
  // tudo o que era "compra" passa por aqui: sem pass → abre o pass; com pass → já é seu (villa/castello: escolhe). true = pode usar
  async compra(item, nome, _prezzo = 0, dopo = '') {
    if (!this.passAttivo()) { this.apriPass(`${nome[0].toUpperCase()}${nome.slice(1)} : inclus dans le pass ⭐`, `p_${String(item).slice(0, 10)}`); return false; }
    if (item !== 'villa' && item !== 'castello') return true;
    if (!confirm(`Tu veux ${nome} ?${dopo ? `\n${dopo}` : ''}\n\nC’est inclus dans ton pass.`)) return false;
    try {
      this.p = (await this.api('compra', { item })).profilo;
      this.desenharBotao();
      this.ui.aviso(`🎉 ${nome} : c’est à toi !`);
      await this.ui.decori?.ricaricaProprieta();
      return true;
    } catch (e) { this.ui.aviso(e.message); return false; }
  }

  // ---------- ações (ui.js delega os cliques com data-ct) ----------
  async azione(t) {
    const a = t.dataset.ct;
    try {
      if (a === 'offerta') {
        this.scelta = t.dataset.off;
        this.traccia('pass_scelta', this.scelta, this._da ?? 'conto');
        if (!this.p) { this.passo = 'email'; this.apri(); return; }
        this.mostraPaga();
      } else if (a === 'login') { this.scelta = this.scelta ?? '-'; this.passo = 'email'; this.apri(); }
      else if (a === 'annulla') { this.scelta = null; this.passo = 'email'; this.apri(); }
      else if (a === 'codice') {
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
        if (this.scelta === '-') this.scelta = null;
        // o personagem feito sem conta vai junto para a conta
        const local = (() => { try { return JSON.parse(ler('pg') ?? 'null'); } catch { return null; } })();
        if (!this.p.pg && local) this.salvaPg(local);
        this.ui.aviso(this.passAttivo() ? '⭐ Content de te revoir ! Ton pass est actif.' : 'Bienvenue ! 🎉');
        await this.depoisDeEntrar(true);
      } else if (a === 'io') { this.p = (await this.api('io')).profilo; await this.depoisDeEntrar(true); if (!this.p?.conta) this.ui.aviso('Pas encore : le robot lit les commentaires par tours, ça peut prendre quelques heures.'); }
      else if (a === 'collega') {
        const c = ($('#ct-conta')?.value ?? '').trim().replace(/^@/, '').toLowerCase();
        if (!c) return this.ui.aviso('Écris ton nom Instagram.');
        this.p = (await this.api('collega', { conta: c })).profilo;
        await this.depoisDeEntrar(true);
      } else if (a === 'scollega') { this.p = (await this.api('scollega')).profilo; this.apri(); }
      else if (a === 'copia') {
        try { await navigator.clipboard.writeText(this.p.attesa.codice); this.ui.aviso('Code copié !'); } catch { this.ui.aviso(this.p.attesa.codice); }
        setTimeout(() => { location.href = `https://www.instagram.com/${PERFIL}/`; }, 900);
      } else if (a === 'personaggio') this.editor.apri();
      else if (a === 'accedi') this.apriPass();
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
        const id = t.dataset.item, x = (this.cfg?.catalogo ?? []).find(i => i.id === id);
        if (!x) return;
        const DOPO = { villa: 'Ta maison sur la carte devient une villa avec piscine.', castello: 'Ta maison devient le château de ta région. Un seul par région !' };
        const nome = id === 'castello' && this.castelloMio() ? `le Château de la région ${this.castelloMio().regione}` : x.nome;
        if (await this.compra(id, nome, 0, DOPO[id] ?? '')) {
          if (id === 'villa' || id === 'castello') { const c = this.D.porConta.get(this.p.conta); if (c) setTimeout(() => this.ui.casa(c), 600); }
        }
      }
      else if (a === 'paga') {
        // consentimento à execução imediata (Code de la consommation, L221-28): sem o quadradinho não abre o pagamento
        const o = this.scelta, da = this._da ?? 'conto', box = $('#ct-paga');
        if (!o) return;
        if (!$('#ct-subito')?.checked) {
          this.traccia('pass_senza', o, da);
          box?.classList.remove('avviso'); void box?.offsetWidth; box?.classList.add('avviso');
          return this.ui.aviso('☝️ Coche la case pour avoir le pass tout de suite.');
        }
        const conta = ($('#ct-pass-conta')?.value ?? '').trim().replace(/^@/, '').toLowerCase();
        t.disabled = true;
        try { const j = await this.api('pass', { offerta: o, conta, da, subito: true }); location.href = j.url; } finally { t.disabled = false; }
      }
      else if (a === 'esci_tutti') {
        if (!confirm('Tu veux te déconnecter de ton compte sur tous les téléphones et ordinateurs ? Pour revenir, il faudra un nouveau code par e-mail.')) return;
        await this.api('esci_tutti'); this.p = null; this.desenharBotao(); this.ui.fechar(); this.ui.aviso('🔒 Déconnecté de tous les appareils.');
      } else if (a === 'esci') { await this.api('esci'); this.p = null; this.desenharBotao(); this.ui.fechar(); this.ui.aviso('Tu es déconnecté de ton compte.'); }
    } catch (e) { this.ui.aviso(e.message); }
  }
}
