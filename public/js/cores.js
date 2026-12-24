// Cores dos jogadores: paletas prontas e contas do seletor (matiz, saturação, brilho).
export const PALETAS = {
  verao: { nome: 'Verão frio', conjuntos: [['#a83d62', '#4a6a94', '#7fb3a6', '#dba9b8'], ['#34466b', '#c96a80', '#8fb4d1', '#a9b1ba'], ['#3f7270', '#d48ca3', '#5f7fb0', '#cfc8c4']],
    tons: ['#a83d62', '#c96a80', '#d48ca3', '#dba9b8', '#34466b', '#4a6a94', '#5f7fb0', '#8fb4d1', '#3f7270', '#7fb3a6', '#a9b1ba', '#8b6b6e'] },
  outono: { nome: 'Outono profundo', conjuntos: [['#8f2a22', '#1d5560', '#c8922b', '#6b6b2a'], ['#6e1f2a', '#cf6a22', '#2f4f36', '#dcc08a'], ['#b5532a', '#22344a', '#8c8a3a', '#5a3522']],
    tons: ['#6e1f2a', '#8f2a22', '#b5532a', '#cf6a22', '#c8922b', '#dcc08a', '#8c8a3a', '#6b6b2a', '#2f4f36', '#1d5560', '#22344a', '#5a3522'] },
};
export const ORIGINAIS = ['#b8382d', '#2f5f9e', '#dba032', '#d07f98'];
export const valida = c => /^#[0-9a-f]{6}$/i.test(c);
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function paraHSV(hex) {
  const [r, g, b] = rgb(hex).map(v => v / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b);
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, M ? d / M : 0, M];
}
export const deHSV = (h, s, v) => '#' + [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
export function parecidas(a, b) { // distância que leva em conta como o olho vê
  const [x, y] = [rgb(a), rgb(b)], m = (x[0] + y[0]) / 2, [r, g, z] = x.map((v, i) => v - y[i]);
  return Math.sqrt((2 + m / 256) * r * r + 4 * g * g + (2 + (255 - m) / 256) * z * z) < 95;
}
