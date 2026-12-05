import os
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'boss')
OUT = '/tmp/boss_out'
os.makedirs(OUT, exist_ok=True)


def median(vals):
    vals = sorted(vals)
    return vals[len(vals) // 2]


def bg_refs(img):
    w, h = img.size
    band = max(8, w // 32)
    pts = []
    for x in range(0, w, 2):
        for y in range(0, band, 2):
            pts.append(img.getpixel((x, y))[:3])
        for y in range(h - band, h, 2):
            pts.append(img.getpixel((x, y))[:3])
    for y in range(0, h, 2):
        for x in range(0, band, 2):
            pts.append(img.getpixel((x, y))[:3])
        for x in range(w - band, w, 2):
            pts.append(img.getpixel((x, y))[:3])
    mid = median([(r + g + b) / 3 for r, g, b in pts])
    dark = [c for c in pts if (c[0] + c[1] + c[2]) / 3 < mid]
    light = [c for c in pts if (c[0] + c[1] + c[2]) / 3 >= mid]
    def med(cols):
        return tuple(median([c[i] for c in cols]) for i in range(3))
    return med(dark), med(light)


def dist2(a, b):
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2


def cut_bg(img, tol=36):
    """trả về RGBA với nền ca-rô đã xoá"""
    dark, light = bg_refs(img)
    q = img.quantize(colors=64, method=Image.MEDIANCUT)
    pal = q.getpalette()
    palcols = [(pal[i * 3], pal[i * 3 + 1], pal[i * 3 + 2]) for i in range(64)]
    isbg = [min(dist2(c, dark), dist2(c, light)) < tol * tol for c in palcols]

    # mask: 255 = nền ứng viên
    w, h = img.size
    idx = q.load()
    mask = Image.new('L', (w, h), 0)
    mp = mask.load()
    for y in range(h):
        for x in range(w):
            if isbg[idx[x, y]]:
                mp[x, y] = 255
    # giãn phần tiền cảnh 1px để chặn nền chui qua viền mỏng
    fg = ImageChops.invert(mask)
    fg = fg.filter(ImageFilter.MaxFilter(3))
    bg = ImageChops.invert(fg)
    # flood fill nền ngoài từ viền
    seeds = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1),
             (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]
    fl = bg.copy()
    for s in seeds:
        if fl.getpixel(s) == 255:
            ImageDraw.floodfill(fl, s, 128, thresh=0)
    outside = fl.point(lambda v: 255 if v == 128 else 0)
    # nới nền ra 1px để xoá viền ca-rô còn sót
    outside = outside.filter(ImageFilter.MaxFilter(3))

    out = img.convert('RGBA')
    op = out.load()
    xp = outside.load()
    for y in range(h):
        for x in range(w):
            if xp[x, y] > 0:
                op[x, y] = (0, 0, 0, 0)
    # lọc đốm nhiễu
    alpha = out.split()[3].filter(ImageFilter.MedianFilter(3))
    out.putalpha(alpha)
    return out, (dark, light)


def sheet(img):
    w, h = img.size
    cw, ch = w // 3, h // 4
    cells = []
    for r in range(4):
        row = []
        for c in range(3):
            cell = img.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
            row.append(cell)
        cells.append(row)
    return cells


def bbox_stats(cells):
    for r in range(4):
        for c in range(3):
            bb = cells[r][c].getbbox()
            print(f'    r{r}c{c} bbox={bb}')

for fn in sorted(os.listdir(SRC)):
    if not fn.endswith('.png'):
        continue
    p = os.path.join(SRC, fn)
    print(fn)
    img = Image.open(p).convert('RGB')
    rgba, refs = cut_bg(img)
    print('  refs', refs)
    cells = sheet(rgba)
    bbox_stats(cells)
    # preview: ghép lại trên nền hồng
    w, h = rgba.size
    prev = Image.new('RGB', (w, h), (255, 0, 255))
    prev.paste(rgba, (0, 0), rgba)
    prev.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, fn))
    rgba.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, 'a_' + fn))
print('done')
