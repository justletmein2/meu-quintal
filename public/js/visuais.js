// Aparência escolhida por cada jogador: 3 tabuleiros lisos, 1 realista e 4 jogos de peças (desenhos próprios).
// Regra do Lucas: minimalista. Sem textura, sem enfeite; a cerca é uma barra na cor de quem plantou.
// Só muda o que se vê neste celular; as regras e os outros jogadores não são afetados.
import { pedra, arquivo } from './tinta.js';
const pinos = (x, y, onde, cor) => onde.map(([p, q]) => `<circle cx="${x + p}" cy="${y + q}" r="9" fill="${cor}"/>`).join('');
const tab = (nome, a, b, moldura, pino, buraco) => ({ nome, a, b, moldura,
  f: (x, y) => pinos(x, y, [[-15, 0], [15, 0]], pino),
  t: (x, y) => pinos(x, y, [[-17, 13], [17, 13], [0, -15]], pino),
  o: (x, y) => `<rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="${buraco}"/>` });
export const TABS = {
  quintal: tab('Quintal', 'var(--grama)', 'var(--grama2)', 'var(--folha)', '#fff', 'var(--folha)'),
  madeira: tab('Madeira', '#e3bd8a', '#d9b07a', '#6e4324', '#6e4324', '#6e4324'),
  realista: { nome: 'Realista', foto: true, moldura: '#2a170c' },
  noite: tab('Noite', '#2b4158', '#253950', '#0f1b28', '#f4d98b', '#0f1b28'),
};
// aparência em uso
export const V = { tab: 'quintal', pecas: 'lisas', luz: 'dia' };
export const LUZES = { dia: 'Luz do dia', por: 'Pôr do sol', neutra: 'Neutra' };
// estilo Realista: imagens 3D (arte/realista.py). Tamanho em unidades do tabuleiro (casa = 100), com folga pra sombra.
const TAM = { tabuleiro: 740, dois: 130, tres: 130, pedra: 130 }, imagem = (href, t, x, y) => `<image href="${href}" x="${x - t / 2}" y="${y - t / 2}" width="${t}" height="${t}"/>`;
export const foto = (nome, x = 0, y = 0) => imagem(arquivo(`${nome}-${V.luz}.webp`), TAM[nome], x, y);
export const marmore = (forma, p) => { const u = pedra(forma, p); return u && imagem(u, 200, 0, 0); }; // null enquanto a cor não ficou pronta
// barra deitada, 100 de comprimento, centrada no zero
export const barra = c => `<rect x="-47" y="-7.5" width="94" height="15" rx="7.5" fill="${c}" stroke="#fff" stroke-width="3"/>`;

// a base redonda é sempre o círculo (vira a esquina) e a quadrada é sempre o quadrado (vai reto)
const R = (c, dentro = c) => `<circle r="33" fill="#fff"/><circle r="30" fill="${c}"/>${dentro === c ? '' : `<circle r="23" fill="${dentro}"/>`}`;
const Q = (c, dentro = c) => `<rect x="-31" y="-31" width="62" height="62" rx="10" fill="#fff"/><rect x="-28" y="-28" width="56" height="56" rx="8" fill="${c}"/>${dentro === c ? '' : `<rect x="-21" y="-21" width="42" height="42" rx="5" fill="${dentro}"/>`}`;
export const PECAS = {
  lisas: { nome: 'Lisas', d: [c => R(c), c => Q(c)] },
  bichos: { nome: 'Galinha e sapo', d: [
    c => R(c, '#fff') + '<path d="M-7-13a5 5 0 0 1 7-5 5 5 0 0 1 7 5z" fill="#d8301f"/><circle cx="-8" cy="-3" r="3" fill="#2b2118"/><circle cx="8" cy="-3" r="3" fill="#2b2118"/><path d="M-6 3H6L0 12Z" fill="#f59a16"/>',
    c => Q(c, '#7cc152') + '<circle cx="-9" cy="-8" r="7" fill="#fff"/><circle cx="9" cy="-8" r="7" fill="#fff"/><circle cx="-9" cy="-8" r="3" fill="#1c2f16"/><circle cx="9" cy="-8" r="3" fill="#1c2f16"/><path d="M-10 7q10 8 20 0" fill="none" stroke="#1c2f16" stroke-width="3" stroke-linecap="round"/>'] },
  marmore: { nome: 'Mármore', d: [(c, av, i) => marmore('circulo', i) || R(c), (c, av, i) => marmore('quadrado', i) || Q(c)] },
  boneco: { nome: 'Meu boneco', boneco: true, d: [(c, av) => R(c) + av(48), (c, av) => Q(c) + av(46)] },
};
