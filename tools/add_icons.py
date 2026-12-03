"""Ghép các icon trong khối '# >>> icon bổ sung' của build_atlas.py vào atlas.png ĐANG CÓ (không cần bộ Ninja Adventure).
python3 -I tools/add_icons.py <project_root> [preview.png]

- Hàm vẽ icon (icon_bg, outline, fit, tint, mini_jian, ...) lấy nguyên từ build_atlas.py để icon giống hệt khi dựng lại đủ.
- Sprite nguồn (fx_*) cắt từ atlas hiện tại.
- Icon đã có trong atlas thì vẽ đè đúng chỗ cũ; icon mới đặt vào ô trống, rồi thêm khung vào AtlasData.ts.
"""
import os, re, sys
from PIL import Image, ImageDraw

PROJ = sys.argv[1]
SRC = open(os.path.join(PROJ, 'tools', 'build_atlas.py'), encoding='utf-8').read()
ATLAS = os.path.join(PROJ, 'assets', 'resources', 'sprites', 'atlas.png')
DATA = os.path.join(PROJ, 'assets', 'scripts', 'data', 'AtlasData.ts')


def between(a, b):
    i = SRC.index(a)
    return SRC[i:SRC.index(b, i)]


ts = open(DATA, encoding='utf-8').read()
frames = {m[0]: list(map(int, m[1].split(','))) for m in re.findall(r'^    (\w+): \[([\d, ]+)\],', ts, re.M)}
atlas = Image.open(ATLAS).convert('RGBA')
SPR = {n: atlas.crop((x, y, x + w, y + h)) for n, (x, y, w, h) in frames.items()}

env = {'Image': Image, 'ImageDraw': ImageDraw, 'SPR': SPR}
exec(between('JIAN_PAL = {', 'JIAN = ['), env)
exec(between('# ---------------- icon công pháp', "mk('phi_kiem'"), env)
exec(between('# >>> icon bổ sung', '# <<< icon bổ sung'), env)
icons = env['ICONS']

# ô đã dùng (kể cả viền đệm 1px) để tìm chỗ trống
W, H = atlas.size
used = Image.new('L', (W, H), 0)
ud = ImageDraw.Draw(used)
for x, y, w, h in frames.values():
    ud.rectangle([x - 1, y - 1, x + w, y + h], fill=255)
alpha = atlas.split()[3]


def free_spot(s):
    step = 2
    for y in range(0, H - s - 1, step):
        for x in range(0, W - s - 1, step):
            box = (x, y, x + s + 2, y + s + 2)
            if used.crop(box).getbbox() is None and alpha.crop(box).getbbox() is None:
                ud.rectangle([x, y, x + s + 1, y + s + 1], fill=255)
                return x + 1, y + 1
    raise SystemExit('atlas hết chỗ trống cho ô %dx%d' % (s, s))


added = []
for n, img in icons.items():
    s = img.size[0]
    if n in frames:
        x, y = frames[n][:2]
    else:
        x, y = free_spot(s)
        frames[n] = [x, y, s, s]
        added.append(n)
    atlas.paste((0, 0, 0, 0), (x - 1, y - 1, x + s + 1, y + s + 1))  # xoá bản cũ (khi chạy lại)
    atlas.alpha_composite(img.resize((s + 2, s + 2), Image.NEAREST), (x - 1, y - 1))  # tràn viền 1px chống lem
    atlas.paste(img, (x, y))
atlas.save(ATLAS)

if added:
    head, rest = ts.split('export const ATLAS_FRAMES', 1)
    body, tail = rest.split('\n};', 1)
    lines = [l for l in body.split('\n')[1:] if l.strip()]
    lines += ['    %s: [%s],' % (n, ', '.join(map(str, frames[n]))) for n in added]
    lines.sort(key=lambda l: l.strip().split(':')[0])
    ts = head + 'export const ATLAS_FRAMES' + body.split('\n')[0] + '\n' + '\n'.join(lines) + '\n};' + tail
    open(DATA, 'w', encoding='utf-8').write(ts)

if len(sys.argv) > 2:
    row = Image.new('RGBA', (len(icons) * 28 + 4, 32), (40, 44, 56, 255))
    for i, n in enumerate(icons):
        x, y, w, h = frames[n]
        row.alpha_composite(atlas.crop((x, y, x + w, y + h)), (4 + i * 28, 4))
    row.resize((row.width * 8, row.height * 8), Image.NEAREST).save(sys.argv[2])
print('icon:', ', '.join(icons), '| mới thêm:', ', '.join(added) or '(không)')
