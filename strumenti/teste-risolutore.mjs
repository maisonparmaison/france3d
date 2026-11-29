// Testes do resolvedor de communes (França).
// Uso: node strumenti/teste-risolutore.mjs
import { Risolutore, estrairVoto, estrairTags } from './risolutore.mjs';

const r = new Risolutore();
let falhas = 0;
const caso = (txt, esperado) => {
  const t0 = performance.now(), res = r.risolvere(txt), ms = performance.now() - t0;
  const nome = res.istat ? `${res.nome} (${r.comuni.get(res.istat).sigla})` : null;
  const ok = esperado === null ? res.istat === null : nome === esperado;
  if (!ok) falhas++;
  console.log(`${ok ? '✔' : '✘'} ${JSON.stringify(txt).padEnd(46)} → ${nome ?? `— ${res.motivo}${res.candidati ? ` [${res.candidati.slice(0, 4).join(', ')}]` : ''}`}${ok ? '' : `   (esperado: ${esperado ?? 'nada'})`}${ms > 50 ? ` ${ms.toFixed(0)}ms` : ''}`);
};

// o formato pedido no CTA: "Ville département"
caso('Lyon 69', 'Lyon (69)');
caso('Lyon (69)', 'Lyon (69)');
caso('Marseille 13 🔥', 'Marseille (13)');
caso('Paris', 'Paris (75)');
caso('paris 75', 'Paris (75)');
caso('Ajaccio 2A', 'Ajaccio (2A)');
caso('Bastia 2b', 'Bastia (2B)');
// frases
caso('Je suis de Toulouse', 'Toulouse (31)');
caso('j habite à Nantes', 'Nantes (44)');
caso('Bordeaux, Gironde ❤️', 'Bordeaux (33)');
caso('Lille, Hauts-de-France', 'Lille (59)');
// saint / sainte e abreviações
caso('Saint-Étienne 42', 'Saint-Étienne (42)');
caso('st etienne', 'Saint-Étienne (42)');
caso('St-Malo', 'Saint-Malo (35)');
caso('Ste Maxime 83', 'Sainte-Maxime (83)');
caso('saintetienne', 'Saint-Étienne (42)');
// acentos, traços, preposições
caso('Aix en provence', 'Aix-en-Provence (13)');
caso('boulogne sur mer 62', 'Boulogne-sur-Mer (62)');
caso('Chalons en Champagne', 'Châlons-en-Champagne (51)');
caso('Besancon', 'Besançon (25)');
// código postal
caso('75011', 'Paris (75)');
caso('13008 Marseille', 'Marseille (13)');
caso('Montpellier 34000', 'Montpellier (34)');
// apelidos e nomes estrangeiros
caso('Paname 🗼', 'Paris (75)');
caso('Marseilles', 'Marseille (13)');
caso('Dunkirk', 'Dunkerque (59)');
caso('Clermont', 'Clermont-Ferrand (63)');
caso('Clermont 60', 'Clermont (60)');
// erros de digitação
caso('Strasbourgh', 'Strasbourg (67)');
caso('Montpelier 34', 'Montpellier (34)');
caso('Perpigan', 'Perpignan (66)');
// homônimos: precisam do département
caso('Saint-Martin', null);
caso('Valence 26', 'Valence (26)');
caso('Moutiers 73', 'Moûtiers (73)');
// palavras comuns que também são communes / fora do mapa
caso('trop bien ma ville', null);
caso('so nice!!', null);
caso('Nice 06', 'Nice (06)');
caso('Tours 37', 'Tours (37)');
caso('La Réunion 974', null);
caso('Belgique', null);
// só região ou département / nada
caso('Bretagne', null);
caso('Vendée ❤️', null);
caso('🔥🔥🔥', null);
caso('@ami regarde ça', null);

// votos e marcações
const v = (txt, esp) => { const x = estrairVoto(txt); const ok = x === esp; if (!ok) falhas++; console.log(`${ok ? '✔' : '✘'} vote ${JSON.stringify(txt)} → ${x}`); };
v('vote @julie_martin', 'julie_martin');
v('Je vote pour @Lucas.Bernard!', 'lucas.bernard');
v('votez pour moi', null);
v('j’ai voté hier', null);
const tg = estrairTags('salut @Anna_1 @luc.b. et @anna_1');
const okT = JSON.stringify(tg) === JSON.stringify(['anna_1', 'luc.b']);
if (!okT) falhas++;
console.log(`${okT ? '✔' : '✘'} tags → ${JSON.stringify(tg)}`);

// desempenho
const t0 = performance.now();
for (let i = 0; i < 2000; i++) r._risolvere(`je suis de la commune numéro ${i} Lyon`);
console.log(`\n2000 textes nouveaux : ${(performance.now() - t0).toFixed(0)} ms`);
console.log(falhas ? `${falhas} falha(s)` : 'todos os testes passaram');
process.exit(falhas ? 1 : 0);
