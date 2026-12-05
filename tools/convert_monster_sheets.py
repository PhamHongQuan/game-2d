"""Chuyển sheet quái từ art/monter/ (AI format: 4 hàng hướng × 4 cột bước)
sang art/actors/ (build_art format: 4 cột hướng d,u,l,r × 4 hàng bước).

Hướng AI thường xuất: d, l, r, u → cần sắp lại thành d, u, l, r.
Cũng xử lý viền đen giữa ô (mon_lang2).

    python3 -I tools/convert_monster_sheets.py
"""
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'monter')
DST = os.path.join(ROOT, 'art', 'actors')
os.makedirs(DST, exist_ok=True)

# hàng trong ảnh AI → hướng thật
# phổ biến: row 0=down, 1=left, 2=right, 3=up
AI_ROW_ORDER = ['d', 'l', 'r', 'u']
# build_art.py cần cột theo thứ tự:
TARGET_COL_ORDER = ['d', 'u', 'l', 'r']

def find_grid_lines(img):
    """Tìm viền đen giữa các ô (như mon_lang2). Trả về vị trí cắt thật."""
    w, h = img.size
    px = img.load()

    def is_dark_col(x):
        dark = sum(1 for y in range(0, h, 4) if px[x, y][3] > 200 and sum(px[x, y][:3]) < 100)
        return dark > h // 8

    def is_dark_row(y):
        dark = sum(1 for x in range(0, w, 4) if px[x, y][3] > 200 and sum(px[x, y][:3]) < 100)
        return dark > w // 8

    # tìm cột tối dọc
    vcols = []
    x = w // 8
    while x < w - w // 8:
        if is_dark_col(x):
            start = x
            while x < w and is_dark_col(x):
                x += 1
            vcols.append((start, x))
        x += 1

    hrows = []
    y = h // 8
    while y < h - h // 8:
        if is_dark_row(y):
            start = y
            while y < h and is_dark_row(y):
                y += 1
            hrows.append((start, y))
        y += 1

    return vcols, hrows

def extract_cells(img):
    """Trích 4×4 ô từ ảnh, xử lý cả trường hợp có/không viền."""
    w, h = img.size
    vcols, hrows = find_grid_lines(img)

    if len(vcols) == 3 and len(hrows) == 3:
        # có viền: cắt theo vị trí viền
        xs = [0] + [(a + b) // 2 for a, b in vcols] + [w]
        ys = [0] + [(a + b) // 2 for a, b in hrows] + [h]
        cells = []
        for row in range(4):
            row_cells = []
            for col in range(4):
                cell = img.crop((xs[col], ys[row], xs[col + 1], ys[row + 1]))
                # xoá pixel viền còn sót
                px = cell.load()
                for y in range(cell.height):
                    for x in range(cell.width):
                        r, g, b, a = px[x, y]
                        if a > 200 and r < 30 and g < 30 and b < 30:
                            # kiểm tra ở rìa ô thì xoá
                            if x < 3 or x >= cell.width - 3 or y < 3 or y >= cell.height - 3:
                                px[x, y] = (0, 0, 0, 0)
                row_cells.append(cell)
            cells.append(row_cells)
        return cells
    else:
        # không viền: chia đều
        cw, ch = w // 4, h // 4
        cells = []
        for row in range(4):
            row_cells = []
            for col in range(4):
                row_cells.append(img.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch)))
            cells.append(row_cells)
        return cells

def convert(name, img):
    cells = extract_cells(img)
    # cells[row][col] — row = hướng (AI order), col = bước đi

    # sắp xếp lại: target cột = hướng (d,u,l,r), hàng = bước đi (0-3)
    dir_map = {d: i for i, d in enumerate(AI_ROW_ORDER)}

    cw = img.width // 4
    ch = img.height // 4
    out = Image.new('RGBA', (img.width, img.height), (0, 0, 0, 0))

    for col_i, d in enumerate(TARGET_COL_ORDER):
        src_row = dir_map[d]
        for frame in range(4):
            cell = cells[src_row][frame]
            # resize cell to fit target slot
            cell_resized = cell.resize((cw, ch), Image.LANCZOS)
            out.paste(cell_resized, (col_i * cw, frame * ch))

    return out

count = 0
for f in sorted(os.listdir(SRC)):
    if not f.lower().endswith('.png'):
        continue
    name = f[:-4]
    print(f'  {name}...', end=' ')
    img = Image.open(os.path.join(SRC, f)).convert('RGBA')
    out = convert(name, img)
    out.save(os.path.join(DST, f))
    print(f'OK → art/actors/{f}')
    count += 1

print(f'\nXong: {count} file → art/actors/. Chạy `python3 -I tools/build_art.py` để build atlas.')
