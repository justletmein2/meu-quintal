# Instruções para o Claude neste repositório
- Fale em português simples com o Lucas (não é programador). Mostre prévia antes de pôr em `main` (publica no GitHub Pages).
- Jogo de cercar território num quintal 7x7. Mecânicas no estilo do Wall Go 2 ("novas") e do Wall Go ("clássicas"), escolhidas na sala. Peças: círculo e quadrado (escolha do Lucas; os bichos foram descartados). Nome, desenhos, mapas e música são próprios: não copiar os do programa.
- `public/js/logica.js` regras e robô; `desenho.js` SVGs; `main.js` telas; `net.js` salas (cópia adaptada do Fecha Conta); `audio.js` efeitos gerados na hora e as 2 músicas do Suno (`public/musica/quintal-1.mp3` e `-2.mp3`, clipes 2fbd98de e ca21699b) revezando (por enquanto só a 1 está no jogo; falta o arquivo da 2); sem arquivos, toca a sintetizada.
- Online: cada um grava só as próprias jogadas (`players/{uid}/jogadas/r{rodada}n{jogada}`) e todo celular remonta o tabuleiro. O anfitrião joga por quem caiu ou estourou o tempo.
- Firebase: projeto do Forma Palavras, caminho `quintal/rooms`, regras em `regras-firebase.txt` (só o bloco; não pedir pra colar o arquivo inteiro de outro repositório).
- Tutorial: lições em `aulas.js`, depois partida com dicas (`dicaDaVez` no main.js).
- Sala fixa CALU. Testes: `node testar.mjs`. Prévia: `node previa.mjs <public do forma-palavras> <saida.html>`.
