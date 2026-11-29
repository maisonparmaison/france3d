// Aplica pares de tradução (it -> fr) num arquivo. Formato do arquivo de pares:
//   @@ DE
//   texto original (pode ter várias linhas)
//   @@ PARA
//   texto novo
//   @@ FIM
// Para cada par: substitui TODAS as ocorrências; avisa quando o original não existe.
// Uso: node strumenti/traduci.mjs <arquivo-alvo> <arquivo-de-pares> [--seco]
import fs from 'node:fs';

const [alvo, paresArq] = process.argv.slice(2);
const seco = process.argv.includes('--seco');
let txt = fs.readFileSync(alvo, 'utf8');
const bruto = fs.readFileSync(paresArq, 'utf8').replace(/\r\n/g, '\n');
const re = /@@ DE\n([\s\S]*?)\n@@ PARA\n([\s\S]*?)\n@@ FIM/g;
let m, ok = 0;
const falhas = [];
while ((m = re.exec(bruto))) {
  const [, de, para] = m;
  if (!txt.includes(de)) { falhas.push(de.split('\n')[0].slice(0, 110)); continue; }
  txt = txt.split(de).join(para);
  ok++;
}
if (!seco) fs.writeFileSync(alvo, txt);
console.log(`${alvo}: ${ok} pares aplicados, ${falhas.length} não encontrados${seco ? ' (seco: nada gravado)' : ''}`);
for (const f of falhas) console.log('  ✗', f);
