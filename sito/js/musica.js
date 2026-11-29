// Música ambiente francesa gerada no navegador (Web Audio): nenhum arquivo de áudio, só este código.
// Valse musette ORIGINAL em sol maior (3/4), clima de café parisiense: acordeão musette canta a melodia,
// violão faz a "pompe" (baixo no 1º tempo, acorde abafado no 2º e no 3º), contrabaixo em pizzicato.
// 2ª volta: o acordeão vai para a harmonia, bem baixinho, e um carrilhão suave canta a melodia uma oitava acima
// (lembra caixinha de música / Natal, sem cansar). Melodia e harmonia próprias: não é cópia de nenhuma música.
// O AudioContext vem pronto de fora: precisa nascer dentro do toque da pessoa (regra do iPhone/Chrome).

const BPM = 132, CROMA = 60 / BPM / 2;   // colcheia em segundos (compasso = 6 colcheias)
const hz = m => 440 * 2 ** ((m - 69) / 12);

// acordes por compasso: [baixo, acorde]
const AC = {
  G: [43, [55, 59, 62]], Em: [40, [55, 59, 64]], Am: [45, [57, 60, 64]], D7: [38, [54, 57, 60]],
  C: [48, [55, 60, 64]], A7: [45, [55, 61, 64]],
};
const HARM = ['G', 'G', 'Em', 'Em', 'Am', 'D7', 'G', 'G', 'C', 'C', 'G', 'G', 'A7', 'A7', 'D7', 'D7'];
// melodia: [nota MIDI, colcheias] (cada compasso soma 6)
const MEL = [
  [[71, 2], [74, 2], [79, 2]], [[78, 3], [76, 1], [74, 2]],
  [[71, 2], [76, 2], [79, 2]], [[78, 4], [76, 2]],
  [[72, 2], [76, 2], [81, 2]], [[79, 3], [78, 1], [76, 1], [74, 1]],
  [[74, 2], [71, 2], [67, 2]], [[67, 4], [74, 2]],
  [[76, 2], [79, 2], [84, 2]], [[83, 3], [81, 1], [79, 2]],
  [[74, 2], [79, 2], [83, 2]], [[81, 4], [79, 2]],
  [[73, 2], [76, 2], [79, 2]], [[81, 3], [79, 1], [76, 2]],
  [[78, 2], [74, 2], [72, 2]], [[69, 2], [72, 2], [78, 2]],
];

export class Musica {
  constructor(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    // ar de café / rua de Paris: reverb curto feito de ruído que decai
    this.seco = ctx.createGain();
    const rev = ctx.createConvolver(), molhado = ctx.createGain();
    rev.buffer = this.impulso(2.2);
    molhado.gain.value = 0.3;
    this.seco.connect(this.master);
    this.seco.connect(rev).connect(molhado).connect(this.master);
    this.compasso = 0; this.prox = 0; this.timer = null; this.ligada = false;
  }

  impulso(seg) {
    const sr = this.ctx.sampleRate, n = Math.floor(sr * seg), b = this.ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    }
    return b;
  }

  // ---------- instrumentos ----------
  // violão de cordas de aço (manouche): corda palhetada com filtro que fecha rápido; o acorde é "raspado" (notas defasadas)
  corda(m, t, vel = 1, dur = 0.35) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12 * vel, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const o = c.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = hz(m);
    o.connect(f); o.start(t); o.stop(t + dur + 0.05);
    f.connect(g).connect(this.seco);
  }
  pompe(notas, t, vel = 1) {
    notas.forEach((m, k) => this.corda(m, t + k * 0.012, vel, 0.22));   // abafado: curto, é o "tchic" da pompe
  }
  // acordeão musette: 2 palhetas desafinadas (o "batimento" típico do bal-musette) + oitava de baixo bem leve
  accordeon(notas, t, dur, vel = 1, vibrato = false) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 2100; f.Q.value = 0.7;
    const pico = 0.07 * vel / Math.sqrt(notas.length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pico, t + 0.05);
    g.gain.setValueAtTime(pico, t + Math.max(0.06, dur - 0.08));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    let lfo = null;
    if (vibrato) {
      lfo = c.createOscillator(); const lg = c.createGain();
      lfo.frequency.value = 5.2; lg.gain.value = 8; lfo.connect(lg);
      lfo.start(t); lfo.stop(t + dur + 0.05);
      lfo.lg = lg;
    }
    for (const m of notas) {
      for (const [tipo, det, mult] of [['sawtooth', -11, 1], ['sawtooth', 11, 1], ['square', 0, 0.5]]) {
        const o = c.createOscillator(), og = c.createGain();
        o.type = tipo; o.frequency.value = hz(m) * mult; o.detune.value = det;
        og.gain.value = mult < 1 ? 0.3 : 1;
        if (lfo) lfo.lg.connect(o.detune);
        o.connect(og).connect(f); o.start(t); o.stop(t + dur + 0.05);
      }
    }
    f.connect(g).connect(this.seco);
  }
  // contrabaixo em pizzicato: ataque macio, some devagar
  contrabbasso(m, t, dur) {
    const c = this.ctx, g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = hz(m);
    o2.type = 'sine'; o2.frequency.value = hz(m) / 2;
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); o2.connect(f); f.connect(g).connect(this.seco);
    for (const x of [o, o2]) { x.start(t); x.stop(t + dur + 0.05); }
  }
  // carrilhão suave (caixinha de música): seno + parcial alta que some rápido
  carillon(m, t, vel = 1, dur = 1.4) {
    const c = this.ctx;
    for (const [r, a, d] of [[1, 1, dur], [2, 0.25, dur * 0.5], [3.01, 0.12, dur * 0.25]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = hz(m) * r;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09 * vel * a, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.seco); o.start(t); o.stop(t + d + 0.05);
    }
  }
  // sino de igreja (parciais fora da série harmônica): toca ao entrar no jogo
  campana(t = this.ctx.currentTime + 0.02, m = 64) {
    const c = this.ctx;
    for (const [r, a, d] of [[0.5, 0.5, 4], [1, 0.4, 3.2], [1.19, 0.25, 2.4], [1.5, 0.2, 2], [2, 0.18, 1.6], [2.74, 0.1, 1.2], [3.76, 0.06, 0.9]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = hz(m) * r;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2 * a, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.seco); o.start(t); o.stop(t + d + 0.05);
    }
  }

  // ---------- partitura ----------
  tocarCompasso(n, t) {
    const i = n % 16, volta = Math.floor(n / 16) % 2, [b, acc] = AC[HARM[i]];
    // pompe de valse: contrabaixo no 1º tempo, violão abafado no 2º e no 3º
    this.contrabbasso(b, t, CROMA * 2.4);
    this.pompe(acc, t + CROMA * 2, 0.9);
    this.pompe(acc, t + CROMA * 4, 0.75);
    let s = t;
    if (volta === 0) {
      // 1ª volta: o acordeão canta a melodia (é o que soa "Paris" desde o 1º compasso)
      for (const [m, d] of MEL[i]) { const dur = d * CROMA; this.accordeon([m], s, dur * 0.95, 1.5, true); s += dur; }
    } else {
      // 2ª volta: carrilhão canta uma oitava acima; acordeão segura o acorde, bem baixo
      this.accordeon(acc, t, CROMA * 5.6, 0.55);
      for (const [m, d] of MEL[i]) { this.carillon(m + 12, s, 0.9, Math.max(0.9, d * CROMA * 1.6)); s += d * CROMA; }
    }
  }
  agendar() {
    const ate = this.ctx.currentTime + 0.35;
    while (this.prox < ate) {
      this.tocarCompasso(this.compasso++, this.prox);
      this.prox += CROMA * 6;
    }
  }

  // ---------- controle ----------
  avvia(volume = 0.6, atraso = 0.6) {
    if (this.ligada) return;
    this.ligada = true;
    const t = this.ctx.currentTime;
    this.prox = Math.max(this.prox, t + atraso);
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(volume, t + 1.5);
    this.agendar();
    this.timer = setInterval(() => this.agendar(), 120);
  }
  volume(v, seg = 2) {
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(v, t + seg);
  }
  ferma(seg = 0.8) {
    if (!this.ligada) return;
    this.ligada = false;
    this.volume(0, seg);
    clearInterval(this.timer);
    // o que já foi agendado termina em silêncio; a próxima volta recomeça do início do compasso seguinte
    this.prox = this.ctx.currentTime + seg + 0.1;
  }
}
