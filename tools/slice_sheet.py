"""Cắt sheet nhân vật do AI tạo (lưới hàng x cột trên nền trắng) thành định dạng của build_art.py.

    python3 -I tools/slice_sheet.py art/actor.png char_kiem_tu d=0 l=1 r=1m u=0 atk_d=2.0 raise=0.0

- Tự dò các hình theo khoảng trắng giữa hàng / cột. Hình chồng lên nhau làm dính hàng thì thêm rows=<số hàng>.
- d|u|l|r=<hàng>[@cột đầu][m]: 4 khung liền nhau của hàng đó làm 4 bước đi theo hướng; m = lật ngang.
- Chỉ cho vài hướng: ghép vào art/actors/<tên>.png đã có (sheet riêng cho hướng lên...).
- <tư thế>=<hàng>.<cột>[m]: một khung đơn, ghi ra art/single/<tên>_<tư thế>.png.
- Mọi khung đặt vào ô vuông cùng cỡ: chân chạm đáy, đầu căn giữa (kiếm thò ra không làm lệch thân).
- wide=2: tư thế cắt vào ô rộng gấp 2 ô đi bộ, kiếm, gậy, bùa thò ra không bị cắt mất.
  Khai báo cỡ khung gấp 2 trong NEW_SIDE của build_art.py, game tự phóng to khung theo tỉ lệ.
- cols=1: cả ảnh là một hình, khi gậy hay kiếm đứng tách khỏi người làm tự dò ra 2 cột.
"""
import sys, os
from collections import Counter
from PIL import Image, ImageOps, ImageChops, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, name, specs = sys.argv[1], sys.argv[2], sys.argv[3:]  # rows=N: số hàng khi tự dò bị dính
im = Image.open(src).convert('RGBA')
W, H = im.size
px = im.load()

# ---- nền: trong suốt thật, hoặc nền đặc / ca-rô giả trong suốt (AI hay vẽ cứng vào ảnh) ----
# lấy 1-2 màu phổ biến nhất ở mép ảnh, rồi tô loang từ mép qua các điểm gần màu đó:
# vùng áo sáng màu giống nền nhưng nằm trong viền nhân vật sẽ không bị loang tới
rgb = im.convert('RGB')
border = Counter(rgb.getpixel((x, y)) for x in range(0, W, 2) for y in (0, H - 1))
border.update(rgb.getpixel((x, y)) for y in range(0, H, 2) for x in (0, W - 1))
bgc = []
for c, n in border.most_common(40):
    if all(sum(abs(a - b) for a, b in zip(c, o)) > 30 for o in bgc) and (not bgc or n > border.most_common(1)[0][1] * 0.2):
        bgc.append(c)
    if len(bgc) == 2:
        break
near = None
for c in bgc:
    r, g, b = ImageChops.difference(rgb, Image.new('RGB', (W, H), c)).split()
    m = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v < 14 else 0)
    near = m if near is None else ImageChops.lighter(near, m)
# thêm mọi điểm sáng, gần như không màu: đường ranh pha màu giữa các ô ca-rô
r, g, b = rgb.split()
mn, mx = ImageChops.darker(ImageChops.darker(r, g), b), ImageChops.lighter(ImageChops.lighter(r, g), b)
near = ImageChops.lighter(near, ImageChops.multiply(mn.point(lambda v: 255 if v > 160 else 0),
                                                   ImageChops.difference(mx, mn).point(lambda v: 255 if v < 40 else 0)))
near = ImageChops.multiply(near, im.split()[3].point(lambda v: 255 if v > 128 else 0)).copy()  # chỗ đã trong suốt thì khỏi loang
np_ = near.load()
for x, y in [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]:
    if np_[x, y] == 255:
        ImageDraw.floodfill(near, (x, y), 128, thresh=0)
alpha = im.split()[3].load()


def ink(x, y):
    return alpha[x, y] > 128 and np_[x, y] != 128


def runs(a, gap=6):
    out, s = [], None
    for i, v in enumerate(a + [0]):
        if v and s is None:
            s = i
        if not v and s is not None:
            if out and s - out[-1][1] < gap:
                out[-1] = (out[-1][0], i)
            else:
                out.append((s, i))
            s = None
    return out


rowp = [sum(ink(x, y) for x in range(0, W, 2)) for y in range(H)]
ROWS = runs(rowp)
nrows = next((int(s_[5:]) for s_ in specs if s_.startswith('rows=')), 0)
if nrows and len(ROWS) != nrows:
    # hình chồng lên nhau (vệt chém, kiếm giơ cao): cắt tại dòng ít nét nhất quanh mỗi mốc chia đều
    cuts = [0] + [min(range(int((k - 0.4) * H / nrows), int((k + 0.4) * H / nrows)), key=lambda y: rowp[y]) for k in range(1, nrows)] + [H]
    ROWS = []
    for a, b in zip(cuts, cuts[1:]):
        ys = [y for y in range(a, b) if rowp[y]]
        ROWS.append((ys[0], ys[-1] + 1))
WIDE = next((float(s_[5:]) for s_ in specs if s_.startswith('wide=')), 1)
ONE_COL = 'cols=1' in specs
specs = [s_ for s_ in specs if not s_.startswith(('rows=', 'wide=', 'cols='))]
COLS = runs([sum(ink(x, y) for y in range(0, H, 2)) for x in range(W)])
if ONE_COL and COLS:
    COLS = [(COLS[0][0], COLS[-1][1])]
print('lưới %d hàng x %d cột' % (len(ROWS), len(COLS)))


def cut(r, c):
    """hình ở ô (r, c): nền trắng thành trong suốt, cắt sát"""
    (y0, y1), (x0, x1) = ROWS[r], COLS[c]
    cell = im.crop((x0, y0, x1, y1))
    cp = cell.load()
    for y in range(cell.height):
        for x in range(cell.width):
            if not ink(x0 + x, y0 + y):
                cp[x, y] = (0, 0, 0, 0)
    return drop_specks(cell)


def drop_specks(cell):
    """bỏ mảnh nhỏ tách rời (logo AI, chấm lấp lánh): giữ các mảng >= 3% mảng lớn nhất"""
    a = cell.split()[3].point(lambda v: 255 if v else 0)
    sizes, v = {}, 1
    while v < 255:
        bb = a.point(lambda q: 255 if q == 255 else 0).getbbox()
        if not bb:
            break
        ap = a.load()
        seed = next((x, y) for y in range(bb[1], bb[3]) for x in range(bb[0], bb[2]) if ap[x, y] == 255)
        ImageDraw.floodfill(a, seed, v, thresh=0)
        sizes[v] = a.histogram()[v]
        v += 1
    big = max(sizes.values())
    keep = a.point(lambda q: 255 if q in sizes and sizes[q] >= big * 0.03 else 0)
    cell.putalpha(ImageChops.multiply(cell.split()[3], keep))
    return cell.crop(cell.getbbox())


def head_cx(img):
    """tâm ngang của 35% phía trên (đầu)"""
    a = img.split()[3].load()
    xs = [x for y in range(int(img.height * 0.35)) for x in range(img.width) if a[x, y]]
    return (min(xs) + max(xs)) / 2


def parse(v):
    m = v.endswith('m')
    v = v.rstrip('m')
    r, _, c = v.replace('@', '.').partition('.')
    return int(r), (int(c) if c else None), m


walk, poses = {}, {}
for s in specs:
    k, v = s.split('=')
    r, c, m = parse(v)
    if k in ('d', 'u', 'l', 'r'):
        walk[k] = [(r, (c or 0) + i, m) for i in range(4)]
    else:
        poses[k] = (r, c or 0, m)

items = {}
for key, lst in [(k + str(i), [t]) for k, v in walk.items() for i, t in enumerate(v)] + [(k, [t]) for k, t in poses.items()]:
    r, c, m = lst[0]
    img = cut(r, c)
    items[key] = ImageOps.mirror(img) if m else img
# cỡ ô theo chiều cao người ở khung đi bộ (hàng đầu của sheet nếu lần này chỉ cắt tư thế),
# để mọi lần cắt từ cùng sheet cho cùng tỉ lệ người
base = [v for k, v in items.items() if k[0] in 'dulr' and k[1:].isdigit()] or [cut(0, i) for i in range(min(4, len(COLS)))]
S = max(i.height for i in base) + 4


def place(img, shrink=False, wide=1):
    """cỡ ô theo khung đi bộ, luôn giữ cỡ người: tư thế to hơn ô (kiếm giơ cao, đâm ngang)
    thì cắt phần kiếm thò ra ngoài ô thay vì thu nhỏ cả người.
    shrink: tư thế nhảy co chân cao hơn ô thì thu nhỏ cho vừa, cắt đáy sẽ mất đỉnh đầu"""
    if shrink and img.height > S:
        img = img.resize((max(1, round(img.width * S / img.height)), S), Image.LANCZOS)
    Q = round(S * wide)
    x0 = int(head_cx(img) - Q / 2)  # cửa sổ Q x Q: đầu ở giữa, chân chạm đáy
    win = img.crop((x0, img.height - Q, x0 + Q, img.height))  # crop ngoài biên tự đệm trong suốt
    out = Image.new('RGBA', (Q, Q), (0, 0, 0, 0))
    out.alpha_composite(win)
    return out


if len(walk) == 4:
    sheet = Image.new('RGBA', (S * 4, S * 4), (0, 0, 0, 0))
    for di, d in enumerate('dulr'):
        for f in range(4):
            sheet.alpha_composite(place(items[d + str(f)]), (di * S, f * S))
    p = os.path.join(ROOT, 'art', 'actors', name + '.png')
    sheet.save(p)
    print('->', os.path.relpath(p, ROOT))
elif walk:
    # chỉ vài hướng (vd. sheet riêng cho hướng lên): ghép vào sheet đã có, đưa về cùng cỡ ô
    p = os.path.join(ROOT, 'art', 'actors', name + '.png')
    if not os.path.exists(p):
        sys.exit('! chưa có %s: lần đầu cần đủ 4 hướng d u l r' % os.path.relpath(p, ROOT))
    sheet = Image.open(p).convert('RGBA')
    C = sheet.width // 4
    for d in walk:
        di = 'dulr'.index(d)
        for f in range(4):
            sheet.paste(Image.new('RGBA', (C, C)), (di * C, f * C))
            sheet.alpha_composite(place(items[d + str(f)]).resize((C, C), Image.LANCZOS), (di * C, f * C))
    sheet.save(p)
    print('-> %s (thay hướng %s)' % (os.path.relpath(p, ROOT), ' '.join(walk)))
for k in poses:
    p = os.path.join(ROOT, 'art', 'single', '%s_%s.png' % (name, k))
    place(items[k], k.startswith('jmp'), WIDE).save(p)
    print('->', os.path.relpath(p, ROOT))
