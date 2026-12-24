// Efeitos feitos na hora e pares de músicas (Suno): sorteia a primeira do par e, quando acaba, toca a outra.
// Se os arquivos não existirem, toca a musiquinha sintetizada.
let ctx, geral, prox = 0, passo = 0;
const ler = (k, p) => { try { return localStorage.getItem(k) ?? p; } catch { return p; } }, por = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
export const PARES = {
  quintal: { nome: 'Quintal', faixas: ['musica/quintal-1.mp3', 'musica/quintal-2.mp3'] },
  toccata: { nome: 'Toccata', faixas: ['musica/toccata-1.mp3'] }, // falta o take 2 (Suno 2c4738b8): pôr 'musica/toccata-2.mp3'
};
let qual = ler('mq_par', 'quintal'); if (!Object.hasOwn(PARES, qual)) qual = 'quintal';
export const par = () => qual;
let FAIXAS = PARES[qual].faixas;
const PREVIA = !!globalThis.__PREVIA;
let faixa = Math.floor(Math.random() * FAIXAS.length), tocador = null, falhas = PREVIA ? FAIXAS.length : 0;
let musica = ler('mq_musica', '1') === '1', efeitos = ler('mq_efeitos', '1') === '1';
export const temMusica = () => musica, temEfeitos = () => efeitos;
export const setMusica = v => { musica = v; por('mq_musica', v ? '1' : '0'); cuidarFaixa(); };
export const setEfeitos = v => { efeitos = v; por('mq_efeitos', v ? '1' : '0'); };
export function acordar() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); geral = ctx.createGain(); geral.gain.value = .5; geral.connect(ctx.destination); setInterval(tocarMusica, 90); } catch { return; } }
  if (ctx.state === 'suspended') ctx.resume();
  cuidarFaixa();
}
export function setPar(k) {
  if (k === qual) return; qual = k; por('mq_par', k); FAIXAS = PARES[k].faixas; faixa = Math.floor(Math.random() * FAIXAS.length); falhas = PREVIA ? FAIXAS.length : 0;
  if (tocador) tocador.src = FAIXAS[faixa];
  cuidarFaixa();
}
function cuidarFaixa() {
  if (!ctx || falhas >= FAIXAS.length) return;
  if (!tocador) {
    if (!musica) return;
    tocador = new Audio(); const g = ctx.createGain(); g.gain.value = .35;
    ctx.createMediaElementSource(tocador).connect(g).connect(ctx.destination);
    const outra = () => { faixa = (faixa + 1) % FAIXAS.length; tocador.src = FAIXAS[faixa]; cuidarFaixa(); };
    tocador.onended = outra; tocador.onplaying = () => { falhas = 0; };
    tocador.onerror = () => { if (++falhas < FAIXAS.length) outra(); };
    tocador.src = FAIXAS[faixa];
  }
  if (musica && !document.hidden) tocador.play().catch(() => {}); else tocador.pause();
}
document.addEventListener('visibilitychange', cuidarFaixa);
function nota(f, t, d, v = .2, tipo = 'triangle', f2 = f) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(geral); o.start(t); o.stop(t + d + .02);
}
const hz = m => 440 * 2 ** ((m - 69) / 12);
const ACORDES = [[48, 64, 67, 72], [53, 65, 69, 72], [50, 65, 69, 74], [55, 62, 67, 71]];
const MELODIA = [1, 0, 2, 0, 3, 2, 0, 1, 2, 0, 1, 0, 3, 0, 2, 0];
function tocarMusica() {
  if (falhas < FAIXAS.length || !musica || document.hidden || ctx.state !== 'running') { prox = 0; return; }
  if (prox < ctx.currentTime) prox = ctx.currentTime + .05;
  while (prox < ctx.currentTime + .25) {
    const a = ACORDES[(passo >> 4) % 4], s = passo % 16, m = MELODIA[(s + (passo >> 6) * 3) % 16];
    if (s % 8 === 0) nota(hz(a[0]), prox, .5, .1); if (s % 8 === 4) nota(hz(a[0] + 7), prox, .3, .07);
    if (m) nota(hz(a[m] + 12), prox, .28, .05);
    prox += .21; passo++;
  }
}
export function som(qual) {
  if (!efeitos || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (qual === 'circulo') { nota(520, t, .09, .22, 'sine', 700); nota(780, t + .08, .1, .16, 'sine', 900); }
  if (qual === 'quadrado') { nota(260, t, .08, .3, 'triangle', 220); nota(390, t + .09, .1, .22, 'triangle', 330); }
  if (qual === 'cerca') { nota(240, t, .09, .35, 'triangle', 120); nota(520, t + .07, .12, .15); }
  if (qual === 'toque') nota(560, t, .06, .15);
  if (qual === 'vez') { nota(hz(72), t, .15, .2); nota(hz(79), t + .12, .22, .2); }
  if (qual === 'fechou') [67, 72, 76].forEach((m, i) => nota(hz(m), t + i * .08, .25, .2));
  if (qual === 'fim') [60, 64, 67, 72, 76, 79].forEach((m, i) => nota(hz(m), t + i * .11, .4, .22));
}
