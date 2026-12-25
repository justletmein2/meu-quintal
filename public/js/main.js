// Meu Quintal: telas e fluxo. As regras ficam em logica.js e os desenhos em desenho.js.
import { avatarSVG, comemoracaoHTML, lookPadrao, normalizar, nivelDe } from '/forma-palavras/js/avatar.js';
import { abrirEditorBoneco } from '/forma-palavras/js/boneco-editor.js';
import * as L from './logica.js';
import * as D from './desenho.js';
import { AULAS } from './aulas.js';
import { TABS, PECAS, LUZES } from './visuais.js';
import { PALETAS, ORIGINAIS, valida, paraHSV, deHSV, parecidas } from './cores.js';
import { tingir } from './tinta.js';
import * as A from './audio.js';
import * as net from './net.js';

const PREVIA = !!globalThis.__PREVIA, $ = id => document.getElementById(id), params = new URLSearchParams(location.search);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const guardado = { ler(k) { try { return localStorage.getItem(k); } catch { return null; } }, por(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const LOOK_ROBO = { tipo: 'robo', corRobo: 'prata', modeloRobo: 'quadrado', olhos: 'normal', boca: 'sorriso', fundo: 'ceu', comemora: 'danca', frase: 'ganhei' };
const S = {
  modo: null,                    // 'robo' | 'junto' | 'online'
  fase: 'inicio',                // inicio | sala | jogo | fim
  code: null, meta: null, players: {}, sairSala: null, round: -1,
  g: null, jogs: [], desde: 0,   // jogo atual, quem joga ({id,name,look}), início desta vez
  b: null, para: null, l1: -1, e: -1, podar: false, // o que estou escolhendo (bicho, casa, cerca podada)
  cfg: { mapa: 'gramado', regras: 'novas', tempo: 90, qtd: 2, nivel: 'esperto' }, enviando: -1,
};
try { Object.assign(S.cfg, JSON.parse(guardado.ler('mq_cfg') || '{}')); } catch {}
const agora = () => (S.modo === 'online' ? net.agora() : Date.now());
function mostrar(id) { document.querySelectorAll('.tela').forEach(t => t.classList.toggle('ativa', t.id === id)); scrollTo(0, 0); }
let toastT; function toast(m, ms = 2600) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
const erro = m => { $('erroInicio').textContent = m || ''; };

// ---------- som e tema ----------
const botoesSom = () => { $('btnMusica').classList.toggle('off', !A.temMusica()); $('btnEfeitos').classList.toggle('off', !A.temEfeitos()); };
$('btnMusica').onclick = () => { A.setMusica(!A.temMusica()); botoesSom(); };
$('btnEfeitos').onclick = () => { A.setEfeitos(!A.temEfeitos()); botoesSom(); };
botoesSom(); document.addEventListener('pointerdown', A.acordar);
let tema = guardado.ler('cp_tema') || 'claro';
function corDaBarra() { document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--ceu').trim(); }
function porTema() { document.documentElement.dataset.tema = tema; $('btnTema').textContent = tema === 'escuro' ? '☀️' : '🌙'; $('btnTema').setAttribute('aria-label', tema === 'escuro' ? 'Tema claro' : 'Tema escuro'); corDaBarra(); }
$('btnTema').onclick = () => { tema = tema === 'escuro' ? 'claro' : 'escuro'; guardado.por('cp_tema', tema); porTema(); };
porTema();

// ---------- perfil: o mesmo de todos os jogos ----------
const PK = 'cp_perfil2', PS = () => (net.modoLocal() ? sessionStorage : localStorage);
let P = { tag: '', look: lookPadrao(), xp: 0, ach: {}, pagas: [] };
try { P = { ...P, ...JSON.parse(PS().getItem(PK) || '{}') }; } catch {}
P.look = normalizar(P.look);
const nivel = () => nivelDe(P.xp || 0), publico = () => ({ name: P.tag, look: P.look, lvl: nivel() });
function guardarLocal() { try { PS().setItem(PK, JSON.stringify({ ...JSON.parse(PS().getItem(PK) || '{}'), ...P })); } catch {} }
async function sincronizar() {
  if (!PREVIA && net.onlineDisponivel()) try {
    await net.conectar();
    const r = await net.lerPerfil();
    if (r && r.tag) { P = { ...P, ...r, look: normalizar(r.look), ach: { ...P.ach, ...r.ach }, pagas: r.pagas || [] }; guardarLocal(); }
    else if (P.tag) { if (await net.reservarTag(P.tag)) await net.salvarPerfil({ tag: P.tag, look: P.look, xp: P.xp || 0 }); else { P.tag = ''; guardarLocal(); } }
  } catch (e) { console.warn(e); erro('Sem conexão agora. Dá pra jogar contra o robô ou no mesmo celular.'); }
  desenharInicio();
}
function desenharInicio() {
  const fixa = guardado.ler('mq_salaFixa') || 'CALU';
  $('btnSalaFixa').hidden = false; $('btnSalaFixa').textContent = `Entrar na sala ${fixa}`;
  $('btnEditar').innerHTML = avatarSVG(P.look, 64); $('tagResumo').textContent = P.tag || 'Crie seu boneco'; $('nivelResumo').textContent = 'Nv ' + nivel();
}
async function editar() {
  const novo = await abrirEditorBoneco({ perfil: P, pedirNome: !P.tag, salvar: async ({ look, tag }) => {
    if (net.conectado()) {
      if (tag && tag !== P.tag && !(await net.reservarTag(tag, P.tag))) return 'Esse gamertag já tem dono. Tenta outro';
      await net.salvarPerfil(tag ? { look, tag } : { look });
    }
    return null;
  } });
  if (!novo) return false;
  P.look = novo.look; if (novo.tag) P.tag = novo.tag; guardarLocal(); desenharInicio(); return true;
}
$('btnEditar').onclick = $('btnEditar2').onclick = editar;
function darXP(venceu) {
  const chave = `mq:${S.code}:${S.meta.startAt}`; P.pagas = P.pagas || [];
  if (P.pagas.includes(chave)) return;
  P.xp = (P.xp || 0) + 15 + (venceu ? 25 : 0); P.pagas = [...P.pagas, chave].slice(-30); guardarLocal();
  net.salvarPerfil({ xp: P.xp, pagas: P.pagas }).catch(() => {});
}

// ---------- início e salas ----------
$('notaPrevia').hidden = !PREVIA; $('blocoOnline').hidden = PREVIA; if (PREVIA) $('linkHub').hidden = true;
function pintarInicio() { // o que depende da aparência na tela inicial
$('tituloCerca').innerHTML = `<svg viewBox="0 0 640 110" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(i => `<g transform="translate(${70 + i * 100} 88)">${D.cerca(1, i % 2, true).replace(/translate\([^)]*\)/, 'translate(0 0)').replace('class="cerca nova"', `class="cerca nova" style="animation-delay:${.3 + i * .16}s;animation-fill-mode:backwards"`)}</g>`).join('')}<g transform="translate(120 42)" class="bicho meu">${D.corpoBicho(0, D.CORES[0])}</g><g transform="translate(520 42)" class="bicho meu">${D.corpoBicho(1, D.CORES[1])}</g></svg>`;
}
const trecho = (mapa, i) => { const [x, y] = D.centro(i); return `<svg viewBox="${x - 50} ${y - 50} 100 100" aria-hidden="true">${D.gramado(mapa)}</svg>`; };
const pintarRegras = () => { $('regrasTexto').innerHTML = [
  [trecho('gramado', 24), '<b>Começo:</b> em 2 pessoas, cada um já tem 2 círculos no tabuleiro e põe mais 2 quadrados. Em 3 ou 4, cada um põe 1 círculo e 1 quadrado. A ordem é de vai e volta: quem põe a primeira peça também põe a última (1, 2, 2, 1).'],
  [D.icone(0), '<b>Círculo:</b> anda 1 casa e, se quiser, vira a esquina e anda mais 1.'],
  [D.icone(1, D.CORES[1]), '<b>Quadrado:</b> anda 1 ou 2 casas em linha reta. Ninguém passa por cima de peça nem de cerca.'],
  [`<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(-20 -20)">${D.cerca(1, 0)}</g></svg>`, 'Na sua vez, <b>ande e plante uma cerca</b> num lado da casa onde a peça parou. Não vale ficar parado. Dá pra mudar de ideia até tocar em <b>Confirmar</b>.'],
  [trecho('horta', 16), `Acaba quando ninguém divide quintal com vizinho. Ganha quem tiver <b>mais área</b>; no empate, o maior quintal inteiro. No Gramado cada casa vale 1. Nos outros mapas, a casa com 2 pinos vale 2, com 3 pinos vale 3, e a casa escura é obstáculo.`],
  [`<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(-20 -20)">${D.cerca(1, 1)}</g><path d="M22 20l56 56M78 20L22 76" stroke="#e2452f" stroke-width="9" stroke-linecap="round"/></svg>`, '<b>Poda</b> (só em 3 ou 4 pessoas): uma vez por partida, derrube uma cerca que esteja no seu caminho e passe.'],
  [D.icone(0, D.CORES[2]), '<b>Regras clássicas:</b> só círculos, que andam de 0 a 2 casas em qualquer direção e podem ficar parados. A poda vale só pra cerca encostada na peça.'],
].map(([i, t]) => `<div class="regra">${i}<p>${t}</p></div>`).join(''); };
$('codigo').oninput = () => { $('codigo').value = $('codigo').value.toUpperCase().replace(/[^A-Z]/g, ''); };
$('codigo').onkeydown = e => { if (e.key === 'Enter') $('btnEntrar').click(); };
if (params.get('sala')) $('codigo').value = params.get('sala').toUpperCase().slice(0, 4);
const online = (b, fn) => async () => {
  erro(); if (!P.tag && !(await editar())) return;
  b.disabled = true;
  try { await net.conectar(); await fn(); } catch (e) { console.warn(e); erro(/permission/i.test(e.message || '') ? 'O banco ainda não liberou este jogo (faltam as regras do Firebase).' : 'Não deu certo: ' + (e.message || e)); }
  b.disabled = false;
};
$('btnCriar').onclick = online($('btnCriar'), async () => entrarSala(await net.criarSala()));
$('btnSalaFixa').onclick = online($('btnSalaFixa'), async () => { const c = guardado.ler('mq_salaFixa') || 'CALU'; await net.abrirSalaFixa(c); await entrarSala(c); });
$('btnEntrar').onclick = online($('btnEntrar'), async () => {
  const c = $('codigo').value;
  if (c.length !== 4) return erro('O código tem 4 letras');
  if (net.SALAS_FIXAS.includes(c)) await net.abrirSalaFixa(c); else if (!(await net.salaExiste(c))) return erro('Não achei essa sala');
  await entrarSala(c);
});
function porNaUrl(c) { if (PREVIA) return; const q = new URLSearchParams(location.search); c ? q.set('sala', c) : q.delete('sala'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); }
async function entrarSala(c) {
  Object.assign(S, { modo: 'online', code: c, round: -1, fase: 'sala', meta: null });
  if (net.SALAS_FIXAS.includes(c)) guardado.por('mq_salaFixa', c);
  porNaUrl(c); $('codigoSala').textContent = c; mostrar('telaSala');
  S.sairSala = await net.entrar(c, publico(), aoMudar);
}
function local(modo) { Object.assign(S, { modo, code: null, fase: 'sala', players: {}, round: 0, meta: { status: 'lobby', round: 0, mapa: S.cfg.mapa, regras: S.cfg.regras, tempo: 0 } }); mostrar('telaSala'); desenharSala(); }
$('btnRobo').onclick = () => { S.dicas = false; local('robo'); }; $('btnJunto').onclick = () => local('junto');
function sair() { S.dicas = false; S.guia = null; S.sairSala?.(); Object.assign(S, { modo: null, fase: 'inicio', code: null, meta: null, g: null, sairSala: null, round: -1 }); porNaUrl(null); desenharInicio(); mostrar('telaInicio'); }
$('btnSairSala').onclick = sair;
let armado = 0; $('btnSairJogo').onclick = () => { if (S.fase === 'fim' || S.modo === 'aula' || Date.now() - armado < 2500) return sair(); armado = Date.now(); toast('Toque em "Sair" de novo pra sair da partida'); };
const souHost = () => S.modo !== 'online' || S.meta?.host === net.meuId();

let assumindo = false;
function verHost() { // o anfitrião saiu? quem está há mais tempo assume
  if (assumindo || S.players[S.meta.host]?.online) return;
  const on = Object.entries(S.players).filter(([, p]) => p.online).sort((a, b) => (a[1].joined || 0) - (b[1].joined || 0));
  if (on[0]?.[0] === net.meuId()) { assumindo = true; net.atualizarMeta(S.code, { host: net.meuId() }).catch(() => {}).finally(() => { assumindo = false; }); }
}
function aoMudar(e) {
  S.meta = e.meta; S.players = e.players; if (!S.meta) return;
  verHost(); const m = S.meta;
  if (m.status === 'lobby') { if (S.fase !== 'sala') { S.fase = 'sala'; S.round = -1; mostrar('telaSala'); } desenharSala(); return; }
  if (!m.ordem || !S.players[net.meuId()]) return; // espera chegar o que já joguei (recarregou a página)
  if (m.round !== S.round) iniciar();
  refazer();
}
const mudarMeta = d => { if (S.modo === 'online') return net.atualizarMeta(S.code, d).catch(() => toast('Conexão fraca… tenta de novo')); Object.assign(S.meta, d); desenharSala(); };

function opcoes(el, lista, atual, pode, ao) {
  el.innerHTML = lista.map(([v, t]) => `<button data-v="${v}" class="${v === atual ? 'on' : ''}" aria-pressed="${v === atual}" ${pode ? '' : 'disabled'}>${t}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('button'); if (b && pode) { A.som('toque'); ao(lista.find(([v]) => String(v) === b.dataset.v)[0]); } };
}
const cfg = d => { Object.assign(S.cfg, d); guardado.por('mq_cfg', JSON.stringify(S.cfg)); desenharSala(); };
function desenharSala() {
  const on = S.modo === 'online', h = souHost(), m = S.meta;
  $('cartaoCodigo').hidden = $('cartaoJogadores').hidden = $('cartaoTempo').hidden = !on;
  $('cartaoQtd').hidden = S.modo !== 'junto'; $('cartaoNivel').hidden = S.modo !== 'robo';
  opcoes($('mapas'), Object.entries(L.MAPAS).map(([k, x]) => [k, D.miniMapa(k) + x.nome]), m.mapa, h, v => { S.cfg.mapa = v; guardado.por('mq_cfg', JSON.stringify(S.cfg)); mudarMeta({ mapa: v }); });
  const cl = m.regras === 'classicas';
  opcoes($('opRegras'), [['novas', 'Novas'], ['classicas', 'Clássicas']], cl ? 'classicas' : 'novas', h, v => { S.cfg.regras = v; guardado.por('mq_cfg', JSON.stringify(S.cfg)); mudarMeta({ regras: v }); });
  $('regrasDica').textContent = cl ? 'Só círculos: andam de 0 a 2 casas, pra onde quiserem.' : 'Círculo vira a esquina, quadrado vai reto. Não vale ficar parado.';
  opcoes($('opQtd'), [[2, '2'], [3, '3'], [4, '4']], S.cfg.qtd, true, v => cfg({ qtd: v }));
  opcoes($('opNivel'), [['facil', 'Tranquilo'], ['esperto', 'Esperto']], S.cfg.nivel, true, v => cfg({ nivel: v }));
  opcoes($('opTempo'), [[30, '30 s'], [90, '1 min 30'], [0, 'Sem limite']], m.tempo ?? 90, h, v => mudarMeta({ tempo: v }));
  let n = 2;
  if (on) {
    const ls = Object.entries(S.players).filter(([, p]) => p.online).sort((a, b) => (a[1].joined || 0) - (b[1].joined || 0)); n = ls.length;
    $('qtdJog').textContent = `(${n})`;
    $('listaJog').innerHTML = ls.map(([id, p]) => `<li>${avatarSVG(p.look, 42)}${esc(p.name)}<small>${id === m.host ? 'anfitrião' : id === net.meuId() ? 'você' : 'Nv ' + (Number(p.lvl) || 1)}</small></li>`).join('');
  }
  $('btnComecar').hidden = !h; $('btnComecar').disabled = n < 2; $('btnComecar').textContent = n < 2 ? 'Falta alguém entrar' : 'Começar!'; $('esperando').hidden = h;
}
$('btnCompartilhar').onclick = async () => {
  const url = `${location.origin}${location.pathname}?sala=${S.code}`;
  try { if (!navigator.share) throw 0; await navigator.share({ title: 'Meu Quintal', text: `Bora jogar Meu Quintal! Sala ${S.code}`, url }); }
  catch (e) { if (e?.name === 'AbortError') return; try { await navigator.clipboard.writeText(url); toast('Link copiado! Manda pra galera'); } catch { toast('Mande este link: ' + url, 6000); } }
};
function comecar() {
  if (!souHost()) return;
  const d = { status: 'playing', round: (S.meta.round || 0) + 1, startAt: agora() + 800 };
  if (S.modo === 'online') {
    const ids = Object.entries(S.players).filter(([, p]) => p.online).sort((a, b) => (a[1].joined || 0) - (b[1].joined || 0)).slice(0, 4).map(([id]) => id);
    if (ids.length < 2) return toast('Precisa de pelo menos 2 jogadores');
    mudarMeta({ ...d, ordem: ids.join(',') });
  } else { Object.assign(S.meta, d); iniciar(); }
}
$('btnComecar').onclick = $('btnDeNovo').onclick = comecar;
$('btnConfig').onclick = () => { if (S.modo === 'online') mudarMeta({ status: 'lobby' }); else { S.dicas = false; S.fase = 'sala'; mostrar('telaSala'); desenharSala(); } };

// ---------- partida ----------
const novo = m => L.novoJogo(L.MAPAS[m.mapa] ? m.mapa : 'gramado', S.jogs.length, (m.round + S.jogs.length - 1) % S.jogs.length, m.regras === 'classicas');
function iniciar() {
  const m = S.meta; S.round = m.round;
  if (S.modo === 'online') {
    S.jogs = m.ordem.split(',').map(id => ({ id }));
    const eu = S.players[net.meuId()];
    if (S.jogs.some(j => j.id === net.meuId()) && eu && eu.round !== m.round) net.atualizarEu(S.code, { ...publico(), round: m.round, jogadas: null, online: true }).catch(() => {});
  } else if (S.modo === 'robo') S.jogs = [{ id: 'eu', name: P.tag || 'Você', look: P.look }, { id: 'robo', name: 'Robô', look: LOOK_ROBO }];
  else S.jogs = Array.from({ length: S.cfg.qtd }, (_, i) => ({ id: 'j' + i, name: `Jogador ${i + 1}` }));
  const g = novo(m);
  Object.assign(S, { fase: 'jogo', g, desde: m.startAt, enviando: -1 }); limparEscolha();
  $('fim').hidden = true; $('acoes').hidden = false; mostrar('telaJogo'); $('tab').innerHTML = ''; S.guia = null; desenhar(); vezDoRobo();
}
// Online: o jogo é remontado a partir das jogadas de cada um. Só vale a jogada de quem tinha a vez
// (ou a do anfitrião, que joga por quem caiu ou estourou o tempo).
function refazer() {
  const m = S.meta;
  let g = novo(m), desde = m.startAt;
  while (!g.fim) {
    const k = `r${m.round}n${g.jogadas}`; let x = null;
    for (const id of new Set([S.jogs[g.vez].id, ...(m.quebra || '').split(','), m.host])) {
      const t = S.players[id]?.jogadas?.[k]; if (!t) continue;
      const [cod, em] = String(t).split('|'); x = L.jogar(g, L.lerJogada(cod)); if (x) { desde = Math.max(desde, Number(em) || 0); break; }
    }
    if (!x) break; g = x;
  }
  const mudou = !S.g || g.jogadas !== S.g.jogadas || g.fim !== S.g.fim; S.desde = desde;
  if (mudou) chegou(g); else placar();
}
const minhaVez = () => S.fase === 'jogo' && !S.g.fim && (S.modo === 'junto' || (S.modo === 'aula' ? !S.feita : S.modo === 'robo' ? S.g.vez === 0 : S.jogs[S.g.vez].id === net.meuId() && S.enviando !== S.g.jogadas));
const nome = p => { const j = S.jogs[p]; return S.modo === 'online' ? S.players[j.id]?.name || 'Jogador' : j.name; };
const look = p => { const j = S.jogs[p]; return S.modo === 'online' ? S.players[j.id]?.look : j.look; };
function vezDoRobo() {
  const g = S.g, r = S.round;
  if (S.modo === 'robo' && !g.fim && g.vez === 1) setTimeout(() => { if (S.g === g && S.round === r && S.modo === 'robo' && S.fase === 'jogo') chegou(L.jogar(g, L.pensar(g, S.dicas ? 'facil' : S.cfg.nivel))); }, S.g.pondo ? 550 : 900);
}
function chegou(g) { // o tabuleiro mudou
  if (S.modo === 'aula') return corrigir(g);
  const antes = S.g, era = minhaVez(); S.g = g; limparEscolha();
  if (g.ultima) { A.som(L.tipoDe(g, g.ultima.b) ? 'quadrado' : 'circulo'); if (g.ultima.bordas.length) setTimeout(() => A.som('cerca'), 230); navigator.vibrate?.(12); }
  const a = antes ? L.pontos(antes) : [], d = L.pontos(g), i = d.findIndex((v, p) => !a[p] && v > 0);
  if (!g.fim && i >= 0) { setTimeout(() => A.som('fechou'), 420); toast(`${nome(i)} fechou um quintal: ${d[i]} pontos`); }
  desenhar();
  if (g.fim) return acabou();
  if (S.modo === 'online' && !era && minhaVez()) A.som('vez');
  vezDoRobo();
}
function limparEscolha() { S.b = S.para = null; S.l1 = S.e = -1; S.podar = false; }
function confirmar(j) {
  const g = L.jogar(S.g, j), n = S.g.jogadas;
  if (!g) { limparEscolha(); return desenhar(); }
  if (S.modo === 'online') enviar(n, j); // o banco avisa na hora e já redesenha
  S.minha = j; if (S.g.jogadas === n) chegou(g);
}
function enviar(n, j) { net.marcarJogada(S.code, S.round, n, L.escrever(j)).catch(() => toast('Conexão fraca… tentando de novo')); }

function placar() {
  const g = S.g, p = L.pontos(g); $('placar').classList.toggle('quatro', g.n > 2);
  $('placar').innerHTML = S.jogs.map((j, i) => `<div class="jog ${!g.fim && g.vez === i ? 'vez-dele' : ''}" style="--c:${D.CORES[i]}">${look(i) ? avatarSVG(look(i), 42) : ''}<div><span>${esc(nome(i))}</span><b>${p[i]}</b></div></div>`).join('');
  const meu = minhaVez(), quem = S.modo === 'junto' ? nome(g.vez) + ': ' : 'Sua vez: '; let t = '';
  if (!g.fim) {
    if (!meu) t = g.pondo ? `${nome(g.vez)} está posicionando…` : `Vez de ${nome(g.vez)}…`;
    else if (g.pondo) t = S.para === null ? quem + (g.classico ? 'ponha um círculo' : g.n === 2 ? 'ponha um quadrado' : 'ponha uma peça') : 'Confirma a peça aqui?';
    else if (S.para !== null) t = S.l1 < 0 ? 'Onde plantar a cerca?' : 'Confirma a jogada?';
    else if (S.b === null) t = quem + 'escolha uma peça';
    else t = S.podar && S.e < 0 ? 'Qual cerca derrubar?' : 'Pra onde ela vai?';
  }
  $('vezTxt').textContent = t;
  $('acoes').hidden = g.fim; $('porBichos').hidden = !(g.pondo && meu) || g.classico || g.n === 2;
  if (g.pondo && meu) {
    if (S.b === null || L.aPor(g, S.b) < 0) S.b = L.aPor(g, 0) >= 0 ? 0 : 1;
    $('porBichos').innerHTML = [0, 1].map(k => `<button data-k="${k}" class="${S.b === k ? 'on' : ''}" aria-pressed="${S.b === k}" ${L.aPor(g, k) < 0 ? 'disabled' : ''}>${D.icone(k, D.CORES[g.vez], look(g.vez))}${k ? 'Quadrado' : 'Círculo'}</button>`).join('');
  }
  $('btnDesfazer').disabled = !meu || (g.pondo ? S.para === null : S.b === null);
  $('btnConfirmar').disabled = !pronto(); $('btnConfirmar').classList.toggle('chama', pronto());
  const r = $('btnPodar'), alvos = meu && g.poda[g.vez] ? (S.b === null ? L.meus(g) : [idx()]).some(b => L.podas(g, b).size) : false;
  r.hidden = g.n === 2 || g.pondo; r.disabled = !meu || S.para !== null || !alvos; r.setAttribute('aria-pressed', S.podar);
  r.textContent = meu && !g.poda[g.vez] ? 'Poda já usada' : 'Podar uma cerca';
}
$('porBichos').onclick = e => { const b = e.target.closest('button'); if (b && minhaVez()) { S.b = +b.dataset.k; A.som('toque'); desenhar(); } };
const idx = () => (S.g.pondo ? L.aPor(S.g, S.b) : S.g.vez * S.g.k + S.b);
const pronto = () => minhaVez() && S.para !== null && (S.g.pondo || S.l1 >= 0); // escolheu tudo, falta confirmar
const jogada = () => (S.g.pondo ? { por: true, b: idx() % S.g.k, para: S.para } : { b: S.b, para: S.para, l1: S.l1, e: S.e });
// tabuleiro com a cerca já podada e o bicho já na casa escolhida (prévia, até confirmar)
function posto() { const x = S.e >= 0 ? L.sem(S.g, S.e) : { ...S.g, bichos: S.g.bichos.slice() }; if (S.para !== null) x.bichos[idx()] = S.para; if (S.l1 >= 0) { x.cercas = new Map(x.cercas); x.cercas.set(L.borda(S.para, S.l1), S.g.vez); } return x; }
const opcoesDe = () => (S.e >= 0 ? L.podas(S.g, idx()).get(S.e) || [] : L.destinos(S.g, idx()));
const lugar = i => `linha ${Math.floor(i / L.W) + 1}, coluna ${i % L.W + 1}`;
function desenhar() {
  placar();
  const g = S.g, t = $('tab'), meu = minhaVez(), v = posto(), q = L.quintais(v); // com a cerca escolhida, já mostra como os quintais ficariam
  if (!t.firstChild) t.innerHTML = `<g>${D.gramado(g.mapa)}</g><g id="gQ"></g><g id="gS"></g><g id="gC"></g><g id="gB">${g.bichos.map((_, b) => `<g class="bicho" data-b="${b}">${D.corpoBicho(L.tipoDe(g, b), D.CORES[L.donoDe(g, b)], look(L.donoDe(g, b)))}<circle r="48" fill="transparent"/></g>`).join('')}</g><g id="gA"></g><g id="gG"></g>`;
  $('gQ').innerHTML = g.pondo ? '' : q.regs.filter(r => r.donos.size === 1).map(r => r.casas.map(i => { const [x, y] = D.centro(i); return `<rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="${D.CORES[[...r.donos][0]]}" opacity=".42"/>`; }).join('')).join('');
  $('gC').innerHTML = (TABS[D.V.tab].foto ? '' : `<rect x="${D.M}" y="${D.M}" width="700" height="700" rx="4" fill="none" stroke="${TABS[D.V.tab].moldura}" stroke-width="10"/>`) + [...v.cercas].map(([k, p]) => D.cerca(k, p, g.ultima?.bordas.includes(k) && S.b === null)).join('');
  const chao = (i, cls) => { const [x, y] = D.centro(i); return `<rect class="${cls}" x="${x - 46}" y="${y - 46}" width="92" height="92" rx="12"/>`; };
  $('gS').innerHTML = !meu || (g.pondo && S.para === null) ? '' : g.pondo ? chao(S.para, 'chao sel') : S.b === null ? L.meus(g).filter(b => L.destinos(g, b).length || L.podas(g, b).size).map(b => chao(g.bichos[b], 'chao')).join('') : (S.para !== null && S.para !== g.bichos[idx()] ? chao(g.bichos[idx()], 'chao saiu') : '') + chao(v.bichos[idx()], 'chao sel');
  document.querySelectorAll('#gB .bicho').forEach((el, b) => {
    el.style.display = v.bichos[b] < 0 ? 'none' : ''; if (v.bichos[b] < 0) { el.style.transform = ''; return; }
    const nova = !el.style.transform; if (nova) el.style.transition = 'none'; // aparece direto na casa, sem voar
    const [x, y] = D.centro(v.bichos[b]), pode = meu && !g.pondo && L.donoDe(g, b) === g.vez && (L.destinos(g, b).length || L.podas(g, b).size);
    el.style.transform = `translate(${x}px,${y}px)`; el.classList.toggle('meu', !!pode);
    if (nova) { el.getBoundingClientRect(); el.style.transition = ''; }
  });
  const casa = (i, fraca, rot) => { const [x, y] = D.centro(i); return `<g class="alvo${fraca ? ' ponto' : ''}" data-i="${i}" role="button" tabindex="0" aria-label="${rot} ${lugar(i)}"><rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="transparent"/><rect class="casa" x="${x - 43}" y="${y - 43}" width="86" height="86" rx="12" style="--c:${D.CORES[g.vez]}"/></g>`; };
  let a = '';
  if (meu && g.pondo) a = Array.from({ length: L.N }, (_, i) => i).filter(i => L.vazia(g, i) && i !== S.para).map(i => casa(i, true, 'Pôr em')).join('');
  else if (meu && S.b !== null && S.para === null && S.podar && S.e < 0) a = [...L.podas(g, idx()).keys()].map(k => { const [x, y, h] = D.bordaXY(k), l = h ? 100 : 60, c = h ? 60 : 100; return `<g class="podavel" data-e="${k}" role="button" tabindex="0" aria-label="Derrubar cerca perto de ${lugar(k >> 1)}"><rect x="${x - l / 2}" y="${y - c / 2}" width="${l}" height="${c}" fill="transparent"/><rect class="v" x="${x - l / 2}" y="${y - c / 2}" width="${l}" height="${c}" rx="20"/></g>`; }).join('');
  else if (meu && S.b !== null && S.para === null) a = opcoesDe().map(i => casa(i, false, 'Ir para')).join('');
  else if (meu && S.para !== null) a = L.lados(v, S.para).map(d => {
    const [x, y, h] = D.bordaXY(L.borda(S.para, d)), [cx, cy] = D.centro(S.para), ox = (x - cx) * .35, oy = (y - cy) * .35;
    return `<g class="vaga" data-l="${d}" role="button" tabindex="0" aria-label="Plantar cerca ${['em cima', 'à direita', 'embaixo', 'à esquerda'][d]}"><rect x="${x + ox - (h ? 50 : 42)}" y="${y + oy - (h ? 42 : 50)}" width="${h ? 100 : 84}" height="${h ? 84 : 100}" fill="transparent"/><rect class="v" x="${x - (h ? 44 : 12)}" y="${y - (h ? 12 : 44)}" width="${h ? 88 : 24}" height="${h ? 24 : 88}" rx="12"/></g>`;
  }).join('');
  $('gA').innerHTML = a;
  if (S.modo === 'robo' && S.dicas) dicaDaVez(); else if (S.modo !== 'aula') { $('prof').hidden = true; $('telaJogo').classList.remove('ensina'); }
  $('gG').innerHTML = anel(meu);
}
// O dedo decide pela CASA em que caiu (conta de coordenada), nunca pelo desenho que está por cima:
// sombra de peça e cerca vizinha não roubam o toque. Caiu entre duas casas? Vale a opção possível mais perto.
function alvoDoDedo(ev) {
  const g = S.g, m = $('tab').getScreenCTM(); if (!m) return {};
  const { x, y } = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
  const dist = i => { const [a, b] = D.centro(i); return Math.hypot(x - a, y - b); }, c = Math.floor((x - D.M) / 100), l = Math.floor((y - D.M) / 100);
  const casa = c >= 0 && c < L.W && l >= 0 && l < L.H ? l * L.W + c : -1;
  const escolhe = is => (is.includes(casa) ? casa : is.filter(i => dist(i) < 72).sort((a, b) => dist(a) - dist(b))[0] ?? -1); // folga de quase meia casa pra fora
  const minhas = L.meus(g).filter(b => g.bichos[b] >= 0), naCasa = i => minhas.find(b => g.bichos[b] === i) ?? -1;
  if (g.pondo) return { casa: escolhe(Array.from({ length: L.N }, (_, i) => i).filter(i => L.vazia(g, i))) };
  if (S.para !== null) {
    const v = posto(), [px, py] = D.centro(S.para), dx = x - px, dy = y - py, troca = naCasa(casa);
    // em cima de outra peça minha: só vale como cerca se for bem rente à divisa
    const rente = Math.abs(Math.max(Math.abs(dx), Math.abs(dy)) - 50) < 16;
    if (troca >= 0 && casa !== S.para && !(rente && Math.min(Math.abs(dx), Math.abs(dy)) < 50)) return { peca: troca };
    if (Math.hypot(dx, dy) < 20) return { peca: idx() }; // no meio da peça: volta a andar
    const lado = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 100 && Math.min(Math.abs(dx), Math.abs(dy)) < 60) {
      if (S.l1 === lado) return {};
      if (L.lados(v, S.para).includes(lado)) return { lado };
    }
    return { peca: troca };
  }
  if (S.b !== null && S.podar && S.e < 0) {
    const perto = [...L.podas(g, idx()).keys()].map(k => { const [a, b, deitada] = D.bordaXY(k), u = Math.abs(x - a), w = Math.abs(y - b); return [k, deitada ? Math.hypot(Math.max(0, u - 45), w) : Math.hypot(u, Math.max(0, w - 45))]; }).sort((a, b) => a[1] - b[1])[0];
    if (perto && perto[1] < (naCasa(casa) >= 0 ? 24 : 48)) return { cerca: perto[0] };
    return { peca: naCasa(casa) };
  }
  const ir = S.b !== null ? opcoesDe() : [];
  if (ir.includes(casa)) return { casa };
  if (naCasa(casa) >= 0) return { peca: naCasa(casa) };
  const i = escolhe([...ir, ...minhas.map(b => g.bichos[b])]);
  return ir.includes(i) ? { casa: i } : { peca: i < 0 ? -1 : naCasa(i) };
}
function alvoDoElemento(ev) { // teclado e leitor de tela: vale o elemento em foco
  const q = c => ev.target.closest(c)?.dataset, a = q('.vaga'), b = q('.alvo'), c = q('.podavel'), d = q('.bicho');
  return a ? { lado: +a.l } : b ? { casa: +b.i } : c ? { cerca: +c.e } : d ? { peca: +d.b } : {};
}
function toque(ev) {
  if (!minhaVez()) return;
  const g = S.g, { lado, casa = -1, cerca, peca = -1 } = ev.type === 'click' && ev.detail > 0 ? alvoDoDedo(ev) : alvoDoElemento(ev);
  if (lado !== undefined) S.l1 = lado;
  else if (casa >= 0) S.para = casa;
  else if (cerca !== undefined) S.e = cerca;
  else if (peca >= 0 && !g.pondo) { // dá pra trocar de peça a qualquer momento antes de confirmar
    const b = peca; if (L.donoDe(g, b) !== g.vez) return;
    if (S.b === b % g.k && S.para !== null) { S.para = null; S.l1 = -1; }
    else {
      const pode = L.podas(g, b).size; if (!L.destinos(g, b).length && !pode) return toast('Essa peça está presa: não tem casa livre pra onde ir. Use uma das destacadas.', 3500);
      const troca = S.para !== null; if (S.podar && !troca && !pode) return toast('Não tem cerca pra podar no caminho dessa peça');
      S.b = S.b === b % g.k ? null : b % g.k; S.para = null; S.l1 = S.e = -1; if (troca) S.podar = false; if (!L.destinos(g, b).length) S.podar = true;
    }
  } else return;
  A.som('toque'); desenhar();
}
$('tab').onclick = toque; $('tab').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toque(e); } };
$('btnConfirmar').onclick = () => { if (pronto()) confirmar(jogada()); };
$('btnDesfazer').onclick = () => { if (S.l1 >= 0) S.l1 = -1; else if (S.para !== null) S.para = null; else if (S.e >= 0) S.e = -1; else { S.b = null; S.podar = false; } desenhar(); };
$('btnPodar').onclick = () => { S.podar = !S.podar; S.e = -1; desenhar(); };

// ---------- aprender a jogar: lições (aulas.js) e depois uma partida com dicas ----------
function anel(meu) { // círculo amarelo no próximo toque sugerido
  const j = S.guia, g = S.g; if (!j || !meu || g.fim) return '';
  const roda = (i, r) => { const [x, y] = D.centro(i); return `<circle cx="${x}" cy="${y}" r="${r}"/>`; };
  if (pronto()) return '';
  if (j.por) return roda(j.para, 40);
  if (S.b !== j.b) return S.para === null ? roda(g.bichos[g.vez * g.k + j.b], 47) : '';
  if (S.para === null) return roda(j.para, 40);
  if (S.para !== j.para || !(j.l1 >= 0)) return '';
  const [x, y, h] = D.bordaXY(L.borda(j.para, j.l1)); return `<rect x="${x - (h ? 54 : 24)}" y="${y - (h ? 24 : 54)}" width="${h ? 108 : 48}" height="${h ? 48 : 108}" rx="22"/>`;
}
function falar(titulo, texto, estado = '', ajuda = '', proxima = '') {
  $('prof').hidden = false; $('prof').className = 'prof ' + estado; $('telaJogo').classList.add('ensina');
  $('profBicho').innerHTML = D.icone(S.modo === 'aula' && S.aula % 2 ? 1 : 0);
  $('profTitulo').textContent = titulo; $('profTexto').textContent = texto;
  $('btnAjuda').hidden = !ajuda; $('btnAjuda').textContent = ajuda; $('btnProxima').hidden = !proxima; $('btnProxima').textContent = proxima;
}
function abrirAula(i) {
  const a = AULAS[i]; Object.assign(S, { modo: 'aula', fase: 'jogo', aula: i, feita: false, code: null, players: {}, g: a.monta(), guia: a.guia || null, meta: { round: 0, tempo: 0 }, jogs: [{ id: 'eu', name: P.tag || 'Você', look: P.look }, { id: 'viz', name: 'Vizinho', look: LOOK_ROBO }] });
  limparEscolha(); $('fim').hidden = true; $('tab').innerHTML = ''; mostrar('telaJogo');
  falar(`${i + 1} de ${AULAS.length}: ${a.titulo}`, a.texto, '', a.dica ? 'Me dá uma dica' : '', 'Pular'); desenhar();
}
function corrigir(g) {
  const a = AULAS[S.aula], certo = a.ok(S.minha, g), ultima = S.aula === AULAS.length - 1;
  S.g = g; S.feita = true; limparEscolha(); S.guia = null; desenhar(); $('vezTxt').textContent = certo ? 'Muito bem!' : 'Tente de novo';
  A.som(certo ? 'fechou' : 'cerca');
  falar(a.titulo, certo ? a.certo : a.errado, certo ? 'certo' : 'errado', certo ? 'Repetir' : '', certo ? (ultima ? 'Jogar com dicas' : 'Próxima') : 'Tentar de novo');
}
$('btnAprender').onclick = () => { S.dicas = false; abrirAula(0); };
function partidaComDicas() {
  Object.assign(S, { modo: 'robo', dicas: true, mostraDica: true, dicaDe: null, meta: { status: 'playing', round: 2, mapa: 'gramado', regras: 'novas', tempo: 0, startAt: Date.now() } }); iniciar();
}
$('btnProxima').onclick = () => {
  if (S.feita && $('prof').classList.contains('errado')) return abrirAula(S.aula);
  if (S.aula < AULAS.length - 1) abrirAula(S.aula + 1); else partidaComDicas();
};
$('btnAjuda').onclick = () => {
  if (S.modo === 'robo') { S.mostraDica = !S.mostraDica; S.dicaDe = null; return desenhar(); }
  if (S.feita) return abrirAula(S.aula);
  S.guia = AULAS[S.aula].dica; desenhar(); $('btnAjuda').hidden = true;
};
function porque(g, j) { // explica a sugestão comparando o antes e o depois
  if (j.por) return ['Posicione longe da borda e longe das suas outras peças, pra disputar mais área.', 'Boa hora de ficar perto do vizinho: assim dá pra cortar o caminho dele.'][Math.floor(g.jogadas / 2) % 2];
  const x = L.jogar(g, j), a = L.pontos(g), d = L.pontos(x), p = L.previsao(g), q = L.previsao(x), n = v => Math.round(v);
  if (d[0] > a[0]) return `Fecha um quintal seu e garante mais ${d[0] - a[0]} pontos.`;
  if (p[1] - q[1] >= 2) return `Corta o caminho do robô: ele perde acesso mais rápido a umas ${n(p[1] - q[1])} casas.`;
  if (q[0] - p[0] >= 1.5) return `Abre espaço: você passa a chegar antes em mais ou menos ${n(q[0] - p[0])} casas.`;
  return 'Segura a sua área e não dá passagem pro robô.';
}
function dicaDaVez() {
  const g = S.g;
  if (g.fim) return;
  if (!minhaVez()) { S.guia = null; return falar('Partida com dicas', 'Repare onde o robô planta a cerca: que caminho ele tentou fechar?', '', S.mostraDica ? 'Esconder dicas' : 'Mostrar dicas'); }
  if (S.dicaDe !== g) {
    S.dicaDe = g; const j = S.mostraDica ? L.pensar(g, 'esperto') : null; S.guia = j;
    S.dicaTxt = j ? porque(g, j) : 'Sua vez de decidir. Pergunte: esta cerca atrapalha mais ele ou eu?';
    if (j?.por && !g.classico) { S.b = L.tipoDe(g, j.b); placar(); }
  }
  falar(S.mostraDica ? (g.pondo ? 'Sugestão: ponha aqui' : 'Sugestão de jogada') : 'Partida com dicas', S.dicaTxt, '', S.mostraDica ? 'Esconder dicas' : 'Mostrar dicas');
}

// ---------- relógio (só online) ----------
let quebrando = -1;
setInterval(() => {
  const barra = $('tempo'), lim = (S.meta?.tempo ?? 90) * 1000;
  barra.style.visibility = S.modo === 'online' && S.fase === 'jogo' && lim && !S.g?.fim ? 'visible' : 'hidden';
  if (S.modo !== 'online' || S.fase !== 'jogo' || S.g.fim) return;
  const passou = agora() - S.desde, n = S.g.jogadas; barra.firstElementChild.style.transform = `scaleX(${lim ? Math.max(0, Math.min(1, 1 - passou / lim)) : 1})`;
  if (minhaVez() && lim && passou > lim) { if (pronto()) { toast('Acabou o tempo: valeu a jogada que estava escolhida'); return confirmar(jogada()); } const j = L.pensar(S.g, 'facil'); toast('Acabou o tempo: joguei por você'); limparEscolha(); return confirmar(j); }
  const p = S.players[S.jogs[S.g.vez].id];
  if (souHost() && !minhaVez() && quebrando !== n && (p?.online ? lim && passou > lim + 5000 : passou > 20000)) {
    quebrando = n; const j = L.pensar(S.g, 'facil'), antigos = (S.meta.quebra || '').split(',').filter(Boolean);
    if (!antigos.includes(net.meuId())) net.atualizarMeta(S.code, { quebra: [...antigos, net.meuId()].join(',') }).catch(() => {});
    enviar(n, j); setTimeout(() => { if (quebrando === n) quebrando = -1; }, 8000);
  }
}, 250);

function acabou() {
  S.fase = 'fim'; const p = L.pontos(S.g), r = L.vencedores(S.g), g = r.quem;
  $('acoes').hidden = true; $('fim').hidden = false; $('prof').hidden = true; $('vezTxt').textContent = 'Fim de jogo!';
  const eu = S.modo === 'robo' ? 0 : S.modo === 'online' ? S.jogs.findIndex(j => j.id === net.meuId()) : -1;
  const tit = g.length > 1 ? 'Empate!' : g[0] === eu ? 'Seu quintal é o maior!' : `${esc(nome(g[0]))} venceu!`;
  $('fimTxt').innerHTML = `${g.length === 1 && look(g[0]) ? comemoracaoHTML(look(g[0]), 110, false) : ''}<h2>${tit}</h2><p>${p.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map(([v, i]) => `${esc(nome(i))} ${v}`).join(' · ')}</p>${r.desempate && g.length === 1 ? '<p>Desempate: maior quintal inteiro.</p>' : ''}`;
  $('btnDeNovo').hidden = $('btnConfig').hidden = !souHost(); $('esperandoNovo').hidden = souHost();
  setTimeout(() => A.som('fim'), 500);
  if (S.modo === 'online' && eu >= 0) darXP(g.length === 1 && g[0] === eu);
  setTimeout(() => $('fim').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 900);
}
// ---------- aparência: tabuleiro, peças, luz e cores (cada celular escolhe a sua) e músicas ----------
D.boneco.svg = avatarSVG;
const EIXOS = { tab: TABS, pecas: PECAS, luz: LUZES };
try {
  const v = JSON.parse(guardado.ler('mq_visual') || '{}'); for (const k in EIXOS) if (Object.hasOwn(EIXOS[k], v[k])) D.V[k] = v[k];
  if (Array.isArray(v.cores)) v.cores.slice(0, 4).forEach((c, i) => { if (valida(c)) D.CORES[i] = c; });
} catch {}
const temPedra = () => D.V.tab === 'realista' || D.V.pecas === 'marmore';
function redesenhar() {
  Object.assign(document.documentElement.dataset, { tab: D.V.tab, luz: D.V.luz }); corDaBarra(); pintarInicio(); pintarRegras();
  $('visualResumo').innerHTML = D.amostra(D.V, P.look); $('visualNome').textContent = `${TABS[D.V.tab].nome}, ${PECAS[D.V.pecas].nome.toLowerCase()}`;
  if (S.fase === 'sala' && S.meta) desenharSala();
  if (S.g && (S.fase === 'jogo' || S.fase === 'fim')) { const vez = $('vezTxt').textContent; $('tab').innerHTML = ''; desenhar(); if (S.fase === 'fim' || S.feita) $('vezTxt').textContent = vez; if (S.fase === 'fim') $('acoes').hidden = true; }
}
const prontoMarmore = () => { if (temPedra() || $('visual').open) tingir([...D.CORES], D.V.luz).then(novo => { if (novo) { redesenhar(); if ($('visual').open) pintarMenu(); } }); };
function vestir(v = {}) { Object.assign(D.V, v); guardado.por('mq_visual', JSON.stringify({ ...D.V, cores: D.CORES })); redesenhar(); prontoMarmore(); }
let jogCor = 0, hsv = paraHSV(D.CORES[0]);
function pintarMenu() {
  const bt = (k, on, arte, nome) => `<button data-v="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}">${arte}${nome}</button>`, luz = D.V.luz;
  $('visualAmostra').innerHTML = D.amostra(D.V, P.look);
  $('visTab').innerHTML = Object.entries(TABS).map(([k, t]) => bt(k, D.V.tab === k, D.amostra({ tab: k, pecas: D.V.pecas }, P.look), t.nome)).join('');
  $('visPecas').innerHTML = Object.entries(PECAS).map(([k, t]) => bt(k, D.V.pecas === k, `<span class="par">${D.icone(0, D.CORES[0], P.look, k)}${D.icone(1, D.CORES[1], P.look, k)}</span>`, t.nome)).join('');
  $('parteLuz').hidden = !temPedra();
  if (temPedra()) { $('visLuz').innerHTML = Object.entries(LUZES).map(([k, n]) => { D.V.luz = k; return bt(k, luz === k, `<svg viewBox="120 120 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${D.gramado('horta', 'realista')}</svg>`, n); }).join(''); D.V.luz = luz; }
  $('visMusica').innerHTML = Object.entries(A.PARES).map(([k, m]) => bt(k, A.par() === k, '', m.nome)).join('');
  pintarCores();
}
function pintarCores() {
  $('corJog').innerHTML = D.CORES.map((c, i) => `<button data-v="${i}" class="${i === jogCor ? 'on' : ''}" aria-pressed="${i === jogCor}"><i style="background:${c}"></i>Jogador ${i + 1}</button>`).join('');
  $('sv').style.setProperty('--h', deHSV(hsv[0], 1, 1)); $('svPino').style.cssText = `left:${hsv[1] * 100}%;top:${(1 - hsv[2]) * 100}%;background:${D.CORES[jogCor]}`;
  $('sv').setAttribute('aria-valuetext', `saturação ${Math.round(hsv[1] * 100)}%, brilho ${Math.round(hsv[2] * 100)}%`);
  $('matiz').value = hsv[0]; if (document.activeElement !== $('hex')) $('hex').value = D.CORES[jogCor];
  const igual = D.CORES.findIndex((c, i) => i !== jogCor && parecidas(c, D.CORES[jogCor]));
  $('corAviso').textContent = igual >= 0 ? `Muito parecida com a do Jogador ${igual + 1}: pode confundir na partida.` : '';
}
let espera = 0;
function mudarCor(c) { // enquanto arrasta, mostra na hora; o mármore acompanha logo depois
  D.CORES[jogCor] = c; pintarCores(); $('visualAmostra').innerHTML = D.amostra(D.V, P.look);
  clearTimeout(espera); espera = setTimeout(() => { vestir(); pintarMenu(); }, 130);
}
const tocou = (id, ao) => { $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; A.som('toque'); ao(b.dataset.v); pintarMenu(); document.querySelector(`#${id} [data-v="${b.dataset.v}"]`)?.focus({ preventScroll: true }); }; };
tocou('visTab', tab => vestir(tab === 'realista' ? { tab, pecas: 'marmore' } : { tab })); tocou('visPecas', pecas => vestir({ pecas })); tocou('visLuz', luz => vestir({ luz }));
tocou('visMusica', k => A.setPar(k)); tocou('corJog', i => { jogCor = +i; hsv = paraHSV(D.CORES[jogCor]); });
const conjunto = cs => { D.CORES.splice(0, 4, ...cs); hsv = paraHSV(D.CORES[jogCor]); vestir(); pintarMenu(); };
$('paletas').innerHTML = Object.entries(PALETAS).map(([k, p]) => `<h4>${p.nome}</h4><div class="conjuntos">${p.conjuntos.map((c, i) => `<button data-c="${k}-${i}" aria-label="${p.nome}, conjunto ${i + 1} pros 4 jogadores">${c.map(x => `<i style="background:${x}"></i>`).join('')}</button>`).join('')}</div><div class="tons">${p.tons.map(c => `<button data-t="${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}</div>`).join('');
$('paletas').onclick = e => { const b = e.target.closest('button'); if (!b) return; A.som('toque'); if (b.dataset.t) { hsv = paraHSV(b.dataset.t); mudarCor(b.dataset.t); } else { const [k, i] = b.dataset.c.split('-'); conjunto(PALETAS[k].conjuntos[i]); } };
$('btnCoresOriginais').onclick = () => conjunto(ORIGINAIS);
const noSV = e => { const r = $('sv').getBoundingClientRect(), l = v => Math.max(0, Math.min(1, v)); hsv[1] = l((e.clientX - r.left) / r.width); hsv[2] = 1 - l((e.clientY - r.top) / r.height); mudarCor(deHSV(...hsv)); };
$('sv').onpointerdown = e => { $('sv').setPointerCapture(e.pointerId); noSV(e); }; $('sv').onpointermove = e => { if ($('sv').hasPointerCapture(e.pointerId)) noSV(e); };
$('sv').onkeydown = e => { const d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, .03], ArrowDown: [0, -.03] }[e.key]; if (!d) return; e.preventDefault(); [1, 2].forEach(i => { hsv[i] = Math.max(0, Math.min(1, hsv[i] + d[i - 1])); }); mudarCor(deHSV(...hsv)); };
$('matiz').oninput = e => { hsv[0] = +e.target.value; mudarCor(deHSV(...hsv)); };
$('hex').oninput = e => { const c = '#' + e.target.value.replace(/[^0-9a-f]/gi, '').slice(0, 6).toLowerCase(); if (valida(c)) { hsv = paraHSV(c); mudarCor(c); } }; $('hex').onblur = pintarCores;
$('btnVisual').onclick = $('btnVisual2').onclick = () => { hsv = paraHSV(D.CORES[jogCor]); $('visual').showModal(); pintarMenu(); prontoMarmore(); };
$('btnVisualOk').onclick = () => $('visual').close(); $('visual').onclick = e => { if (e.target === $('visual')) $('visual').close(); };
if (PREVIA) $('musicaDica').textContent = 'Na prévia as músicas não tocam; no jogo publicado, sim.';
vestir();

desenharInicio(); sincronizar();
