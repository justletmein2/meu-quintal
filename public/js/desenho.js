// Desenhos do Meu Quintal (tudo SVG próprio): monta tabuleiro, cercas e peças na aparência escolhida.
import { W, H, N, MAPAS } from './logica.js';
import { TABS, PECAS, barra } from './visuais.js';
export const CORES = ['#e2452f', '#1f6fd1', '#f0a500', '#e0569b'];
export const NOMES_COR = ['vermelho', 'azul', 'amarelo', 'rosa'];
export const M = 20; // margem
export const centro = i => [M + (i % W) * 100 + 50, M + Math.floor(i / W) * 100 + 50];

// aparência em uso (ver visuais.js); qualquer desenho aceita outra pra servir de amostra
export const V = { tab: 'quintal', pecas: 'lisas' };
function casa(t, i, T) {
  const [x, y] = centro(i), c = i % W, l = Math.floor(i / W);
  return `<rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="${(c + l) % 2 ? T.b : T.a}"/>` + (t === 'a' ? T.o(x, y) : t === 'f' ? T.f(x, y) : t === '3' ? T.t(x, y) : '');
}
export const gramado = (mapa, tab = V.tab) => [...MAPAS[mapa].linhas.join('')].map((t, i) => casa(t, i, TABS[tab])).join('');
export const miniMapa = mapa => `<svg viewBox="${M} ${M} ${W * 100} ${H * 100}" aria-hidden="true">${gramado(mapa)}</svg>`;

export function bordaXY(k) { // [x, y, deitada?]
  const i = k >> 1, [x, y] = centro(i);
  return k % 2 ? [x, y + 50, true] : [x + 50, y, false];
}
export function cerca(k, dono, nova) {
  const [x, y, deitada] = bordaXY(k);
  return `<g transform="translate(${x} ${y})${deitada ? '' : ' rotate(90)'}"><g class="cerca${nova ? ' nova' : ''}">${barra(CORES[dono])}</g></g>`;
}
export const boneco = { svg: null }; // o main.js põe aqui o desenhista do boneco
// tipo 0 = círculo, 1 = quadrado. Sem boneco conhecido (mesmo celular), "Meu boneco" vira a peça lisa.
export function corpoBicho(tipo, c, look, pecas = V.pecas) {
  let p = PECAS[pecas]; if (p.boneco && !(look && boneco.svg)) p = PECAS.lisas;
  const av = t => boneco.svg(look, t).replace('<svg ', `<svg x="${-t / 2}" y="${-t / 2}" `);
  return `<g class="corpo">${p.d[tipo](c, av)}</g>`;
}
export const icone = (tipo, c = CORES[0], look, pecas) => `<svg viewBox="-40 -40 80 82" aria-hidden="true">${corpoBicho(tipo, c, look, pecas)}</svg>`;
// pedacinho de tabuleiro com peças e cercas, pra mostrar uma combinação
export function amostra(v, look) {
  const em = (i, t, d) => { const [x, y] = centro(i); return `<g transform="translate(${x} ${y})">${corpoBicho(t, CORES[d], look, v.pecas)}</g>`; };
  return `<svg viewBox="112 112 416 316" aria-hidden="true">${gramado('horta', v.tab)}<rect x="112" y="112" width="416" height="316" fill="none" stroke="${TABS[v.tab].moldura}" stroke-width="16"/>${[[10 * 2 + 1, 0], [10 * 2, 0], [17 * 2 + 1, 1], [15 * 2, 1], [23 * 2 - 13, 0]].filter(([k]) => k >= 0).map(([k, d]) => cerca(k, d)).join('')}${em(9, 0, 0)}${em(11, 1, 1)}${em(15, 1, 0)}${em(18, 0, 1)}</svg>`;
}
export { N };
