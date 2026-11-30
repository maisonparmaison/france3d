// Resolvedor: texto livre de um comentário -> commune oficial (código INSEE).
// Ex.: "Je suis de Saint-Étienne (42) 🔥" -> 42218 · "Lyon 69" -> 69123 · "75011" -> 75056 (Paris).
// Confirmações aceitas: número do département ("69", "(69)", "2A"), nome do département ("Rhône"), código postal
// ("69001") e região ("Bretagne", "PACA"). Sem certeza, devolve istat null e o motivo (o campo se chama "istat" por
// compatibilidade com o motor herdado da Itália; o valor é o código INSEE).
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..');

export const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[’'`´]/g, ' ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

// artigos e preposições: ignorados ao comparar nomes ("Boulogne-sur-Mer" = "boulogne mer")
const STOP = new Set('de du des d l la le les et a au aux en sur sous les lez pres the of'.split(' '));
// palavras comuns que não devem virar cidade por aproximação
const COMUNS = new Set(('je suis j habite habitant habitante viens vient venu venue originaire origine ici moi nous on vive vivent ' +
  'ville village bourg region departement dept dpt commune pays coin quartier banlieue centre secteur cote ' +
  'salut bonjour bonsoir coucou hello merci svp stp please oui non trop tres super genial grand grande petit petite ' +
  'nord sud est ouest ile mer montagne lac riviere fleuve plage campagne foret ' +
  'france french francais francaise love amour team force allez go top premier premiere encore toujours aussi avec pour ' +
  'mon ma mes ton ta notre votre maison maisons maisonnette ' +
  // vocabulário do próprio jogo
  'tour villa chateau mairie maire president presidente depute deputee senateur conseiller points point niveau carte ' +
  'story stories feu derby vote votez votre tag taguer abonne abonnee like follow merci jeu jouer').split(' '));
// communes cujo nome é uma palavra comum: só valem com confirmação (département/CEP/região) ou sozinhas com maiúscula
const COMUNI_PAROLE = new Set(('y eu us bu oo ri gy ay by vic mer vers sens orange tours nice vienne die bourg ville plus lot gap grand ' +
  'pont mont port val champ bois rue bar condom moi toi oui non lez la le cannes biere bonne belle plan bourges').split(' '));

// nomes estrangeiros, apelidos e escritas muito citadas -> nome oficial da commune (null = não é commune do mapa)
const ALIAS = {
  paname: 'Paris', 'paris city': 'Paris', marseilles: 'Marseille', lyons: 'Lyon', dunkirk: 'Dunkerque', strasburg: 'Strasbourg',
  strassburg: 'Strasbourg', aix: 'Aix-en-Provence', clermont: 'Clermont-Ferrand', charleville: 'Charleville-Mézières',
  // 30/11: nomes curtos usados no 1º reel (a commune oficial tem nome composto)
  chamonix: 'Chamonix-Mont-Blanc', cherbourg: 'Cherbourg-en-Cotentin', brive: 'Brive-la-Gaillarde', ballancourt: 'Ballancourt-sur-Essonne',
  'la reunion': null, reunion: null, guadeloupe: null, martinique: null, guyane: null, mayotte: null, tahiti: null,
  monaco: null, belgique: null, suisse: null, luxembourg: null, quebec: null,
};

// apelidos de regiões (a região só confirma, não escolhe sozinha a cidade)
const REG_EXTRA = {
  11: ['idf', 'ile de france', 'region parisienne'], 24: ['centre val de loire'], 27: ['bourgogne', 'franche comte', 'bfc'],
  28: ['normandy', 'basse normandie', 'haute normandie'], 32: ['hdf', 'picardie', 'nord pas de calais', 'ch ti', 'chti'],
  44: ['alsace', 'lorraine', 'champagne', 'champagne ardenne'], 52: ['pays de loire', 'pdl'], 53: ['brittany', 'bzh', 'breizh'],
  75: ['aquitaine', 'limousin', 'poitou', 'poitou charentes', 'pays basque'], 76: ['languedoc', 'roussillon', 'midi pyrenees', 'occitanie'],
  84: ['auvergne', 'rhone alpes', 'aura'], 93: ['paca', 'provence', 'cote d azur', 'region sud'], 94: ['corsica', 'corse'],
};

const distancia = (a, b, max) => {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i), ant2 = null;
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let melhor = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (ant2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], ant2[j - 2] + 1);
      melhor = Math.min(melhor, cur[j]);
    }
    if (melhor > max) return max + 1;
    ant2 = ant; ant = cur;
  }
  return ant[b.length];
};
// département de um código postal (20xxx = Córsega: 200-201 Corse-du-Sud, 202-206 Haute-Corse)
const depDoCep = cp => (cp.startsWith('20') ? (cp < '20200' ? '2A' : '2B') : cp.slice(0, 2));

export class Risolutore {
  constructor() {
    const { dados } = JSON.parse(fs.readFileSync(path.join(RAIZ, 'sito', 'data', 'comuni.json'), 'utf8'));
    const geo = JSON.parse(fs.readFileSync(path.join(RAIZ, 'sito', 'data', 'geo.json'), 'utf8'));
    this.cep = JSON.parse(fs.readFileSync(path.join(RAIZ, 'strumenti', 'dati', 'codes-postaux.json'), 'utf8'));
    this.prov = geo.dipartimenti;   // "69" -> "Rhône" (nome mantido por compatibilidade)
    this.comuni = new Map(dados.map(([istat, nome, sigla, reg, , , pop]) => [istat, { istat, nome, sigla, reg, pop }]));
    this.porNome = new Map();
    for (const c of [...this.comuni.values()].sort((a, b) => a.pop - b.pop)) this.porNome.set(c.nome, c);   // homônimo: fica o maior
    this.idx = new Map();
    this.fuzzy = new Map();
    const add = (k, istat, paraFuzzy = false) => {
      if (!k) return;
      for (const chave of k.includes(' ') ? [k, k.replace(/ /g, '')] : [k]) {   // também escrito junto: "saintetienne"
        if (!this.idx.has(chave)) this.idx.set(chave, new Set());
        this.idx.get(chave).add(istat);
      }
      if (paraFuzzy && k.length >= 5) { const p = k[0]; if (!this.fuzzy.has(p)) this.fuzzy.set(p, new Set()); this.fuzzy.get(p).add(k); }
    };
    for (const c of this.comuni.values()) {
      const toks = norm(c.nome).split(' ');
      const sem = toks.filter(t => !STOP.has(t));
      add(toks.join(' '), c.istat, true);
      add(sem.join(' '), c.istat, true);
      // Saint/Sainte -> St/Ste/S (como se escreve nos comentários)
      const ab = { saint: ['st', 's'], sainte: ['ste', 'st'], saints: ['sts'], saintes: ['stes'] }[toks[0]];
      if (ab) for (const a of ab) { add([a, ...toks.slice(1)].join(' '), c.istat); add([a, ...sem.slice(1)].join(' '), c.istat); }
    }
    this.alias = new Map();
    for (const [k, nome] of Object.entries(ALIAS)) this.alias.set(k, nome ? this.porNome.get(nome)?.istat ?? null : null);
    this.regioni = new Map();
    for (const r of geo.regioni) {
      this.regioni.set(norm(r.nome), r.cod);
      for (const n of REG_EXTRA[r.cod] ?? []) this.regioni.set(n, r.cod);
    }
    // nomes dos départements ("rhone", "bouches du rhone", "seine saint denis") -> código
    this.dipNome = new Map();
    for (const [cod, nome] of Object.entries(this.prov)) { const n = norm(nome); this.dipNome.set(n, cod); this.dipNome.set(n.split(' ').filter(t => !STOP.has(t)).join(' '), cod); }
    // "capoluogo" = maior commune de cada département (citada junto com outra cidade dele, funciona como département)
    const maior = new Map();
    for (const c of this.comuni.values()) if (!maior.has(c.sigla) || c.pop > maior.get(c.sigla).pop) maior.set(c.sigla, c);
    this.capoluogo = new Set([...maior.values()].map(c => c.istat));
    this.cache = new Map();
  }

  risolvere(testo) {
    const k = testo ?? '';
    if (this.cache.has(k)) return this.cache.get(k);
    const r = this._risolvere(k);
    if (this.cache.size < 200000) this.cache.set(k, r);
    return r;
  }

  _risolvere(testo) {
    const limpo = testo.replace(/https?:\/\/\S+/g, ' ').replace(/@[\w.]+/g, ' ').replace(/#[\w]+/g, ' ')
      .replace(/(\p{L}{3,})(\d{5}|\d{2})(?!\d)/gu, '$1 $2');   // número colado no nome: "brest29" = "brest 29"
    // códigos postais (5 dígitos) e números de département ("69", "(69)", "2A", "13e"? não: só 2 dígitos ou 2A/2B isolados)
    const ceps = new Set(), cepIds = new Set(), siglas = new Set();
    for (const m of limpo.matchAll(/(?:^|[^\d])(\d{5})(?!\d)/g)) if (this.cep[m[1]]) { ceps.add(m[1]); this.cep[m[1]].forEach(id => cepIds.add(id)); siglas.add(depDoCep(m[1])); }
    for (const m of limpo.matchAll(/(?:^|[\s,(\-/])(\d{2}|2[ABab])(?=$|[\s,)\.!\-/])/g)) { const d = m[1].toUpperCase(); if (this.prov[d]) siglas.add(d); }
    const toks = norm(limpo).split(' ').filter(Boolean);
    if (!toks.length) return { istat: null, motivo: 'vuoto' };
    const originais = limpo.split(/[^\p{L}\p{N}']+/u).filter(Boolean);
    const maiuscula = t => originais.some(o => norm(o) === t && /^\p{Lu}/u.test(o));
    const numero = t => /^\d+$/.test(t);
    const significativos = toks.filter(t => !STOP.has(t) && !COMUNS.has(t) && !numero(t)).length;

    const regs = new Set(), achados = [], usadoRegiao = new Set();
    for (let n = Math.min(6, toks.length); n >= 1; n--) {
      for (let i = 0; i + n <= toks.length; i++) {
        const g = toks.slice(i, i + n), k1 = g.join(' '), k2 = g.filter(t => !STOP.has(t)).join(' ');
        if (!k2 || g.every(numero)) continue;
        const reg = this.regioni.get(k1) ?? this.regioni.get(k2);
        if (reg) { regs.add(reg); for (let j = i; j < i + n; j++) usadoRegiao.add(j); }
        const dep = this.dipNome.get(k1) ?? this.dipNome.get(k2);
        if (dep && n >= 1) { siglas.add(dep); for (let j = i; j < i + n; j++) usadoRegiao.add(j); }
        let ids = this.idx.get(k1) ?? this.idx.get(k2) ?? (n > 1 ? this.idx.get(g.join('')) : null), tipo = 'esatto';
        const al = this.alias.has(k1) ? this.alias.get(k1) : this.alias.has(k2) ? this.alias.get(k2) : undefined;
        if (al !== undefined) { ids = al ? new Set([al]) : null; tipo = 'alias'; if (!al) return { istat: null, motivo: 'fuori_mappa' }; }
        if (ids) achados.push({ ids: [...ids], ini: i, fim: i + n, peso: k2.split(' ').length, tipo });
      }
    }
    // remove achados contidos em outros maiores; remove nomes que só são a região/département ("Vendée", "Savoie")
    let cand = achados.filter(a => !achados.some(b => b !== a && b.ini <= a.ini && b.fim >= a.fim && b.fim - b.ini > a.fim - a.ini));
    const confirma = c => (regs.size && regs.has(c.reg)) || (siglas.size && siglas.has(c.sigla)) || cepIds.has(c.istat);
    // ("Paris" é commune e département: fica, porque a commune está no département citado; "l'Aube" não vira a commune Aube da Moselle)
    cand = cand.filter(a => {
      const soRegiao = Array.from({ length: a.fim - a.ini }, (_, k) => a.ini + k).every(j => usadoRegiao.has(j));
      return !soRegiao || a.ids.some(id => confirma(this.comuni.get(id)));
    });
    // palavras comuns / communes minúsculas sozinhas exigem confirmação
    cand = cand.filter(a => {
      if (a.peso > 1 || a.tipo === 'alias') return true;
      const t = toks[a.ini], cs = a.ids.map(id => this.comuni.get(id));
      if (cs.some(confirma)) return true;
      if (COMUNI_PAROLE.has(t) || COMUNS.has(t)) return maiuscula(t) && significativos <= 2;
      if (Math.max(...cs.map(c => c.pop)) < 3000) return maiuscula(t) || significativos <= 2;
      return true;
    });

    if (!cand.length) {
      // só o código postal: se ele é de uma commune só, é ela ("75011" -> Paris)
      if (cepIds.size === 1) { const id = [...cepIds][0]; return { istat: id, nome: this.comuni.get(id).nome, motivo: 'cap' }; }
      const f = this.aproximar(toks, regs, siglas, cepIds, maiuscula, significativos, 1, usadoRegiao);
      if (f) return f;
      return { istat: null, motivo: regs.size || siglas.size ? 'solo_regione' : 'nessuna_citta' };
    }

    // filtra por département/CEP/região mencionados
    for (const a of cand) {
      const ok = a.ids.filter(id => confirma(this.comuni.get(id)));
      a.consistente = (regs.size || siglas.size || cepIds.size) ? ok.length > 0 : true;
      if (ok.length) a.ids = ok;
    }
    // a maior cidade do département citada junto com outra do mesmo département funciona como "département"
    if (cand.length > 1) {
      const outros = cand.filter(a => !(a.ids.length === 1 && this.capoluogo.has(a.ids[0]) && cand.some(b => b !== a && b.ids.some(id => this.comuni.get(id).sigla === this.comuni.get(a.ids[0]).sigla))));
      if (outros.length) cand = outros;
    }
    cand.sort((a, b) => (b.consistente - a.consistente) || (b.peso - a.peso) || (a.ini - b.ini));
    const top = cand[0];
    // a cidade exata não bate com o département citado ("Moutiers 73" achou outra): tenta aproximar dentro dele
    if (!top.consistente) {
      const f = this.aproximar(toks, regs, siglas, cepIds, maiuscula, significativos, 1, usadoRegiao);
      if (f) return f;
    }
    // sobrou palavra ao lado do nome achado ("Saint Jean de Luzz" achou só um pedaço): tenta um nome mais longo por aproximação
    const sobra = toks.filter((t, j) => !STOP.has(t) && !COMUNS.has(t) && !numero(t) && !usadoRegiao.has(j) && !(j >= top.ini && j < top.fim)).length;
    if (sobra > 0 && top.tipo !== 'alias') {
      const f = this.aproximar(toks, regs, siglas, cepIds, maiuscula, significativos, top.peso + 1, usadoRegiao);
      if (f && !top.ids.includes(f.istat)) return f;
    }
    const distintos = new Set(cand.filter(a => a.consistente === top.consistente && a.peso === top.peso).flatMap(a => a.ids));
    let ids = top.ids;
    if (ids.length > 1) {
      const cs = ids.map(id => this.comuni.get(id)).sort((a, b) => b.pop - a.pop);
      if (cs[0].pop >= 4 * cs[1].pop) ids = [cs[0].istat];
      else return { istat: null, motivo: 'omonimo', candidati: cs.map(c => `${c.nome} (${c.sigla})`) };
    }
    return { istat: ids[0], nome: this.comuni.get(ids[0]).nome, motivo: distintos.size > 1 ? 'piu_citta' : top.tipo };
  }

  // aproximação por erro de digitação: dos nomes mais longos (4 palavras) para os mais curtos
  aproximar(toks, regs, siglas, cepIds = new Set(), maiuscula = () => true, significativos = 1, minPalavras = 1, regiao = new Set()) {
    const confirmado = regs.size || siglas.size || cepIds.size;
    for (let n = Math.min(4, toks.length); n >= 1; n--) {
      let melhor = null, md = Infinity, empate = false;
      for (let i = 0; i + n <= toks.length; i++) {
        const idxs = Array.from({ length: n }, (_, j) => i + j);
        if (idxs.every(j => regiao.has(j))) continue;
        const g = idxs.map(j => toks[j]).filter(t => !STOP.has(t));
        if (g.length < minPalavras || g.some(t => COMUNS.has(t) || /^\d+$/.test(t))) continue;
        // só com alguma confiança: département/CEP/região citado, maiúscula ou comentário curto
        if (!confirmado && !maiuscula(g[0]) && significativos > 2) continue;
        const k = g.join(' ');
        if (k.length < 5) continue;
        const max = k.length >= 9 ? 2 : 1;
        for (const chave of this.fuzzy.get(k[0]) ?? []) {
          const d = distancia(k, chave, max);
          if (d > max) continue;
          let ids = [...this.idx.get(chave)];
          if (confirmado) ids = ids.filter(id => { const c = this.comuni.get(id); return regs.has(c.reg) || siglas.has(c.sigla) || cepIds.has(id); });
          if (!ids.length) continue;
          if (d < md) { md = d; melhor = ids; empate = false; } else if (d === md && ids.some(id => !melhor.includes(id))) empate = true;
        }
      }
      if (empate) return null;
      if (melhor) return melhor.length > 1 ? null : { istat: melhor[0], nome: this.comuni.get(melhor[0]).nome, motivo: 'fuzzy' };
    }
    return null;
  }
}

// "vote @fulano" / "je vote pour fulano" / "votez x" -> conta votada
export function estrairVoto(testo) {
  const m = (testo ?? '').match(/\bvot(?:e|es|ez|o|a)\b\s*(?:pour\s+|per\s+)?@?([a-z0-9._]{2,30})/i);
  if (!m) return null;
  const v = m[1].toLowerCase().replace(/\.$/, '');
  return ['moi', 'toi', 'lui', 'elle', 'nous', 'vous', 'eux', 'pour', 'ma', 'mon', 'la', 'le', 'les'].includes(v) ? null : v;
}
export const estrairTags = testo => [...new Set([...(testo ?? '').matchAll(/@([a-zA-Z0-9._]{1,30})/g)].map(m => m[1].toLowerCase().replace(/\.$/, '')))];
