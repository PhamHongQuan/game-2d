"""Chuyển sheet lưới (vd. xuất từ pixelartvfx.com) thành dải ngang 1 hàng, khung vuông, cho build_art.py.

  python3 tools/grid_to_strip.py <ảnh lưới> <tên> <cột> <hàng> [--first N] [--keep K]

  --skip N   bỏ N khung có hình đầu tiên, tính trước --first
  --first N  chỉ lấy N khung đầu (bỏ đoạn mờ dần quá dài)
  --keep K   lấy cách đều K khung trong số đó
Ô trống bị bỏ. Ô chữ nhật được đệm trong suốt thành vuông, hình nằm giữa.
Ghi art/strips/<tên>.png; ảnh gốc nên cất ở art/src/ để không lọt vào build.
"""
import sys, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(a):
    flags = {}
    while len(a) >= 2 and a[-2].startswith('--'):
        flags[a[-2]] = int(a[-1]); a = a[:-2]
    src, name, cols, rows = a[0], a[1], int(a[2]), int(a[3])
    im = Image.open(src).convert('RGBA')
    cw, ch = im.width // cols, im.height // rows
    cells = []
    for r in range(rows):
        for c in range(cols):
            cell = im.crop((c * cw, r * ch, c * cw + cw, r * ch + ch))
            if cell.getchannel('A').getbbox(): cells.append(cell)
    cells = cells[flags.get('--skip', 0):]
    cells = cells[:flags.get('--first', len(cells))]
    k = flags.get('--keep', len(cells))
    if k < len(cells): cells = [cells[round(i * (len(cells) - 1) / (k - 1))] for i in range(k)]
    s = max(cw, ch)
    out = Image.new('RGBA', (s * len(cells), s), (0, 0, 0, 0))
    for i, cell in enumerate(cells): out.paste(cell, (i * s + (s - cw) // 2, (s - ch) // 2))
    dst = os.path.join(ROOT, 'art', 'strips', name + '.png')
    out.save(dst)
    print('%s: %d khung %dx%d -> %s' % (name, len(cells), s, s, os.path.relpath(dst, ROOT)))


if __name__ == '__main__':
    if len(sys.argv) < 5: sys.exit(__doc__)
    main(sys.argv[1:])
