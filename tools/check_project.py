#!/usr/bin/env python3
"""Kiểm tra luật project mà tsc không bắt được. Chạy qua tools/check.sh.
Thoát mã 1 nếu có LỖI.
"""
import os
import re
import sys

# Chỉ được giảm. Muốn tăng phải có lý do và sửa số ở đây trong cùng commit.
MAX_ANY = 16
MAX_LINES = 1600
# nhãn UI cỡ chữ viết tay, chưa dùng FS trong core/UI.ts. Chỉ được giảm, chữ mới dùng FS
MAX_RAW_FONT = 102

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SCRIPTS = os.path.join(ROOT, 'assets', 'scripts')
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


def ts_files():
    out = []
    for d, _, fs in os.walk(SCRIPTS):
        for f in fs:
            if f.endswith('.ts'):
                out.append(os.path.join(d, f))
    return sorted(out)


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

    # Mỗi chiêu của Yêu Vương phải có nhánh xử lý trong game/Game*.ts
    game = ''.join(read(p) for p in ts_files() if re.search(r'game[/\\\\]Game\w*\.ts$', p))
    cases = set(re.findall(r"case '([^']+)':", game))
    if boss_block:
        for sid in re.findall(r"'([^']+)'", boss_block.group(1)):
            if sid not in cases:
                err('Game*.ts: BOSS_SKILLS dùng "%s" nhưng không có case tương ứng' % sid)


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
            lits = re.findall(r"'([^'\n]*)'", line)
            if not any(VIET.search(s) for s in lits):
                continue
            where = '%s:%d' % (os.path.relpath(path, ROOT), i)
            # ngoặc có thể bị tách giữa các chuỗi ghép: ' (cấp ' + lv + ')'
            if any('(' in s or ')' in s for s in lits):
                err('%s chữ hiển thị còn ngoặc đơn' % where)
            for s in lits:
                if VIET.search(s) and (';' in s or ' — ' in s or re.search(r'\b(bạn|Hãy|AoE|build)\b', s)):
                    err('%s chữ hiển thị giọng máy, xem AGENTS.md mục UI text: %s' % (where, s[:70]))


UI_TS = os.path.join(SCRIPTS, 'core', 'UI.ts')
COLOR_NEAR = 24  # chênh tối đa mỗi kênh màu để coi là trùng một màu PAL
HEX_RE = re.compile(r"hex\('#([0-9a-fA-F]{6})'\)")
RGB_RE = re.compile(r"rgba\((\d+), ?(\d+), ?(\d+)(?:, ?(\d+))?\)")


def check_ui_colors():
    """Luật art/STYLE.md mục UI: màu UI lấy từ PAL / BTN trong core/UI.ts, không viết lại màu đã có."""
    src = read(UI_TS)
    block = src[src.index('export const PAL'):src.index('export const BTN')]
    pal = []  # (tên, (r, g, b, a))
    for name, body in re.findall(r"get (\w+)\(\) \{ return ([^;]+);", block):
        m = HEX_RE.search(body) or RGB_RE.search(body)
        if not m:
            continue
        if m.re is HEX_RE:
            h = m.group(1)
            pal.append((name, (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)))
        else:
            pal.append((name, tuple(int(x) for x in m.groups(default='255'))))
    for path in ts_files():
        rel = os.path.relpath(path, SCRIPTS).replace(os.sep, '/')
        if path == UI_TS or not re.match(r'(ui|core)/|game/Game[A-Za-z]*\.ts$', rel):
            continue
        for i, line in enumerate(read(path).split('\n'), 1):
            # '// màu riêng' cuối dòng: màu nhận diện cố ý khác PAL, vd. màu từng vùng đất, nút Google
            if line.strip().startswith('//') or 'màu riêng' in line:
                continue
            where = '%s:%d' % (rel, i)
            if 'mkButton(' in line and re.search(r"'#[0-9a-fA-F]{6}'", line):
                err('%s nút dùng mã màu tay, dùng BTN trong core/UI.ts' % where)
            cols = [(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255) for h in HEX_RE.findall(line)]
            cols += [tuple(int(x) for x in m.groups(default='255')) for m in RGB_RE.finditer(line)]
            for c in cols:
                near = [(max(abs(p[k] - c[k]) for k in range(3)), name) for name, p in pal if p[3] == c[3]]
                d, name = min(near) if near else (999, '')
                if d <= COLOR_NEAR:
                    err('%s màu gần trùng PAL.%s, dùng PAL.%s' % (where, name, name))


def check_ui_fonts():
    """Luật art/STYLE.md mục UI: cỡ chữ lấy từ FS. Chỗ cũ còn số tay được đếm, chỉ được giảm."""
    n = 0
    for path in ts_files():
        rel = os.path.relpath(path, SCRIPTS).replace(os.sep, '/')
        if path == UI_TS or not re.match(r'(ui|core)/|game/Game[A-Za-z]*\.ts$|GameRoot\.ts$', rel):
            continue
        n += sum(1 for l in read(path).split('\n') if 'mkLabel(' in l and 'FS.' not in l)
    if n > MAX_RAW_FONT:
        err('%d nhãn UI dùng cỡ chữ tay, tối đa %d. Chữ mới dùng FS trong core/UI.ts' % (n, MAX_RAW_FONT))
    elif n < MAX_RAW_FONT:
        warn('nhãn cỡ chữ tay còn %d, hạ MAX_RAW_FONT trong tools/check_project.py xuống %d' % (n, n))


ANY_RE = re.compile(r':\s*any\b|\bas any\b|<any>|any\[\]')


def check_code_rules():
    n = 0
    for path in ts_files():
        if path == ATLAS_DATA:
            continue
        lines = read(path).split('\n')
        n += sum(1 for l in lines if ANY_RE.search(l))
        if len(lines) > MAX_LINES:
            err('%s: %d dòng, quá %d, tách theo nhóm tính năng' % (os.path.relpath(path, ROOT), len(lines), MAX_LINES))
    if n > MAX_ANY:
        err('dùng `any` %d chỗ, tối đa %d. Dùng kiểu cụ thể' % (n, MAX_ANY))
    pkg = read(os.path.join(ROOT, 'package.json'))
    if re.search(r'"(dev)?[dD]ependencies"', pkg):
        err('package.json có dependencies. Game chỉ dùng built-in của Cocos')


def main():
    check_code_rules()
    check_skills()
    check_enemies()
    check_atlas()
    check_ui_copy()
    check_ui_colors()
    check_ui_fonts()

    for w in warns:
        print('CẢNH BÁO  ' + w)
    for e in errors:
        print('LỖI      ' + e)
    print()
    print('%d lỗi, %d cảnh báo' % (len(errors), len(warns)))
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main())
