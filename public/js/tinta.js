// Pinta o mármore com qualquer cor. A folha marmore-<luz>.webp tem 8 imagens lado a lado (2 pedras de cada formato) e 4 linhas:
// corpo da pedra, veios, brilho e transparência (com a sombra). Feita com arte/realista.py + arte/empacotar.py.
const ORDEM = ['circulo', 'quadrado', 'deitada', 'empe'], TOM = { dia: [1.02, 1, .97], por: [1.16, .88, .66], neutra: [1, 1, 1] }, BRILHO = { dia: .8, por: 1, neutra: .22 }; // na neutra o céu branco reflete demais
const PRONTAS = [{}, {}, {}, {}]; // por jogador: { chave, circulo, quadrado, deitada, empe }
export const pedra = (forma, p) => PRONTAS[p]?.[forma] || null;
export const arquivo = f => globalThis.__IMGS?.[f] || 'img/realista/' + f;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const SRGB = Uint8ClampedArray.from({ length: 4097 }, (_, i) => { const v = i / 4096; return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); });
const folhas = {};
const folha = luz => (folhas[luz] ||= new Promise((ok, ruim) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ruim; im.src = arquivo(`marmore-${luz}.webp`); }).catch(e => { delete folhas[luz]; throw e; }));
const FORCA = 1.6;
async function pintar(p, cor, luz) {
  const chave = cor + luz; if (PRONTAS[p].pedido === chave) return false;
  PRONTAS[p].pedido = chave;
  const im = await folha(luz).catch(() => null); if (!im) { PRONTAS[p].pedido = ''; return false; }
  const L = im.width / 8, c = [1, 3, 5].map(i => LIN[parseInt(cor.slice(i, i + 2), 16)]), v = [.91, .85, .75].map((x, i) => x * .65 + c[i] * .35), t = TOM[luz].map(x => x * FORCA), novas = {};
  for (const [n, forma] of ORDEM.entries()) {
    const cv = document.createElement('canvas'); cv.width = L; cv.height = L * 4;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, (n * 2 + p % 2) * L, 0, L, L * 4, 0, 0, L, L * 4);
    const e = g.getImageData(0, 0, L, L * 4).data, s = new ImageData(L, L), o = s.data, q = L * L * 4;
    for (let i = 0; i < q; i += 4) {
      o[i + 3] = e[i + q * 3]; if (!o[i + 3]) continue;
      const corpo = LIN[e[i]] * 1.15, veio = LIN[e[i + q]], luzinha = LIN[e[i + q * 2]] * BRILHO[luz];
      for (let k = 0; k < 3; k++) { const x = (corpo * c[k] + veio * v[k] + luzinha) * t[k]; o[i + k] = SRGB[Math.min(4096, x / (1 + .12 * x) * 4096 | 0)]; }
    }
    cv.height = L; g.putImageData(s, 0, 0);
    // sem toBlob: o Chrome deixa ele pra quando estiver ocioso e a cor antiga continuava na tela
    const t64 = atob(cv.toDataURL().split(',')[1]); novas[forma] = URL.createObjectURL(new Blob([Uint8Array.from(t64, x => x.charCodeAt(0))], { type: 'image/png' }));
    await new Promise(ok => setTimeout(ok)); // respira entre uma peça e outra
  }
  if (PRONTAS[p].pedido !== chave) { Object.values(novas).forEach(u => URL.revokeObjectURL(u)); return false; }
  const velhas = ORDEM.map(f => PRONTAS[p][f]).filter(Boolean); PRONTAS[p] = { pedido: chave, ...novas };
  setTimeout(() => velhas.forEach(u => URL.revokeObjectURL(u)), 3000);
  return true;
}
export const tingir = async (cores, luz) => (await Promise.all(cores.map((c, p) => pintar(p, c, luz)))).some(Boolean); // true = tem imagem nova pra mostrar
