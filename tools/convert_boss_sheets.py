"""Chuyển sheet Yêu Vương AI (art/boss/) sang sheet 3 cột x 4 hàng cho Sprites.ts.

Ảnh nguồn: 2048x2048, 3 cột bước đi x 4 hàng hướng (xuống, lên, trái, phải).
Nền là ca-rô 50x50 ô đã vẽ vào ảnh (không phải alpha thật), vài sheet có nhãn
Down / Up / Left / Right ở lề trái.

Cách xử lý:
  - Nhận diện ca-rô theo đúng ô kỳ/pha của nó, chỉ pixel trùng màu nền mới bị xoá.
  - Vùng nền nối với mép ảnh -> trong suốt.
  - Vùng ca-rô bị kín bên trong nhân vật (áo choàng, cánh, khe giữa chi) -> tô
    lan màu từ viền vào để không còn ô ca-rô trên hình.
  - Bỏ đốm nhỏ: chữ nhãn, watermark lấp lánh.
  - Mỗi ô cắt đúng khung 3x4, thu vào 256x256 giữ nguyên tỉ lệ (không cắt mất cánh).

    python3 -I tools/convert_boss_sheets.py
    python3 -I tools/convert_boss_sheets.py --out /tmp/boss_build   # chạy thử
"""
import os
import sys
from collections import deque
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'boss')
DST = os.path.join(ROOT, 'assets', 'resources', 'sprites', 'monsters')
OUT = 256
GRID = 50          # số ô ca-rô mỗi chiều (2048 / 50 = 40.96 px)
TOL = 42           # bán kính lệch màu coi là màu nền
MIN_FG = 6000      # đốm tiền cảnh nhỏ hơn (chữ, watermark) bị xoá

# Vài sheet AI xếp hàng hướng khác [d,u,l,r] hoặc vẽ lẫn trái/phải.
# Chọn lại hàng đúng, lấy một bên làm chuẩn rồi lật ngang cho bên còn lại.
BOSS_FIX = {
    'boss_balrog': dict(d=0, u=3, side=2, dir='l', frames=[0, 1, 2]),
    'boss_mino_king': dict(d=0, u=3, side=2, dir='r', frames=[0, 1, 2]),
    'boss_high_lich': dict(d=0, u=1, side=2, dir='l', frames=[0, 1, 2]),
    'boss_red_dragon': dict(d=0, u=1, side=2, dir='r', frames=[1, 2, 1]),
}

# Sheet có khung lẫn hướng trong cùng một hàng: chỉ định đúng từng khung.
# 'd'/'u'/'l'/'r': 3 khung [(hàng, cột, lật_ngang), ...]; 'rot180:<hàng>' = xoay cả hàng 180°.
BOSS_MAP = {
    # hàng xuống/lên lẫn khung quay trái và phải: giữ khung nhìn thẳng,
    # trái/phải lấy khung quay phải ở hàng 2 rồi lật cho trái
    'boss_black_death': {
        'd': [(0, 1, 0), (0, 1, 0), (0, 1, 0)],
        'u': [(1, 1, 0), (1, 1, 0), (1, 1, 0)],
        'l': [(2, 1, 1), (2, 1, 1), (2, 1, 1)],
        'r': [(2, 1, 0), (2, 1, 0), (2, 1, 0)],
    },
    # hàng 0 lẫn 1 khung quay trái, hàng 1 lẫn 1 khung nhìn thẳng
    'boss_king_cobra': {
        'd': [(0, 0, 0), (0, 2, 0), (0, 0, 0)],
        'u': [(1, 1, 0), (1, 2, 0), (1, 1, 0)],
        'l': [(2, 0, 0), (2, 1, 0), (2, 2, 0)],
        'r': [(3, 0, 0), (3, 1, 0), (3, 2, 0)],
    },
    # hàng "Left" của AI lẫn khung quay phải: lấy hàng "Right" rồi lật ngang cho trái
    'boss_twin_head_dragon': {
        'd': [(0, 0, 0), (0, 1, 0), (0, 2, 0)],
        'u': [(1, 0, 0), (1, 1, 0), (1, 2, 0)],
        'l': [(3, 0, 1), (3, 1, 1), (3, 2, 1)],
        'r': [(3, 0, 0), (3, 1, 0), (3, 2, 0)],
    },
    # hàng 1 vẽ đầu hướng xuống: xoay 180° để đầu hướng lên khi bay lên
    # hàng 2 lẫn khung trái/phải: khung 0 quay trái, khung 1-2 quay phải
    'boss_bone_dragon': {
        'd': [(0, 0, 0), (0, 1, 0), (0, 2, 0)],
        'u': 'rot180:1',
        'l': [(2, 0, 0), (2, 1, 1), (2, 2, 1)],
        'r': [(3, 0, 0), (3, 1, 0), (3, 2, 0)],
    },
    # không có khung nhìn lưng: dùng khung quay lưng 3/4 duy nhất cho hướng lên
    'mon_tamma': {
        'd': [(0, 0, 0), (0, 1, 0), (0, 2, 0)],
        'u': [(2, 2, 0), (2, 2, 0), (2, 2, 0)],
        'l': [(1, 0, 0), (1, 1, 0), (1, 2, 0)],
        'r': [(1, 0, 1), (1, 1, 1), (1, 2, 1)],
    },
}


def dist2(a, b):
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2


def checker_refs(img):
    """Hai màu ca-rô (tối / sáng) lấy từ viền ảnh."""
    w, h = img.size
    band = 80
    pts = []
    for x in range(0, w, 2):
        for y in list(range(0, band, 2)) + list(range(h - band, h, 2)):
            pts.append(img.getpixel((x, y))[:3])
    for y in range(0, h, 2):
        for x in list(range(0, band, 2)) + list(range(w - band, w, 2)):
            pts.append(img.getpixel((x, y))[:3])
    mid = sorted((r + g + b) / 3 for r, g, b in pts)[len(pts) // 2]
    dark = [c for c in pts if sum(c) / 3 < mid]
    light = [c for c in pts if sum(c) / 3 >= mid]

    def med(cols):
        return tuple(sorted(c[i] for c in cols)[len(cols) // 2] for i in range(3))
    return med(dark), med(light)


def checker_phase(img, dark, light):
    """0/1: ô (0,0) là màu tối hay màu sáng."""
    w, h = img.size
    sx, sy = w / GRID, h / GRID
    vote = 0
    for bx in range(6):
        for by in range(6):
            p = img.getpixel((int((bx + 0.5) * sx), int((by + 0.5) * sy)))
            is_dark = dist2(p, dark) < dist2(p, light)
            vote += 1 if (((bx + by) % 2 == 0) == is_dark) else -1
    return 0 if vote >= 0 else 1


def background_mask(img, dark, light, phase):
    """255 = pixel trùng màu ca-rô đúng pha của ô đó."""
    w, h = img.size
    sx, sy = w / GRID, h / GRID
    bg = Image.new('L', (w, h), 0)
    bp = bg.load()
    px = img.load()
    tol2 = TOL * TOL
    for y in range(h):
        by = int(y / sy)
        for x in range(w):
            exp = dark if ((int(x / sx) + by + phase) & 1) == 0 else light
            if dist2(px[x, y], exp) < tol2:
                bp[x, y] = 255
    # đóng/mở 1px để mép ca-rô liền mạch
    return bg.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))


def outside_mask(bg):
    """255 = nền nối với mép ảnh (nền thật)."""
    w, h = bg.size
    fl = bg.copy()
    for s in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1),
              (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)):
        if fl.getpixel(s) == 255:
            ImageDraw.floodfill(fl, s, 128, thresh=0)
    outside = fl.point(lambda v: 255 if v == 128 else 0)
    return outside.filter(ImageFilter.MaxFilter(3))


def remove_specks(alpha, min_area):
    """Xoá các thành phần tiền cảnh nhỏ: chữ Down/Up/Left/Right, watermark."""
    w, h = alpha.size
    ap = alpha.load()
    seen = bytearray(w * h)
    small = []
    for y in range(h):
        base = y * w
        for x in range(w):
            i = base + x
            if seen[i] or ap[x, y] == 0:
                continue
            dq = deque([(x, y)])
            seen[i] = 1
            pixels = []
            while dq:
                cx, cy = dq.popleft()
                pixels.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        j = ny * w + nx
                        if not seen[j] and ap[nx, ny] > 0:
                            seen[j] = 1
                            dq.append((nx, ny))
            if len(pixels) < min_area:
                small.extend(pixels)
    for x, y in small:
        ap[x, y] = 0


def fill_holes(img, alpha, bg, outside):
    """Tô lan màu từ viền vào các vùng ca-rô bị kín bên trong nhân vật."""
    w, h = img.size
    bp = bg.load()
    op = outside.load()
    ap = alpha.load()
    px = img.load()
    hole = bytearray(w * h)
    for y in range(h):
        base = y * w
        for x in range(w):
            if bp[x, y] > 0 and op[x, y] == 0:
                hole[base + x] = 1

    done = bytearray(w * h)
    q = deque()
    for y in range(h):
        base = y * w
        for x in range(w):
            if not hole[base + x]:
                continue
            rs = gs = bs = n = 0
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and not hole[ny * w + nx] and ap[nx, ny] > 0:
                    c = px[nx, ny]
                    rs += c[0]
                    gs += c[1]
                    bs += c[2]
                    n += 1
            if n:
                px[x, y] = (rs // n, gs // n, bs // n)
                done[base + x] = 1
                q.append((x, y))
    while q:
        x, y = q.popleft()
        c = px[x, y]
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                j = ny * w + nx
                if hole[j] and not done[j]:
                    px[nx, ny] = c
                    done[j] = 1
                    q.append((nx, ny))


def figure_boxes(alpha, row):
    """Khung bao từng hình trong một hàng; gộp mảnh rời (vũ khí) vào cùng hình."""
    w, h = alpha.size
    y0, y1 = int(row * h / 4), int((row + 1) * h / 4)
    ap = alpha.load()
    runs = []
    s = None
    for x in range(w):
        n = 0
        for y in range(y0, y1, 3):
            if ap[x, y] > 0:
                n += 1
        v = n > 1
        if v and s is None:
            s = x
        elif not v and s is not None:
            runs.append((s, x - 1))
            s = None
    if s is not None:
        runs.append((s, w - 1))
    runs = [(a, b) for a, b in runs if b - a > 40]
    merged = []
    for a, b in runs:
        if merged and a - merged[-1][1] < 90:
            merged[-1] = (merged[-1][0], b)
        else:
            merged.append((a, b))
    boxes = []
    for a, b in merged:
        bb = alpha.crop((a, y0, b + 1, y1)).getbbox()
        if bb:
            boxes.append((a + bb[0], y0 + bb[1], a + bb[2], y0 + bb[3]))
    return boxes


IRREGULAR_SHEETS = {'boss_loi_hong'}  # số khung mỗi hàng khác nhau, không theo lưới 3 cột


def convert_irregular(img):
    """Cắt từng hình theo đúng vị trí thật của nó rồi dựng lại sheet 3 cột x 4 hàng.

    Dùng cho sheet AI vẽ hàng giữa 4 khung, hàng khác 3 khung như loi hong:
    cắt theo lưới 3 cột sẽ dính nửa hình của ô bên cạnh.
    """
    alpha = img.split()[3]
    rows = [figure_boxes(alpha, r) for r in range(4)]

    def pick(lst):
        if not lst:
            return []
        while len(lst) < 3:
            lst = lst + lst[-1:]
        return lst[:3]

    src = {'d': pick(rows[0]), 'u': pick(rows[1]), 'l': pick(rows[2])}
    allb = [b for d in 'dul' for b in src[d]]
    if not allb:
        return Image.new('RGBA', (OUT * 3, OUT * 4), (0, 0, 0, 0))
    mw = max(b[2] - b[0] for b in allb)
    mh = max(b[3] - b[1] for b in allb)
    k = min(OUT / mw, OUT / mh) * 0.98

    out = Image.new('RGBA', (OUT * 3, OUT * 4), (0, 0, 0, 0))

    def put(cell, cx, ry):
        tw = max(1, round(cell.width * k))
        th = max(1, round(cell.height * k))
        small = cell.resize((tw, th), Image.LANCZOS)
        small.putalpha(small.split()[3].point(lambda v: 255 if v >= 96 else 0))
        out.paste(small, (cx * OUT + (OUT - tw) // 2, ry * OUT + OUT - th), small)

    for ry, d in enumerate('dul'):
        for i, b in enumerate(src[d]):
            put(img.crop(b), i, ry)
    # phải = lật ngang trái (các khung đo được đều quay trái)
    for i in range(3):
        cell = out.crop((i * OUT, 2 * OUT, (i + 1) * OUT, 3 * OUT)).transpose(Image.FLIP_LEFT_RIGHT)
        out.paste(cell, (i * OUT, 3 * OUT))
    return out


def convert(img, name):
    """Cắt 3x4, đưa nhân vật vào khung vuông vừa khít rồi thu về 256x256.

    Khung vuông lấy theo bao chung của cả 12 khung, không vượt quá bề rộng ô,
    và chỉ lấy phần nằm trong ô để không dính hình của ô bên cạnh.
    """
    if name in IRREGULAR_SHEETS:
        return convert_irregular(img)
    w, h = img.size
    cw, ch = w / 3, h / 4
    cells = []
    for r in range(4):
        for c in range(3):
            l0 = int(round(c * cw))
            t0 = int(round(r * ch))
            r0 = int(round((c + 1) * cw))
            b0 = int(round((r + 1) * ch))
            b = img.crop((l0, t0, r0, b0)).getbbox()
            cells.append((c, r, l0, t0, r0, b0, b))
    boxes = [b for *_, b in cells if b]
    if not boxes:
        return Image.new('RGBA', (OUT * 3, OUT * 4), (0, 0, 0, 0))
    ux0 = min(b[0] for b in boxes)
    uy0 = min(b[1] for b in boxes)
    ux1 = max(b[2] for b in boxes)
    uy1 = max(b[3] for b in boxes)
    side = min(cw, max(ux1 - ux0, uy1 - uy0) * 1.06)
    cx = (ux0 + ux1) / 2
    cy = (uy0 + uy1) / 2

    out = Image.new('RGBA', (OUT * 3, OUT * 4), (0, 0, 0, 0))
    for c, r, l0, t0, r0, b0, b in cells:
        if not b:
            continue
        sl = l0 + cx - side / 2
        st = t0 + cy - side / 2
        canvas = Image.new('RGBA', (int(round(side)), int(round(side))), (0, 0, 0, 0))
        ix0 = max(l0, int(round(sl)))
        iy0 = max(t0, int(round(st)))
        ix1 = min(r0, int(round(sl + side)))
        iy1 = min(b0, int(round(st + side)))
        if ix1 > ix0 and iy1 > iy0:
            part = img.crop((ix0, iy0, ix1, iy1))
            canvas.paste(part, (int(round(ix0 - sl)), int(round(iy0 - st))))
        cell = canvas.resize((OUT, OUT), Image.LANCZOS)
        a = cell.split()[3].point(lambda v: 255 if v >= 96 else 0)
        cell.putalpha(a)
        out.paste(cell, (c * OUT, r * OUT), cell)

    rows = {r: [out.crop((c * OUT, r * OUT, (c + 1) * OUT, (r + 1) * OUT)) for c in range(3)] for r in range(4)}

    # bảng chọn khung chi tiết: ưu tiên hơn BOSS_FIX
    m = BOSS_MAP.get(name)
    if m:
        fixed = Image.new('RGBA', out.size, (0, 0, 0, 0))
        for ri, d in enumerate('dulr'):
            spec = m[d]
            if isinstance(spec, str):  # rot180:<hàng>
                row = int(spec.split(':')[1])
                cells = [rows[row][c].rotate(180) for c in range(3)]
            else:
                cells = []
                for (r, c, flip) in spec:
                    cell = rows[r][c]
                    cells.append(cell.transpose(Image.FLIP_LEFT_RIGHT) if flip else cell)
            for i, cell in enumerate(cells):
                fixed.paste(cell, (i * OUT, ri * OUT))
        return fixed

    fix = BOSS_FIX.get(name)
    if not fix:
        return out
    fixed = Image.new('RGBA', out.size, (0, 0, 0, 0))
    for i, cell in enumerate(rows[fix['d']]):
        fixed.paste(cell, (i * OUT, 0))
    for i, cell in enumerate(rows[fix['u']]):
        fixed.paste(cell, (i * OUT, OUT))
    left, right = [], []
    for fi in fix['frames']:
        cell = rows[fix['side']][fi]
        if fix['dir'] == 'l':
            left.append(cell)
            right.append(cell.transpose(Image.FLIP_LEFT_RIGHT))
        else:
            right.append(cell)
            left.append(cell.transpose(Image.FLIP_LEFT_RIGHT))
    for i, cell in enumerate(left):
        fixed.paste(cell, (i * OUT, 2 * OUT))
    for i, cell in enumerate(right):
        fixed.paste(cell, (i * OUT, 3 * OUT))
    return fixed


def main():
    out_dir = DST
    if '--out' in sys.argv:
        out_dir = sys.argv[sys.argv.index('--out') + 1]
    only = None
    if '--only' in sys.argv:
        only = set(sys.argv[sys.argv.index('--only') + 1].split(','))
    os.makedirs(out_dir, exist_ok=True)
    count = 0
    for fn in sorted(os.listdir(SRC)):
        if not fn.lower().endswith('.png'):
            continue
        name = fn[:-4]
        if only and name not in only:
            continue
        print(f'  {name}...', end=' ', flush=True)
        src = Image.open(os.path.join(SRC, fn)).convert('RGB')
        dark, light = checker_refs(src)
        phase = checker_phase(src, dark, light)
        bg = background_mask(src, dark, light, phase)
        outside = outside_mask(bg)
        alpha = outside.point(lambda v: 0 if v > 0 else 255)
        alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
        remove_specks(alpha, MIN_FG)
        rgba = src.convert('RGBA')
        rgba.putalpha(alpha)
        fill_holes(rgba, alpha, bg, outside)
        convert(rgba, name).save(os.path.join(out_dir, fn))
        print('OK')
        count += 1
    print(f'\nXong: {count} sheet -> {out_dir}')


if __name__ == '__main__':
    main()
