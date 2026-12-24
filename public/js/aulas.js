// Lições do "Aprender a jogar". Cada uma monta um tabuleiro pequeno e confere se o objetivo foi cumprido.
import { novoJogo, borda, pontos } from './logica.js';
// bichos: [galinha, galinha, sapo, sapo] de cada um; -1 = fora do tabuleiro. cercas: [borda, dono]
function cena(meus, dele, cercas = []) {
  const g = novoJogo('gramado', 2, 0); g.pondo = false; g.vez = 0; g.jogadas = 8;
  g.bichos = [...meus, ...dele]; cercas.forEach((k, i) => g.cercas.set(k, i % 2)); return g;
}
const fila = (l, falta) => [0, 1, 2, 3, 4, 5, 6].filter(c => c !== falta).map(c => borda(l * 7 + c, 2));
export const AULAS = [
  { titulo: 'O círculo', texto: 'Toque no seu círculo. Ele anda 1 casa e pode virar a esquina pra andar mais 1. Leve ele até a casa marcada e plante uma cerca em qualquer lado. Depois toque em Confirmar.',
    monta: () => cena([24, -1, -1, -1], [48, -1, -1, -1]), guia: { b: 0, para: 32 }, ok: j => j.para === 32,
    certo: 'Isso! Toda jogada é assim: andar e plantar uma cerca. Não vale ficar parado.', errado: 'Quase! A casa marcada fica na diagonal: o círculo vira a esquina e chega lá.' },
  { titulo: 'O quadrado', texto: 'O quadrado anda 1 ou 2 casas, sempre em linha reta. Leve ele 2 casas pra direita e plante uma cerca.',
    monta: () => cena([-1, -1, 22, -1], [48, -1, -1, -1]), guia: { b: 2, para: 24 }, ok: j => j.para === 24,
    certo: 'Boa! O quadrado cobre distância. O círculo é melhor pra manobrar em lugar apertado.', errado: 'O quadrado consegue ir mais longe: 2 casas em linha reta.' },
  { titulo: 'Contornar a cerca', texto: 'Ninguém atravessa cerca nem passa por cima de peça. Tem uma cerca à direita do círculo: suba e vire a esquina pra contornar.',
    monta: () => cena([22, -1, -1, -1], [48, -1, -1, -1], [borda(22, 1)]), guia: { b: 0, para: 16 }, ok: j => j.para === 16,
    certo: 'Cerca boa é a que obriga o vizinho a dar a volta.', errado: 'Dá pra contornar: uma casa pra cima e uma pra direita.' },
  { titulo: 'Fechar um quintal', texto: 'Só vale ponto a área cercada onde não tem peça do vizinho. Falta uma cerca pra fechar a parte de cima: vá até a abertura e tampe embaixo.',
    monta: () => cena([2, -1, -1, -1], [45, -1, -1, -1], fila(1, 3)), guia: { b: 0, para: 10, l1: 2 }, ok: (j, g) => pontos(g)[0] === 14,
    certo: 'Fechou! 14 casas, 14 pontos. Mas o vizinho ficou com as outras 35. Fechar cedo nem sempre é bom negócio.', errado: 'A abertura continua lá. Pare na casa marcada e plante a cerca embaixo dele.' },
  { titulo: 'Estratégia: fique com o lado maior', texto: 'Mesma abertura, mas agora é você quem escolhe o lado. Ache a jogada que deixa você com a área grande e o vizinho com a pequena.',
    monta: () => cena([10, -1, -1, -1], [-1, -1, 8, -1], fila(1, 3)), dica: { b: 0, para: 17, l1: 0 }, ok: (j, g) => pontos(g)[0] === 35,
    certo: '35 a 14! Antes de fechar, conte as casas dos dois lados.', errado: 'Ainda não. Passe pela abertura e feche a porta atrás de você.' },
  { titulo: 'Estratégia: tranque o vizinho', texto: 'O círculo do vizinho está no canto e só tem uma saída. Tampe essa saída com uma jogada.',
    monta: () => cena([40, -1, -1, -1], [48, -1, -1, -1], [borda(47, 1)]), dica: { b: 0, para: 41, l1: 2 }, ok: (j, g) => pontos(g)[1] === 1 && pontos(g)[0] === 48,
    certo: '48 a 1! Peça encostada na borda precisa de menos cercas pra ficar presa. Cuide das suas.', errado: 'Ele ainda consegue sair. A saída fica logo acima dele.' },
  { titulo: 'Estratégia: comece pelo meio', texto: 'Em 2 pessoas, a partida já começa com 2 círculos de cada um. Falta pôr os quadrados, um por vez. Ponha este onde ele alcança mais casas e é mais difícil de prender.',
    monta: () => novoJogo('gramado', 2, 0), dica: { por: true, b: 2, para: 24 }, ok: j => { const c = j.para % 7, l = Math.floor(j.para / 7); return c > 1 && c < 5 && l > 1 && l < 5; },
    certo: 'No meio ele tem saída pros 4 lados. Depois, ponha o outro longe dele pra disputar uma área diferente.', errado: 'Perto da borda ele tem menos saídas. Tente mais pro meio.' },
];
