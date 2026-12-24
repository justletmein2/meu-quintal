// Desenhos do Meu Quintal (tudo SVG próprio): gramado, cercas vivas, círculo e quadrado.
import { W, H, N, MAPAS } from './logica.js';
export const CORES = ['#e2452f', '#1f6fd1', '#f0a500', '#e0569b'];
export const NOMES_COR = ['vermelho', 'azul', 'amarelo', 'rosa'];
export const M = 20; // margem
export const centro = i => [M + (i % W) * 100 + 50, M + Math.floor(i / W) * 100 + 50];

function casa(t, i) {
  const [x, y] = centro(i), c = i % W, l = Math.floor(i / W), a = [`<rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="var(--grama${(c + l) % 2 ? 2 : ''})"/>`];
  if (t === '.') { const k = (i * 37) % 50 - 25; a.push(`<path d="M${x + k - 8} ${y + 28}l4-12 4 12 5-9 2 9" fill="none" stroke="var(--mata)" stroke-width="3" opacity=".35" stroke-linecap="round" stroke-linejoin="round"/>`); }
  if (t === 'a') a.push(`<rect x="${x - 45}" y="${y - 43}" width="90" height="86" rx="36" fill="#2f9fd8"/><path d="M${x - 24} ${y - 8}q10-9 20 0t20 0M${x - 14} ${y + 16}q9-8 18 0t18 0" fill="none" stroke="#c9efff" stroke-width="5" stroke-linecap="round"/>`);
  if (t === 'f') a.push(...[[-24, -22], [24, 22]].map(([p, q]) => `<g transform="translate(${x + p} ${y + q})">${[0, 72, 144, 216, 288].map(r => `<ellipse cy="-9" rx="6" ry="9" fill="#fff" transform="rotate(${r})"/>`).join('')}<circle r="6" fill="#ffc928"/></g>`));
  if (t === '3') a.push(`<g transform="translate(${x} ${y + 6})"><ellipse cx="-17" rx="16" ry="23" fill="#e8791c"/><ellipse cx="17" rx="16" ry="23" fill="#e8791c"/><ellipse rx="16" ry="26" fill="#ff962e"/><path d="M0-24q0-14 10-15" fill="none" stroke="#2c6e2f" stroke-width="8" stroke-linecap="round"/></g>`);
  return a.join('');
}
export const gramado = mapa => [...MAPAS[mapa].linhas.join('')].map(casa).join('');
export const miniMapa = mapa => `<svg viewBox="${M} ${M} ${W * 100} ${H * 100}" aria-hidden="true">${gramado(mapa)}</svg>`;

export function bordaXY(k) { // [x, y, deitada?]
  const i = k >> 1, [x, y] = centro(i);
  return k % 2 ? [x, y + 50, true] : [x + 50, y, false];
}
export function cerca(k, dono, nova) {
  const [x, y, deitada] = bordaXY(k);
  return `<g transform="translate(${x} ${y})${deitada ? '' : ' rotate(90)'}"><g class="cerca${nova ? ' nova' : ''}"><rect x="-50" y="-7" width="100" height="22" rx="11" fill="#123d18" opacity=".45"/>${[-40, -20, 0, 20, 40].map((p, n) => `<circle cx="${p}" cy="${n % 2 ? -2 : 1}" r="13" fill="#23702c"/>`).join('')}${[-34, -6, 26].map(p => `<circle cx="${p}" cy="-4" r="7" fill="#3f9a42"/>`).join('')}${[-28, 0, 28].map((p, n) => `<circle cx="${p}" cy="${n % 2 ? 4 : 0}" r="6" fill="${CORES[dono]}" stroke="#fff" stroke-width="2"/>`).join('')}</g></g>`;
}
// peças: círculo e quadrado de madeira pintada, com um entalhe próprio (folha dobrada = vira; duas riscas = vai reto)
const CIRCULO = c => `<circle cy="5" r="34" fill="#1d2a18" opacity=".35"/><circle r="33" fill="#fff"/><circle r="28" fill="${c}"/><path d="M-11 13V-3Q-11-11-3-11H12" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
const QUADRADO = c => `<rect x="-32" y="-27" width="64" height="64" rx="11" fill="#1d2a18" opacity=".35"/><rect x="-32" y="-32" width="64" height="64" rx="11" fill="#fff"/><rect x="-27" y="-27" width="54" height="54" rx="7" fill="${c}"/><path d="M-13-6H13M-13 7H13" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
export const corpoBicho = (tipo, c) => `<g class="corpo">${tipo ? QUADRADO(c) : CIRCULO(c)}</g>`;
export const icone = (tipo, c = CORES[0]) => `<svg viewBox="-40 -40 80 82" aria-hidden="true">${corpoBicho(tipo, c)}</svg>`;
export { N };
