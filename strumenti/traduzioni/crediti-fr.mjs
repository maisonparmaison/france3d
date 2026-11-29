// Traduz sito/data/crediti.json (catálogo da loja) para o francês, por id, e ZERA os links de pagamento
// herdados da Itália (cada país tem produtos próprios na Hotmart). Uso: node strumenti/traduzioni/crediti-fr.mjs
import fs from 'node:fs';
import path from 'node:path';

const ARQ = path.resolve(import.meta.dirname, '..', '..', 'sito', 'data', 'crediti.json');
const j = JSON.parse(fs.readFileSync(ARQ, 'utf8'));

const PAV = { legno: 'Parquet', noce: 'Noyer', piastrelle: 'Carrelage', marmo: 'Marbre', cotto: 'Tomettes', moquette: 'Moquette',
  spina: 'Parquet à chevrons', rovere: 'Chêne clair', scacchi: 'Damier', marmo_nero: 'Marbre noir', cemento: 'Béton ciré' };
const MOB = { divano: 'Canapé', tavolo: 'Table', sedia: 'Chaise', letto: 'Lit', pianta: 'Plante', wc: 'WC', lavandino: 'Lavabo',
  mensola: 'Étagère murale', specchio: 'Miroir mural', tappeto: 'Tapis', comodino: 'Table de chevet', quadro: 'Tableau', lampada: 'Lampe',
  tavolino: 'Table basse', poltrona: 'Fauteuil', orologio: 'Horloge comtoise', armadio: 'Armoire', libreria: 'Bibliothèque',
  scrivania: 'Bureau avec PC', tv: 'Télé', frigo: 'Réfrigérateur', chitarra: 'Guitare', doccia: 'Douche', vasca: 'Baignoire',
  cucina: 'Cuisine équipée', camino: 'Cheminée', acquario: 'Aquarium', pianoforte: 'Piano', divano_l: 'Canapé d’angle',
  poltrona_relax: 'Fauteuil relax', pouf: 'Pouf', mobile_tv: 'Meuble TV avec LED', credenza: 'Buffet', tavolino_vetro: 'Table basse en verre',
  isola: 'Îlot de cuisine', sgabello: 'Tabouret', tavolo_tondo: 'Table ronde avec chaises', caffe: 'Coin café', forno_pizza: 'Four à pizza au feu de bois',
  letto_singolo: 'Lit simple', baldacchino: 'Lit à baldaquin', cassettiera: 'Commode', toeletta: 'Coiffeuse avec miroir',
  postazione_gaming: 'Setup gaming RVB', sedia_gaming: 'Chaise gaming', arcade: 'Borne d’arcade', lavatrice: 'Lave-linge',
  mobile_bagno: 'Meuble double vasque', jacuzzi: 'Baignoire balnéo', lampada_arco: 'Lampadaire arc', applique: 'Applique murale',
  neon: 'Néon AMOUR', palma: 'Palmier', limone: 'Citronnier', bonsai: 'Bonsaï', cactus: 'Cactus', fiori: 'Vase de fleurs',
  tv_parete: 'Télé murale', maglia: 'Maillot de l’équipe encadré', bandiera: 'Drapeau tricolore mural', poster: 'Poster',
  orologio_parete: 'Horloge murale', calciobalilla: 'Baby-foot', biliardo: 'Billard', jukebox: 'Jukebox', batteria: 'Batterie',
  dj: 'Platines DJ', tapis: 'Tapis de course', cyclette: 'Vélo d’appartement', albero_natale: 'Sapin de Noël', presepe: 'Crèche de Noël',
  regali: 'Cadeaux', statua: 'Statue antique' };
const ICO = { bandiera: '🇫🇷' };
const PG = { cappello: 'Casquette', cappello_rovescio: 'Casquette à l’envers', berretto: 'Bonnet à pompon', borsalino: 'Chapeau élégant',
  cerchietto: 'Serre-tête à nœud', cuffie: 'Casque lumineux', corna: 'Petites cornes', aureola: 'Auréole', corona: 'Couronne d’or',
  occhiali: 'Lunettes de soleil', occhiali_cuore: 'Lunettes cœur', visiera: 'Visière néon', occhi_stelle: 'Yeux étoilés', occhi_cuore: 'Yeux en cœur',
  onde_lunghe: 'Cheveux longs ondulés bicolores', chignon_doppio: 'Double chignon', cresta: 'Crête rock', anime: 'Cheveux manga',
  tifoso: 'Maillot aux couleurs de l’équipe', felpa: 'Sweat à capuche', giacca_college: 'Veste college', piumino: 'Doudoune', crop_top: 'Crop top',
  corsetto: 'Corset en jean', tuta: 'Veste de survêtement', hawaiana: 'Chemise hawaïenne', cargo: 'Pantalon cargo', jeans_strappati: 'Jean déchiré',
  tuta_pant: 'Pantalon de survêtement', shorts: 'Short', tutu: 'Jupe en tulle', sneakers: 'Baskets blanches', stivali_pelosi: 'Bottes fourrées',
  anfibi: 'Rangers noires', catena: 'Chaîne en or', sciarpa: 'Écharpe', zaino: 'Sac à dos', mantello: 'Cape rouge', ali_angelo: 'Ailes d’ange',
  ali_demone: 'Ailes de démon', elegante: 'Costume élégant', carnevale: 'Costume de carnaval', natale: 'Tenue de Noël', ninja: 'Ninja',
  supereroe: 'Super-héros avec cape', principessa: 'Robe de princesse', astronauta: 'Astronaute', cane: 'Petit chien qui te suit',
  gatto: 'Petit chat qui te suit', draghetto: 'Petit dragon volant', aura: 'Traînée d’étoiles', cuori: 'Petits cœurs qui volent' };
const OUT = { streetwear: 'Tenue Streetwear', y2k: 'Tenue Y2K', gamer: 'Tenue Gamer', inverno: 'Tenue Hiver', campione: 'Tenue Champion',
  angelo: 'Tenue Ange', demone: 'Tenue Démon' };
const PAC = { soggiorno: 'Pack Salon', cucina: 'Pack Cuisine', camera: 'Pack Chambre', studio: 'Pack Bureau', lusso: 'Pack Luxe',
  bagno: 'Pack Salle de bain', italia: 'Pack France', gaming: 'Pack Gaming', giochi: 'Pack Salle de jeux', benessere: 'Pack Bien-être', natale: 'Pack Noël' };
const CAT = {
  interni: ['Ta maison', '5 pièces à meubler dedans et la façade dehors, pour toujours · 10 meubles offerts'],
  villa: ['Villa', 'ta maison devient une villa avec piscine, pour toujours'],
  castello: ['Château', 'un seul par région : premier arrivé, premier servi, pour toujours'],
  bici: ['Vélo', '2× plus rapide · prend la route vers les villes voisines'],
  vespa: ['Scooter', '3× plus rapide · prend la route vers les villes voisines'],
  auto: ['Citadine', '3,5× plus rapide · prend la route vers les villes voisines'],
  sportiva: ['Sportive rouge', '4× plus rapide · prend la route vers les villes voisines'],
  yacht: ['Yacht', 'seulement dans les villes au bord de la mer'],
  elicottero: ['Hélicoptère', 'vole vers n’importe quelle ville'],
  fuochi: ['Feu d’artifice sur la maison (24 h)'], festa: ['Fête à la maison (24 h)'], vetrina: ['Maison en vitrine (24 h)'],
};
const ETI = { 'più scelto': 'le plus choisi', 'miglior valore': 'meilleure offre' };

const falta = [];
const troca = (x, mapa, onde) => { if (mapa[x.id]) x.nome = mapa[x.id]; else falta.push(`${onde}:${x.id}`); };
j.interni.pavimenti = j.interni.pavimenti.map(([id, nome, c]) => { if (!PAV[id]) falta.push(`pav:${id}`); return [id, PAV[id] ?? nome, c]; });
for (const x of j.mobili) { troca(x, MOB, 'mob'); if (ICO[x.id]) x.icona = ICO[x.id]; }
for (const x of j.personaggio) troca(x, PG, 'pg');
for (const x of j.outfit) troca(x, OUT, 'outfit');
for (const x of j.pacchetti) troca(x, PAC, 'pac');
for (const x of j.catalogo) { const t = CAT[x.id]; if (!t) { falta.push(`cat:${x.id}`); continue; } x.nome = t[0]; if (t[1]) x.nota = t[1]; }
// Pack France: sem o forno de pizza e o limoeiro da Itália
const fr = j.pacchetti.find(p => p.id === 'italia');
if (fr) { fr.icona = '🇫🇷'; fr.mobili = ['caffe', 'bandiera', 'maglia', 'fiori', 'credenza']; fr.prezzo = 149; }
// links de pagamento: NUNCA os da Itália
for (const p of j.pacchi) { if (p.etichetta) p.etichetta = ETI[p.etichetta] ?? p.etichetta; p.offerta = ''; p.hotmart = ''; p.checkout = ''; }

fs.writeFileSync(ARQ, JSON.stringify(j, null, 2) + '\n');
console.log(`crediti.json traduzido · sem tradução: ${falta.length ? falta.join(', ') : 'nenhum'} · checkouts zerados: ${j.pacchi.length}`);
