// Capa chamativa (modelo fixo da França): adesivo inclinado, frase-gancho, título gigante, bordas escuras.
// *palavra* = destaque amarelo; linha [texto, amarela inteira?, tamanho].
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const marca = s => esc(s).replace(/\*([^*]+)\*/g, '<span class="g">$1</span>');

export function montarCapa(cp) {
  const novo = (css, html, classe = '') => {
    const d = document.createElement('div');
    d.className = classe; d.style.cssText = `position:absolute;z-index:9;${css}`; d.innerHTML = html;
    document.body.appendChild(d);
  };
  if (cp.vignetta) novo('inset:0;background:radial-gradient(ellipse 75% 60% at 50% 55%, rgba(0,0,0,0) 45%, rgba(8,14,30,.55) 100%);', '');
  novo(`left:20px;right:20px;top:${cp.titolo_top}px;text-align:center;line-height:1.05;white-space:nowrap;transform:rotate(${cp.ruota ?? 0}deg);filter:drop-shadow(0 14px 0 rgba(20,28,45,.35));`,
    cp.linee.map(([txt, giallo, size]) => `<div style="font-size:${size}px;-webkit-text-stroke-width:${Math.round(size * 0.19)}px"${giallo ? ' class="g"' : ''}>${marca(txt)}</div>`).join(''), 'forte');
  if (cp.sopra) novo(`left:20px;right:20px;top:${cp.sopra.top}px;text-align:center;white-space:nowrap;font-size:${cp.sopra.size}px;-webkit-text-stroke-width:${Math.round(cp.sopra.size * 0.2)}px;filter:drop-shadow(0 10px 0 rgba(20,28,45,.35));`, marca(cp.sopra.testo), 'forte');
  if (cp.adesivo) {
    const a = cp.adesivo;
    novo(`top:${a.top}px;left:${a.left}px;transform:rotate(${a.ruota}deg);background:#EF4135;color:#fff;font:900 ${a.size}px Nunito, sans-serif;letter-spacing:2px;padding:10px 34px 14px;border:8px solid #1b2235;border-radius:22px;box-shadow:0 12px 0 #1b2235;text-transform:uppercase;`, esc(a.testo));
  }
}
