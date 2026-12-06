#!/usr/bin/env python3
"""Kiểm tra tĩnh cho project Tu Tiên: Vạn Yêu Sinh Tồn.

Project không có `tsc`/test nên đây là lưới an toàn duy nhất sau mỗi lần sửa code.
Chạy:  python3 .claude/skills/tu-tien-dev/scripts/check_project.py
Thoát mã 1 nếu có LỖI; cảnh báo không làm fail.
"""
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SCRIPTS = os.path.join(ROOT, 'assets', 'scripts')
GAME = os.path.join(SCRIPTS, 'game', 'Game.ts')
SKILLS = os.path.join(SCRIPTS, 'game', 'Skills.ts')
ENEMIES = os.path.join(SCRIPTS, 'data', 'Enemies.ts')
CHAR_DIR = os.path.join(SCRIPTS, 'game', 'characters')  # mỗi nhân vật một lớp con của Character
ATLAS_DATA = os.path.join(SCRIPTS, 'data', 'AtlasData.ts')
ATLAS_PNG = os.path.join(ROOT, 'assets', 'resources', 'sprites', 'atlas.png')
SPRITES = os.path.join(SCRIPTS, 'game', 'Sprites.ts')

errors = []
warns = []


def err(msg):
    errors.append(msg)


def warn(msg):
    warns.append(msg)


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def strip_code(src):
    """Bỏ comment và nội dung chuỗi để đếm ngoặc cho chính xác."""
    src = re.sub(r'/\*.*?\*/', '', src, flags=re.S)
    src = re.sub(r'//[^\n]*', '', src)
    src = re.sub(r"'(?:[^'\\]|\\.)*'", '""', src)
    src = re.sub(r'"(?:[^"\\]|\\.)*"', '""', src)
    src = re.sub(r'`(?:[^`\\]|\\.)*`', '""', src, flags=re.S)
    return src


def ts_files():
    out = []
    for d, _, fs in os.walk(SCRIPTS):
        for f in fs:
            if f.endswith('.ts'):
                out.append(os.path.join(d, f))
    return sorted(out)


def check_syntax_balance():
    """Sửa file lớn bằng tay rất dễ lệch ngoặc — bắt trước khi mở editor."""
    for path in ts_files():
        body = strip_code(read(path))
        for open_c, close_c, label in (('{', '}', 'ngoặc nhọn'), ('(', ')', 'ngoặc tròn'), ('[', ']', 'ngoặc vuông')):
            a, b = body.count(open_c), body.count(close_c)
            if a != b:
                err('%s: lệch %s (%d mở / %d đóng)' % (os.path.relpath(path, ROOT), label, a, b))


def skill_defs():
    src = read(SKILLS)
    ids = re.findall(r"^\s*id: '([^']+)',[^\n]*kind: '(active|passive)'", src, re.M)
    return ids  # [(id, kind)]


def check_skills():
    ids = skill_defs()
    seen = {}
    for sid, kind in ids:
        seen[sid] = seen.get(sid, 0) + 1
    for sid, n in seen.items():
        if n > 1:
            err('Skills.ts: id "%s" bị khai báo %d lần' % (sid, n))

    known = set(seen)
    chars = ''.join(read(os.path.join(CHAR_DIR, f)) for f in sorted(os.listdir(CHAR_DIR)) if f.endswith('.ts'))
    char_ids = set(re.findall(r"readonly id = '([^']+)'", chars))

    for block in re.findall(r'readonly startSkills(?:: string\[\])? = \[(.*?)\]', chars):
        for ref in re.findall(r"'([^']+)'", block):
            if ref not in known:
                err('characters/: startSkills trỏ tới chiêu không có trong Skills.ts: "%s"' % ref)

    # chars: KT — alias trong Skills.ts phải trỏ tới nhân vật có thật
    skills_src = read(SKILLS)
    used_alias = set(re.findall(r'chars:\s*([A-Z][A-Z_0-9]*)', skills_src))
    for name in used_alias:
        m = re.search(r"const %s = \[([^\]]*)\]" % name, skills_src)
        if not m:
            err('Skills.ts: chars dùng alias %s nhưng chưa khai báo' % name)
            continue
        for ref in re.findall(r"'([^']+)'", m.group(1)):
            if ref not in char_ids:
                err('Skills.ts: alias %s trỏ tới nhân vật không tồn tại: "%s"' % (name, ref))
    for ref in re.findall(r'chars:\s*\[([^\]]*)\]', skills_src):
        for cid in re.findall(r"'([^']+)'", ref):
            if cid not in char_ids:
                err('Skills.ts: chars trỏ tới nhân vật không tồn tại: "%s"' % cid)


def check_enemies():
    src = read(ENEMIES)
    counts = {}
    for line in src.split('\n'):
        m = re.search(r"\bid: '([^']+)'", line)
        if m and 'shape:' in line:
            counts[m.group(1)] = counts.get(m.group(1), 0) + 1
    for k, v in counts.items():
        if v > 1:
            err('Enemies.ts: id "%s" bị khai báo %d lần' % (k, v))

    # sprite phải có trong atlas, hoặc nằm trong danh sách sheet Yêu Vương (resources/sprites/monsters)
    frames = set(re.findall(r"^\s{4}([A-Za-z0-9_]+):\s*\[", read(ATLAS_DATA), re.M))
    sheets = set(re.findall(r"'([a-z_0-9]+)'", re.search(r'BOSS_SHEETS\s*=\s*\[(.*?)\]', read(SPRITES), re.S).group(1)))
    for spr in sorted(set(re.findall(r"sprite: '([^']+)'", src))):
        if spr not in frames and spr not in sheets:
            err('Enemies.ts: sprite "%s" không có trong atlas và cũng không có sheet Yêu Vương' % spr)

    # Yêu Vương theo cảnh giới phải có bộ chiêu riêng
    boss_block = re.search(r'BOSS_SKILLS[^{]*\{(.*?)\n\};', src, re.S)
    boss_skill_ids = set(re.findall(r"^\s{4}([a-z_0-9]+):\s*\[", boss_block.group(1), re.M)) if boss_block else set()
    realm_block = re.search(r'REALM_BOSSES[^=]*=\s*\[(.*?)\n\];', src, re.S)
    realm_ids = re.findall(r"id: '([^']+)'", realm_block.group(1)) if realm_block else []
    for bid in realm_ids:
        if bid not in boss_skill_ids:
            err('Enemies.ts: Yêu Vương "%s" chưa có mục trong BOSS_SKILLS' % bid)

    # Mỗi chiêu của Yêu Vương phải có nhánh xử lý trong Game.ts
    game = read(GAME)
    cases = set(re.findall(r"case '([^']+)':", game))
    if boss_block:
        for sid in re.findall(r"'([^']+)'", boss_block.group(1)):
            if sid not in cases:
                err('Game.ts: BOSS_SKILLS dùng "%s" nhưng không có case tương ứng' % sid)


def check_atlas():
    m = re.search(r'ATLAS_SIZE\s*=\s*\[(\d+),\s*(\d+)\]', read(ATLAS_DATA))
    if not m:
        err('AtlasData.ts: không đọc được ATLAS_SIZE')
        return
    w, h = int(m.group(1)), int(m.group(2))
    if not os.path.exists(ATLAS_PNG):
        return
    try:
        from PIL import Image
    except ImportError:
        dims = None
        with open(ATLAS_PNG, 'rb') as f:
            data = f.read(33)
        if data[:8] == b'\x89PNG\r\n\x1a\n':
            import struct
            dims = struct.unpack('>II', data[16:24])
        if dims and dims != (w, h):
            err('AtlasData.ts ghi %dx%d nhưng atlas.png là %dx%d — chạy lại tools/build_art.py'
                % (w, h, dims[0], dims[1]))
        return
    with Image.open(ATLAS_PNG) as im:
        if im.size != (w, h):
            err('AtlasData.ts ghi %dx%d nhưng atlas.png là %dx%d — chạy lại tools/build_art.py'
                % (w, h, im.size[0], im.size[1]))


VIET = re.compile(r'[àáảãạăâđêôơưÀÁẢÃẠĂÂĐÊÔƠƯ]')


def check_ui_copy():
    """Luật của project: chữ hiển thị không dùng ngoặc đơn để chú thích."""
    for path in ts_files():
        for i, line in enumerate(read(path).split('\n'), 1):
            if line.strip().startswith('//'):
                continue
            for s in re.findall(r"'([^'\n]{4,})'", line):
                if '(' in s and ')' in s and VIET.search(s):
                    warn('%s:%d chữ hiển thị còn ngoặc đơn: %s'
                         % (os.path.relpath(path, ROOT), i, s[:70]))


def main():
    check_syntax_balance()
    check_skills()
    check_enemies()
    check_atlas()
    check_ui_copy()

    for w in warns:
        print('CẢNH BÁO  ' + w)
    for e in errors:
        print('LỖI      ' + e)
    print()
    print('%d lỗi, %d cảnh báo' % (len(errors), len(warns)))
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main())
