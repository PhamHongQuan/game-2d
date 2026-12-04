"""Cắt art/aura.png (10 hình aura gộp một ảnh, nền trắng, có chữ chú thích) thành từng file cho build_art.py.

    python3 -I tools/cut_aura.py && python3 -I tools/build_art.py

Toạ độ đo trên ảnh 2048x2048. Nền trắng và quầng sáng mờ được tô loang thành trong suốt từ các góc
(và từ tâm với hình vòng có lỗ giữa), nên phần trắng nằm trong hình (lõi sen, lõi kim đan) vẫn giữ.
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = 2048 / 1400  # toạ độ dưới đây đo trên bản thu nhỏ rộng 1400
# tên: (hộp x0, y0, x1, y1, ngưỡng loang, loang thêm từ tâm)
BOXES = {
    'aura_0': (30, 30, 350, 345, 70, True),
    'aura_1': (400, 20, 740, 360, 70, True),
    'aura_2': (885, 115, 955, 185, 50, False),   # 1 trong 3 viên kim đan
    'aura_3': (1190, 130, 1285, 265, 50, False),
    'aura_5': (545, 480, 880, 815, 70, False),
    'aura_6': (1020, 480, 1310, 835, 50, False),
    'aura_7_sen': (80, 985, 385, 1265, 50, False),
    'aura_7_halo': (550, 975, 850, 1270, 50, False),
    'aura_8': (975, 1015, 1360, 1225, 50, False),
}
FLAME_BOXES = [(8, 115), (120, 230), (235, 345), (350, 460)]  # 4 ô lửa trong khung viền đen, y 613..708
FLAME_Y = (613, 708)

src = Image.open(os.path.join(ROOT, 'art', 'aura.png')).convert('RGBA')


def crop(x0, y0, x1, y1):
    return src.crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))


def clear_bg(img, thresh, center):
    img = img.copy()
    w, h = img.size
    seeds = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)] + ([(w // 2, h // 2)] if center else [])
    for xy in seeds:
        if img.getpixel(xy)[3]:
            ImageDraw.floodfill(img, xy, (0, 0, 0, 0), thresh=thresh)
    bb = img.getbbox()
    return img.crop(bb) if bb else img


out = os.path.join(ROOT, 'art', 'single')
for name, (x0, y0, x1, y1, th, center) in BOXES.items():
    clear_bg(crop(x0, y0, x1, y1), th, center).save(os.path.join(out, name + '.png'))
    print('-> art/single/%s.png' % name)

# dải lửa: cắt bên trong viền đen từng ô, ghép lại thành dải 4 ô vuông bằng nhau
cells = [clear_bg(crop(a + 6, FLAME_Y[0] + 6, b - 6, FLAME_Y[1] - 6), 50, False) for a, b in FLAME_BOXES]
S = max(max(c.size) for c in cells)
strip = Image.new('RGBA', (S * 4, S), (0, 0, 0, 0))
for i, c in enumerate(cells):
    strip.alpha_composite(c, (i * S + (S - c.width) // 2, S - c.height))  # đáy ngọn lửa chạm đáy ô
strip.save(os.path.join(ROOT, 'art', 'strips', 'aura_4.png'))
print('-> art/strips/aura_4.png')
