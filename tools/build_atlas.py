"""Đóng gói sprite Ninja Adventure (CC0, pixel-boy & AAA) thành 1 atlas cho Cocos.
python3 -I build_atlas2.py <na_root> <project_root> [preview.png]

- Mọi khung được đệm thành hình VUÔNG (căn giữa, chân chạm đáy) để code dùng kích thước vuông.
- Nhân vật / quái 4 hướng: <tên>_<d|u|l|r><0..3>; tên gốc = khung đứng quay xuống.
- Dải hoạt ảnh: <tên>_<i>.
"""
import sys, os
from PIL import Image, ImageDraw

NA, PROJ = sys.argv[1], sys.argv[2]
SPR = {}  # name -> RGBA vuông


def L(*p):
    return Image.open(os.path.join(NA, *p)).convert('RGBA')


def square(img, side=None, bottom=False):
    w, h = img.size
    s = side or max(w, h)
    if s % 2: s += 1
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    x = (s - w) // 2
    y = (s - h) if bottom else (s - h) // 2
    out.alpha_composite(img, (x, y))
    return out


def add(name, img, **kw):
    SPR[name] = square(img, **kw)


def actor4(name, rel, cell=16):
    """sheet: cột = hướng (xuống, lên, trái, phải), hàng 0..3 = bước đi"""
    sh = L(*rel.split('/'))
    for di, d in enumerate('dulr'):
        for f in range(4):
            SPR['%s_%s%d' % (name, d, f)] = square(sh.crop((di * cell, f * cell, di * cell + cell, f * cell + cell)))
    SPR[name] = SPR[name + '_d0']


def strip(name, rel, fw, fh=None, n=None, first_alias=True):
    sh = L(*rel.split('/'))
    fh = fh or sh.height
    n = n or sh.width // fw
    for i in range(n):
        SPR['%s_%d' % (name, i)] = square(sh.crop((i * fw, 0, i * fw + fw, fh)))
    if first_alias:
        SPR[name] = SPR[name + '_0']
    return n


def tile(ts, c, r, w=1, h=1):
    return ts.crop((c * 16, r * 16, (c + w) * 16, (r + h) * 16))


# ---------------- nhân vật ----------------
actor4('char_kiem_tu', 'Actor/Characters/SamuraiBlue/SpriteSheet.png')
actor4('char_phu_tu', 'Actor/Characters/Princess/SpriteSheet.png')

# --- đổi màu y phục theo cảnh giới (Kiếm Tu): char_kiem_tu_cg<k>_<dir><f>, k = 1..8 ---
# (KHÔNG dùng hậu tố _r<k>: trùng tên khung đi sang phải char_kiem_tu_r0..r3)
# bảng màu gốc SamuraiBlue: áo sáng 79b8ce, áo tối 548789, nẹp 9ba7aa, tóc 3b3643, khăn 4e484a, dải đỏ d14b34
def _h(c): return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
SRC = ['79b8ce', '548789', '9ba7aa', '3b3643', '4e484a', 'd14b34']
REALM_PAL = [  # áo sáng, áo tối, nẹp, tóc, khăn, dải
    None,
    ['86dca0', '4a9a64', 'd8f0d0', '3b3643', '4e484a', 'd14b34'],  # Trúc Cơ — lục bào
    ['f2cc62', 'b8862e', 'fff2b8', '3b3643', '6a4a2a', 'c0392b'],  # Kết Đan — hoàng bào
    ['b590ee', '7652a8', 'efe0ff', '2e2840', '4a3a6e', 'ffcf4a'],  # Nguyên Anh — tử bào
    ['f2703c', 'a83a24', 'ffd8b0', '3a2626', '5a2e2e', 'ffcf4a'],  # Hoá Thần — xích bào
    ['66d0ff', '2f7fb8', 'ffffff', '27324e', '3c4a7a', 'c9f0ff'],  # Luyện Hư — thiên lam
    ['f282c0', 'a8467e', 'ffe6f4', '3b2a44', '6a3c6a', 'ffcf4a'],  # Hợp Thể — hồng bào
    ['f4f6ff', 'aab2d4', 'ffe28a', 'c4c8de', 'ffe28a', 'ffcf4a'],  # Đại Thừa — bạch y, tóc bạc
    ['fff6d8', 'd8b45a', 'ffffff', 'eef2ff', '6ab8ff', '6ab8ff'],  # Độ Kiếp — kim bạch y, tóc trắng
]
def _recolor(img, pal):
    m = {_h(a): _h(b) for a, b in zip(SRC, pal)}
    out = img.copy(); px = out.load()
    for yy in range(out.height):
        for xx in range(out.width):
            r, g, b, a = px[xx, yy]
            if a and (r, g, b) in m: px[xx, yy] = m[(r, g, b)] + (a,)
    return out
def _glow(img):
    """bóng trắng nở 1px (ô vuông +2) — tô màu cảnh giới làm viền sáng"""
    s = img.size[0] + 2
    al = img.split()[3].point(lambda v: 255 if v else 0)
    base = Image.new('L', (s, s), 0); base.paste(al, (1, 1))
    from PIL import ImageFilter
    dil = base.filter(ImageFilter.MaxFilter(3))
    out = Image.new('RGBA', (s, s), (255, 255, 255, 0)); out.putalpha(dil)
    return out
for k in range(1, len(REALM_PAL)):
    for d in 'dulr':
        for f in range(4):
            SPR['char_kiem_tu_cg%d_%s%d' % (k, d, f)] = _recolor(SPR['char_kiem_tu_%s%d' % (d, f)], REALM_PAL[k])
    SPR['char_kiem_tu_cg%d' % k] = SPR['char_kiem_tu_cg%d_d0' % k]
for d in 'dulr':
    for f in range(4):
        SPR['char_kiem_tu_glow_%s%d' % (d, f)] = _glow(SPR['char_kiem_tu_%s%d' % (d, f)])
SPR['char_kiem_tu_glow'] = SPR['char_kiem_tu_glow_d0']
# >>> tư thế Kiếm Tu
# tư thế hành động (Tuyệt Kỹ, chém): char_kiem_tu[_cg<k>|_glow]_<atk|jmp>_<d|u|l|r> và ..._raise (giơ hai tay lên trời)
POSE_SRC = 'Actor/Characters/SamuraiBlue/SeparateAnim/'
def _pose_imgs():
    out = {}
    for pose, fn in (('atk', 'Attack.png'), ('jmp', 'Jump.png')):
        sh = L(*(POSE_SRC + fn).split('/'))
        for di, d in enumerate('dulr'):
            out['%s_%s' % (pose, d)] = square(sh.crop((di * 16, 0, di * 16 + 16, 16)))
    out['raise'] = square(L(*(POSE_SRC + 'Item.png').split('/')))
    return out
for _key, _img in _pose_imgs().items():
    SPR['char_kiem_tu_' + _key] = _img
    SPR['char_kiem_tu_glow_' + _key] = _glow(_img)
    for k in range(1, len(REALM_PAL)):
        SPR['char_kiem_tu_cg%d_%s' % (k, _key)] = _recolor(_img, REALM_PAL[k])
# <<< tư thế Kiếm Tu
# ---------------- yêu thú ----------------
actor4('mon_lang', 'Actor/Monsters/Beast/Beast.png')
actor4('mon_doi', 'Actor/Monsters/Butterfly/SpriteSheet.png')
actor4('mon_thi', 'Actor/Characters/Skeleton/SpriteSheet.png')
actor4('mon_hon', 'Actor/Monsters/Spirit/SpriteSheet.png')
actor4('mon_thach', 'Actor/Characters/Statue/SpriteSheet.png')
actor4('mon_lang2', 'Actor/Monsters/Snake/Snake.png')
strip('mon_boss', 'Actor/Boss/TenguRed/Walk.png', 82)
strip('mon_boss2', 'Actor/Boss/DemonCyclop/Walk.png', 50)  # Huyết Nhãn Ma Vương
strip('mon_tamma', 'Actor/Boss/GiantRedSamurai/Walk.png', 96)  # Tâm Ma
# ---------------- nền ----------------
floor = L('Backgrounds', 'Tilesets', 'TilesetFloor.png')
add('ground_0', tile(floor, 11, 12))
add('ground_1', tile(floor, 11, 12))
add('ground_2', tile(floor, 15, 12))
add('ground_f1', tile(floor, 12, 12))
add('ground_f2', tile(floor, 13, 12))
add('ground_f3', tile(floor, 14, 12))
nat = L('Backgrounds', 'Tilesets', 'TilesetNature.png')
add('decor_tree1', tile(nat, 0, 18, 3, 3), bottom=True)   # anh đào hồng
add('decor_tree2', tile(nat, 3, 18, 3, 3), bottom=True)   # cây xanh tán tròn
add('decor_bamboo', tile(nat, 11, 8, 1, 3), bottom=True)  # trúc
add('decor_bush1', tile(nat, 0, 10), bottom=True)
add('decor_bush2', tile(nat, 4, 10), bottom=True)
add('decor_plant', tile(nat, 14, 0, 2, 2), bottom=True)   # bụi hoa hồng
add('decor_lotus', tile(nat, 3, 11), bottom=True)         # hoa đỏ
add('decor_stump', tile(nat, 6, 8, 2, 2), bottom=True)    # cây nhỏ
add('decor_column', tile(nat, 16, 8, 2, 2), bottom=True)  # đá xám
add('decor_flower', tile(nat, 0, 11), bottom=True)

# ---------------- di tích / cảnh quan (Á Đông) ----------------
def biggest(img, box):
    """cắt vùng rồi chỉ giữ mảng điểm ảnh liền khối lớn nhất (bỏ nét thừa của hình bên cạnh)"""
    c = img.crop(box)
    w, h = c.size
    px = c.load()
    seen = [[False] * h for _ in range(w)]
    best = []
    for sx in range(w):
        for sy in range(h):
            if seen[sx][sy] or px[sx, sy][3] == 0: continue
            comp, st = [], [(sx, sy)]
            seen[sx][sy] = True
            while st:
                x, y = st.pop(); comp.append((x, y))
                for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1),(x+1,y+1),(x-1,y-1),(x+1,y-1),(x-1,y+1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[nx][ny] and px[nx, ny][3] > 0:
                        seen[nx][ny] = True; st.append((nx, ny))
            if len(comp) > len(best): best = comp
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    o = out.load()
    for x, y in best: o[x, y] = px[x, y]
    return out.crop(out.getbbox())

house = L('Backgrounds', 'Tilesets', 'TilesetHouse.png')
add('poi_torii', biggest(house, (0, 76, 52, 114)), bottom=True)
add('poi_guard', biggest(house, (14, 300, 50, 354)), bottom=True)
add('poi_buddha', biggest(house, (46, 300, 82, 342)), bottom=True)
add('poi_pillar', biggest(house, (0, 304, 16, 354)), bottom=True)
add('poi_frog', biggest(house, (46, 340, 82, 368)), bottom=True)
add('poi_sbuddha', biggest(house, (46, 238, 82, 276)), bottom=True)
add('poi_arch', biggest(house, (466, 318, 512, 368)), bottom=True)
add('poi_banner_r', biggest(house, (368, 318, 384, 352)), bottom=True)
add('poi_banner_g', biggest(house, (400, 318, 416, 352)), bottom=True)
add('poi_banner_p', biggest(house, (432, 318, 448, 352)), bottom=True)
# ---------------- biome: sa mạc / thạch sơn / tuyết sơn ----------------
desert = L('Backgrounds', 'Tilesets', 'TilesetDesert.png')
waterts = L('Backgrounds', 'Tilesets', 'TilesetWater.png')
T16 = lambda c, r, w=1, h=1: (c * 16, r * 16, (c + w) * 16, (r + h) * 16)
# nền: ô trơn + 4 biến thể lấm tấm
for i in range(5):
    add('sand_%d' % i, tile(floor, i, 5))    # cát
    add('snow_%d' % i, tile(floor, i, 19))   # tuyết
    add('earth_%d' % i, tile(floor, 11 + i, 19))  # đất đá núi
# nước + bờ (ghép tự động 3x3 + 4 góc trong): wg = bờ cỏ, ws = bờ cát (ốc đảo), wi = hồ băng (đi qua được)
WATER_CODES = {'tl': (0, 0), 't': (1, 0), 'tr': (2, 0), 'l': (0, 1), 'c': (1, 1), 'r': (2, 1), 'bl': (0, 2), 'b': (1, 2), 'br': (2, 2)}
# góc trong (đảo nhỏ giữa hồ): tên = góc có ĐẤT
WATER_INNER = {'ibr': (0, 0), 'ibl': (1, 0), 'itr': (0, 1), 'itl': (1, 1)}
for k, (ox, oy, ix, iy) in {'wg': (0, 6, 5, 7), 'ws': (0, 0, 5, 1), 'wi': (13, 0, 18, 1)}.items():
    for code, (dx, dy) in WATER_CODES.items():
        add('water_%s_%s' % (k, code), tile(waterts, ox + dx, oy + dy))
    for code, (dx, dy) in WATER_INNER.items():
        add('water_%s_%s' % (k, code), tile(waterts, ix + dx, iy + dy))
# cỏ viền hồ là cỏ sáng -> đổi sang bảng màu cỏ đậm của nền
GRASS_SWAP = {(0xad, 0xbc, 0x3a): (0x74, 0xa3, 0x34), (0xa8, 0xa1, 0x29): (0x56, 0x86, 0x4c)}
for n in list(SPR):
    if n.startswith('water_wg_'):
        im = SPR[n].copy(); px = im.load()
        for yy in range(im.height):
            for xx in range(im.width):
                c = px[xx, yy]
                if c[3] and c[:3] in GRASS_SWAP: px[xx, yy] = GRASS_SWAP[c[:3]] + (c[3],)
        SPR[n] = im
# vật trang trí theo biome (cạnh ô gốc, nhân x4 khi hiển thị)
add('decor_palm', biggest(desert, T16(10, 10, 2, 2)), bottom=True)
add('decor_tumble', biggest(desert, T16(8, 9)), bottom=True)
add('decor_drybush', biggest(desert, T16(9, 9)), bottom=True)
add('decor_drybig', biggest(desert, T16(8, 10, 2, 2)), bottom=True)
add('decor_bone1', biggest(desert, T16(16, 11)), bottom=True)
add('decor_bone2', biggest(desert, T16(18, 11)), bottom=True)
add('decor_bone3', biggest(desert, T16(19, 11)), bottom=True)
add('decor_brock', biggest(nat, T16(19, 10, 2, 3)), bottom=True)   # tảng đá nâu
add('decor_brock_s', biggest(nat, T16(14, 9)), bottom=True)
add('decor_pebble_b', biggest(nat, T16(16, 12, 3, 1)), bottom=True)
add('decor_grock', biggest(nat, T16(19, 14, 2, 3)), bottom=True)   # tảng đá xám lớn
add('decor_grock_m', biggest(nat, T16(16, 8, 2, 2)), bottom=True)
add('decor_grock_s', biggest(nat, T16(18, 9)), bottom=True)
add('decor_pebble_g', biggest(nat, T16(16, 16, 3, 1)), bottom=True)
add('decor_pines', biggest(nat, T16(0, 3, 3, 3)), bottom=True)    # cụm thông
add('decor_pine', biggest(nat, T16(2, 0, 2, 2)), bottom=True)
add('decor_dead', biggest(nat, T16(4, 0, 2, 2)), bottom=True)     # cây khô
add('decor_snowpine', biggest(nat, T16(8, 0, 2, 2)), bottom=True)
add('decor_snowpine2', biggest(nat, T16(10, 0, 2, 2)), bottom=True)
add('decor_snowrock', biggest(nat, T16(2, 12, 2, 2)), bottom=True)
add('decor_snowtree', tile(nat, 6, 18, 3, 3), bottom=True)
add('decor_autumn', tile(nat, 9, 18, 3, 3), bottom=True)
# vùng va chạm tự đo (đơn vị: pixel gốc trong ô vuông): cây = chỉ gốc thân, đá = phần chân
AUTO_SOLID = {'decor_palm': 'tree', 'decor_pines': 'tree', 'decor_pine': 'tree', 'decor_dead': 'tree',
              'decor_snowpine': 'tree', 'decor_snowpine2': 'tree', 'decor_snowtree': 'tree', 'decor_autumn': 'tree',
              'decor_brock': 'rock', 'decor_brock_s': 'rock', 'decor_grock': 'rock', 'decor_grock_m': 'rock',
              'decor_grock_s': 'rock', 'decor_snowrock': 'rock'}
SOLID_OUT = {}
def measure(img, kind):
    a = img.split()[3].load(); w, h = img.size
    rows = [y for y in range(h) if any(a[x, y] for x in range(w))]
    top, bot = rows[0], rows[-1] + 1
    hh = bot - top
    if kind == 'tree':
        ys = range(bot - 3, bot)
    else:
        ys = range(bot - max(3, int(hh * 0.45)), bot)
    xs = [x for y in ys for x in range(w) if a[x, y]]
    x0, x1 = min(xs), max(xs) + 1
    cx = (x0 + x1) / 2
    if kind == 'tree':
        r = max(3, min(6, (x1 - x0) / 2 * 0.6))
        return [[round(cx, 1), bot - 7, bot - 3, round(r, 1)]]
    r = (x1 - x0) / 2 * 0.85
    yb = bot - r * 0.7
    yt = min(yb, bot - hh * 0.45 + r * 0.5)
    return [[round(cx, 1), round(yt, 1), round(yb, 1), round(r, 1)]]
# cỏ / hoa lấm tấm phủ lên nền (trong suốt)
fd = L('Backgrounds', 'Tilesets', 'TilesetFloorDetail.png')
for i in range(8):
    add('detail_%d' % i, tile(fd, i, 2))
# cánh hoa anh đào bay
strip('fx_petal', 'FX/Particle/LeafPink.png', 12, n=6, first_alias=False)
strip('fx_leaf', 'FX/Particle/Leaf.png', 12, n=6, first_alias=False)
# ---------------- vật phẩm ----------------
add('item_gold', L('Items', 'Treasure', 'GoldCoin.png'), side=10)
add('item_heal', L('Items', 'Potion', 'LifePot.png'), side=12)
add('item_magnet', L('Items', 'Scroll', 'ScrollThunder.png'))


def gem(fill, light, dark):
    """linh thạch pixel 6x9 trong ô 10x10"""
    img = Image.new('RGBA', (10, 10), (0, 0, 0, 0))
    d = img.load()
    rows = [1, 2, 3, 3, 3, 3, 2, 1, 0]
    for y, half in enumerate(rows):
        for x in range(5 - half - 1, 5 + half + 1):
            edge = x in (5 - half - 1, 5 + half) or y in (0, len(rows) - 1)
            d[x, y + 1] = dark if edge else (light if x < 5 and y < 4 else fill)
    d[4, 3] = (255, 255, 255, 255)
    return img


SPR['item_xp1'] = gem((90, 200, 255, 255), (190, 240, 255, 255), (20, 60, 120, 255))
SPR['item_xp2'] = gem((90, 230, 120, 255), (190, 255, 200, 255), (20, 90, 40, 255))
SPR['item_xp3'] = gem((200, 110, 255, 255), (235, 200, 255, 255), (70, 20, 110, 255))
# ---------------- đạn / vũ khí ----------------
# trường kiếm (jian) tự vẽ, MŨI CHĨA LÊN: lưỡi thẳng 2 cạnh, sống kiếm sáng, đốc vàng, chuôi quấn đỏ, tua đỏ
JIAN_PAL = {
    'O': (28, 34, 48, 255),     # viền
    'L': (236, 244, 255, 255),  # lưỡi sáng
    'M': (150, 176, 204, 255),  # lưỡi tối
    'C': (150, 230, 255, 255),  # sống kiếm (linh quang xanh)
    'G': (240, 196, 80, 255),   # đốc vàng
    'H': (168, 112, 40, 255),   # đốc tối
    'R': (178, 40, 48, 255),    # chuôi / tua đỏ
    'r': (112, 22, 32, 255),
}
def pix(rows, pal=JIAN_PAL):
    w = max(len(r) for r in rows)
    img = Image.new('RGBA', (w, len(rows)), (0, 0, 0, 0))
    d = img.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in pal: d[x, y] = pal[ch]
    return img
JIAN = [  # đối xứng 2 bên: lưỡi sáng - sống kiếm - lưỡi sáng
    '...O...',
    '..OCO..',
    '.OLCLO.',
    '.OLCLO.',
] + ['.OMCMO.' if i % 4 == 3 else '.OLCLO.' for i in range(11)] + [
    'OHGGGHO',
    '.OHGHO.',
    '..ORO..',
    '..OrO..',
    '..ORO..',
    '..OrO..',
    '.OGGGO.',
    '..OGO..',
    '..R.R..',
]
BIG_JIAN = [  # đối xứng: lưỡi sáng - lưỡi tối - sống kiếm - lưỡi tối - lưỡi sáng
    '.....O.....',
    '....OCO....',
    '...OLCLO...',
    '...OLCLO...',
    '..OLMCMLO..',
    '..OLMCMLO..',
] + ['..OLMCMLO..'] * 18 + [
    'OHGGGGGGGHO',
    '.OHGGGGGHO.',
    '...OHGHO...',
    '....ORO....',
    '....OrO....',
    '....ORO....',
    '....OrO....',
    '...OGGGO...',
    '....OGO....',
    '...R.R.R...',
    '..R..R..R..',
]
add('proj_sword', pix(JIAN))
add('proj_orbit', pix(JIAN))  # Hộ Thể: cùng trường kiếm (mũi chĩa LÊN)
add('proj_bigsword', pix(BIG_JIAN))
add('proj_orb', L('FX', 'Projectile', 'EnergyBall.png').crop((0, 0, 16, 16)))
add('proj_bossorb', L('FX', 'Projectile', 'Fireball.png').crop((0, 0, 16, 16)))
# ---------------- hiệu ứng ----------------
strip('fx_slash', 'FX/SlashFx/SlashCurved/SpriteSheet.png', 32)
strip('fx_cslash', 'FX/SlashFx/CircularSlash/SpriteSheet.png', 32)
strip('fx_thunder', 'FX/Elemental/Thunder/SpriteSheet.png', 20)
strip('fx_spark', 'FX/Magic/Spark/SpriteSheet.png', 32)
strip('fx_circle', 'FX/Magic/Circle/SpriteSheetWhite.png', 32)
strip('fx_runes', 'FX/Magic/Circle/SpriteSheetSpark2.png', 32)
strip('fx_runeburst', 'FX/Magic/Circle/SpriteSheetSpark.png', 32)
strip('fx_aura', 'FX/Magic/Aura/SpriteSheetWhite.png', 32)
strip('fx_spirit', 'FX/Magic/Spirit/SpriteSheetBlue.png', 32)
strip('fx_smoke', 'FX/Smoke/Smoke/SpriteSheet.png', 32)
strip('fx_rock', 'FX/Elemental/Rock/SpriteSheet.png', 30)
strip('fx_shield', 'FX/Magic/Shield/SpriteSheetBlue.png', 24, n=6)
# ---------------- tiện ích ----------------
add('fx_shadow', L('Actor', 'Characters', 'Shadow.png'))
ring = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
ImageDraw.Draw(ring).ellipse((0, 4, 15, 11), outline=(255, 210, 80, 230), width=1)
SPR['fx_ring'] = ring
SPR['white'] = Image.new('RGBA', (8, 8), (255, 255, 255, 255))

# ---------------- tông màu ----------------
# cỏ gốc xanh vàng chanh rất chói -> nền xanh ngọc dịu, cây hạ nhẹ cho hài hoà (xem regrass.py)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from regrass import remap
GROUND_TONE, DECOR_TONE = 'ngoc', 'cay2'
for n in list(SPR):
    if n.startswith(('ground_', 'detail_')):
        SPR[n] = remap(SPR[n].copy(), GROUND_TONE)
    elif n.startswith('decor_'):
        SPR[n] = remap(SPR[n].copy(), DECOR_TONE)
    elif n.startswith('water_wg_'):
        SPR[n] = remap(SPR[n].copy(), GROUND_TONE)
# cát / tuyết gốc rất sáng -> hạ sáng & bão hoà cho dịu mắt (không đụng màu nước xanh)
import colorsys
def dim(img, ks, kv):
    px = img.load()
    for yy in range(img.height):
        for xx in range(img.width):
            r, g, b, a = px[xx, yy]
            if not a: continue
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 0.45 <= hh <= 0.62 and ss > 0.2: continue  # nước
            r2, g2, b2 = colorsys.hsv_to_rgb(hh, ss * ks, vv * kv)
            px[xx, yy] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    return img
for n in list(SPR):
    if n.startswith(('sand_', 'water_ws_')):
        SPR[n] = dim(SPR[n].copy(), 0.78, 0.86)
    elif n.startswith(('snow_', 'water_wi_')):
        SPR[n] = dim(SPR[n].copy(), 1.0, 0.84)
    elif n.startswith('earth_'):
        SPR[n] = dim(SPR[n].copy(), 0.85, 0.85)
for n, kind in AUTO_SOLID.items():
    SOLID_OUT[n] = measure(SPR[n], kind)

# ---------------- icon công pháp 24x24 (tự ghép từ asset sẵn có + nét vẽ tay) ----------------
# hiển thị x2 ở thanh kỹ năng, x4 ở thẻ chọn chiêu
IC = 24
OUTL = (20, 22, 34, 255)
def _rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def outline(img, col=OUTL):
    """thêm viền tối 1px quanh các điểm ảnh đục"""
    w, h = img.size; a = img.split()[3].load()
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0)); o = out.load()
    for y in range(h):
        for x in range(w):
            if a[x, y]: continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and a[nx, ny] > 128:
                    o[x, y] = col; break
    out.alpha_composite(img)
    return out
def fit(img, mw, mh):
    """cắt sát rồi thu nhỏ (nếu cần) cho vừa mw x mh, giữ tỉ lệ"""
    img = img.crop(img.getbbox())
    w, h = img.size
    k = min(mw / w, mh / h, 1.0)
    if k < 1: img = img.resize((max(1, round(w * k)), max(1, round(h * k))), Image.NEAREST)
    return img
def tint(img, col, keep=0.35):
    """nhuộm màu (giữ độ sáng)"""
    out = img.copy(); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if not a: continue
            v = (r + g + b) / 765
            px[x, y] = tuple(round(col[i] * (v * (1 - keep) + keep) + 255 * v * keep * 0.4) if True else 0 for i in range(3)) + (a,)
    return out
def center(base, img, dx=0, dy=0):
    base.alpha_composite(img, ((IC - img.width) // 2 + dx, (IC - img.height) // 2 + dy))
def icon_bg(col):
    c = _rgb(col)
    img = Image.new('RGBA', (IC, IC), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, IC - 1, IC - 1], 4, fill=OUTL)
    for y in range(1, IC - 1):  # nền chuyển màu: sáng trên, tối dưới
        k = 0.42 - 0.24 * y / IC
        d.line([(1, y), (IC - 2, y)], fill=tuple(round(v * k) for v in c) + (255,))
    d.rounded_rectangle([1, 1, IC - 2, IC - 2], 3, outline=tuple(min(255, round(v * 0.85)) for v in c) + (255,))
    # mask góc bo
    m = Image.new('L', (IC, IC), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, IC - 1, IC - 1], 4, fill=255)
    img.putalpha(m)
    return img
P_ = JIAN_PAL
def mini_jian(tip_up=True):
    rows = ['..O..', '.OCO.'] + ['OLCLO'] * 11 + ['HGGGH', '.ORO.', '.ORO.', '..G..']
    im = pix(rows)
    return im if tip_up else im.transpose(Image.FLIP_TOP_BOTTOM)
def diag_jian(n=12):
    """trường kiếm chéo (mũi lên phải)"""
    im = Image.new('RGBA', (IC, IC), (0, 0, 0, 0)); px = im.load()
    C, L, M, G, H, R = P_['C'], P_['L'], P_['M'], P_['G'], P_['H'], P_['R']
    x0, y0 = 7, 16
    for i in range(n):
        px[x0 + i, y0 - i] = C; px[x0 + i + 1, y0 - i] = L; px[x0 + i, y0 - i - 1] = M
    px[x0 + n, y0 - n] = L
    for k in range(-2, 3): px[x0 - 1 + k, y0 + 1 + k] = G if k else H
    for k in range(1, 4): px[x0 - 1 - k, y0 + 1 + k] = R
    px[x0 - 5, y0 + 5] = G
    return outline(im)
def eye():
    W_, I_, P2 = (240, 244, 255, 255), (255, 200, 60, 255), (40, 20, 10, 255)
    rows = ['....OOOOO....', '..OO.....OO..', '.O..WWWWW..O.', 'O.WWWIIIWWW.O', 'O.WWIIPIIWW.O', 'O.WWWIIIWWW.O', '.O..WWWWW..O.', '..OO.....OO..', '....OOOOO....']
    return pix(rows, {'O': OUTL, 'W': W_, 'I': I_, 'P': P2})
def chevrons(col):
    im = Image.new('RGBA', (16, 12), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for ox in (0, 6, 12):
        d.line([(ox, 1), (ox + 3, 5), (ox, 9)][0:2], fill=col, width=2); d.line([(ox + 3, 5), (ox, 9)], fill=col, width=2)
    return outline(im)
def ring(r, col, w=1):
    im = Image.new('RGBA', (IC, IC), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([IC / 2 - r, IC / 2 - r, IC / 2 + r - 1, IC / 2 + r - 1], outline=col, width=w)
    return im
ICONS = {}
def mk(name, bg, *layers):
    b = icon_bg(bg)
    for L_ in layers: L_(b)
    ICONS['icon_' + name] = b
fxs = lambda n: SPR[n]
mk('phi_kiem', '#4aa8ff', lambda b: center(b, fit(tint(fxs('fx_spark_2'), (150, 220, 255)), 10, 10), -6, 6), lambda b: b.alpha_composite(diag_jian()))
mk('kiem_khi', '#3fd0c8', lambda b: center(b, fit(fxs('fx_slash_1'), 20, 20)), lambda b: center(b, fit(fxs('fx_slash_2'), 14, 14), -3, 2))
mk('ho_the', '#e0a830', lambda b: b.alpha_composite(ring(9, (255, 230, 150, 200))), lambda b: center(b, outline(fit(mini_jian(), 5, 16))),
   lambda b: center(b, fit(mini_jian(), 3, 8), -8, -2), lambda b: center(b, fit(mini_jian(False), 3, 8), 8, 2))
mk('van_kiem', '#5560d8', lambda b: center(b, fit(tint(fxs('fx_circle_1'), (160, 210, 255)), 20, 9), 0, 7),
   lambda b: center(b, outline(mini_jian(False)), 0, -1), lambda b: center(b, fit(mini_jian(False), 3, 9), -7, -4), lambda b: center(b, fit(mini_jian(False), 3, 9), 7, -4))
mk('loi_kiem', '#8048d8', lambda b: center(b, fit(fxs('fx_thunder_4'), 14, 22)), lambda b: center(b, fit(mini_jian(), 3, 10), 6, 4))
mk('kiem_vuc', '#2a90c0', lambda b: center(b, fit(tint(fxs('fx_circle_2'), (140, 220, 255)), 22, 22)), lambda b: center(b, outline(fit(mini_jian(), 5, 14))))
mk('phan_kiem', '#5a88c8', lambda b: center(b, outline(fit(mini_jian(), 5, 14)), -6, 1), lambda b: center(b, outline(fit(mini_jian(), 5, 14)), 6, 1), lambda b: center(b, outline(mini_jian()), 0, -1))
SHIELD = ['OOOOOOOOOOOOOO', 'OGGGGGGGGGGGGO', 'OGLLLLLLLLLLGO', 'OGLLLLHHLLLLGO', 'OGLLLHJJHLLLGO', 'OGLLHJRJJHLLGO',
          'OGLLHJJJJHLLGO', 'OGLLLHJJHLLLGO', '.OGLLLHHLLLGO.', '.OGLLLLLLLLGO.', '..OGLLLLLLGO..', '..OGGLLLLGGO..',
          '...OGGLLGGO...', '....OGGGGO....', '.....OGGO.....', '......OO......']
# khiên đồng kim cang gắn ngọc bích
SHIELD_PAL = {'O': OUTL, 'G': (200, 150, 60, 255), 'L': (250, 220, 140, 255), 'H': (30, 90, 70, 255), 'J': (60, 170, 120, 255), 'R': (170, 245, 200, 255)}
mk('kim_cang', '#c08a28', lambda b: center(b, pix(SHIELD, SHIELD_PAL)))
mk('truy_phong', '#2fb878', lambda b: center(b, chevrons((200, 255, 220, 255)), 0, 0))
mk('kiem_y', '#d84a3a', lambda b: center(b, fit(tint(fxs('fx_aura_2'), (255, 120, 80)), 22, 22), 0, 1), lambda b: center(b, outline(mini_jian()), 0, -1))
mk('ngo_tinh', '#8a5ad8', lambda b: center(b, outline(L('Items', 'Weapons', 'Book', 'Sprite.png').resize((18, 18), Image.NEAREST))))
mk('thanh_moc', '#2f9a48', lambda b: center(b, outline(L('FX', 'Particle', 'Leaf.png').crop((0, 0, 12, 7)).crop(L('FX', 'Particle', 'Leaf.png').crop((0, 0, 12, 7)).getbbox()).resize((18, 12), Image.NEAREST))))
mk('than_thuc', '#2878b8', lambda b: b.alpha_composite(ring(10, (170, 230, 255, 140))), lambda b: b.alpha_composite(ring(7, (170, 230, 255, 200))), lambda b: center(b, outline(SPR['item_xp1'].crop(SPR['item_xp1'].getbbox()))))
mk('tinh_tam', '#3aa8b8', lambda b: center(b, outline(fit(SPR['decor_lotus'], 18, 18))))
mk('phap_tuong', '#d89a20', lambda b: center(b, fit(tint(fxs('fx_aura_1'), (255, 210, 90)), 22, 22)), lambda b: center(b, fit(tint(fxs('fx_runeburst_2'), (255, 240, 180)), 14, 14)))
mk('thien_nhan', '#c8a020', lambda b: center(b, eye()))
# >>> icon bổ sung (tools/add_icons.py chạy lại đúng khối này để ghép vào atlas có sẵn)
FIRE_PAL = {'O': (90, 20, 10, 255), 'R': (240, 100, 40, 255), 'Y': (255, 205, 70, 255), 'W': (255, 248, 215, 255)}
FLAME = ['...O....', '..ORO...', '..OYRO..', '.ORYYRO.', '.ORYWYRO', 'ORYWWYRO', 'ORYWWYRO', '.ORYWYRO', '..ORYRO.', '...OOO..']
BLOOD = ['..O..', '.ORO.', '.ORO.', 'ORRRO', 'ORWRO', 'ORRRO', '.OOO.']
BLOOD_PAL = {'O': OUTL, 'R': (205, 30, 55, 255), 'W': (255, 160, 170, 255)}
HOURGLASS = ['OOOOOOOOOOO', 'OGGGGGGGGGO', 'OOOOOOOOOOO', '.OBBBBBBBO.', '.OBSSSSSBO.', '..OBSSSBO..', '...OBSBO...', '....OSO....',
             '...OBSBO...', '..OBBSBBO..', '.OBBBSBBBO.', '.OBBSSSBBO.', '.OSSSSSSSO.', 'OOOOOOOOOOO', 'OGGGGGGGGGO', 'OOOOOOOOOOO']
HOURGLASS_PAL = {'O': OUTL, 'G': (240, 196, 80, 255), 'B': (175, 228, 255, 255), 'S': (245, 205, 110, 255)}
# Kiếm Hà Liệt Diễm: trường kiếm chéo bốc lửa
mk('kiem_ha', '#d8602a', lambda b: center(b, pix(FLAME, FIRE_PAL), -4, -3), lambda b: center(b, fit(pix(FLAME, FIRE_PAL), 6, 8), 2, -6),
   lambda b: center(b, fit(pix(FLAME, FIRE_PAL), 5, 6), -8, 2),
   lambda b: b.alpha_composite(diag_jian()))
# Huyết Kiếm Ấn: kiếm cắm xuống giữa ấn máu, giọt máu rơi
mk('huyet_kiem', '#b82840', lambda b: b.alpha_composite(ring(10, (255, 110, 130, 200))), lambda b: b.alpha_composite(ring(7, (255, 110, 130, 120))),
   lambda b: center(b, outline(mini_jian(False)), 0, -1), lambda b: center(b, pix(BLOOD, BLOOD_PAL), 7, 6))
# Đoạn Hồn Kiếm: hồn ma tím bị một đường kiếm chém ngang
mk('doan_hon', '#7044b8', lambda b: center(b, outline(fit(tint(fxs('fx_spirit_2'), (215, 175, 255)), 14, 16)), -3, 0),
   lambda b: center(b, outline(fit(fxs('fx_slash_1'), 18, 18)), 2, 0))
# Thời Không Đình Trệ: đồng hồ cát trong vòng thời gian
mk('thoi_khong', '#2a78b0', lambda b: b.alpha_composite(ring(10, (170, 225, 255, 150))), lambda b: center(b, pix(HOURGLASS, HOURGLASS_PAL)))
# <<< icon bổ sung
# vật phẩm thay thế khi hết công pháp để chọn
mk('item_heal', '#c84848', lambda b: center(b, outline(L('Items', 'Potion', 'LifePot.png').resize((14, 17), Image.NEAREST))))
def coin():
    im = Image.new('RGBA', (11, 11), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([0, 0, 10, 10], fill=(168, 112, 40, 255)); d.ellipse([1, 1, 9, 9], fill=(240, 196, 80, 255))
    d.rectangle([4, 3, 6, 7], fill=(168, 112, 40, 255)); d.point([(3, 2), (2, 3)], fill=(255, 245, 200, 255))
    return outline(im)
mk('item_gold', '#b88a20', lambda b: center(b, coin(), -4, 3), lambda b: center(b, coin(), 4, 3), lambda b: center(b, coin(), 0, -4))
mk('item_hp', '#2f9a58', lambda b: center(b, outline(L('Items', 'Potion', 'Hear.png').resize((18, 16), Image.NEAREST))))
for n, im in ICONS.items(): SPR[n] = im
# ---------------- đóng gói (shelf) ----------------
PAD = 1
names = sorted(SPR.keys(), key=lambda n: (-SPR[n].size[1], n))
AW = 1024
x = y = rowh = 0
pos = {}
for n in names:
    s = SPR[n].size[0]
    if x + s + PAD * 2 > AW:
        x, y, rowh = 0, y + rowh, 0
    pos[n] = (x, y)
    x += s + PAD * 2
    rowh = max(rowh, s + PAD * 2)
H = y + rowh
ph = 1
while ph < H: ph *= 2
atlas = Image.new('RGBA', (AW, ph), (0, 0, 0, 0))
frames = {}
for n in names:
    img = SPR[n]
    s = img.size[0]
    x0, y0 = pos[n]
    ext = img.resize((s + 2, s + 2), Image.NEAREST)  # tràn viền 1px chống lem
    atlas.alpha_composite(ext, (x0, y0))
    atlas.paste(img, (x0 + PAD, y0 + PAD))
    if n == 'white':
        frames[n] = [x0 + PAD + 2, y0 + PAD + 2, 4, 4]
    else:
        frames[n] = [x0 + PAD, y0 + PAD, s, s]

out_dir = os.path.join(PROJ, 'assets', 'resources', 'sprites')
atlas.save(os.path.join(out_dir, 'atlas.png'))
ts = ['// Tự sinh bởi build_atlas2.py — KHÔNG sửa tay.',
      '// Nguồn: Ninja Adventure Asset Pack (CC0, pixel-boy & AAA) + vài sprite tự vẽ.',
      'export const ATLAS_SIZE = [%d, %d];' % (AW, ph),
      'export const ATLAS_FRAMES: { [name: string]: number[] } = {']
for n in sorted(frames):
    ts.append("    %s: [%s]," % (n, ', '.join(str(v) for v in frames[n])))
ts.append('};')
ts.append('/** vùng va chạm tự đo: [x tâm, y trên, y dưới, bán kính] theo pixel gốc trong ô vuông */')
ts.append('export const ATLAS_SOLID: { [name: string]: number[][] } = {')
for n in sorted(SOLID_OUT):
    ts.append('    %s: [%s],' % (n, ', '.join('[' + ', '.join(str(v) for v in c) + ']' for c in SOLID_OUT[n])))
ts.append('};')
with open(os.path.join(PROJ, 'assets', 'scripts', 'data', 'AtlasData.ts'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(ts) + '\n')
if len(sys.argv) > 3:
    bg = Image.new('RGBA', atlas.size, (50, 60, 50, 255)); bg.alpha_composite(atlas)
    bg.resize((AW * 2, ph * 2), Image.NEAREST).save(sys.argv[3])
print('atlas', AW, 'x', ph, 'sprites', len(names))
