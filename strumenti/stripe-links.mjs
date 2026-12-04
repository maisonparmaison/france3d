// Cria na Stripe os produtos, preços e Payment Links da França e grava os links no site.
// A chave secreta fica só neste PC: config/stripe.json { "secret": "sk_test_..." } (fora do git, nunca vai para a hospedagem).
// Cada link leva metadata "prodotto"/"offerta" (lida por sito/api/stripe.php); o site acrescenta ?client_reference_id=<código>.
// Uso:
//   node strumenti/stripe-links.mjs                 cria o que falta (recargas, lojas, outdoors, sur mesure, decoração)
//   node strumenti/stripe-links.mjs --natale        também os links do Noël (locale/natale/links.json)
//   node strumenti/stripe-links.mjs --prezzo pieno  lojas pelo preço cheio (padrão: lancio = preço de lançamento)
//   node strumenti/stripe-links.mjs --lista         só mostra o que já foi criado
//   node strumenti/stripe-links.mjs --desativa-ricariche   desliga na Stripe os links das recargas de crediti (04/12)
// Rodar de novo não duplica: o que já existe (config/stripe-links-<test|live>.json) é reaproveitado.
// Chave sk_test_ = modo teste (cartão 4242 4242 4242 4242); sk_live_ = de verdade. Os links do modo em uso vão para o site.
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..');
const SITE = 'https://maisonparmaison.com';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const arqChave = path.join(RAIZ, 'config', 'stripe.json');
if (!fs.existsSync(arqChave)) { console.error(`falta ${arqChave} com { "secret": "sk_test_..." }`); process.exit(1); }
const CHAVE = JSON.parse(fs.readFileSync(arqChave, 'utf8')).secret ?? '';
if (!/^(sk|rk)_(test|live)_/.test(CHAVE)) { console.error('chave inválida em config/stripe.json (precisa começar com sk_test_, sk_live_, rk_test_ ou rk_live_)'); process.exit(1); }
const MODO = CHAVE.includes('_live_') ? 'live' : 'test';
const arqFeitos = path.join(RAIZ, 'config', `stripe-links-${MODO}.json`);
const feitos = fs.existsSync(arqFeitos) ? JSON.parse(fs.readFileSync(arqFeitos, 'utf8')) : {};
const lerJ = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8'));
const gravarJ = (f, o) => fs.writeFileSync(path.join(RAIZ, f), JSON.stringify(o, null, 2) + '\n');

// corpo form-urlencoded no formato da Stripe (a[b][0][c]=...)
function form(o, pre = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(o)) {
    const key = pre ? `${pre}[${k}]` : k;
    if (v === undefined || v === null) continue;
    if (typeof v === 'object') form(v, key, out); else out.append(key, String(v));
  }
  return out;
}
async function api(rota, corpo) {
  const r = await fetch(`https://api.stripe.com/v1/${rota}`, { method: 'POST', headers: { Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form(corpo) });
  const j = await r.json();
  if (!r.ok) throw new Error(`${rota}: ${j.error?.message ?? r.status}`);
  return j;
}

// trava: a chave tem que ser da conta Stripe da FRANÇA (o mesmo login tem a conta do UK)
{
  const r = await fetch('https://api.stripe.com/v1/account', { headers: { Authorization: `Bearer ${CHAVE}` } });
  const c = await r.json();
  if (!r.ok) { console.error(`Stripe recusou a chave: ${c.error?.message ?? r.status}`); process.exit(1); }
  const nomeConta = [c.settings?.dashboard?.display_name, c.business_profile?.name].filter(Boolean).join(' / ') || '(sem nome)';
  console.log(`conta Stripe: ${nomeConta} (${c.id}, país ${c.country ?? '?'})`);
  if (/uk\s*house|ukhousebyhouse|italia/i.test(nomeConta)) { console.error('ERRO: esta chave é da conta do UK/Itália. Use a chave da conta Maison par Maison. Nada foi criado.'); process.exit(1); }
  if (!/maison/i.test(nomeConta) && !args.includes('--conta-ok')) { console.error('ERRO: o nome da conta não tem "Maison". Confira no painel; se estiver certo, rode de novo com --conta-ok. Nada foi criado.'); process.exit(1); }
}

// ---------- o que vender ----------
const cred = lerJ('sito/data/crediti.json'), neg = lerJ('sito/data/negozio.json');
const fmt = n => n.toLocaleString('fr-FR');
const PREZZO = opt('--prezzo', 'lancio');
const TTC = ht => Math.round(ht * 1.2);   // negozio.json guarda HT; o link cobra TTC (TVA 20 %)
const volta = (hash = '') => ({ type: 'redirect', redirect: { url: `${SITE}/${hash}` } });
const msg = txt => ({ type: 'hosted_confirmation', hosted_confirmation: { custom_message: txt } });
const MSG_NEG = 'Merci ! Paiement reçu. Nous vérifions ton commerce et il apparaît sur la carte sous 24 heures. Reçu envoyé par e-mail.';
const itens = [];
// PASS (04/12): pagamento único, 30/90 dias (crediti.json pass.offerte; webhook: prodotto=pass, offerta=p30/p90)
for (const o of cred.pass?.offerte ?? []) itens.push({ chave: `pass.${o.id}`, nome: `Pass maison et véhicules · ${o.giorni} jours`, desc: 'Pass France Maison par Maison (carte 3D) : paiement unique, sans renouvellement automatique', cent: Math.round(o.prezzo * 100),
  meta: { prodotto: 'pass', offerta: o.id }, fim: volta('#conto'), grava: url => { o.checkout = url; } });
// recargas: fechadas desde 04/12 (o pass substituiu os crediti). --desativa-ricariche desliga os links na Stripe.
if (cred.ricarica_aperta) for (const p of cred.pacchi) itens.push({ chave: `crediti.${p.id}`, nome: `Recharge ${fmt(p.crediti)} crédits`, desc: 'Crédits pour France Maison par Maison (carte 3D)', cent: Math.round(p.prezzo * 100),
  meta: { prodotto: 'crediti', offerta: p.id }, fim: volta('#conto'), grava: url => { p.checkout = url; delete p.hotmart; } });
for (const pl of neg.piani) {
  for (const prod of ['negozio', 'cartellone']) {
    const ht = pl.prezzo[prod][PREZZO], nomeP = prod === 'negozio' ? 'Commerce' : 'Panneau publicitaire';
    itens.push({ chave: `${PREZZO}.${pl.id}.${prod}`, nome: `${nomeP} sur la carte · ${pl.nome} · ${neg.durata_giorni} jours`, desc: 'Espace publicitaire sur la carte 3D France Maison par Maison', cent: TTC(ht),
      meta: { prodotto: prod, piano: pl.id }, fim: msg(MSG_NEG), grava: url => { neg.checkout[pl.id][prod] = url; } });
  }
  if (neg.su_misura?.attivo) {
    const ht = pl.prezzo.negozio[PREZZO] + neg.su_misura.prezzo;
    itens.push({ chave: `${PREZZO}.${pl.id}.negozio_misura`, nome: `Commerce sur mesure sur la carte · ${pl.nome} · ${neg.durata_giorni} jours`, desc: 'Commerce + boutique sur mesure sur la carte 3D France Maison par Maison', cent: TTC(ht),
      meta: { prodotto: 'negozio_misura', piano: pl.id }, fim: msg(MSG_NEG), grava: url => { neg.checkout[pl.id].negozio_misura = url; } });
  }
}
if (neg.decora?.attivo) itens.push({ chave: 'decora', nome: `Maison décorée · ${neg.decora.giorni} jours`, desc: 'Décoration de maison sur la carte 3D France Maison par Maison', cent: neg.decora.prezzo,
  meta: { prodotto: 'decora' }, fim: volta(), grava: url => { neg.decora.checkout = url; } });
const natLinks = {};
if (args.includes('--natale')) {
  for (const [k, nome, cent, off] of [['negozio', 'Boutique de Noël sur la carte', 990, 'negozio'], ['negozio_rinnovo', 'Boutique de Noël sur la carte (renouvellement)', 790, 'negozio'],
    ['avvento', 'Calendrier de l’Avent · 1 jour', 1990, 'avvento'], ['sponsor', 'Sponsor officiel de Noël', 14900, 'sponsor']])
    itens.push({ chave: `natale.${k}`, nome, desc: 'Noël sur la carte 3D France Maison par Maison', cent, meta: { prodotto: 'natale', offerta: off }, fim: msg('Merci ! Paiement reçu : ton Noël s’active tout seul sur la carte dans quelques minutes.'), grava: url => { natLinks[k] = url; } });
}

if (args.includes('--lista')) {
  console.log(`modo ${MODO}`);
  for (const it of itens) console.log(`${feitos[it.chave] ? '✔' : '·'} ${it.chave.padEnd(32)} ${(it.cent / 100).toFixed(2).padStart(7)} €  ${feitos[it.chave]?.url ?? '(falta criar)'}`);
  process.exit(0);
}

if (args.includes('--desativa-ricariche')) {
  for (const [k, f] of Object.entries(feitos).filter(([k]) => k.startsWith('crediti.'))) {
    if (f.ativo === false) { console.log(`  = ${k} já desativado`); continue; }
    await api(`payment_links/${f.link}`, { active: false });
    f.ativo = false; f.desativado_em = new Date().toISOString();
    fs.writeFileSync(arqFeitos, JSON.stringify(feitos, null, 2));
    console.log(`  - ${k.padEnd(32)} desativado (${f.url})`);
  }
}

// ---------- cria o que falta ----------
console.log(`Stripe modo ${MODO} · ${itens.length} itens`);
for (const it of itens) {
  let f = feitos[it.chave];
  if (f && f.cent !== it.cent) { console.log(`  preço mudou em ${it.chave} (${f.cent} → ${it.cent}): cria link novo`); f = null; }
  if (!f) {
    // "progetto: fr" marca tudo como da França: se a conta Stripe for a mesma do UK, cada webhook só processa o seu
    it.meta = { progetto: 'fr', ...it.meta };
    const prod = await api('products', { name: it.nome, description: it.desc, metadata: it.meta });
    const preco = await api('prices', { product: prod.id, currency: 'eur', unit_amount: it.cent, tax_behavior: 'inclusive' });
    const link = await api('payment_links', {
      line_items: { 0: { price: preco.id, quantity: 1 } }, metadata: it.meta, after_completion: it.fim,
      billing_address_collection: 'auto', tax_id_collection: { enabled: true },
      payment_intent_data: { metadata: it.meta, description: it.nome },
    });
    f = feitos[it.chave] = { url: link.url, link: link.id, preco: preco.id, prodotto: prod.id, cent: it.cent, em: new Date().toISOString() };
    fs.writeFileSync(arqFeitos, JSON.stringify(feitos, null, 2));
    console.log(`  + ${it.chave.padEnd(32)} ${(it.cent / 100).toFixed(2).padStart(7)} €  ${link.url}`);
  }
  it.grava(f.url);
}
gravarJ('sito/data/crediti.json', cred);
gravarJ('sito/data/negozio.json', neg);
if (Object.keys(natLinks).length) {
  fs.mkdirSync(path.join(RAIZ, 'locale', 'natale'), { recursive: true });
  gravarJ('locale/natale/links.json', natLinks);
}
console.log(`ok: links (${MODO}) gravados em sito/data/crediti.json e negozio.json${Object.keys(natLinks).length ? ' e locale/natale/links.json' : ''}.`);
if (MODO === 'test') console.log('Modo TESTE: pague com o cartão 4242 4242 4242 4242. Antes de lançar, rode de novo com a chave sk_live_.');
