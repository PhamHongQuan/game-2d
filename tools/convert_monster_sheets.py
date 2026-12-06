"""Chuyển sheet quái AI trong art/monter/ sang art/actors/ cho build_art.py.

Sheet AI hay vẽ lẫn hướng trong cùng một hàng, có con không có khung quay trái.
Vì vậy mỗi hướng của mỗi con được chỉ định đúng từng ô nguồn:

    'd'/'u'/'l'/'r': [(hàng, cột, lật_ngang), ...] đúng 4 khung

Ô nguồn lấy theo lưới 4x4 của ảnh gốc, khung thứ 0..3 theo thứ tự xuất ra.
Có thể lặp ô và lật ngang để bỏ khung xoay sai hướng hoặc tạo hướng còn thiếu.

Đầu ra luôn theo chuẩn build_art.py: 4 cột hướng d, u, l, r; 4 hàng bước đi.
Cũng xử lý viền đen giữa ô, như mon_lang2.

    python3 -I tools/convert_monster_sheets.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'monter')
DST = os.path.join(ROOT, 'art', 'actors')
os.makedirs(DST, exist_ok=True)

# (hàng, cột, lật ngang) — lấy khung từ lưới 4x4 của ảnh gốc
MONSTERS = {
    # sói: cột 0/1 là mặt trước/sau; cả cột 2 và 3 đều vẽ quay phải,
    # nên lấy cột 2 làm phải rồi lật ngang để có trái.
    'mon_lang': {
        'd': [(0, 0, 0), (1, 0, 0), (2, 0, 0), (3, 0, 0)],
        'u': [(0, 1, 0), (1, 1, 0), (2, 1, 0), (3, 1, 0)],
        'l': [(0, 2, 1), (1, 2, 1), (2, 2, 1), (3, 2, 1)],
        'r': [(0, 2, 0), (1, 2, 0), (2, 2, 0), (3, 2, 0)],
    },
    # rắn: hàng 0/3 là trước/sau; hàng 1/2 là trái/phải, khung 4 bị vẽ ngược hướng
    'mon_lang2': {
        'd': [(0, 0, 0), (0, 1, 0), (0, 2, 0), (0, 3, 0)],
        'u': [(3, 0, 0), (3, 1, 0), (3, 2, 0), (3, 3, 0)],
        'l': [(1, 0, 0), (1, 1, 0), (1, 2, 0), (1, 1, 0)],
        'r': [(2, 0, 0), (2, 1, 0), (2, 2, 0), (2, 1, 0)],
    },
    # cương thi: hàng 1/2 trộn trái-phải; lọc các khung đúng hướng
    'mon_thi': {
        'd': [(0, 0, 0), (0, 1, 0), (0, 2, 0), (0, 3, 0)],
        'u': [(3, 0, 0), (3, 1, 0), (3, 2, 0), (3, 3, 0)],
        'l': [(1, 0, 0), (1, 1, 0), (2, 0, 0), (1, 1, 0)],
        'r': [(1, 2, 0), (2, 1, 0), (2, 2, 0), (2, 1, 0)],
    },
    # dơi: hàng 0 là mặt sau, hàng 3 là mặt trước; khung quay trái nằm rải ở hàng 1/2,
    # lấy bộ trái rồi lật ngang cho phải để không còn khung quay ngược.
    'mon_doi': {
        'd': [(3, 0, 0), (3, 1, 0), (3, 2, 0), (3, 3, 0)],
        'u': [(0, 1, 0), (0, 2, 0), (0, 3, 0), (0, 2, 0)],
        'l': [(1, 0, 0), (1, 1, 0), (1, 2, 0), (2, 0, 0)],
        'r': [(1, 0, 1), (1, 1, 1), (1, 2, 1), (2, 0, 1)],
    },
    # âm hồn: chỉ khung 2/3 của hàng 1 là nghiêng hẳn sang phải;
    # lấy bộ đó làm phải rồi lật ngang cho trái. Lên chỉ có khung 3.
    'mon_hon': {
        'd': [(0, 0, 0), (0, 1, 0), (0, 2, 0), (0, 3, 0)],
        'u': [(3, 3, 0), (3, 3, 0), (3, 3, 0), (3, 3, 0)],
        'l': [(1, 2, 1), (1, 3, 1), (1, 2, 1), (1, 3, 1)],
        'r': [(1, 2, 0), (1, 3, 0), (1, 2, 0), (1, 3, 0)],
    },
    # thạch yêu: hàng 1/2 trộn trái-phải; lấy bộ quay phải rồi lật ngang cho trái
    'mon_thach': {
        'd': [(0, 0, 0), (0, 1, 0), (0, 2, 0), (0, 3, 0)],
        'u': [(3, 0, 0), (3, 1, 0), (3, 2, 0), (3, 3, 0)],
        'l': [(1, 1, 1), (2, 1, 1), (1, 2, 1), (2, 2, 1)],
        'r': [(1, 1, 0), (2, 1, 0), (1, 2, 0), (2, 2, 0)],
    },
}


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
    """Trích 4x4 ô từ ảnh, xử lý cả trường hợp có/không viền."""
    w, h = img.size
    vcols, hrows = find_grid_lines(img)

    if len(vcols) == 3 and len(hrows) == 3:
        xs = [0] + [(a + b) // 2 for a, b in vcols] + [w]
        ys = [0] + [(a + b) // 2 for a, b in hrows] + [h]
        cells = []
        for row in range(4):
            row_cells = []
            for col in range(4):
                cell = img.crop((xs[col], ys[row], xs[col + 1], ys[row + 1]))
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

    cw, ch = w // 4, h // 4
    return [[img.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch))
             for col in range(4)] for row in range(4)]


def convert(name, img):
    cfg = MONSTERS[name]
    cells = extract_cells(img)
    cw, ch = img.width // 4, img.height // 4
    out = Image.new('RGBA', (img.width, img.height), (0, 0, 0, 0))

    # cột đầu ra = hướng d, u, l, r; hàng = bước đi 0..3
    for col_i, d in enumerate('dulr'):
        for frame, (row, col, flip) in enumerate(cfg[d]):
            cell = cells[row][col]
            if flip:
                cell = cell.transpose(Image.FLIP_LEFT_RIGHT)
            out.paste(cell.resize((cw, ch), Image.LANCZOS), (col_i * cw, frame * ch))

    return out


count = 0
for f in sorted(os.listdir(SRC)):
    if not f.lower().endswith('.png'):
        continue
    name = f[:-4]
    if name not in MONSTERS:
        print(f'  bỏ qua {name}: chưa có bảng hướng')
        continue
    print(f'  {name}...', end=' ')
    img = Image.open(os.path.join(SRC, f)).convert('RGBA')
    convert(name, img).save(os.path.join(DST, f))
    print(f'OK → art/actors/{f}')
    count += 1

print(f'\nXong: {count} file → art/actors/. Chạy `python3 -I tools/build_art.py` để build atlas.')
