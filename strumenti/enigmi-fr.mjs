// Gera privato/enigmi.json do "Devine la ville": 42 communes com 3 indices (do mais difícil ao mais fácil).
// O código INSEE é procurado em sito/data/comuni.json pelo nome + département (falha se não achar).
// Uso: node strumenti/enigmi-fr.mjs [AAAA-MM-DD de início, padrão hoje]
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..');
const { dados } = JSON.parse(fs.readFileSync(path.join(RAIZ, 'sito', 'data', 'comuni.json'), 'utf8'));
const porNome = new Map(dados.map(c => [`${c[1]}|${c[2]}`, c[0]]));

const E = [
  ['Strasbourg', '67', ['Le Parlement européen siège ici.', 'Son marché de Noël est l’un des plus anciens d’Europe.', 'Grand Est : une cathédrale en grès rose et le quartier de la Petite France.']],
  ['Carcassonne', '11', ['Sa cité médiévale compte 52 tours.', 'Elle a donné son nom à un célèbre jeu de société.', 'Occitanie, dans l’Aude : la plus grande cité fortifiée d’Europe.']],
  ['Annecy', '74', ['Chaque année, le monde du film d’animation s’y donne rendez-vous.', 'On la surnomme la Venise des Alpes.', 'Haute-Savoie : un lac parmi les plus purs d’Europe.']],
  ['Lille', '59', ['Le général de Gaulle y est né.', 'Début septembre, son immense marché aux puces attire des millions de visiteurs.', 'Hauts-de-France : la Grand-Place et la Braderie.']],
  ['Bordeaux', '33', ['On l’appelait la Belle Endormie… avant qu’elle se réveille.', 'Son miroir d’eau reflète la place de la Bourse.', 'Nouvelle-Aquitaine : la capitale mondiale du vin.']],
  ['Lyon', '69', ['Les frères Lumière y ont inventé le cinématographe.', 'Chaque 8 décembre, la ville s’illumine.', 'Auvergne-Rhône-Alpes : capitale de la gastronomie, entre Rhône et Saône.']],
  ['Marseille', '13', ['Des marins grecs l’ont fondée il y a plus de 2 600 ans.', 'La Bonne Mère veille sur elle du haut de sa colline.', 'Provence : le Vieux-Port et la bouillabaisse.']],
  ['Le Mont-Saint-Michel', '50', ['Moins de 30 habitants, mais des millions de visiteurs.', 'Les marées y sont parmi les plus fortes d’Europe.', 'Normandie : une abbaye sur un rocher au milieu de la baie.']],
  ['Reims', '51', ['Les rois de France y étaient sacrés.', 'Des kilomètres de caves s’étendent sous ses rues.', 'Grand Est : la capitale du champagne.']],
  ['Toulouse', '31', ['On y assemble des avions géants.', 'On l’appelle la Ville rose.', 'Occitanie : la Cité de l’espace et la violette.']],
  ['Nantes', '44', ['Jules Verne y est né.', 'Un éléphant mécanique de 12 mètres s’y promène.', 'Pays de la Loire : le château des ducs de Bretagne.']],
  ['Nice', '06', ['Elle a donné son nom à une salade.', 'Son carnaval est l’un des plus célèbres du monde.', 'Côte d’Azur : la promenade des Anglais.']],
  ['Rouen', '76', ['Jeanne d’Arc y a été brûlée en 1431.', 'Claude Monet a peint sa cathédrale une trentaine de fois.', 'Normandie : la ville aux cent clochers.']],
  ['Avignon', '84', ['Les papes y ont vécu au XIVᵉ siècle.', 'Sur son pont, on y danse, dit la chanson.', 'Provence, Vaucluse : un grand festival de théâtre chaque juillet.']],
  ['Chamonix-Mont-Blanc', '74', ['Les tout premiers Jeux olympiques d’hiver y ont eu lieu en 1924.', 'Un téléphérique y monte à l’Aiguille du Midi.', 'Haute-Savoie : au pied du plus haut sommet des Alpes.']],
  ['Cannes', '06', ['Les stars y montent des marches rouges.', 'La Palme d’or y est remise chaque mois de mai.', 'Côte d’Azur : la Croisette.']],
  ['Saint-Malo', '35', ['Jacques Cartier en est parti pour découvrir le Canada.', 'On l’appelle la cité corsaire.', 'Bretagne : une ville entourée de remparts face à la mer.']],
  ['Colmar', '68', ['Bartholdi, le père de la statue de la Liberté, y est né.', 'Son quartier de la Petite Venise est bordé de canaux.', 'Alsace : maisons à colombages et route des vins.']],
  ['Lourdes', '65', ['Plus de 3 millions de pèlerins y viennent chaque année.', 'Bernadette Soubirous y a vu une apparition en 1858.', 'Hautes-Pyrénées : son sanctuaire et sa grotte.']],
  ['Ajaccio', '2A', ['Napoléon Bonaparte y est né.', 'Ses îles Sanguinaires rougissent au coucher du soleil.', 'Corse-du-Sud : la cité impériale.']],
  ['Dijon', '21', ['On caresse une petite chouette sculptée sur une église pour avoir de la chance.', 'Sa moutarde est connue dans le monde entier.', 'Bourgogne : l’ancienne capitale des ducs.']],
  ['Arles', '13', ['Van Gogh y a peint plus de 300 toiles.', 'Son amphithéâtre romain accueille encore des spectacles.', 'Bouches-du-Rhône : la porte de la Camargue.']],
  ['Biarritz', '64', ['L’impératrice Eugénie y a fait construire une villa au bord de l’océan.', 'C’est l’une des capitales européennes du surf.', 'Pays basque : le Rocher de la Vierge.']],
  ['Grasse', '06', ['Une partie du roman « Le Parfum » s’y déroule.', 'Les grandes maisons de parfum y cultivent rose et jasmin.', 'Alpes-Maritimes : la capitale mondiale du parfum.']],
  ['Amiens', '80', ['Jules Verne y a vécu et y est enterré.', 'Sa cathédrale gothique est la plus vaste de France.', 'Hauts-de-France, Somme : des jardins flottants, les hortillonnages.']],
  ['Versailles', '78', ['Louis XIV en a fait le centre du pouvoir.', 'Sa galerie des Glaces compte 357 miroirs.', 'Île-de-France : le château le plus célèbre du monde.']],
  ['Nîmes', '30', ['Le tissu du jean, le « denim », porterait son nom.', 'Ses arènes romaines sont parmi les mieux conservées du monde.', 'Occitanie, Gard : la Maison carrée.']],
  ['La Rochelle', '17', ['Deux tours gardent l’entrée de son vieux port.', 'Chaque été, les Francofolies y résonnent.', 'Charente-Maritime : face à l’île de Ré.']],
  ['Clermont-Ferrand', '63', ['Blaise Pascal y est né.', 'Une grande marque de pneus y a son siège depuis plus d’un siècle.', 'Auvergne : au pied du puy de Dôme.']],
  ['Metz', '57', ['Le Centre Pompidou y a ouvert sa première antenne en 2010.', 'Sa cathédrale est surnommée la lanterne du Bon Dieu.', 'Lorraine : la ville de la mirabelle.']],
  ['Montpellier', '34', ['Sa faculté de médecine est l’une des plus anciennes du monde encore en activité.', 'Ses tramways ont été décorés par de grands couturiers.', 'Occitanie, Hérault : la place de la Comédie.']],
  ['Saint-Tropez', '83', ['Brigitte Bardot l’a rendue célèbre dans les années 50.', 'Ses gendarmes sont devenus des héros de cinéma.', 'Var : un petit port de pêche devenu très chic.']],
  ['Chartres', '28', ['Ses vitraux ont un bleu que l’on dit unique au monde.', 'Un grand labyrinthe est dessiné sur le sol de sa cathédrale.', 'Centre-Val de Loire : une cathédrale au milieu des champs de blé de la Beauce.']],
  ['Bayeux', '14', ['Une broderie de 70 mètres y raconte la conquête de l’Angleterre.', 'Ce fut l’une des premières villes libérées en 1944.', 'Normandie, Calvados : sa célèbre tapisserie.']],
  ['Évian-les-Bains', '74', ['Des accords qui ont mis fin à la guerre d’Algérie y ont été signés en 1962.', 'Son eau minérale est vendue dans le monde entier.', 'Haute-Savoie : au bord du lac Léman.']],
  ['Roquefort-sur-Soulzon', '12', ['Moins de 600 habitants, mais un nom connu partout.', 'Ses caves naturelles sont idéales pour l’affinage.', 'Aveyron : le roi des fromages bleus.']],
  ['Cognac', '16', ['Le roi François Iᵉʳ y est né.', 'Son nom est celui d’une eau-de-vie connue dans le monde entier.', 'Charente : chais et alambics au bord du fleuve.']],
  ['Calais', '62', ['Rodin a sculpté six de ses bourgeois.', 'C’est la ville de France la plus proche de l’Angleterre.', 'Pas-de-Calais : l’entrée du tunnel sous la Manche.']],
  ['Brest', '29', ['Elle a été presque entièrement reconstruite après 1945.', 'Ses fêtes maritimes réunissent des centaines de vieux gréements.', 'Finistère : le grand port militaire au bout de la Bretagne.']],
  ['Vichy', '03', ['Une célèbre pastille porte son nom.', 'Ses sources thermales attirent des curistes depuis l’Antiquité.', 'Allier : la reine des villes d’eaux.']],
  ['Aix-en-Provence', '13', ['Cézanne y a peint la montagne Sainte-Victoire des dizaines de fois.', 'Ses calissons sont une douceur célèbre.', 'Provence : la ville aux mille fontaines.']],
  ['Bonifacio', '2A', ['Ses maisons sont perchées au bord d’une falaise de calcaire.', 'Par beau temps, on y voit la Sardaigne.', 'Corse-du-Sud : la ville la plus au sud de la France métropolitaine.']],
];

const falta = [], enigmi = [];
for (const [nome, dep, indizi] of E) {
  const istat = porNome.get(`${nome}|${dep}`);
  if (!istat) { falta.push(`${nome} (${dep})`); continue; }
  if (indizi.length !== 3) throw new Error(`${nome}: precisa de 3 indices`);
  enigmi.push({ istat, indizi });
}
if (falta.length) { console.error('não achei:', falta.join(', ')); process.exit(1); }
const inizio = process.argv[2] ?? new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
fs.mkdirSync(path.join(RAIZ, 'privato'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'privato', 'enigmi.json'), JSON.stringify({ inizio, enigmi }, null, 1));
console.log(`privato/enigmi.json · ${enigmi.length} enigmes · início ${inizio}`);
