// Regras do Meu Quintal. Nada de tela aqui: só o tabuleiro, as jogadas e a contagem.
// Dois jeitos de jogar (g.classico):
//  - novas: círculo anda 1 casa e pode virar 90° pra mais 1; quadrado anda 1 ou 2 em linha reta; é proibido ficar parado.
//  - clássicas: só círculos, que andam de 0 a 2 casas pra onde quiserem.
// 2 jogadores = 4 bichos cada, sem poda. 3 ou 4 = 2 bichos cada e uma poda (derrubar 1 cerca) por partida.
export const W = 7, H = 7, N = W * H;
export const MAPAS = {
  gramado: { nome: 'Gramado', linhas: Array(7).fill('.......') },
  horta: { nome: 'Horta', linhas: ['.......', '.f...f.', '..3....', '...a...', '....3..', '.f...f.', '.......'] },
  laguinho: { nome: 'Laguinho', linhas: ['f......', '....f..', '.......', '..aaa..', '.......', '..f....', '......f'] },
  pomar: { nome: 'Pomar', linhas: ['...f...', 'a.....3', '.......', 'f..3..f', '.......', '3.....a', '...f...'] },
};
export const VALOR = { '.': 1, f: 2, 3: 3, a: 0 };
export const lateral = (i, d) => { // vizinho pra cima, direita, baixo, esquerda (-1 = fora)
  const c = i % W;
  if (d === 0) return i >= W ? i - W : -1;
  if (d === 1) return c < W - 1 ? i + 1 : -1;
  if (d === 2) return i < N - W ? i + W : -1;
  return c > 0 ? i - 1 : -1;
};
export const borda = (i, d) => (d === 1 ? i * 2 : d === 2 ? i * 2 + 1 : d === 3 ? (i - 1) * 2 : (i - W) * 2 + 1);
export const donoDe = (g, b) => Math.floor(b / g.k);
export const tipoDe = (g, b) => (!g.classico && b % g.k >= g.k / 2 ? 1 : 0); // 0 círculo, 1 quadrado

export function novoJogo(mapa, n, comeca = 0, classico = false) {
  // em 2 pessoas, cada um já começa com 2 círculos em cantos opostos; depois todos põem 2 peças em vai e volta: A B B A, ou 1 2 3 3 2 1
  const k = n === 2 ? 4 : 2, ordem = [], bichos = Array(n * k).fill(-1);
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) ordem.push((comeca + (r ? n - 1 - i : i)) % n);
  if (n === 2) [bichos[0], bichos[1], bichos[4], bichos[5]] = [W + 1, N - W - 2, 2 * W - 2, N - 2 * W + 1];
  return { mapa, tipo: MAPAS[mapa].linhas.join(''), n, k, classico, ordem, comeca, bichos, cercas: new Map(), poda: Array(n).fill(n > 2 ? 1 : 0), vez: ordem[0], pondo: true, jogadas: 0, fim: false, ultima: null };
}
const clonar = g => ({ ...g, bichos: g.bichos.slice(), cercas: new Map(g.cercas), poda: g.poda.slice() });
export const livre = (g, i, d) => { const v = lateral(i, d); return v >= 0 && g.tipo[v] !== 'a' && !g.cercas.has(borda(i, d)); };
export const lados = (g, i) => [0, 1, 2, 3].filter(d => livre(g, i, d));
export const vazia = (g, i) => g.tipo[i] !== 'a' && !g.bichos.includes(i);
export const sem = (g, e) => { const x = clonar(g); x.cercas.delete(e); return x; };

export function destinos(g, b) {
  const de = g.bichos[b], out = new Set(); if (de < 0) return [];
  if (g.classico) out.add(de);
  for (let d = 0; d < 4; d++) {
    const m = lateral(de, d);
    if (!livre(g, de, d) || !vazia(g, m)) continue;
    out.add(m);
    for (let e = 0; e < 4; e++) {
      if (e === (d + 2) % 4 || (!g.classico && (tipoDe(g, b) ? e !== d : e === d))) continue;
      if (livre(g, m, e) && vazia(g, lateral(m, e))) out.add(lateral(m, e));
    }
  }
  return [...out].filter(i => lados(g, i).length);
}
// poda: nas regras novas, uma cerca no caminho; nas clássicas, uma cerca encostada no bicho
export function podas(g, b) {
  if (!g.poda[donoDe(g, b)] || g.bichos[b] < 0) return new Map();
  const out = new Map(), ja = destinos(g, b);
  for (const e of g.cercas.keys()) {
    if (g.classico && ![0, 1, 2, 3].some(d => lateral(g.bichos[b], d) >= 0 && borda(g.bichos[b], d) === e)) continue;
    const ds = destinos(sem(g, e), b).filter(i => g.classico || !ja.includes(i));
    if (ds.length) out.set(e, ds);
  }
  return out;
}
export const meus = (g, p = g.vez) => Array.from({ length: g.k }, (_, i) => p * g.k + i);
export function aPor(g, tipo) { return meus(g).find(b => g.bichos[b] < 0 && tipoDe(g, b) === tipo) ?? -1; }

// quintais: regiões separadas por cercas, com quem mora em cada uma
export function quintais(g) {
  const de = new Int8Array(N).fill(-1), regs = [];
  for (let s = 0; s < N; s++) {
    if (de[s] >= 0 || g.tipo[s] === 'a') continue;
    const r = { donos: new Set(), casas: [s], pontos: 0 }; de[s] = regs.length;
    for (let k = 0; k < r.casas.length; k++) {
      const i = r.casas[k]; r.pontos += VALOR[g.tipo[i]];
      for (let d = 0; d < 4; d++) if (livre(g, i, d)) { const v = lateral(i, d); if (de[v] < 0) { de[v] = regs.length; r.casas.push(v); } }
    }
    regs.push(r);
  }
  g.bichos.forEach((i, b) => { if (i >= 0) regs[de[i]].donos.add(donoDe(g, b)); });
  return { de, regs };
}
export function pontos(g, q = quintais(g)) {
  const p = Array(g.n).fill(0);
  if (!g.pondo) for (const r of q.regs) if (r.donos.size === 1) p[[...r.donos][0]] += r.pontos;
  return p;
}
export function vencedores(g) { // mais pontos; no empate, o maior quintal inteiro; se continuar igual, empate
  const q = quintais(g), p = pontos(g, q), maior = Array(g.n).fill(0);
  for (const r of q.regs) if (r.donos.size === 1) { const d = [...r.donos][0]; maior[d] = Math.max(maior[d], r.pontos); }
  const nota = p.map((v, i) => v * 100 + maior[i]), top = Math.max(...nota);
  return { quem: nota.flatMap((v, i) => (v === top ? [i] : [])), desempate: p.filter(v => v === Math.max(...p)).length > 1, maior };
}
function passarVez(g) {
  if (quintais(g).regs.every(r => r.donos.size < 2)) { g.fim = true; return; }
  for (let k = 1; k <= g.n; k++) {
    const p = (g.vez + k) % g.n;
    if (meus(g, p).some(b => destinos(g, b).length || podas(g, b).size)) { g.vez = p; return; }
  }
  g.fim = true;
}
// pôr bicho: { por: true, b, para }   jogada: { b, para, l1, e: cerca podada ou -1 }   (b = 0 a k-1, só os meus)
export function jogar(g, j) {
  if (g.fim) return null;
  const b = g.vez * g.k + j.b;
  if (!(j.b >= 0 && j.b < g.k) || !(j.para >= 0 && j.para < N)) return null;
  if (g.pondo) {
    if (!j.por || g.bichos[b] >= 0 || !vazia(g, j.para)) return null;
    const x = clonar(g); x.bichos[b] = j.para; x.jogadas++; x.ultima = { b, bordas: [] };
    if (x.jogadas < x.ordem.length) x.vez = x.ordem[x.jogadas]; else { x.pondo = false; x.vez = (x.comeca + x.n - 1) % x.n; passarVez(x); if (x.fim) return null; }
    return x;
  }
  if (j.por) return null;
  let x;
  if (j.e >= 0) { if (!podas(g, b).get(j.e)?.includes(j.para)) return null; x = sem(g, j.e); x.poda[g.vez] = 0; }
  else { if (!destinos(g, b).includes(j.para)) return null; x = clonar(g); }
  if (!(j.l1 >= 0 && j.l1 < 4) || !livre(x, j.para, j.l1)) return null;
  x.bichos[b] = j.para; x.cercas.set(borda(j.para, j.l1), g.vez); x.ultima = { b, bordas: [borda(j.para, j.l1)] };
  x.jogadas++; passarVez(x); return x;
}
export const escrever = j => (j.por ? ['p', j.b, j.para] : [j.b, j.para, j.l1, j.e >= 0 ? j.e : 'n']).join('-');
export const lerJogada = t => { const v = String(t).split('-'); return v[0] === 'p' ? { por: true, b: +v[1], para: +v[2] } : { b: +v[0], para: +v[1], l1: +v[2], e: v[3] === 'n' ? -1 : +v[3] }; };
export function todas(g, comPoda = false) {
  const out = [];
  if (g.pondo) { for (const t of [0, 1]) { const b = aPor(g, t); if (b >= 0) for (let i = 0; i < N; i++) if (vazia(g, i)) out.push({ por: true, b: b % g.k, para: i }); } return out; }
  for (const b of meus(g)) {
    for (const para of destinos(g, b)) for (const l1 of lados(g, para)) out.push({ b: b % g.k, para, l1, e: -1 });
    if (comPoda) for (const [e, ds] of podas(g, b)) { const x = sem(g, e); for (const para of ds) for (const l1 of lados(x, para)) out.push({ b: b % g.k, para, l1, e }); }
  }
  return out;
}

// ---------- robô ----------
export function previsao(g) { // quintal fechado conta inteiro; no aberto, a casa é de quem chega antes
  const q = quintais(g), p = pontos(g, q);
  if (!g.fim) {
    const dist = new Int8Array(N).fill(-1), dono = new Int8Array(N).fill(-1), fila = [];
    g.bichos.forEach((i, b) => { if (i >= 0) { dist[i] = 0; dono[i] = donoDe(g, b); fila.push(i); } });
    for (let k = 0; k < fila.length; k++) {
      const i = fila[k];
      for (let d = 0; d < 4; d++) {
        if (!livre(g, i, d)) continue;
        const v = lateral(i, d);
        if (dist[v] < 0) { dist[v] = dist[i] + 1; dono[v] = dono[i]; fila.push(v); }
        else if (dist[v] === dist[i] + 1 && dono[v] !== dono[i]) dono[v] = -2;
      }
    }
    for (let i = 0; i < N; i++) if (q.de[i] >= 0 && (g.pondo || q.regs[q.de[i]].donos.size > 1) && dono[i] >= 0) p[dono[i]] += VALOR[g.tipo[i]] * .8;
  }
  return p;
}
function nota(g, eu) { const p = previsao(g); return p[eu] - Math.max(...p.filter((_, k) => k !== eu)); }
export function pensar(g, nivel = 'esperto') {
  const eu = g.vez; let js = todas(g); if (!js.length) js = todas(g, true);
  if (g.pondo) js = js.filter(j => { const c = j.para % W, l = Math.floor(j.para / W); return c > 0 && c < W - 1 && l > 0 && l < H - 1; });
  const op = js.map(j => { const x = jogar(g, j); return x && { j, x, v: nota(x, eu) + Math.random() * (nivel === 'facil' ? 9 : g.pondo ? 2 : .4) }; }).filter(Boolean).sort((a, b) => b.v - a.v);
  if (nivel === 'facil' || g.pondo) return op[0].j;
  const cand = op.slice(0, 10);
  for (const c of cand) if (!c.x.fim && c.x.vez !== eu) c.v = Math.min(...todas(c.x, false).map(r => nota(jogar(c.x, r), eu)), 99) + Math.random() * .3;
  return cand.sort((a, b) => b.v - a.v)[0].j;
}
