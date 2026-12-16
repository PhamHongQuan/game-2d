"""Đóng gói hình riêng của dự án (thư mục art/) thành atlas cho Cocos.

    python3 -I tools/build_art.py          # build: ghi atlas.png + AtlasData.ts
    python3 -I tools/build_art.py --check  # chỉ báo còn bao nhiêu khung dùng hình cũ
    python3 -I tools/build_art.py --no-cache  # xử lý lại mọi ảnh, bỏ qua bộ nhớ đệm

Bộ nhớ đệm tools/.art_cache/: ảnh nguồn đã xử lý thì lưu kết quả, lần sau file không đổi thì lấy lại luôn.
Sửa code trong file này hoặc palette.hex thì cả bộ đệm tự bỏ, trừ các bảng theo tên ảnh NEW_SIDE / SIDE_FORCE / WHITE_HOLES / RING_HOLE.

Chồng lớp: khung có hình trong art/ thì dùng hình mới, còn lại lấy từ atlas cũ (tools/legacy/).
Nhờ vậy mỗi đợt hình mới vào game ngay, không cần chờ đủ bộ. Xong khi --check báo 0 khung cũ.

Nguồn trong art/ (ảnh AI cỡ nào cũng được, script tự thu về pixel và ép bảng màu art/palette.hex):
  art/actors/<tên>.png   sheet 4 cột hướng (d, u, l, r) x 4 hàng bước  -> <tên>_<d|u|l|r><0..3>, <tên>
  art/strips/<tên>.png   dải hoạt ảnh ngang, số khung bằng atlas cũ     -> <tên>_<i>, <tên>
  art/strips/<tên>@<k>.png dải chỉ gồm khung k trở đi                   -> <tên>_<k>, <tên>_<k+1>...
  art/single/<khung>.png hình đơn, tên file = tên khung
  art/aura/<tên>.png     aura + đột phá cảnh giới, fit vào ô            -> <tên>
  art/boss/<tên>.png     Yêu Vương sheet (nạp runtime, không vào atlas)
  art/src/               ảnh gốc / reference, không dùng trong build
  art/realm.json         {"src": [6 màu gốc của Kiếm Tu], "pal": [[6 màu] x 8 cảnh giới]}
Cỡ khung mới = gấp đôi khung cũ (16 -> 32), tối đa 128.
"""
import sys, os, re, json, hashlib, pickle
from collections import deque
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageSequence

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'art')
LEGACY = os.path.join(ROOT, 'tools', 'legacy')
OUT_PNG = os.path.join(ROOT, 'assets', 'resources', 'sprites', 'atlas.png')
OUT_TS = os.path.join(ROOT, 'assets', 'scripts', 'data', 'AtlasData.ts')
CHECK = '--check' in sys.argv
NO_CACHE = '--no-cache' in sys.argv
CACHE = os.path.join(ROOT, 'tools', '.art_cache')

# cây đo gốc thân, đá đo phần chân (giống build_atlas.py)
AUTO_SOLID = {'decor_palm': 'tree', 'decor_pines': 'tree', 'decor_pine': 'tree', 'decor_dead': 'tree',
              'decor_snowpine': 'tree', 'decor_snowpine2': 'tree', 'decor_snowtree': 'tree', 'decor_autumn': 'tree',
              'decor_brock': 'rock', 'decor_brock_s': 'rock', 'decor_grock': 'rock', 'decor_grock_m': 'rock',
              'decor_grock_s': 'rock', 'decor_snowrock': 'rock'}


# ---------------- atlas cũ ----------------
def parse_ts(path):
    src = open(path, encoding='utf-8').read()
    frames, solid = {}, {}
    part = src.split('ATLAS_SOLID')
    for n, nums in re.findall(r'^\s+(\w+): \[([\d., ]+)\],', part[0], re.M):
        frames[n] = [int(float(v)) for v in nums.split(',')]
    if len(part) > 1:
        for n, arr in re.findall(r'^\s+(\w+): (\[\[.*\]\]),', part[1], re.M):
            solid[n] = json.loads(arr)
    return frames, solid


LEG_FR, LEG_SOLID = parse_ts(os.path.join(LEGACY, 'AtlasData.ts'))
leg_img = Image.open(os.path.join(LEGACY, 'atlas.png')).convert('RGBA')
SPR = {n: leg_img.crop((r[0], r[1], r[0] + r[2], r[1] + r[3])) for n, r in LEG_FR.items()}
NEW = set()  # khung đã có hình mới


# cỡ khung cho hình mới không có trong atlas cũ: bằng nửa cỡ hiển thị trong code (cùng mật độ pixel với nhân vật 32px hiện 64px)
NEW_SIDE = {'aura_0': 64, 'aura_1': 64, 'aura_2': 16, 'aura_3': 24, 'aura_4': 16, 'aura_5': 64,
            'aura_6': 64, 'aura_7_sen': 64, 'aura_7_halo': 48, 'aura_8_tran': 128,
            # hình riêng công pháp (art/CONG_PHAP.md)
            'fx_kiem_avatar': 128, 'fx_ma_avatar': 128, 'skill_doan_hon_an': 64, 'skill_doan_hon': 96, 'skill_thoi_khong_bang': 48,
            'skill_kiem_vuc': 128, 'skill_loi_tia': 48, 'skill_loi_kiem': 96, 'skill_kiem_ha': 40, 'skill_huyet_an': 48, 'skill_huyet_giot': 12,
            # hình chiêu Phù Tu: không khai báo thì rơi về 32px, phóng to lên 200px+ sẽ vỡ hạt
            'skill_hoa_phu': 64, 'skill_bang_phu': 128, 'skill_tho_phu': 96, 'skill_doc_phu': 48,
            'skill_thai_hu': 128, 'skill_bao_phu': 96, 'fx_phu_avatar': 128,
            # icon công pháp Phù Tu (art/single/icon_*.png)
            'icon_hoa_phu': 48, 'icon_bang_phong_phu': 48, 'icon_loi_phu_dan': 48,
            'icon_tho_phu_tran': 48, 'icon_moc_phu_hoi_xuan': 48, 'icon_ngu_hanh_tuong_sinh': 48,
            'icon_kim_quang_phu': 48, 'icon_van_phu_te_phat': 48, 'icon_thai_hu_phu': 48,
            'icon_bao_phu': 48, 'icon_ho_menh_phu': 48, 'icon_phu_y': 48, 'icon_diet_vuong_phu': 48,
            # hình chiêu Ma Tu (art/MA_TU_SKILLS.md)
            'skill_huyet_trao': 48, 'skill_ma_viem': 56, 'skill_huyet_bao': 64,
            'skill_oan_hon': 32, 'skill_huyet_no_an': 40, 'skill_huyet_tran': 96,
            'skill_ta_anh': 40, 'skill_ma_huyet_phun': 64, 'skill_ma_hoa': 56,
            'skill_hon_doat': 56, 'skill_ma_ult': 96,
            # hiệu ứng CC0 tải về (art/src/cc0_fx/SOURCES.txt): giữ đúng cỡ gốc để không vỡ hạt
            'fx_no_lua': 48, 'fx_no_lua_lon': 64, 'fx_no_bang': 48, 'fx_no_doc': 48, 'fx_no_vang': 48,
            'fx_phep_doc': 48, 'fx_phep_bang': 48, 'fx_phep_thanh': 48, 'fx_phep_tim': 48, 'fx_gai_da': 64, 'fx_kim_quang': 128, 'fx_no_sao': 64, 'proj_phu_la': 48,
            # đòn đánh thường linh thú (pixelartvfx, tools/grid_to_strip.py)
            'fx_long_loi': 96, 'fx_ho_trao': 64, 'fx_tuoc_hoa': 64, 'fx_tuoc_no': 96, 'fx_lan_no': 64, 'fx_lan_quang': 64, 'fx_huyen_vu': 96,
            'proj_ma_viem': 32, 'proj_ma_shadow': 32, 'proj_ma_blade': 48, 'proj_ma_blade_fan': 128,
            'icon_huyet_trao': 48, 'icon_ma_viem': 48, 'icon_huyet_bao': 48,
            'icon_oan_hon': 48, 'icon_huyet_no_an': 48, 'icon_huyet_tran': 48,
            'icon_ta_anh': 48, 'icon_ma_huyet_phun': 48, 'icon_ma_hoa': 48,
            'icon_hon_doat': 48, 'icon_ma_y': 48, 'icon_no_ma': 48,
            # icon menu chính (art/UI_ICONS.md): nền trắng sạch, không có khung tối nên không chạy strip_icon_frame
            'icon_board': 48, 'icon_tong_mon': 48, 'icon_book': 48, 'icon_quest': 48,
            'icon_medal': 48, 'icon_week': 48, 'icon_friends': 48,
            # hình đột phá cảnh giới (hiển thị ~240px lúc lên cảnh giới, game/Breakthrough.ts) — to nhất trong atlas
            'breakthrough': 128,
            # aura riêng theo hệ: Phù Tu / Ma Tu không dùng chung hình Kiếm Tu
            'aura_phu_0': 64, 'aura_phu_1': 64, 'aura_phu_2': 24, 'aura_phu_3': 24,
            'aura_phu_4': 32, 'aura_phu_5': 64, 'aura_phu_6': 64,
            'aura_phu_7_sen': 64, 'aura_phu_7_halo': 48,
            'aura_ma_0': 64, 'aura_ma_1': 64, 'aura_ma_2': 24, 'aura_ma_3': 24,
            'aura_ma_4': 32, 'aura_ma_5': 64, 'aura_ma_6': 64,
            'aura_ma_7_sen': 64, 'aura_ma_7_halo': 48,
            'breakthrough_phu': 128, 'breakthrough_ma': 128,
            # Phật Tu (art/PHAT_TU.md)
            'skill_chuong': 64, 'skill_dai_chuong': 128, 'proj_kim_cang_xu': 48, 'proj_trang_hat': 16,
            'skill_mo': 32, 'skill_phat_thu': 96, 'skill_lien_hoa': 64, 'skill_dai_bi': 96,
            'skill_dinh': 24, 'skill_la_han': 48, 'skill_su_tu_hong': 64, 'fx_thien_truong': 64,
            'icon_thien_truong': 48, 'icon_su_tu_hong': 48, 'icon_trang_hat': 48, 'icon_mo_tung': 48,
            'icon_phat_thu_an': 48, 'icon_kim_cang_xu': 48, 'icon_lien_hoa_toa': 48, 'icon_du_am': 48,
            'icon_cong_minh_chung': 48, 'icon_dai_bi_chu': 48, 'icon_phat_y': 48, 'icon_hong_chung_quyet': 48,
            'aura_phat_0': 64, 'aura_phat_1': 64, 'aura_phat_2': 16, 'aura_phat_3': 24,
            'aura_phat_4': 32, 'aura_phat_5': 64, 'aura_phat_6': 64,
            'aura_phat_7_sen': 64, 'aura_phat_7_halo': 48, 'breakthrough_phat': 128,
            # Thi Tu (art/THI_TU.md)
            'skill_quan_tai': 48, 'skill_thi_chuong': 32, 'skill_thi_tran': 128, 'cutin_thi_tu': 128, 'cutin_kiem_tu': 128, 'cutin_phu_tu': 128, 'cutin_ma_tu': 128, 'cutin_phat_tu': 128, 
            # tư thế cắt bằng slice_sheet.py wide=2: ô gấp 2 ô đi bộ nên khung gấp 2
            'char_kiem_tu_atk_l': 64, 'char_kiem_tu_atk_r': 64, 'char_kiem_tu_raise': 64,
            'char_phat_tu_atk_d': 64, 'char_phat_tu_atk_u': 64, 'char_phat_tu_atk_l': 64, 'char_phat_tu_atk_r': 64,
            'char_phu_tu_atk_l': 64, 'char_phu_tu_atk_r': 64, 'cutin_brush': 128, 'skill_lan_hoa': 32, 'aura_thi_0': 64, 'aura_thi_1': 64, 'aura_thi_5': 64, 'aura_thi_6': 64,
            'icon_cau_thi_tuyen': 48, 'icon_khoi_thi': 48, 'icon_thi_bao': 48, 'icon_dan_thi_linh': 48,
            'icon_hoan_thi': 48, 'icon_muc_tuyen': 48, 'icon_thi_doc_vu': 48, 'icon_duong_thi_quan': 48,
            'icon_dong_giap': 48, 'icon_am_khi': 48, 'icon_thi_trieu': 48, 'icon_thi_y': 48,
            'icon_thi_khi': 48, 'icon_ult_bach_quan': 48}

# AI tô trắng các khoang kín: vòng chú, bánh xe, quai chuông, càng chày. Xoá nền từ góc không lọt vào được
WHITE_HOLES = {'skill_dai_bi', 'skill_dinh', 'proj_kim_cang_xu', 'skill_chuong', 'skill_mo',
               'aura_phat_0', 'aura_phat_1', 'aura_phat_5', 'aura_thi_0', 'aura_thi_5', 'skill_thi_tran'}

# Nền đất và nước: ảnh phủ kín khung, KHÔNG cắt sát, KHÔNG xoá nền — phải giữ đúng mép để ghép liền mạch
TILE_FULL = ('ground_', 'sand_', 'earth_', 'snow_', 'water_')
# Chi tiết rắc lên nền: xoá nền nhưng cũng không cắt sát, để hình nhỏ nằm đúng chỗ trong ô
TILE_ALPHA = ('detail_',)


# khung cũ có hình mới chi tiết hơn: ép cỡ, bỏ qua quy tắc gấp đôi khung cũ
SIDE_FORCE = {'proj_sword': 96}


def side_of(name):
    if name in SIDE_FORCE:
        return SIDE_FORCE[name]
    if name in NEW_SIDE:  # khai báo đích danh thắng cỡ của atlas cũ, vd. tư thế cắt lại rộng gấp 2
        return NEW_SIDE[name]
    r = LEG_FR.get(name)
    if r:
        return min(128, r[2] * 2)
    return NEW_SIDE.get(name) or NEW_SIDE.get(re.sub(r'_\d+$', '', name)) or 32


# ---------------- chuẩn hoá ảnh AI về pixel art ----------------
PAL = []
_pal_path = os.path.join(ART, 'palette.hex')
if os.path.exists(_pal_path):
    for ln in open(_pal_path):
        ln = ln.strip()
        if ln and not ln.startswith('#'):
            PAL.append(tuple(int(ln[i:i + 2], 16) for i in (0, 2, 4)))


def _neutral(col, tol=14):
    return max(col[:3]) - min(col[:3]) <= tol


def _far(a, b):
    return max(abs(a[i] - b[i]) for i in range(3))


def checker_colors(img):
    """Nền bàn cờ do AI vẽ thay cho trong suốt: hai màu xám xen kẽ, cách nhau > 24.
    Trả về [màu 1, màu 2], hoặc None nếu không phải bàn cờ."""
    w, h = img.size
    px = img.load()
    step = max(1, min(w, h) // 300)
    cnt = {}
    sides = [set(), set(), set(), set()]  # màu trên từng mép: trên, dưới, trái, phải
    for x in range(0, w, step):
        for si, y in ((0, 0), (1, h - 1)):
            c = px[x, y][:3]
            cnt[c] = cnt.get(c, 0) + 1
            sides[si].add(c)
    for y in range(0, h, step):
        for si, x in ((2, 0), (3, w - 1)):
            c = px[x, y][:3]
            cnt[c] = cnt.get(c, 0) + 1
            sides[si].add(c)
    groups = []  # [màu đại diện, số đếm]: gom các màu gần nhau
    for col, n in sorted(cnt.items(), key=lambda kv: -kv[1])[:80]:
        if not _neutral(col):
            continue
        for g in groups:
            if _far(col, g[0]) < 30:
                g[1] += n
                break
        else:
            groups.append([col, n])
    groups.sort(key=lambda g: -g[1])
    # hai tông bàn cờ chỉ chênh vài chục; trắng với viền đen của hình chạm mép, như thân hổ cắt ngang, chênh hơn 200: không phải bàn cờ
    if len(groups) >= 2 and 24 < _far(groups[0][0], groups[1][0]) < 120:
        # bàn cờ thật phủ cả 4 mép. Hình chạm đúng một mép, như áo cắt ngang eo, chỉ mang màu tối ở mép đó: không phải bàn cờ
        def on_sides(col):
            return sum(1 for s in sides if any(_far(col, c) < 30 for c in s))
        if on_sides(groups[0][0]) >= 2 and on_sides(groups[1][0]) >= 2:
            return [groups[0][0], groups[1][0]]
    return None


def strip_checker(img, cols, tol=26):
    """Xoá nền bàn cờ: pixel xám, và độ sáng nằm trong dải của hai tông bàn cờ.
    Ảnh AI hay có nhiễu nên không thể so khớp đúng màu; dùng dải sáng thì sạch hơn.
    Pixel bị xoá để RGB đen: khi thu nhỏ, mép hình thành viền tối thay vì lẫn xám."""
    rgb = img.convert('RGB')
    ch = rgb.split()
    hi = ImageChops.lighter(ImageChops.lighter(ch[0], ch[1]), ch[2])
    lo = ImageChops.darker(ImageChops.darker(ch[0], ch[1]), ch[2])
    grey_ok = ImageChops.subtract(hi, lo).point(lambda v: 255 if v <= 24 else 0)
    lum = rgb.convert('L')
    l1 = sum(cols[0][:3]) // 3
    l2 = sum(cols[1][:3]) // 3
    a, b = min(l1, l2), max(l1, l2)
    band = lum.point(lambda v: 255 if a - tol <= v <= b + tol else 0)
    kill = ImageChops.multiply(grey_ok, band)
    dark = Image.new('RGB', img.size, (0, 0, 0))
    out = Image.merge('RGBA', (*Image.composite(dark, rgb, kill).split(),
                               ImageChops.subtract(img.split()[3], kill)))
    return out


def strip_bg(img):
    """ảnh AI hay có nền đặc hoặc nền bàn cờ: xoá nền, giữ trong suốt"""
    img = img.convert('RGBA')
    # Ảnh đã cắt nền thì phần lớn là trong suốt. Chỉ vài pixel trong suốt lẻ tẻ thì vẫn phải xoá nền đặc,
    # nếu không hình có một góc trong suốt do AI vẽ ẩu sẽ giữ nguyên nền trắng.
    if img.split()[3].histogram()[0] > img.width * img.height * 0.15:
        return img
    cols = checker_colors(img)
    if cols:
        img = strip_checker(img, cols)
    w, h = img.size
    for xy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        if img.getpixel(xy)[3]:
            ImageDraw.floodfill(img, xy, (0, 0, 0, 0), thresh=40)
    return img


def tight_bbox(img):
    """khung bao hình, bỏ qua chấm nhiễu 1px còn sót (co alpha 1px rồi mới đo)"""
    a = img.split()[3].point(lambda v: 255 if v > 0 else 0)
    return a.filter(ImageFilter.MinFilter(3)).getbbox() or a.getbbox()


def clear_ring_center(img, thresh=40):
    """Aura hình vành: ảnh AI thường để lõi trắng giữa vòng; xoá loang từ tâm cho lộ trong suốt."""
    img = img.convert('RGBA').copy()
    x, y = img.width // 2, img.height // 2
    c = img.getpixel((x, y))
    if c[3] and min(c[:3]) > 200:
        ImageDraw.floodfill(img, (x, y), (0, 0, 0, 0), thresh=thresh)
    return img


def clear_white(img, thr=235):
    """Xoá mọi điểm gần trắng còn sót trong hình vành (nền AI lọt vào các khoang kín)."""
    img = img.convert('RGBA')
    r, g, b, _ = img.split()
    m = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda v: 255 if v > thr else 0)
    return Image.composite(Image.new('RGBA', img.size, (0, 0, 0, 0)), img, m)


# khung hình vành cần khoét lõi tròn chắc chắn (AI hay vẽ đĩa trắng đặc dù đã dặn): bán kính theo cạnh ngắn
RING_HOLE = {'aura_phu_7_halo': 0.30, 'aura_ma_7_halo': 0.30, 'aura_phat_7_halo': 0.30}


def hole_center(img, frac):
    """Khoét một lỗ tròn trong suốt ở giữa để hình vành không lộ đĩa trắng sau lưng nhân vật."""
    img = img.convert('RGBA').copy()
    d = ImageDraw.Draw(img)
    r = int(min(img.width, img.height) * frac)
    cx, cy = img.width // 2, img.height // 2
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(0, 0, 0, 0))
    return img


def pixelize(img, side, fit=False, bottom=False, no_bg=False):
    """thu về ô side x side px: alpha nhị phân, màu ép về bảng màu.
    no_bg: giữ nguyên nền (dùng cho tile nền đất, nơi nền chính là hình)."""
    W, H = side, side
    img = img.convert('RGBA') if no_bg else strip_bg(img)
    if fit:  # hình đơn: cắt sát rồi đặt vừa ô
        bb = tight_bbox(img)
        if bb:
            img = img.crop(bb)
        w, h = img.size
        k = min(W / w, H / h)
        nw, nh = max(1, round(w * k)), max(1, round(h * k))
        small = img.resize((nw, nh), Image.BOX)
        out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        out.paste(small, ((W - nw) // 2, H - nh if bottom else (H - nh) // 2))
    else:  # ô trong sheet: giữ nguyên bố cục để các khung thẳng hàng
        out = img.resize((W, H), Image.BOX)
    px = out.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if a < 128:
                px[x, y] = (0, 0, 0, 0)
                continue
            if PAL:
                r, g, b = min(PAL, key=lambda c: (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2)
            px[x, y] = (r, g, b, 255)
    return out


def strip_icon_frame(img):
    """Bỏ viền khung tối quanh icon công pháp do ảnh AI vẽ sẵn.

    Ảnh icon gốc là một ô bo góc tối; sau khi tách nền, viền ô còn lại thành
    khung đen quanh hình. Xoá viền bằng lan vùng tối từ mép ảnh, rồi dọn các
    mảnh vụn nhỏ còn bám mép.
    """
    img = img.copy()
    w, h = img.size
    px = img.load()

    def dark(p):
        return p[3] > 0 and max(p[0], p[1], p[2]) < 120

    seen = set()
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if dark(px[x, y]) and (x, y) not in seen:
                seen.add((x, y)); q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if dark(px[x, y]) and (x, y) not in seen:
                seen.add((x, y)); q.append((x, y))
    while q:
        x, y = q.popleft()
        p = px[x, y]
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen:
                np = px[nx, ny]
                if dark(np) and max(abs(np[i] - p[i]) for i in range(3)) <= 28:
                    seen.add((nx, ny)); q.append((nx, ny))

    # mảnh vụn nhỏ còn bám mép (góc bo của khung)
    seen = set()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0 or (x, y) in seen:
                continue
            comp = []
            q = deque([(x, y)]); seen.add((x, y))
            x0 = x1 = x; y0 = y1 = y
            while q:
                a, b = q.popleft(); comp.append((a, b))
                x0 = min(x0, a); x1 = max(x1, a); y0 = min(y0, b); y1 = max(y1, b)
                for na, nb in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if 0 <= na < w and 0 <= nb < h and px[na, nb][3] > 0 and (na, nb) not in seen:
                        seen.add((na, nb)); q.append((na, nb))
            edge = min(x0, y0, w - 1 - x1, h - 1 - y1)
            if len(comp) < 60 and edge <= 5:
                for a, b in comp:
                    px[a, b] = (0, 0, 0, 0)
    return img


_rec = None  # đang ghi lại các khung một ảnh nguồn sinh ra, để lưu vào bộ đệm


def put(name, img):
    SPR[name] = img
    NEW.add(name)
    if _rec is not None:
        _rec.append(name)


def files(sub):
    d = os.path.join(ART, sub)
    if not os.path.isdir(d):
        return []
    return [(f[:-4], f) for f in sorted(os.listdir(d)) if f.lower().endswith('.png')]


def opened(sub, fname):
    return Image.open(os.path.join(ART, sub, fname))


# chữ ký code: đổi cách xử lý ảnh hay bảng màu thì bỏ cả bộ đệm.
# Bỏ các bảng theo tên ảnh ra vì giá trị của từng ảnh đã nằm trong khoá: thêm ảnh vào bảng chỉ xử lý lại đúng ảnh đó
_src = open(os.path.abspath(__file__), encoding='utf-8').read()
for _tbl in ('NEW_SIDE', 'WHITE_HOLES', 'RING_HOLE'):
    _src = re.sub(r'^' + _tbl + r' = \{.*?\}\n', '', _src, count=1, flags=re.M | re.S)
_src = re.sub(r'^SIDE_FORCE = .*\n', '', _src, count=1, flags=re.M)
CODE_SIG = hashlib.sha1(_src.encode('utf-8') + (open(_pal_path, 'rb').read() if os.path.exists(_pal_path) else b'')).hexdigest()


def cached(sub, fname, params, work):
    """chạy work() cho một ảnh nguồn; ảnh và tham số không đổi thì lấy các khung đã lưu trong tools/.art_cache"""
    global _rec
    st = os.stat(os.path.join(ART, sub, fname))
    key = (CODE_SIG, st.st_size, st.st_mtime_ns, repr(params))
    cp = os.path.join(CACHE, sub, fname + '.pkl')
    if not NO_CACHE and os.path.exists(cp):
        try:
            with open(cp, 'rb') as f:
                d = pickle.load(f)
            if d['key'] == key:
                for n, mode, size, raw in d['out']:
                    put(n, Image.frombytes(mode, size, raw))
                return
        except Exception:
            pass  # bộ đệm hỏng: xử lý lại
    _rec = []
    work()
    names, _rec = _rec, None
    os.makedirs(os.path.dirname(cp), exist_ok=True)
    out = [(n, SPR[n].mode, SPR[n].size, SPR[n].tobytes()) for n in names]
    with open(cp, 'wb') as f:
        pickle.dump({'key': key, 'out': out}, f, protocol=pickle.HIGHEST_PROTOCOL)


# ---------------- nạp hình mới ----------------
def do_actor(name, fn, s):
    sh = opened('actors', fn)
    cw, ch = sh.width // 4, sh.height // 4
    for di, d in enumerate('dulr'):
        for f in range(4):
            put('%s_%s%d' % (name, d, f), pixelize(sh.crop((di * cw, f * ch, di * cw + cw, f * ch + ch)), s))
    put(name, SPR[name + '_d0'])


for name, fn in files('actors'):
    s = side_of(name + '_d0')
    cached('actors', fn, s, lambda: do_actor(name, fn, s))


def do_strip(fn, name, st, n, s):
    sh = opened('strips', fn)
    cw = sh.width // n
    for i in range(n):
        put('%s_%d' % (name, st + i), pixelize(sh.crop((i * cw, 0, i * cw + cw, sh.height)), s))
    if name in LEG_FR and name + '_0' in NEW:
        put(name, SPR[name + '_0'])


for fname, fn in files('strips'):
    # <tên>@<k>.png: dải chỉ gồm các khung từ k trở đi (vd. fx_rock@8 = khung 8..13 mà game thật sự dùng)
    name, _, st = fname.partition('@')
    st = int(st or 0)
    n = len([k for k in LEG_FR if re.fullmatch(re.escape(name) + r'_\d+', k) and int(k.rsplit('_', 1)[1]) >= st])
    if not n:
        sh = opened('strips', fn)
        n = round(sh.width / sh.height)
    s = side_of('%s_%d' % (name, st))
    cached('strips', fn, (n, s, st, name + '_0' in NEW), lambda: do_strip(fn, name, st, n, s))


def do_single(name, fn):
    im = opened('single', fn)
    if name.startswith(TILE_FULL):  # nền đất, nước: giữ kín khung để ghép liền mạch
        if checker_colors(im.convert('RGBA')):
            print('! %s: nền là ô bàn cờ — tile nền cần ảnh phủ kín khung, không có nền trong suốt' % name)
        put(name, pixelize(im, side_of(name), fit=False, no_bg=True))
    elif name.startswith(TILE_ALPHA):  # chi tiết: xoá nền nhưng không cắt sát
        put(name, pixelize(im, side_of(name), fit=False))
    else:
        if name in WHITE_HOLES:
            im = clear_white(strip_bg(im))
        # tư thế nhân vật (từ slice_sheet.py) đã nằm đúng ô như khung đi bộ: giữ nguyên, không cắt sát
        img = pixelize(im, side_of(name), fit=not name.startswith('char_'), bottom=name.startswith(('decor_', 'poi_')))
        # icon công pháp AI: bỏ khung bo góc tối; icon vẽ tay trong NEW_SIDE đã sạch nền, giữ nguyên
        if name.startswith('icon_') and not name.startswith('icon_item_') and name not in NEW_SIDE:
            img = strip_icon_frame(img)
        put(name, img)


for name, fn in files('single'):
    cached('single', fn, (side_of(name), name in WHITE_HOLES, name in NEW_SIDE), lambda: do_single(name, fn))


# hình đột phá cảnh giới: ảnh to (art/aura/breakthrough_N.png) ép pixel + palette vào atlas như mọi hình đơn
def do_aura(name, fn):
    im = strip_bg(opened('aura', fn))  # xoá nền trước, rồi mới khoét lõi (nếu khoét trước, strip_bg tưởng ảnh đã trong suốt và bỏ nền trắng)
    if name.startswith(('aura_phu_', 'aura_ma_')):
        if name.endswith('_halo') or name.rsplit('_', 1)[-1] in ('0', '1', '5'):
            im = clear_ring_center(im)  # aura hình vành: lõi trắng ở giữa phải trong suốt
        if name == 'aura_phu_5':
            im = clear_white(im)  # ngũ giác bị AI tô trắng các khoang kín
    if name in WHITE_HOLES:
        im = clear_white(im)
    if name in RING_HOLE:
        im = hole_center(im, RING_HOLE[name])  # vành tròn: khoét lõi chắc chắn
    put(name, pixelize(im, side_of(name), fit=True))


for name, fn in files('aura'):
    cached('aura', fn, (side_of(name), name in WHITE_HOLES, RING_HOLE.get(name)), lambda: do_aura(name, fn))


# ---------------- linh thú: dải riêng ngoài atlas, game nạp lúc mở màn chọn (Sprites.loadBeasts) ----------------
# art/beasts/beast_<id>.png hoặc .gif -> assets/resources/sprites/beasts/beast_<id>.png: dải ngang, mỗi khung 128px. GIF lấy đều tối đa 24 khung.
# Ảnh nguồn: tỉ lệ 4:3 là lưới 4 cột x 3 hàng, 12 khung; 3:2 là lưới 6 cột x 4 hàng, 24 khung; đọc trái sang phải, trên xuống dưới.
# Vuông là 1 khung, còn lại là dải ngang, số khung = rộng / cao
BEAST_SRC = os.path.join(ART, 'beasts')
BEAST_OUT = os.path.join(ROOT, 'assets', 'resources', 'sprites', 'beasts')
if os.path.isdir(BEAST_SRC):
    os.makedirs(BEAST_OUT, exist_ok=True)
    for fname in sorted(os.listdir(BEAST_SRC)):
        base, ext = os.path.splitext(fname)
        if ext.lower() not in ('.png', '.gif'):
            continue
        sh = Image.open(os.path.join(BEAST_SRC, fname))
        if ext.lower() == '.gif':
            # GIF: lấy đều tối đa 24 khung, game chạy 12 khung mỗi giây
            gif = [f.convert('RGBA') for f in ImageSequence.Iterator(sh)]
            pick = [gif[round(i * len(gif) / min(24, len(gif)))] for i in range(min(24, len(gif)))]
        else:
            ratio = sh.width / sh.height
            cols, rows = (4, 3) if abs(ratio - 4 / 3) < 0.1 else (6, 4) if abs(ratio - 1.5) < 0.1 else (max(1, round(ratio)), 1)
            cw, ch = sh.width // cols, sh.height // rows
            pick = [sh.crop(((i % cols) * cw, (i // cols) * ch, (i % cols) * cw + cw, (i // cols) * ch + ch)) for i in range(cols * rows)]
        out = Image.new('RGBA', (128 * len(pick), 128), (0, 0, 0, 0))
        for i, fr in enumerate(pick):
            out.paste(pixelize(fr, 128), (i * 128, 0))
        out.save(os.path.join(BEAST_OUT, base + '.png'))
        print('linh thú %s: %d khung' % (fname, len(pick)))


# ---------------- Kiếm Tu: 8 cảnh giới đổi màu + viền sáng, sinh từ hình gốc mới ----------------
def _h(c): return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def recolor(img, src, pal):
    m = {_h(a): _h(b) for a, b in zip(src, pal)}
    out = img.copy(); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) in m:
                px[x, y] = m[(r, g, b)] + (a,)
    return out


def glow(img):
    s = img.size[0] + 2
    base = Image.new('L', (s, s), 0)
    base.paste(img.split()[3].point(lambda v: 255 if v else 0), (1, 1))
    out = Image.new('RGBA', (s, s), (255, 255, 255, 0))
    out.putalpha(base.filter(ImageFilter.MaxFilter(3)))
    return out


KT = 'char_kiem_tu'
kt_keys = [d + str(f) for d in 'dulr' for f in range(4)] + ['%s_%s' % (p, d) for p in ('atk', 'jmp') for d in 'dulr'] + ['raise', 'cast_r']
kt_new = [k for k in kt_keys if KT + '_' + k in NEW]
realm_path = os.path.join(ART, 'realm.json')
if kt_new:
    realm = json.load(open(realm_path)) if os.path.exists(realm_path) else None
    for k in kt_new:
        img = SPR[KT + '_' + k]
        put('%s_glow_%s' % (KT, k), glow(img))
        if realm:
            for lv, pal in enumerate(realm['pal'], 1):
                put('%s_cg%d_%s' % (KT, lv, k), recolor(img, realm['src'], pal))
    if KT + '_d0' in NEW:
        put(KT + '_glow', SPR[KT + '_glow_d0'])
        if realm:
            for lv in range(1, len(realm['pal']) + 1):
                put('%s_cg%d' % (KT, lv), SPR['%s_cg%d_d0' % (KT, lv)])
    if not realm:
        print('! chưa có art/realm.json: 8 cảnh giới của Kiếm Tu vẫn là hình cũ')

# ---------------- Phù Tu: 8 cảnh giới + viền sáng, đủ khung đi và khung hành động ----------------
PHU = 'char_phu_tu'
# fallback cho khung legacy 16px khi chưa có sprite mới
PHU_SRC = ['141b1b', '3b3643', '4e484a', 'a3754e', '965340', 'f1c471', 'd78b4a', 'e0394c', '8d977f', 'abc2bc']
PHU_PAL = [
    ['141b1b', '2b2238', '3d3350', 'a3754e', '965340', 'b8e8a0', '5e9a5a', '2a5e3c', '8ccf6a', 'd8f0b0'],  # Trúc Cơ
    ['141b1b', '3b3643', '4e484a', 'f5d6b8', 'e0a888', 'f2cc62', 'c08a28', 'd8483a', '8d977f', 'fff2b8'],  # Kết Đan
    ['141b1b', '2b2238', '3d3350', 'f5d6b8', 'e0a888', 'c8a0f0', '8a5ad8', '4e2e88', 'b08860', 'e6d8ff'],  # Nguyên Anh
    ['141b1b', '2b1a1a', '4e2e2e', 'f5d6b8', 'e0a888', 'ff9070', 'd8483a', '8a2430', 'b08860', 'ffd8c8'],  # Hoá Thần
    ['141b1b', '27324e', '3d4a6a', 'f5d6b8', 'e0a888', 'c9f0ff', '7ec8f0', '23508a', '3f88c8', 'ffffff'],  # Luyện Hư
    ['141b1b', '3b2a44', '5a3e60', 'f5d6b8', 'e0a888', 'f2a0c8', 'c0608e', '6a3c6a', 'b08860', 'ffe6f4'],  # Hợp Thể
    ['141b1b', '2b2238', '5e6480', 'f5d6b8', 'e0a888', 'e6e8f2', 'b8bcd0', 'f2cc62', '9aa0b8', 'ffffff'],  # Đại Thừa
    ['141b1b', '2b2238', '5e6480', 'f5d6b8', 'e0a888', 'fff6d8', 'd8b45a', '6ab8ff', 'c9f0ff', 'ffffff'],  # Độ Kiếp
]
# palette cho sprite mới; nếu có file này thì khung mới dùng bảng màu trong đây
PHU_REALM_PATH = os.path.join(ART, 'realm_phu_tu.json')
PHU_NEW = json.load(open(PHU_REALM_PATH, encoding='utf-8')) if os.path.exists(PHU_REALM_PATH) else None
PHU_KEYS = (
    [d + str(f) for d in 'dulr' for f in range(4)]
    + ['%s_%s' % (p, d) for p in ('atk', 'jmp') for d in 'dulr']
    + ['raise'] + ['cast_' + d for d in 'dulr']
)
if PHU + '_d0' in SPR:
    for k in PHU_KEYS:
        key = PHU + '_' + k
        if key not in SPR:
            continue
        img = SPR[key]
        use_new = key in NEW and PHU_NEW is not None
        src = PHU_NEW['src'] if use_new else PHU_SRC
        pals = PHU_NEW['pal'] if use_new else PHU_PAL
        put('%s_glow_%s' % (PHU, k), glow(img))
        for lv, pal in enumerate(pals, 1):
            put('%s_cg%d_%s' % (PHU, lv, k), recolor(img, src, pal))
    put(PHU + '_glow', SPR[PHU + '_glow_d0'])
    alias_pals = PHU_NEW['pal'] if (PHU + '_d0' in NEW and PHU_NEW is not None) else PHU_PAL
    for lv in range(1, len(alias_pals) + 1):
        put('%s_cg%d' % (PHU, lv), SPR['%s_cg%d_d0' % (PHU, lv)])

# ---------------- Ma Tu, Phật Tu: viền linh quang theo cảnh giới, giữ nguyên màu áo ----------------
MA_KEYS = (
    [d + str(f) for d in 'dulr' for f in range(4)]
    + ['%s_%s' % (p, d) for p in ('atk', 'jmp') for d in 'dulr']
    + ['raise'] + ['cast_' + d for d in 'dulr']
)
for MA in ('char_ma_tu', 'char_ma_tu_demon', 'char_phat_tu'):
    if MA + '_d0' in NEW:
        for k in MA_KEYS:
            key = MA + '_' + k
            if key in NEW:
                put('%s_glow_%s' % (MA, k), glow(SPR[key]))
        put(MA + '_glow', SPR[MA + '_glow_d0'])

# ---------------- báo cáo ----------------
old = sorted(n for n in LEG_FR if n not in NEW)
groups = {}
for n in old:
    g = re.sub(r'(_[dulr]?\d+|_(atk|jmp)_[dulr]|_raise)$', '', n)
    groups[g] = groups.get(g, 0) + 1
print('hình mới: %d khung, còn hình cũ: %d / %d khung' % (len(NEW & set(LEG_FR)), len(old), len(LEG_FR)))
extra = sorted(NEW - set(LEG_FR) - {n for n in NEW if n.startswith(('char_ma_tu', KT, PHU))})
if extra:
    print('hình thêm mới (không có trong atlas cũ): ' + ', '.join(extra))
if CHECK:
    for g in sorted(groups):
        print('  %-28s %d' % (g, groups[g]))
    sys.exit(0)
hand = set(re.findall(r'^\s+(\w+): \[\[', open(os.path.join(ROOT, 'assets', 'scripts', 'game', 'Obstacles.ts'), encoding='utf-8').read(), re.M))
for n in sorted(hand & NEW):
    print('! %s đã đổi hình: sửa vùng va chạm viết tay trong Obstacles.ts theo cỡ mới %dpx' % (n, SPR[n].size[0]))

# ---------------- va chạm ----------------
def measure(img, kind, k):
    a = img.split()[3].load(); w, h = img.size
    rows = [y for y in range(h) if any(a[x, y] for x in range(w))]
    top, bot = rows[0], rows[-1] + 1
    hh = bot - top
    ys = range(bot - 3, bot) if kind == 'tree' else range(bot - max(3, int(hh * 0.45)), bot)
    xs = [x for y in ys for x in range(w) if a[x, y]]
    x0, x1 = min(xs), max(xs) + 1
    cx = (x0 + x1) / 2
    # k = cỡ khung mới / khung cũ: số đo gốc thân cây tính theo pixel khung cũ
    if kind == 'tree':
        r = max(3 * k, min(6 * k, (x1 - x0) / 2 * 0.6))
        return [[round(cx, 1), round(bot - 7 * k, 1), round(bot - 3 * k, 1), round(r, 1)]]
    r = (x1 - x0) / 2 * 0.85
    yb = bot - r * 0.7
    yt = min(yb, bot - hh * 0.45 + r * 0.5)
    return [[round(cx, 1), round(yt, 1), round(yb, 1), round(r, 1)]]


SOLID = {n: v for n, v in LEG_SOLID.items() if n not in NEW}
for n, kind in AUTO_SOLID.items():
    if n in NEW:
        SOLID[n] = measure(SPR[n], kind, SPR[n].size[0] / LEG_FR[n][2])

# ---------------- đóng gói (shelf) ----------------
PAD = 1
names = sorted(SPR, key=lambda n: (-SPR[n].size[1], n))
area = sum((SPR[n].size[0] + 2) * (SPR[n].size[1] + 2) for n in names)
AW = 1024 if area < 1024 * 1024 * 0.7 else 2048
x = y = rowh = 0
pos = {}
for n in names:
    w, h = SPR[n].size
    if x + w + PAD * 2 > AW:
        x, y, rowh = 0, y + rowh, 0
    pos[n] = (x, y)
    x += w + PAD * 2
    rowh = max(rowh, h + PAD * 2)
ph = 1
while ph < y + rowh:
    ph *= 2
atlas = Image.new('RGBA', (AW, ph), (0, 0, 0, 0))
frames = {}
for n in names:
    img = SPR[n]
    w, h = img.size
    x0, y0 = pos[n]
    atlas.alpha_composite(img.resize((w + 2, h + 2), Image.NEAREST), (x0, y0))  # tràn viền 1px chống lem
    atlas.paste(img, (x0 + PAD, y0 + PAD))
    frames[n] = [x0 + PAD, y0 + PAD, w, h]
atlas.save(OUT_PNG)

ts = ['// Tự sinh bởi tools/build_art.py — KHÔNG sửa tay.',
      '// Nguồn: hình riêng của dự án (art/), khung chưa có hình mới tạm lấy từ atlas cũ (tools/legacy/).',
      'export const ATLAS_SIZE = [%d, %d];' % (AW, ph),
      'export const ATLAS_FRAMES: { [name: string]: number[] } = {']
ts += ['    %s: [%s],' % (n, ', '.join(map(str, frames[n]))) for n in sorted(frames)]
ts += ['};']
# khung đã có hình mới thì số pixel gấp đôi atlas cũ -> game hiển thị ×2 thay vì ×4, giữ nguyên cỡ trên màn hình
dbl = sorted(n for n in NEW if n.startswith(('decor_', 'poi_')))
ts += ['/** khung đã gấp đôi số pixel so với atlas cũ: hiển thị ×2 thay vì ×4 */',
       'export const ATLAS_DOUBLE: { [name: string]: 1 } = {']
ts += ['    %s: 1,' % n for n in dbl]
ts += ['};', '/** vùng va chạm tự đo: [x tâm, y trên, y dưới, bán kính] theo pixel gốc trong ô vuông */',
       'export const ATLAS_SOLID: { [name: string]: number[][] } = {']
ts += ['    %s: [%s],' % (n, ', '.join('[' + ', '.join(str(v) for v in c) + ']' for c in SOLID[n])) for n in sorted(SOLID)]
ts.append('};')
open(OUT_TS, 'w', encoding='utf-8').write('\n'.join(ts) + '\n')
print('atlas %dx%d, %d khung' % (AW, ph, len(names)))
