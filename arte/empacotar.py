# Junta os PNGs do realista.py nas imagens do jogo. Uso: python empacotar.py <pasta com dia/ por/ neutra/> <public/img/realista>
import sys, os, numpy as np
from PIL import Image, ImageEnhance
de, para = sys.argv[1:]; T = 360
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - .055)
for luz in ('dia', 'por', 'neutra'):
    f = np.zeros((T * 4, T * 8), 'uint8')
    for c, n in enumerate(f'{x}{i}' for x in ('circulo', 'quadrado', 'deitada', 'empe') for i in (0, 1)):
        a = np.asarray(Image.open(f'{de}/{luz}/{n}.png').convert('RGBA').resize((T, T), Image.LANCZOS)) / 255; L = lin(a[..., :3]); b = L[..., 2]
        for l, m in enumerate((srgb(np.clip(L[..., 0] - b, 0, 1)), srgb(np.clip(L[..., 1] - b, 0, 1)), srgb(b), a[..., 3])): f[l * T:(l + 1) * T, c * T:(c + 1) * T] = np.clip(m * 255, 0, 255)
    Image.fromarray(f).save(f'{para}/marmore-{luz}.webp', quality=82, method=6)
    for n in ('dois', 'tres', 'pedra'):
        # o mármore preto espelha o céu branco da luz neutra e fica pálido: ali usa o do dia, sem cor
        if (n, luz) == ('pedra', 'neutra'): im = Image.open(f'{de}/dia/{n}.png'); a = im.getchannel('A'); im = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(.15)).enhance(1.15); im.putalpha(a)
        else: im = Image.open(f'{de}/{luz}/{n}.png')
        im.save(f'{para}/{n}-{luz}.webp', quality=84, method=6)
    if os.path.exists(f'{de}/{luz}/tabuleiro.png'): Image.open(f'{de}/{luz}/tabuleiro.png').convert('RGB').save(f'{para}/tabuleiro-{luz}.webp', quality=80, method=6)
