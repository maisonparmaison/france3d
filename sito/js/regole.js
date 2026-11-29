// Regras do jogo. Compartilhado entre o site e os scripts Node (sem DOM).
export const REGOLE = {
  versao: 'regle-1.0',
  // mecenate/misura: quem compra um negócio no mapa; decoro: casa decorada (paga), só enquanto a decoração está ativa.
  // Os três só fazem a casa crescer, NÃO contam no mandato (eleições)
  punti: { casa: 10, commento: 5, extra: 1, tag: 3, recluta: 25, voto: 5, storia: 20, post: 20, mecenate: 100, misura: 50, decoro: 50, missione: 5 },
  // missioni (jogos do site, missioni.js + api/missioni.php): +missione por partida acertada; só os primeiros
  // "tetto_mandato" pontos do dia contam nas eleições (o resto só faz a casa crescer). Ranking da semana (fecha com o
  // mandato): top 3 ganham "premi" (só casa). Série de dias seguidos jogando: enfeites na casa enquanto dura.
  missioni: {
    attive: true,
    tetto_mandato: 15,
    premi: [50, 30, 15],
    serie: [[7, 'bandierina', '🚩', 'Fanion des jeux'], [14, 'stella', '⭐', 'Étoile d’or'], [30, 'medaglia', '🏅', 'Médaille d’or']],
    giochi: [['indovina', 'Devine la ville', '🗺️']],
  },
  // extra e tag: por post; storia e post (no feed, marcando o perfil): por dia (fuso de Paris)
  limiti: { extra: 10, tag: 10, storia: 1, post: 1 },
  extra_attivo: true,          // false = comentar várias vezes no mesmo post não soma
  fiamme_h: 24,
  disputa_s: 120,              // duas casas na mesma cidade nova em menos de 2 min = "disputa"
  // mandato: de domingo 21:00 a domingo 21:00, hora de Paris
  mandato: { giorno: 0, ora: 21 },
  // derby da semana: um par por mandato, em rodízio (códigos INSEE). Sempre cidade × cidade
  derby: [
    ['75056', '13055'], // Paris × Marseille (le Classique)
    ['69123', '42218'], // Lyon × Saint-Étienne
    ['59350', '62498'], // Lille × Lens (derby du Nord)
    ['33063', '31555'], // Bordeaux × Toulouse
    ['44109', '35238'], // Nantes × Rennes (derby de l'Ouest)
    ['06088', '13055'], // Nice × Marseille
    ['67482', '57463'], // Strasbourg × Metz
    ['34172', '30189'], // Montpellier × Nîmes
    ['2A004', '2B033'], // Ajaccio × Bastia
    ['51454', '54395'], // Reims × Nancy
  ],
  meta_passo: 5000,            // a meta global é o próximo múltiplo deste número de casas
  // índice = modelo 3D (igual Itália); nomes franceses
  livelli: [
    { min: 0, nome: 'Maisonnette' },
    { min: 20, nome: 'Maison' },
    { min: 30, nome: 'Maison avec jardin' },
    { min: 45, nome: 'Maison à étage' },
    { min: 70, nome: 'Maison avec garage' },
    { min: 100, nome: 'Corps de ferme' },
    { min: 140, nome: 'Maison avec piscine' },
    { min: 190, nome: 'Demeure' },
    { min: 250, nome: 'Villa' },
    { min: 330, nome: 'Villa de luxe' },
    { min: 600, nome: 'Tour' },
    { min: 900, nome: 'Gratte-ciel' },
    { min: 1300, nome: 'Mas provençal' },
    { min: 1900, nome: 'Château' },
    { min: 2800, nome: 'Le sommet de la carte' },
  ],
  // ordem de distribuição: de cima para baixo, um cargo por pessoa
  cariche: ['presidente', 'senatore', 'presidente_regione', 'deputato', 'sindaco', 'consigliere'],
  // 13 regiões: 3 sénateurs por região, 577 députés divididos pela população (mínimo 2 por região)
  posti: { presidente: 1, senatoriPerRegione: 3, deputati: 577, deputatiMinimo: 2, consiglieri: 10 },
  // traguardi della città: [id, case, emoji, nome, com artigo]. Os prédios entram nas quadras especiais (antes parque):
  // nenhuma casa muda de lugar. Quem traz a N-ésima casa "costruisce" o prédio (ver traguardi.js)
  traguardi: [
    ['chiesa', 30, '⛪', 'Église', 'l’église'],
    ['fontana', 50, '⛲', 'Fontaine monumentale', 'la fontaine monumentale'],
    ['palazzina', 100, '🏢', 'Premier immeuble', 'le premier immeuble'],
    ['scuola', 150, '🏫', 'École', 'l’école'],
    ['stazione', 250, '🚉', 'Gare', 'la gare'],
    ['campo', 400, '⚽', 'Terrain de foot', 'le terrain de foot'],
    ['ospedale', 500, '🏥', 'Hôpital', 'l’hôpital'],
    ['stadio', 1000, '🏟️', 'Stade', 'le stade'],
  ],
  palazzinaOgni: 100,          // depois do hôpital: mais um immeuble a cada 100 casas (600, 700, ...)
  // lotes livres desenhados depois da última casa (só desenho: convite para marcar amigos)
  lotti_liberi: 3,
  cartellone_da: 15,           // cidades com pelo menos estas casas mostram um outdoor "VOTRE PUB ICI"
  // Noël na place (mês-dia, hora de Paris): sapin e guirlandas até a Épiphanie
  natale: { da: '11-27', a: '01-06' },
  halloween: { da: '10-27', a: '10-31' },
};

const mesDia = ts => new Date(ts).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).slice(5);

// Halloween: abóboras nas casas e na place (?halloween=1 / ?halloween=0 forçam nos testes)
export function halloweenAttivo(ts = Date.now()) {
  const f = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('halloween') : null;
  if (f !== null) return f !== '0';
  const md = mesDia(ts);
  return md >= REGOLE.halloween.da && md <= REGOLE.halloween.a;
}

// o Natal está ativo nesta data? (?natale=1 / ?natale=0 forçam nos testes)
export function nataleAttivo(ts = Date.now()) {
  const f = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('natale') : null;
  if (f !== null) return f !== '0';
  const md = mesDia(ts);
  const { da, a } = REGOLE.natale;
  return da <= a ? md >= da && md <= a : md >= da || md <= a;
}

export const NOMI_CARICHE = {
  presidente: 'Président(e) de la République',
  senatore: 'Sénateur/Sénatrice',
  presidente_regione: 'Président(e) de Région',
  deputato: 'Député(e)',
  sindaco: 'Maire',
  consigliere: 'Conseiller/Conseillère municipal(e)',
};

export const DESCR_CARICHE = {
  presidente: '1 pour toute la France · élu(e) le dimanche à 21 h',
  senatore: '3 par région',
  presidente_regione: '1 par région',
  deputato: '577, répartis selon la population (au moins 2 par région)',
  sindaco: '1 par commune · élu(e) le dimanche à 21 h',
  consigliere: '10 par commune',
};

// ordem igual ao array "fonti" de cada casa no snapshot
export const FONTI = [
  ['casa', 'Maison', '#FFC93C'],
  ['commento', 'Commentaires sur les posts', '#4FB6FF'],
  ['extra', 'Commentaires en plus', '#A7D8FF'],
  ['tag', 'Amis identifiés', '#3DDC97'],
  ['recluta', 'Amis arrivés', '#1F9D6B'],
  ['voto', 'Votes reçus', '#E0473C'],
  ['storia', 'Stories avec notre @', '#FF8A00'],
  ['post', 'Posts avec notre @', '#D94F8A'],
  ['mecenate', 'Commerce sur la carte', '#6C4FD3'],
  ['decoro', 'Maison décorée', '#FF5FC8'],
  ['missione', 'Missions (jeux)', '#14B8A6'],
  ['missione_top', 'Prix des jeux', '#0E7490'],
];

export const COME_GUADAGNARE = p => [
  ['commento', 'Commenter nos posts', `+${p.commento} par post`],
  ['extra', 'Commentaires en plus', `+${p.extra} (jusqu’à 10)`],
  ['tag', 'Identifier des amis', `+${p.tag} par ami (jusqu’à 10)`],
  ['recluta', 'Amis qui arrivent', `+${p.recluta} quand un ami identifié reçoit sa maison`],
  ['voto', 'Votes reçus', `+${p.voto} (1 par personne et par post)`],
  ['storia', 'Story avec notre @', `+${p.storia} (1 par jour) et maison en feu pendant 24 h`],
  ['post', 'Post dans le feed avec notre @', `+${p.post} (1 par jour) : identifie @francemaisonparmaison sur la photo`],
  ['mecenate', 'Mets ton commerce sur la carte', `+${p.mecenate} (+${p.misura} sur mesure) et badge Mécène : ta maison grandit, mais ça ne compte pas pour les élections`],
  ['decoro', 'Décore ta maison', `+${p.decoro} tant qu’elle est décorée : ta maison grandit, mais ça ne compte pas pour les élections`],
  ['missione', 'Missions : Devine la ville', `+${p.missione} si tu trouves (1 par jour) · touche 🎮 Jeux`],
  ['missione_top', 'Classement des jeux', `top 3 de la semaine : +${REGOLE.missioni.premi.join('/+')} et titre de Champion`],
  ['casa', 'Avoir une maison', `+${p.casa}, une fois`],
];

export function livelloDi(punti) {
  let n = 0;
  for (let i = 0; i < REGOLE.livelli.length; i++) if (punti >= REGOLE.livelli[i].min) n = i;
  return n;
}

// formatação francesa, fuso de Paris: "6 966", "1 234,5", "5 décembre", "jeudi 5 décembre", "21:00"
// separador de milhar = espaço inseparável (U+00A0: o U+202F some em algumas fontes do canvas)
export const num = n => {
  const [int, dec] = Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2, useGrouping: false }).split(',');
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (dec ? `,${dec}` : '');
};
// em francês, 0 e 1 ficam no singular
export const punti = n => `${num(n)} ${Math.abs(n) < 2 ? 'point' : 'points'}`;
const FUSO = { timeZone: 'Europe/Paris' };
export const dataBreve = ts => new Date(ts).toLocaleDateString('fr-FR', { ...FUSO, day: 'numeric', month: 'long' });
export const dataLunga = ts => new Date(ts).toLocaleDateString('fr-FR', { ...FUSO, weekday: 'long', day: 'numeric', month: 'long' });
export const ora = ts => new Date(ts).toLocaleTimeString('fr-FR', { ...FUSO, hour: '2-digit', minute: '2-digit' });
