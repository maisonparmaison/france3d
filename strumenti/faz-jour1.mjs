// Monta o roteiro do Reel 1 francês ("Jour 1") em video/roteiri/jour1.json.
// Legenda: cada palavra = uma palavra falada (o sincronizza.mjs prende os tempos); *palavra* = destaque amarelo.
// Uso: node strumenti/faz-jour1.mjs
//      node strumenti/faz-jour1.mjs --capa <jour1-voce.json> <jour1-copertina.json>   (capa, depois do sincronizza)
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..');
if (process.argv[2] === '--capa') {
  const [, , , ent, sai] = process.argv;
  const V = JSON.parse(fs.readFileSync(ent, 'utf8'));
  // mapa com as perguntas acesas; cena descida para caber o título (o perfil recorta a capa em 3:4)
  // 29/11 capa chamativa (modelo fixo): gancho em cima, título gigante com destaque, adesivo "JOUR 1", bordas escuras;
  // tudo entre y 240 e 1680 (o perfil mostra o recorte 3:4 do meio)
  V.copertina = { t: +(V.eventi.punti + 1.6).toFixed(2), testa_top: -900, titolo_top: 470, giu: 330, ruota: -2, vignetta: true,
    adesivo: { testo: 'Jour 1', top: 255, left: 70, ruota: -7, size: 60 },
    sopra: { testo: 'La France est *vide*… 😱', top: 375, size: 66 },
    linee: [['Commente', false, 124], ['ta ville', true, 156], ['= une maison 🏠', false, 92]] };
  fs.writeFileSync(sai, JSON.stringify(V));
  console.log(`capa em ${V.copertina.t} s → ${sai}`);
  process.exit(0);
}
const NB = ' ';   // espaço inseparável antes de : ? ! (tipografia francesa)

const parlato = [
  'Voici la France.',
  'Et il n\'y a personne.',
  'Commente ta ville et ton département, et tu reçois une maison à ton nom.',
  'Le premier arrivé dans chaque ville devient le fondateur.',
  'Paris, Marseille, Lyon ou Lille: quelle ville va se remplir en premier?',
  'Écris la tienne!',
];
// [frase falada, linhas da legenda]
const legendas = [
  [0, ['VOICI LA *FRANCE*']],
  [1, ['ET IL N\'Y A *PERSONNE*']],
  [2, ['*COMMENTE* TA *VILLE*', 'ET TON *DÉPARTEMENT*']],
  [2, ['ET TU REÇOIS UNE *MAISON*', 'À TON *NOM*']],
  [3, ['LE *PREMIER* ARRIVÉ', 'DANS CHAQUE *VILLE*']],
  [3, ['DEVIENT LE', '*FONDATEUR*']],
  [4, ['*PARIS,* *MARSEILLE,*', `*LYON* OU *LILLE${NB}:*`]],
  [4, ['QUELLE *VILLE* VA', `SE REMPLIR EN *PREMIER${NB}?*`]],
  [5, ['*ÉCRIS*', `*LA* *TIENNE${NB}!*`]],
];
const palavras = l => l.split(' ').map(w => (w.startsWith('*') ? [w.replace(/\*/g, ''), 0, true] : [w, 0]));
const frasi = legendas.map(([, linee]) => ({ linee: linee.map(palavras) }));

// confere: palavras da legenda = palavras faladas, frase por frase
const contaFalada = parlato.map(f => f.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean).length);
const contaLeg = parlato.map((_, i) => legendas.filter(([s]) => s === i).reduce((n, [, ls]) => n + ls.join(' ').split(' ').length, 0));
contaFalada.forEach((n, i) => { if (n !== contaLeg[i]) throw new Error(`frase ${i + 1}: ${n} faladas, ${contaLeg[i]} na legenda`); });

const R = {
  nome: 'jour1',
  durata: 17,
  testa: { titolo: 'JOUR 1', unita: 'MAISONS', contatore: 0, contatore_da: 2.0 },
  luogo: { nome: 'Lyon', regione: 'Auvergne-Rhône-Alpes', sigla: '69', x: 181.36, z: 82.04 },
  // Tour Eiffel (Champ-de-Mars): lat 48.8584, lon 2.2945 na projeção do mapa
  vulcano: { tipo: 'eiffel', nome: 'Tour Eiffel', x: -15.06, z: -260.77, scala: 0.9 },
  commento: { utente: 'ton.nom', testo: 'Lyon 69', ini: 3.6, scrivi_da: 3.75, scrivi_a: 5.0, fim: 5.6 },
  etichetta: { esempio: 'EXEMPLE', conta: '@ton.nom', luogo: 'Lyon (69)', ini: 6.0, fondatore: 9.9 },
  eventi: { paese: 1.45, zoom: 3.0, casa: 5.6, pali: 7.35, bandierine: 8.35, zoomout: 11.1, punti: 11.5, banner: 13.6 },
  domande: [['Paris ?', 48.8566, 2.3522], ['Marseille ?', 43.2965, 5.3698], ['Lyon ?', 45.764, 4.8357], ['Lille ?', 50.6292, 3.0573]],
  banner: 'COMMENTE TA VILLE + DÉPARTEMENT',
  fondatore: 'FONDATEUR',
  frasi,
  parlato,
  frasi_parlato: legendas.map(([s]) => s),
  // eventos presos a palavras: [frase falada, palavra, deslocamento em s]
  sincro: {
    'eventi.paese': [1, 0, 0.0],
    'testa.contatore_da': [1, 4, -0.1],     // "personne"
    'eventi.zoom': [2, 0, -0.05],
    'commento.ini': [2, 1, 0.3],
    'commento.scrivi_da': [2, 1, 0.45],
    'commento.scrivi_a': [2, 6, 0.0],
    'commento.fim': [2, 7, -0.1],
    'eventi.casa': [2, 7, 0.0],             // a casa cai em "tu reçois"
    'etichetta.ini': [2, 11, -0.1],         // "à ton nom"
    'eventi.pali': [3, 0, 0.0],
    'eventi.bandierine': [3, 3, 0.0],
    'etichetta.fondatore': [3, 8, 0.0],     // "fondateur"
    'eventi.zoomout': [4, 0, 0.0],
    'eventi.punti': [4, 0, 0.3],
    'eventi.banner': [5, 0, -0.1],
  },
};
const saida = path.join(RAIZ, 'video', 'roteiri', 'jour1.json');
fs.writeFileSync(saida, JSON.stringify(R, null, 1));
console.log(`roteiro: ${saida} · ${frasi.length} legendas · palavras faladas ${contaFalada.join('/')}`);
