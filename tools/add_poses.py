"""Ghép tư thế hành động Kiếm Tu (khối '# >>> tư thế Kiếm Tu' của build_atlas.py) vào atlas.png ĐANG CÓ.
python3 -I tools/add_poses.py <project_root> <thư_mục_SeparateAnim của SamuraiBlue>

Thư mục cần Attack.png, Jump.png, Item.png (Ninja Adventure, CC0). Khung đã có thì vẽ đè đúng chỗ cũ.
"""
import os, re, sys
from PIL import Image, ImageDraw

PROJ, SHEETS = sys.argv[1], sys.argv[2]
SRC = open(os.path.join(PROJ, 'tools', 'build_atlas.py'), encoding='utf-8').read()
ATLAS = os.path.join(PROJ, 'assets', 'resources', 'sprites', 'atlas.png')
DATA = os.path.join(PROJ, 'assets', 'scripts', 'data', 'AtlasData.ts')


def between(a, b):
    i = SRC.index(a)
    return SRC[i:SRC.index(b, i)]


def L(*p):  # chỉ cần tên file trong thư mục SeparateAnim
    return Image.open(os.path.join(SHEETS, p[-1])).convert('RGBA')


ts = open(DATA, encoding='utf-8').read()
frames = {m[0]: list(map(int, m[1].split(','))) for m in re.findall(r'^    (\w+): \[([\d, ]+)\],', ts, re.M)}
atlas = Image.open(ATLAS).convert('RGBA')

env = {'Image': Image, 'ImageDraw': ImageDraw, 'SPR': {}, 'L': L}
exec(between('def square(', 'def add('), env)
exec(between('def _h(c)', 'for k in range(1, len(REALM_PAL))'), env)
exec(between('# >>> tư thế Kiếm Tu', '# <<< tư thế Kiếm Tu'), env)
new = env['SPR']

W, H = atlas.size
used = Image.new('L', (W, H), 0)
ud = ImageDraw.Draw(used)
for x, y, w, h in frames.values():
    ud.rectangle([x - 1, y - 1, x + w, y + h], fill=255)
alpha = atlas.split()[3]


def free_spot(s):
    for y in range(0, H - s - 1, 2):
        for x in range(0, W - s - 1, 2):
            box = (x, y, x + s + 2, y + s + 2)
            if used.crop(box).getbbox() is None and alpha.crop(box).getbbox() is None:
                ud.rectangle([x, y, x + s + 1, y + s + 1], fill=255)
                return x + 1, y + 1
    raise SystemExit('atlas hết chỗ trống cho ô %dx%d' % (s, s))


added = []
for n, img in new.items():
    s = img.size[0]
    if n in frames:
        x, y = frames[n][:2]
    else:
        x, y = free_spot(s)
        frames[n] = [x, y, s, s]
        added.append(n)
    atlas.paste((0, 0, 0, 0), (x - 1, y - 1, x + s + 1, y + s + 1))
    atlas.alpha_composite(img.resize((s + 2, s + 2), Image.NEAREST), (x - 1, y - 1))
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
print('khung:', len(new), '| mới thêm:', len(added))
