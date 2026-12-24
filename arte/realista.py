# Renderiza as imagens do estilo Realista. Uso: python cena.py <pasta> <escala 0-1> <amostras> [nomes...]
import bpy, sys, math, os, random
saida, esc, spp = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]); so = sys.argv[4:]
os.makedirs(saida, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; R = S.render
R.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = spp; S.cycles.use_denoising = True
S.cycles.max_bounces = 6; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .9, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .45
def luz(loc, tam, e, cor):
    l = bpy.data.lights.new('l', 'AREA'); l.size = tam; l.energy = e; l.color = cor; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = loc
    from mathutils import Vector
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
luz((-5, 6, 11), 4.5, 1650, (1, .95, .87)); luz((8, -5, 10), 7, 260, (.8, .9, 1))
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.location = (0, 0, 12); S.camera = co

def mat(nome, monta):
    m = bpy.data.materials.new(nome); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); monta(t, b); return m
def no(t, tipo, **e):
    n = t.nodes.new(tipo)
    for k, v in e.items(): n.inputs[k.replace('_', ' ')].default_value = v
    return n
def rampa(t, fac, pontos):
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(pontos): e.new(.5)
    for x, (p, c) in zip(e, pontos): x.position = p; x.color = (*c, 1)
    t.links.new(fac, r.inputs[0]); return r.outputs[0]
def madeira(claro, medio, escuro, rug=.38):
    def f(t, b):
        L = t.links.new; tc = t.nodes.new('ShaderNodeTexCoord'); oi = t.nodes.new('ShaderNodeObjectInfo')
        va = t.nodes.new('ShaderNodeVectorMath'); va.operation = 'SCALE'; cx = t.nodes.new('ShaderNodeCombineXYZ'); L(oi.outputs['Random'], cx.inputs[0]); L(oi.outputs['Random'], cx.inputs[1]); L(oi.outputs['Random'], cx.inputs[2]); L(cx.outputs[0], va.inputs[0]); va.inputs['Scale'].default_value = 47
        ad = t.nodes.new('ShaderNodeVectorMath'); L(tc.outputs['Object'], ad.inputs[0]); L(va.outputs[0], ad.inputs[1])
        mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.32, 2.6, 1); L(ad.outputs[0], mp.inputs[0])
        n1 = no(t, 'ShaderNodeTexNoise', Scale=1.5, Detail=4, Roughness=.55, Distortion=.7); L(mp.outputs[0], n1.inputs['Vector'])
        an = t.nodes.new('ShaderNodeMath'); an.operation = 'MULTIPLY'; an.inputs[1].default_value = 9; L(n1.outputs[0], an.inputs[0])
        fr = t.nodes.new('ShaderNodeMath'); fr.operation = 'PINGPONG'; fr.inputs[1].default_value = 1; L(an.outputs[0], fr.inputs[0])
        m2 = t.nodes.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (2.2, 75, 1); L(ad.outputs[0], m2.inputs[0])
        n2 = no(t, 'ShaderNodeTexNoise', Scale=1, Detail=5, Roughness=.7); L(m2.outputs[0], n2.inputs['Vector'])
        c1 = rampa(t, fr.outputs[0], [(0, escuro), (.35, medio), (1, claro)]); c2 = rampa(t, n2.outputs[0], [(.36, (.42, .36, .32)), (.56, (1, 1, 1))])
        mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .6; L(c1, mx.inputs[6]); L(c2, mx.inputs[7])
        hs = no(t, 'ShaderNodeHueSaturation'); mr = t.nodes.new('ShaderNodeMapRange'); L(oi.outputs['Random'], mr.inputs[0]); mr.inputs[3].default_value = .86; mr.inputs[4].default_value = 1.1; L(mr.outputs[0], hs.inputs['Value']); L(mx.outputs[2], hs.inputs['Color']); L(hs.outputs[0], b.inputs['Base Color'])
        bp = no(t, 'ShaderNodeBump', Strength=.18, Distance=.01); L(n2.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
        b.inputs['Roughness'].default_value = rug; b.inputs['Coat Weight'].default_value = .25; b.inputs['Coat Roughness'].default_value = .22
    return f
def marmore(base, nuvem, veio, esp=.02):
    def f(t, b):
        L = t.links.new; tc = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.name = 'pos'; L(tc.outputs['Object'], mp.inputs[0])
        n0 = no(t, 'ShaderNodeTexNoise', Scale=2.4, Detail=6, Roughness=.6, Distortion=.6); L(mp.outputs[0], n0.inputs['Vector']); c0 = rampa(t, n0.outputs[0], [(.32, base), (.7, nuvem)])
        def veia(sc, d, e, forca):
            n = no(t, 'ShaderNodeTexNoise', Scale=sc, Detail=5, Roughness=.52, Distortion=d); L(mp.outputs[0], n.inputs['Vector'])
            s = t.nodes.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; s.inputs[1].default_value = .5; L(n.outputs[0], s.inputs[0]); a = t.nodes.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; L(s.outputs[0], a.inputs[0])
            return rampa(t, a.outputs[0], [(0, (forca,) * 3), (e, (0, 0, 0))])
        cor = c0
        for sc, d, e, k in [(1.25, .9, esp, .72), (3.2, 1.2, esp * .55, .25)]:
            mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L(veia(sc, d, e, k), mx.inputs[0]); L(cor, mx.inputs[6]); mx.inputs[7].default_value = (*veio, 1); cor = mx.outputs[2]
        L(cor, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .16; b.inputs['Coat Weight'].default_value = .6; b.inputs['Coat Roughness'].default_value = .05
        b.inputs['Subsurface Weight'].default_value = .06; b.inputs['Subsurface Radius'].default_value = (.05, .04, .04)
    return f
def latao(t, b): b.inputs['Base Color'].default_value = (.83, .55, .2, 1); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .24
CLARA = mat('clara', madeira((.52, .27, .115), (.43, .205, .08), (.30, .13, .048))); MEDIA = mat('media', madeira((.36, .165, .066), (.285, .12, .046), (.18, .07, .027)))
NOGUEIRA = mat('nog', madeira((.115, .048, .021), (.08, .031, .014), (.04, .015, .007), .32)); LATAO = mat('latao', latao)
PEDRA = mat('pedra', marmore((.012, .012, .014), (.035, .034, .038), (.42, .4, .38), .02))
MARM = [mat(f'm{i}', marmore(*c)) for i, c in enumerate([((.36, .012, .010), (.58, .04, .028), (.93, .78, .70)), ((.008, .045, .24), (.02, .13, .47), (.80, .88, .97)), ((.72, .33, .025), (.90, .53, .09), (1, .93, .74)), ((.66, .13, .25), (.84, .33, .44), (1, .92, .92))])]

itens = []
def pronto(o, m, chanfro, seg=6):
    o.data.materials.append(m)
    if chanfro: b = o.modifiers.new('b', 'BEVEL'); b.width = chanfro; b.segments = seg; b.limit_method = 'ANGLE'
    for p in o.data.polygons: p.use_smooth = True
    wn = o.modifiers.new('n', 'WEIGHTED_NORMAL'); wn.keep_sharp = False; itens.append(o); return o
def caixa(x, y, z, sx, sy, sz, m, ch=.02, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(scale=True, location=False, rotation=False); o.rotation_euler[2] = rot; return pronto(o, m, ch)
def disco(x, y, z, r, h, m, ch=.03):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=128, location=(x, y, z)); return pronto(bpy.context.object, m, ch)
def esfera(x, y, z, r, m, achata=.5):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24, location=(x, y, z)); o = bpy.context.object; o.scale[2] = achata; return pronto(o, m, 0)
def limpar():
    for o in itens: bpy.data.objects.remove(o, do_unlink=True)
    itens.clear()
def foto(nome, larg, px, transp):
    cam.ortho_scale = larg; R.resolution_x = R.resolution_y = max(16, int(px * esc)); R.film_transparent = transp; R.filepath = os.path.join(saida, nome + '.png')
    if transp: # chão invisível que só recebe a sombra
        bpy.ops.mesh.primitive_plane_add(size=9, location=(0, 0, 0)); c = bpy.context.object; c.is_shadow_catcher = True; itens.append(c)
    bpy.ops.render.render(write_still=True); limpar(); print('ok', nome, flush=True)
quer = lambda n: not so or n in so
if quer('tabuleiro'):
    random.seed(4); caixa(0, 0, -.32, 7.6, 7.6, .3, NOGUEIRA, 0)
    for l in range(7):
        for c in range(7): caixa(c - 3, 3 - l, -.06, .985, .985, .12, MEDIA if (l + c) % 2 else CLARA, .014, math.pi / 2 if (l + c) % 2 else 0)
    for s in (-1, 1): caixa(0, s * 3.62, .03, 7.6, .22, .3, NOGUEIRA, .05); caixa(s * 3.62, 0, .03, 7.02, .22, .3, NOGUEIRA, .05, math.pi / 2)
    foto('tabuleiro', 7.4, 1480, False)
for i, m in enumerate(MARM):
    pos = m.node_tree.nodes['pos'].inputs['Location']
    if quer(f'circulo{i}'): pos.default_value = (3.1 * i + 1, 2, .4); disco(0, 0, .09, .315, .18, m, .045); foto(f'circulo{i}', 1.3, 334, True)
    if quer(f'quadrado{i}'): pos.default_value = (5, 1.7 * i + 3, 1.4); caixa(0, 0, .09, .58, .58, .18, m, .045); foto(f'quadrado{i}', 1.3, 334, True)
    for n, a in (('deitada', 0), ('empe', math.pi / 2)):
        if quer(f'{n}{i}'): pos.default_value = (7, 5 + i, 2); caixa(0, 0, .1, .95, .135, .2, m, .035, a); foto(f'{n}{i}', 1.6, 400, True)
if quer('dois'): [esfera(x, 0, 0, .085, LATAO) for x in (-.16, .16)]; foto('dois', 1, 200, True)
if quer('tres'): [esfera(x, y, 0, .085, LATAO) for x, y in ((-.17, -.12), (.17, -.12), (0, .16))]; foto('tres', 1, 200, True)
if quer('pedra'): caixa(0, 0, .05, .97, .97, .16, PEDRA, .05); foto('pedra', 1.3, 312, True)
