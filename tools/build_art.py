"""Đóng gói hình riêng của dự án (thư mục art/) thành atlas cho Cocos.

    python3 -I tools/build_art.py          # build: ghi atlas.png + AtlasData.ts
    python3 -I tools/build_art.py --check  # chỉ báo còn bao nhiêu khung dùng hình cũ

Chồng lớp: khung có hình trong art/ thì dùng hình mới, còn lại lấy từ atlas cũ (tools/legacy/).
Nhờ vậy mỗi đợt hình mới vào game ngay, không cần chờ đủ bộ. Xong khi --check báo 0 khung cũ.

Nguồn trong art/ (ảnh AI cỡ nào cũng được, script tự thu về pixel và ép bảng màu art/palette.hex):
  art/actors/<tên>.png   sheet 4 cột hướng (d, u, l, r) x 4 hàng bước  -> <tên>_<d|u|l|r><0..3>, <tên>
  art/strips/<tên>.png   dải hoạt ảnh ngang, số khung bằng atlas cũ     -> <tên>_<i>, <tên>
  art/strips/<tên>@<k>.png dải chỉ gồm khung k trở đi                   -> <tên>_<k>, <tên>_<k+1>...
  art/single/<khung>.png hình đơn, tên file = tên khung
  art/realm.json         {"src": [6 màu gốc của Kiếm Tu], "pal": [[6 màu] x 8 cảnh giới]}
Cỡ khung mới = gấp đôi khung cũ (16 -> 32), tối đa 128.
"""
import sys, os, re, json
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'art')
LEGACY = os.path.join(ROOT, 'tools', 'legacy')
OUT_PNG = os.path.join(ROOT, 'assets', 'resources', 'sprites', 'atlas.png')
OUT_TS = os.path.join(ROOT, 'assets', 'scripts', 'data', 'AtlasData.ts')
CHECK = '--check' in sys.argv

# cây đo gốc thân, đá đo phần chân (giống build_atlas.py)
AUTO_SOLID = {'decor_palm': 'tree', 'decor_pines': 'tree', 'decor_pine': 'tree', 'decor_dead': 'tree',
              'decor_snowpine': 'tree', 'decor_snowpine2': 'tree', 'decor_snowtree': 'tree', 'decor_autumn': 'tree',
              'decor_brock': 'rock', 'decor_brock_s': 'rock', 'decor_grock': 'rock', 'decor_grock_m': 'rock',
              'decor_grock_s': 'rock', 'decor_snowrock': 'rock'}


# ---------------- atlas cũ ----------------
def parse_ts(path):
    src = open(path, encoding='utf-8').read()
    frames, solid = {}, {}
    part = src.split('ATLAS_SOLID')
    for n, nums in re.findall(r'^\s+(\w+): \[([\d., ]+)\],', part[0], re.M):
        frames[n] = [int(float(v)) for v in nums.split(',')]
    if len(part) > 1:
        for n, arr in re.findall(r'^\s+(\w+): (\[\[.*\]\]),', part[1], re.M):
            solid[n] = json.loads(arr)
    return frames, solid


LEG_FR, LEG_SOLID = parse_ts(os.path.join(LEGACY, 'AtlasData.ts'))
leg_img = Image.open(os.path.join(LEGACY, 'atlas.png')).convert('RGBA')
SPR = {n: leg_img.crop((r[0], r[1], r[0] + r[2], r[1] + r[3])) for n, r in LEG_FR.items()}
NEW = set()  # khung đã có hình mới


# cỡ khung cho hình mới không có trong atlas cũ: bằng nửa cỡ hiển thị trong code (cùng mật độ pixel với nhân vật 32px hiện 64px)
NEW_SIDE = {'aura_0': 64, 'aura_1': 64, 'aura_2': 16, 'aura_3': 24, 'aura_4': 16, 'aura_5': 64,
            'aura_6': 64, 'aura_7_sen': 64, 'aura_7_halo': 48, 'aura_8': 48,
            # hình riêng công pháp (art/CONG_PHAP.md)
            'skill_kiem_vuc': 96, 'skill_loi_tia': 32, 'skill_kiem_ha': 40, 'skill_huyet_an': 48, 'skill_huyet_giot': 12,
            # hình đột phá cảnh giới (hiển thị ~240px lúc lên cảnh giới, game/Breakthrough.ts) — to nhất trong atlas
            'breakthrough': 128}


def side_of(name):
    r = LEG_FR.get(name)
    if r:
        return min(128, r[2] * 2)
    return NEW_SIDE.get(name) or NEW_SIDE.get(re.sub(r'_\d+$', '', name)) or 32


# ---------------- chuẩn hoá ảnh AI về pixel art ----------------
PAL = []
_pal_path = os.path.join(ART, 'palette.hex')
if os.path.exists(_pal_path):
    for ln in open(_pal_path):
        ln = ln.strip()
        if ln and not ln.startswith('#'):
            PAL.append(tuple(int(ln[i:i + 2], 16) for i in (0, 2, 4)))


def strip_bg(img):
    """ảnh AI hay có nền đặc: xoá vùng liền màu nối với 4 góc"""
    if img.split()[3].getextrema()[0] < 250:
        return img  # đã có nền trong suốt
    img = img.copy()
    w, h = img.size
    for xy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        if img.getpixel(xy)[3]:
            ImageDraw.floodfill(img, xy, (0, 0, 0, 0), thresh=40)
    return img


def pixelize(img, side, fit=False, bottom=False):
    """thu về ô vuông side px: alpha nhị phân, màu ép về bảng màu"""
    img = strip_bg(img.convert('RGBA'))
    if fit:  # hình đơn: cắt sát rồi đặt vừa ô
        bb = img.getbbox()
        if bb:
            img = img.crop(bb)
        w, h = img.size
        k = side / max(w, h)
        nw, nh = max(1, round(w * k)), max(1, round(h * k))
        small = img.resize((nw, nh), Image.BOX)
        out = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        out.paste(small, ((side - nw) // 2, side - nh if bottom else (side - nh) // 2))
    else:  # ô trong sheet: giữ nguyên bố cục để các khung thẳng hàng
        out = img.resize((side, side), Image.BOX)
    px = out.load()
    for y in range(side):
        for x in range(side):
            r, g, b, a = px[x, y]
            if a < 128:
                px[x, y] = (0, 0, 0, 0)
                continue
            if PAL:
                r, g, b = min(PAL, key=lambda c: (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2)
            px[x, y] = (r, g, b, 255)
    return out


def put(name, img):
    SPR[name] = img
    NEW.add(name)


def load(sub):
    d = os.path.join(ART, sub)
    if not os.path.isdir(d):
        return []
    return [(f[:-4], Image.open(os.path.join(d, f))) for f in sorted(os.listdir(d)) if f.lower().endswith('.png')]


# ---------------- nạp hình mới ----------------
for name, sh in load('actors'):
    s, cw, ch = side_of(name + '_d0'), sh.width // 4, sh.height // 4
    for di, d in enumerate('dulr'):
        for f in range(4):
            put('%s_%s%d' % (name, d, f), pixelize(sh.crop((di * cw, f * ch, di * cw + cw, f * ch + ch)), s))
    put(name, SPR[name + '_d0'])

for fname, sh in load('strips'):
    # <tên>@<k>.png: dải chỉ gồm các khung từ k trở đi (vd. fx_rock@8 = khung 8..13 mà game thật sự dùng)
    name, _, st = fname.partition('@')
    st = int(st or 0)
    n = len([k for k in LEG_FR if re.fullmatch(re.escape(name) + r'_\d+', k) and int(k.rsplit('_', 1)[1]) >= st]) or round(sh.width / sh.height)
    s, cw = side_of('%s_%d' % (name, st)), sh.width // n
    for i in range(n):
        put('%s_%d' % (name, st + i), pixelize(sh.crop((i * cw, 0, i * cw + cw, sh.height)), s))
    if name in LEG_FR and name + '_0' in NEW:
        put(name, SPR[name + '_0'])

for name, im in load('single'):
    # tư thế nhân vật (từ slice_sheet.py) đã nằm đúng ô như khung đi bộ: giữ nguyên, không cắt sát
    put(name, pixelize(im, side_of(name), fit=not name.startswith('char_'), bottom=name.startswith(('decor_', 'poi_'))))

# hình đột phá cảnh giới: ảnh to (art/aura/breakthrough_N.png) ép pixel + palette vào atlas như mọi hình đơn
for name, im in load('aura'):
    put(name, pixelize(im, side_of(name), fit=True))


# ---------------- Kiếm Tu: 8 cảnh giới đổi màu + viền sáng, sinh từ hình gốc mới ----------------
def _h(c): return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def recolor(img, src, pal):
    m = {_h(a): _h(b) for a, b in zip(src, pal)}
    out = img.copy(); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) in m:
                px[x, y] = m[(r, g, b)] + (a,)
    return out


def glow(img):
    s = img.size[0] + 2
    base = Image.new('L', (s, s), 0)
    base.paste(img.split()[3].point(lambda v: 255 if v else 0), (1, 1))
    out = Image.new('RGBA', (s, s), (255, 255, 255, 0))
    out.putalpha(base.filter(ImageFilter.MaxFilter(3)))
    return out


KT = 'char_kiem_tu'
kt_keys = [d + str(f) for d in 'dulr' for f in range(4)] + ['%s_%s' % (p, d) for p in ('atk', 'jmp') for d in 'dulr'] + ['raise']
kt_new = [k for k in kt_keys if KT + '_' + k in NEW]
realm_path = os.path.join(ART, 'realm.json')
if kt_new:
    realm = json.load(open(realm_path)) if os.path.exists(realm_path) else None
    for k in kt_new:
        img = SPR[KT + '_' + k]
        put('%s_glow_%s' % (KT, k), glow(img))
        if realm:
            for lv, pal in enumerate(realm['pal'], 1):
                put('%s_cg%d_%s' % (KT, lv, k), recolor(img, realm['src'], pal))
    if KT + '_d0' in NEW:
        put(KT + '_glow', SPR[KT + '_glow_d0'])
        if realm:
            for lv in range(1, len(realm['pal']) + 1):
                put('%s_cg%d' % (KT, lv), SPR['%s_cg%d_d0' % (KT, lv)])
    if not realm:
        print('! chưa có art/realm.json: 8 cảnh giới của Kiếm Tu vẫn là hình cũ')

# ---------------- báo cáo ----------------
old = sorted(n for n in LEG_FR if n not in NEW)
groups = {}
for n in old:
    g = re.sub(r'(_[dulr]?\d+|_(atk|jmp)_[dulr]|_raise)$', '', n)
    groups[g] = groups.get(g, 0) + 1
print('hình mới: %d khung, còn hình cũ: %d / %d khung' % (len(NEW & set(LEG_FR)), len(old), len(LEG_FR)))
extra = sorted(NEW - set(LEG_FR) - {n for n in NEW if n.startswith(KT)})
if extra:
    print('hình thêm mới (không có trong atlas cũ): ' + ', '.join(extra))
if CHECK:
    for g in sorted(groups):
        print('  %-28s %d' % (g, groups[g]))
    sys.exit(0)
hand = set(re.findall(r'^\s+(\w+): \[\[', open(os.path.join(ROOT, 'assets', 'scripts', 'game', 'Obstacles.ts'), encoding='utf-8').read(), re.M))
for n in sorted(hand & NEW):
    print('! %s đã đổi hình: sửa vùng va chạm viết tay trong Obstacles.ts theo cỡ mới %dpx' % (n, SPR[n].size[0]))

# ---------------- va chạm ----------------
def measure(img, kind, k):
    a = img.split()[3].load(); w, h = img.size
    rows = [y for y in range(h) if any(a[x, y] for x in range(w))]
    top, bot = rows[0], rows[-1] + 1
    hh = bot - top
    ys = range(bot - 3, bot) if kind == 'tree' else range(bot - max(3, int(hh * 0.45)), bot)
    xs = [x for y in ys for x in range(w) if a[x, y]]
    x0, x1 = min(xs), max(xs) + 1
    cx = (x0 + x1) / 2
    # k = cỡ khung mới / khung cũ: số đo gốc thân cây tính theo pixel khung cũ
    if kind == 'tree':
        r = max(3 * k, min(6 * k, (x1 - x0) / 2 * 0.6))
        return [[round(cx, 1), round(bot - 7 * k, 1), round(bot - 3 * k, 1), round(r, 1)]]
    r = (x1 - x0) / 2 * 0.85
    yb = bot - r * 0.7
    yt = min(yb, bot - hh * 0.45 + r * 0.5)
    return [[round(cx, 1), round(yt, 1), round(yb, 1), round(r, 1)]]


SOLID = {n: v for n, v in LEG_SOLID.items() if n not in NEW}
for n, kind in AUTO_SOLID.items():
    if n in NEW:
        SOLID[n] = measure(SPR[n], kind, SPR[n].size[0] / LEG_FR[n][2])

# ---------------- đóng gói (shelf) ----------------
PAD = 1
names = sorted(SPR, key=lambda n: (-SPR[n].size[1], n))
area = sum((SPR[n].size[0] + 2) * (SPR[n].size[1] + 2) for n in names)
AW = 1024 if area < 1024 * 1024 * 0.7 else 2048
x = y = rowh = 0
pos = {}
for n in names:
    w, h = SPR[n].size
    if x + w + PAD * 2 > AW:
        x, y, rowh = 0, y + rowh, 0
    pos[n] = (x, y)
    x += w + PAD * 2
    rowh = max(rowh, h + PAD * 2)
ph = 1
while ph < y + rowh:
    ph *= 2
atlas = Image.new('RGBA', (AW, ph), (0, 0, 0, 0))
frames = {}
for n in names:
    img = SPR[n]
    w, h = img.size
    x0, y0 = pos[n]
    atlas.alpha_composite(img.resize((w + 2, h + 2), Image.NEAREST), (x0, y0))  # tràn viền 1px chống lem
    atlas.paste(img, (x0 + PAD, y0 + PAD))
    frames[n] = [x0 + PAD, y0 + PAD, w, h]
atlas.save(OUT_PNG)

ts = ['// Tự sinh bởi tools/build_art.py — KHÔNG sửa tay.',
      '// Nguồn: hình riêng của dự án (art/), khung chưa có hình mới tạm lấy từ atlas cũ (tools/legacy/).',
      'export const ATLAS_SIZE = [%d, %d];' % (AW, ph),
      'export const ATLAS_FRAMES: { [name: string]: number[] } = {']
ts += ['    %s: [%s],' % (n, ', '.join(map(str, frames[n]))) for n in sorted(frames)]
ts += ['};', '/** vùng va chạm tự đo: [x tâm, y trên, y dưới, bán kính] theo pixel gốc trong ô vuông */',
       'export const ATLAS_SOLID: { [name: string]: number[][] } = {']
ts += ['    %s: [%s],' % (n, ', '.join('[' + ', '.join(str(v) for v in c) + ']' for c in SOLID[n])) for n in sorted(SOLID)]
ts.append('};')
open(OUT_TS, 'w', encoding='utf-8').write('\n'.join(ts) + '\n')
print('atlas %dx%d, %d khung' % (AW, ph, len(names)))
