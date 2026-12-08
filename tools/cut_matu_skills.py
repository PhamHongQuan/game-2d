"""Cắt dải hình AI của Ma Tu (art/src/skill_*.png) thành art/strips/*.png cho build_art.py.

    python3 -I tools/cut_matu_skills.py && python3 -I tools/build_art.py

Ảnh gốc là một dải ngang n khung do Gemini vẽ trên nền giấy xám. Script:
- đưa nền giấy về trong suốt, giữ nét tối và điểm sáng của hình;
- bỏ đốm sáng trắng nhỏ ở góc phải dưới khung cuối;
- canh mọi khung theo cùng tâm hình để hoạt ảnh không giật;
- ép mỗi khung về ô vuông 512 px, hình chiếm khoảng 92%.
"""
import os
from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'src')
OUT = os.path.join(ROOT, 'art', 'strips')
CELL = 512
PAD = 1.08  # chừa 8% viền quanh hình

# tên dải -> số khung (art/MA_TU_SKILLS.md)
STRIPS = {
    'skill_huyet_trao': 4,
    'skill_ma_viem': 4,
    'skill_huyet_bao': 4,
    'skill_oan_hon': 4,
    'skill_huyet_no_an': 4,
    'skill_huyet_tran': 4,
    'skill_ta_anh': 4,
    'skill_ma_huyet_phun': 4,
    'skill_ma_hoa': 4,
    'skill_hon_doat': 4,
    'skill_ma_ult': 6,
}


def clean(cell):
    """nền giấy xám -> trong suốt: xám, độ sáng trung bình; nét tối và điểm sáng giữ lại"""
    cell = cell.convert('RGBA')
    h, s, v = cell.convert('HSV').split()
    paper = ImageChops.multiply(s.point(lambda x: 255 if x < 100 else 0),
                                v.point(lambda x: 255 if 95 < x < 240 else 0))
    out = cell.copy()
    out.putalpha(ImageChops.invert(paper).filter(ImageFilter.MinFilter(3)))
    return out


def drop_sparkle(cell):
    """đốm 4 cánh màu trắng của model ở khung cuối: xoá mảng trắng nhỏ, giữ điểm sáng của hình"""
    w, h = cell.size
    px = cell.load()
    seen = bytearray(w * h)

    def white(p):
        return p[3] > 40 and min(p[:3]) > 235 and max(p[:3]) - min(p[:3]) <= 12

    for y in range(h):
        for x in range(w):
            if seen[y * w + x] or not white(px[x, y]):
                continue
            q, pts = [(x, y)], []
            seen[y * w + x] = 1
            while q:
                cx, cy = q.pop()
                pts.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and white(px[nx, ny]):
                        seen[ny * w + nx] = 1
                        q.append((nx, ny))
            if len(pts) < 2000:
                for cx, cy in pts:
                    px[cx, cy] = (0, 0, 0, 0)
    return cell


def content_bbox(cell, min_cov=3):
    """khung bao hình, bỏ qua vài pixel nhiễu dính mép khung"""
    w, h = cell.size
    a = cell.split()[3].point(lambda v: 255 if v > 128 else 0)
    data = a.tobytes()
    rows = [y for y in range(h) if data[y * w:(y + 1) * w].count(255) >= min_cov]
    cols = [x for x in range(w) if data[x::w].count(255) >= min_cov]
    if not rows or not cols:
        return None
    return cols[0], rows[0], cols[-1] + 1, rows[-1] + 1


def build(name, n):
    src = Image.open(os.path.join(SRC, name + '.png')).convert('RGBA')
    w, h = src.size
    cells = [clean(src.crop((round(i * w / n), 0, round((i + 1) * w / n), h))) for i in range(n)]
    cells[-1] = drop_sparkle(cells[-1])

    boxes = [b for b in (content_bbox(c) for c in cells) if b]
    x0 = min(b[0] for b in boxes)
    y0 = min(b[1] for b in boxes)
    x1 = max(b[2] for b in boxes)
    y1 = max(b[3] for b in boxes)
    side = int(round(max(x1 - x0, y1 - y0) * PAD))
    if side % 2:
        side += 1
    ucx, ucy = (x0 + x1) / 2, (y0 + y1) / 2

    out = Image.new('RGBA', (CELL * n, CELL), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(c, (int(round(side / 2 - ucx)), int(round(side / 2 - ucy))))
        out.alpha_composite(sq.resize((CELL, CELL), Image.BOX), (i * CELL, 0))
    out.save(os.path.join(OUT, name + '.png'))
    print('-> art/strips/%s.png (%d khung)' % (name, n))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, n in STRIPS.items():
        build(name, n)
    print('xong: %d dải Ma Tu' % len(STRIPS))
