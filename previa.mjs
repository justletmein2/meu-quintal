// Gera a prévia num arquivo só: node previa.mjs <public do forma-palavras> <saida.html>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const esbuild = createRequire('/opt/npm-tools/node_modules/')('esbuild'), [fp, saida] = process.argv.slice(2);
const r = await esbuild.build({ entryPoints: ['public/js/main.js'], bundle: true, write: false, format: 'iife', charset: 'utf8', target: 'es2020',
  plugins: [{ name: 'fp', setup(b) { b.onResolve({ filter: /^\/forma-palavras\// }, a => ({ path: fp + a.path.replace('/forma-palavras', '') })); b.onResolve({ filter: /^https:/ }, a => ({ path: a.path, external: true })); } }] });
const pasta = 'public/img/realista/', imgs = Object.fromEntries(fs.readdirSync(pasta).map(f => [f, 'data:image/webp;base64,' + fs.readFileSync(pasta + f, 'base64')]));
const css = fs.readFileSync('public/style.css', 'utf8'), js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const h = fs.readFileSync('public/index.html', 'utf8').replace(/<link rel="icon"[^>]*>\n/, '')
  .replace('</title>', '</title>\n<meta name="claude:search" content="Prévia jogável do Meu Quintal, jogo de estratégia e território para celular: mova o círculo e o quadrado, plante cercas vivas e feche o maior quintal. Joga contra um robô ou de 2 a 4 pessoas no mesmo aparelho. Visual de jardim colorido visto de cima.">')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace('<script type="module" src="js/main.js"></script>', () => `<script>globalThis.__PREVIA=true;globalThis.__IMGS=${JSON.stringify(imgs)};</script>\n<script>${js}</script>`);
fs.writeFileSync(saida, h); console.log((h.length / 1024).toFixed(0) + ' KB');
