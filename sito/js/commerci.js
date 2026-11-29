// Comércios no mapa: tipos de negócio, planos por tamanho de cidade e links (usado pelo site e por negozio.html).
export const TIPI = [
  // ids internos ficaram iguais aos da Itália (modelos 3D e api usam o id); só o rótulo é francês
  ['pizzeria', '🍕', 'Pizzeria'],
  ['ristorante', '🍽️', 'Restaurant / brasserie'],
  ['bar', '☕', 'Café / bar'],
  ['gelateria', '🥐', 'Pâtisserie / glacier'],
  ['alimentari', '🥖', 'Boulangerie / épicerie'],
  ['abbigliamento', '👕', 'Vêtements / chaussures'],
  ['parrucchiere', '💈', 'Coiffeur / barbier'],
  ['estetica', '💅', 'Institut de beauté / bien-être'],
  ['palestra', '🏋️', 'Salle de sport'],
  ['fiori', '💐', 'Fleuriste / cadeaux'],
  ['servizi', '🧰', 'Services / professions libérales'],
  ['altro', '🏪', 'Autre'],
];
export const tipoDi = k => TIPI.find(t => t[0] === k) ?? TIPI[TIPI.length - 1];

export const PRODOTTI = {
  negozio: { nome: 'Boutique en ville', emoji: '🏪', descr: 'Une boutique en 3D avec ton nom, ta couleur et ton logo, en ville. En un clic, tes clients t’écrivent sur WhatsApp.' },
  cartellone: { nome: 'Panneau publicitaire', emoji: '📣', descr: 'Un panneau géant avec ton nom, ton message et ton logo, en ville. En un clic, tes clients t’écrivent sur WhatsApp.' },
};

// plano pela população do comune (config em data/negozio.json)
export function pianoDi(cfg, pop) {
  return cfg.piani.find(p => pop >= p.da) ?? cfg.piani[cfg.piani.length - 1];
}
export const euro = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

// WhatsApp: só dígitos; número francês sem código ganha +33 (06 12 34 56 78 -> 33612345678)
export function linkWhatsapp(n, testo) {
  let d = String(n ?? '').replace(/\D/g, '');
  if (!/[1-9]/.test(d) || /^(\d)\1+$/.test(d)) return null;   // vazio ou falso (00000000000): sem botão
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.length === 10 && d.startsWith('0')) d = `33${d.slice(1)}`;
  else if (d.length === 9) d = `33${d}`;   // 11+ dígitos: já vem com o código do país
  return `https://wa.me/${d}${testo ? `?text=${encodeURIComponent(testo)}` : ''}`;
}
