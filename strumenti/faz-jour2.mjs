// Roteiro do Reel 2 francês ("Jour 2") com as casas reais do mapa (snapshot congelado).
// Trechos da voz = intervalos entre silêncios (ffmpeg silencedetect no audio 2.mp3 de 30/11); dentro do trecho, por sílabas.
// Legenda: *amarelo*, !vermelho!, "texto|falado" quando a escrita difere da fala ("300|trois cents").
// Uso: node strumenti/faz-jour2.mjs <snapshot.json>          -> video/roteiri/jour2.json + jour2-copertina.json
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..');
const ler = p => JSON.parse(fs.readFileSync(path.resolve(RAIZ, p), 'utf8'));
const s = ler(process.argv[2]), com = ler('sito/data/comuni.json').dados;
const NB = ' ';
const T = [
  [[0.03, 0.53], [['Hier,']], 0], [[1.035, 2.19], [['LA FRANCE'], ['ÉTAIT *VIDE*']], 0.5],
  [[2.435, 3.397], [['*REGARDE-LA*'], [`CE MATIN${NB}!`]], 1],
  [[3.891, 5.06], [['PRÈS DE *300|trois_cents* *MAISONS*']], 2],
  [[5.06, 6.645], [['DANS PLUS DE'], ['*200|deux_cents* *VILLES*']], 3],
  [[7.224, 9.185], [['LES *13|treize* *RÉGIONS*'], ['SONT DÉJÀ HABITÉES']], 4],
  [[9.717, 11.603], [['MAIS REGARDE CES'], ['DÉPARTEMENTS'], ['EN !ROUGE!']], 5],
  [[12.054, 12.945], [["IL N'Y A"], ['!PERSONNE!']], 6],
  [[13.433, 14.171], [['ET *LE* *HAVRE,*']], 7], [[14.429, 14.719], [['*TOURS,*']], 8], [[15.091, 15.548], [[`*PERPIGNAN${NB}?*`]], 9],
  [[16.729, 17.385], [['!ZÉRO! MAISON']], 10],
  [[17.945, 18.862], [['TU CONNAIS'], [`*QUELQU'UN* LÀ-BAS${NB}?`]], 11],
  [[19.147, 20.151], [['*ENVOIE-LUI*'], [`CETTE VIDÉO${NB}!`]], 12],
  [[20.298, 20.656], [['ET TOI,']], 13], [[20.898, 22.521], [['*COMMENTE* TA *VILLE*'], ['ET TON *DÉPARTEMENT*']], 14],
];
const sil = w => Math.max(1, (w.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[aeiouy]+/g) ?? []).length) + 0.35;
const frasi = [], tempo = {};
for (const [[a, b], linee, g] of T) {
  const ws = linee.map(l => l[0].split(' ').map(x => { const cls = x.startsWith('*') ? 'g' : x.startsWith('!') ? 'r' : null, [txt, fala] = x.replace(/^[*!]|[*!]$/g, '').split('|'); return { txt: txt.toUpperCase(), fala: (fala ?? txt).replace(/_/g, ' '), cls }; }));
  const todas = ws.flat(), tot = todas.reduce((n, w) => n + sil(w.fala), 0);
  let acc = 0; for (const w of todas) { w.t = +(a + (b - a) * acc / tot).toFixed(3); acc += sil(w.fala); tempo[w.txt.replace(/[^\p{L}\p{N}'-]/gu, '')] ??= w.t; }
  const novas = ws.map(l => l.map(w => [w.txt, w.t, ...(w.cls ? [w.cls] : [])])), u = frasi.at(-1);
  if (u && u.g === g) u.linee.push(...novas); else frasi.push({ g, ini: a, linee: novas });
}
const durata = 23.4;
frasi.forEach((f, i) => { f.fim = +((frasi[i + 1]?.ini ?? durata) - 0.03).toFixed(3); });

// casas na ordem de chegada; várias na mesma commune formam uma espiral em volta dela
const n = {};
const L = s.luoghi.map(l => com[l[0]]);
const casas = [...s.case].sort((a, b) => a[3] - b[3]).map(c => {
  const l = L[c[1]], k = n[c[1]] = (n[c[1]] ?? -1) + 1, r = k ? 13 * Math.sqrt(k) : 0, a = k * 2.4;
  return [+(l[4] + Math.cos(a) * r).toFixed(1), +(l[5] + Math.sin(a) * r).toFixed(1), l[2]];
});
const deps = new Set(L.map(l => l[2])), todos = [...new Set(com.map(c => c[2]))], vazios = todos.filter(d => !deps.has(d)).sort();
const regs = new Set(L.map(l => l[3]));
const citta = ['Le Havre', 'Tours', 'Perpignan'].map(nome => { const c = com.find(c => c[1] === nome); return { nome, x: c[4], z: c[5], istat: c[0] }; });
// confere o que a voz afirma
const casasEm = istat => s.luoghi.filter(l => com[l[0]][0] === istat).reduce((x, l) => x + l[1], 0);
if (regs.size !== 13) throw new Error(`regiões habitadas: ${regs.size}`);
for (const c of citta) if (casasEm(c.istat)) throw new Error(`${c.nome} já tem casa`);
if (casas.length < 270 || casas.length > 320 || L.length <= 200) throw new Error(`números não batem com a voz: ${casas.length} casas, ${L.length} communes`);
const geoD = ler('dati-grezzi/departements.geojson').features;
const vuoti = vazios.map(cod => {
  const g = geoD.find(f => f.properties.code === cod).geometry, pols = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  return { cod, poligoni: pols.map(p => p.map(an => an.filter((_, i) => i % 3 === 0 || i === an.length - 1).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]))) };
});
const R = {
  nome: 'jour2', titolo: 'JOUR 2', durata, frasi, case: casas, vuoti, citta, n_citta: L.length, n_vuoti: vazios.length, dati: s.gerado_em,
  commento: { utente: 'ton.nom', testo: 'Tours 37' },
  eventi: { vide: tempo.VIDE, casas: tempo['REGARDE-LA'], casas_fim: tempo.MAISONS + 0.35, villes: tempo.VILLES, regioni: tempo['13'], rosso: tempo.ROUGE, personne: tempo.PERSONNE,
    citta: [tempo.HAVRE, tempo.TOURS, tempo.PERPIGNAN], zero: tempo['ZÉRO'], invia: 19.147, toi: 20.298, scrivi: 20.95, scrivi_fim: 21.75, casa: 21.95 },
};
const sai = f => path.join(RAIZ, 'video', 'roteiri', f);
fs.writeFileSync(sai('jour2.json'), JSON.stringify(R));
const t = 12.9;
fs.writeFileSync(sai('jour2-copertina.json'), JSON.stringify({ ...R, copertina: { t, giu: 390, ruota: -2, vignetta: true, titolo_top: 470,
  adesivo: { testo: 'Jour 2', top: 255, left: 70, ruota: -7, size: 60 }, sopra: { testo: 'Il manque *quelqu’un*… 😳', top: 375, size: 64 },
  linee: [['Ton', false, 112], ['département', true, 124], ['est vide ?', false, 112]] } }));
console.log(`${casas.length} casas · ${L.length} communes · vazios ${vazios.length}: ${vazios.join(',')} · eventos ${JSON.stringify(R.eventi)}`);
