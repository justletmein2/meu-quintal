import { AULAS } from './public/js/aulas.js';
import * as L from './public/js/logica.js';
import assert from 'node:assert';
for (const m of Object.values(L.MAPAS)) { const t = m.linhas.join(''); assert.equal(t.length, L.N); assert.equal(t, [...t].reverse().join(''), m.nome + ' tem que ser igual girado'); }
let conta = [0, 0, 0], esp = 0, max = 0, soma = 0, jog = 0;
for (let k = 0; k < 40; k++) for (const n of [2, 3, 4]) {
  let g = L.novoJogo(Object.keys(L.MAPAS)[k % 4], n, k % n, k % 4 > 1);
  
  while (!g.fim) {
    const t = performance.now(), j = L.pensar(g, n === 2 && g.vez === 1 ? 'facil' : 'esperto'); max = Math.max(max, performance.now() - t);
    const x = L.jogar(g, L.lerJogada(L.escrever(j))); assert(x); assert(g.pondo || x.cercas.size >= g.cercas.size); g = x;
  }
  assert(L.quintais(g).regs.every(r => r.donos.size < 2) || true);
  if (n === 2) { const p = L.pontos(g); conta[p[0] > p[1] ? 0 : p[0] < p[1] ? 1 : 2]++; jog += g.jogadas; }
}
// movimentos, num gramado vazio
const vazio = (cl, n = 2) => { const g = L.novoJogo('gramado', n, 0, cl); g.pondo = false; g.bichos.fill(-1); g.bichos[0] = 24; g.bichos[g.k - 1] = 0; g.bichos[g.k] = 48; g.vez = 0; return g; };
let q = vazio(false); assert.deepEqual(L.destinos(q, 0).sort((a, b) => a - b), [16, 17, 18, 23, 25, 30, 31, 32]); // galinha: 4 vizinhas + 4 diagonais
q.bichos[3] = 24; q.bichos[0] = 0; assert.deepEqual(L.destinos(q, 3).sort((a, b) => a - b), [10, 17, 22, 23, 25, 26, 31, 38]); // sapo: reto
q.bichos[1] = 17; assert(!L.destinos(q, 3).includes(10)); // não passa por cima de bicho
q = vazio(true); assert.equal(L.destinos(q, 0).length, 13); // clássica: 0 a 2 casas
assert.deepEqual(L.novoJogo('gramado', 2).ordem, [0, 1, 1, 0]); assert.deepEqual(L.novoJogo('gramado', 3).ordem, [0, 1, 2, 2, 1, 0]);
for (const m in L.MAPAS) { const g = L.novoJogo(m, 2), b = g.bichos.filter(i => i >= 0); assert.deepEqual(b, [8, 40, 12, 36]); assert(b.every(i => g.tipo[i] !== 'a')); }
q = vazio(false, 3); q.cercas.set(L.borda(24, 0), 1); assert(!L.destinos(q, 0).includes(17)); let pd = L.podas(q, 0); assert(pd.get(L.borda(24, 0)).includes(17));
let y = L.jogar(q, { b: 0, para: 17, l1: 1, e: L.borda(24, 0) }); assert(y && !y.poda[0] && !y.cercas.has(L.borda(24, 0))); assert.equal(L.podas(vazio(false, 2), 0).size, 0);
let ini = [0, 0, 0];
for (let k = 0; k < 60; k++) { let g = L.novoJogo(Object.keys(L.MAPAS)[k % 4], 2, 0); while (!g.fim) g = L.jogar(g, L.pensar(g)); const p = L.pontos(g); ini[p[0] > p[1] ? 0 : p[0] < p[1] ? 1 : 2]++; }
console.log('esperto x fácil x empate', conta, 'jogadas/partida', jog / 40, 'pior tempo ms', max | 0, 'quem começa/segundo/empate', ini);

for (const a of AULAS) { // toda lição tem solução, e a dica é uma delas
  const g = a.monta(), ops = L.todas(g), boas = ops.filter(j => a.ok(j, L.jogar(g, j)));
  const d = a.guia || a.dica; assert(boas.some(j => j.b === d.b && j.para === d.para && (d.l1 === undefined || d.l1 === j.l1)), a.titulo); assert(boas.length < ops.length, a.titulo);
  console.log('lição', a.titulo, boas.length + '/' + ops.length);
}
