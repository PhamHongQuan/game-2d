"""Cắt art/congphap.png (ảnh gộp hình công pháp do AI vẽ, mỗi hình trên ô nền xanh đen) thành file cho build_art.py.

    python3 -I tools/cut_congphap.py && python3 -I tools/build_art.py

AI vẽ lệch so với yêu cầu nên script tự sửa:
- nền tối trong ô -> trong suốt theo độ sáng (hiệu ứng phát sáng giữ lại, nền và vạch ngăn khung mất);
- số khung khác yêu cầu -> chọn / nhân bản khung cho đủ; bỏ khung trống;
- chú thích trong ảnh có chỗ sai (2 dải sét, 2 dải khói...) -> toạ độ dưới đây ghép theo nội dung thật.
Toạ độ là pixel trên ảnh gốc 2816x1536 (dò bằng ô tối liền khối).
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = Image.open(os.path.join(ROOT, 'art', 'congphap.png')).convert('RGB')
SINGLE = os.path.join(ROOT, 'art', 'single')
STRIPS = os.path.join(ROOT, 'art', 'strips')


def dark_to_alpha(img, bg=None, th=28):
    """nền tối -> trong suốt: độ trong theo độ lệch màu so với nền ô (lấy ở góc trên trái); th cao = bỏ cả quầng mờ"""
    bg = bg or img.getpixel((2, 2))
    out = Image.new('RGBA', img.size)
    po, pi = out.load(), img.load()
    for y in range(img.height):
        for x in range(img.width):
            c = pi[x, y]
            d = max(abs(c[0] - bg[0]), abs(c[1] - bg[1]), abs(c[2] - bg[2]))
            po[x, y] = c + (max(0, min(255, (d - th) * 255 // 70)),)
    return out


def cells(box, m, th=28):
    """chia ô dải (x0, y0, x1, y1) thành m khung bằng nhau, mỗi khung đã tách nền"""
    x0, y0, x1, y1 = box
    w = (x1 - x0) / m
    bg = src.getpixel((x0 + 3, y0 + 3))
    return [dark_to_alpha(src.crop((round(x0 + i * w) + 6, y0 + 6, round(x0 + (i + 1) * w) - 6, y1 - 6)), bg, th) for i in range(m)]


def one(box, inset=8):
    """một hình đơn trên ô tối; thụt vào inset px để khỏi dính viền ô / nền trắng trang giấy"""
    x0, y0, x1, y1 = box
    return dark_to_alpha(src.crop((x0 + inset, y0 + inset, x1 - inset, y1 - inset)), src.getpixel((x0 + inset + 2, y0 + inset + 2)))


def filled(fr):
    """bỏ khung gần như trống (khung mờ dần cuối dải tách nền xong thì chẳng còn gì)"""
    return [f for f in fr if f.split()[3].point(lambda a: 255 if a > 128 else 0).histogram()[255] > 60]


def pick(fr, n, idx=None):
    """chọn đúng n khung: theo idx nếu cho, không thì rải đều (nhân bản khi thiếu)"""
    fr = filled(fr)
    if idx:
        return [fr[i] for i in idx]
    return [fr[round(i * (len(fr) - 1) / max(1, n - 1))] for i in range(n)]


def save_strip(name, fr):
    """ghép các khung thành dải ô vuông bằng nhau, hình nằm giữa ô"""
    S = max(max(f.size) for f in fr)
    strip = Image.new('RGBA', (S * len(fr), S), (0, 0, 0, 0))
    for i, f in enumerate(fr):
        strip.alpha_composite(f, (i * S + (S - f.width) // 2, (S - f.height) // 2))
    strip.save(os.path.join(STRIPS, name + '.png'))
    print('-> art/strips/%s.png (%d khung)' % (name, len(fr)))


def save_single(name, img):
    bb = img.getbbox()
    (img.crop(bb) if bb else img).save(os.path.join(SINGLE, name + '.png'))
    print('-> art/single/%s.png' % name)


# ---- phi kiếm ----
# AI vẽ kiếm chéo 45 độ (mũi lên phải) dù prompt bảo thẳng đứng: xoay ngược 45 độ cho mũi chĩa lên như game cần
save_single('proj_sword', one((84, 80, 220, 220)).rotate(45, Image.BICUBIC, expand=True))
save_single('proj_orbit', one((84, 308, 224, 452)).rotate(45, Image.BICUBIC, expand=True))
save_single('proj_bigsword', one((32, 540, 292, 852)))

# ---- hiệu ứng chung ----
save_strip('fx_slash', pick(cells((456, 88, 1032, 204), 5), 4))
save_strip('fx_cslash', pick(cells((456, 300, 1032, 420), 5), 4))
save_strip('fx_spark', pick(cells((1060, 88, 1516, 204), 4), 5))
ta, tb = cells((1528, 88, 1864, 204), 3), cells((1060, 300, 1516, 420), 4)  # 2 dải sét AI vẽ: ghép thành 1 nhịp
save_strip('fx_thunder@2', pick([ta[0], tb[0], tb[1], ta[1], tb[2], tb[3]], 6))
# vòng sóng: AI vẽ mái vòm nhìn ngang (đáy dính mép ô) nên phóng to thành vòm lệch. Game cần vòng tròn nhìn từ trên, nằm giữa:
# vẽ bằng code, 4 khung vòng nở ra, mỏng và nhạt dần, màu sáng để game nhuộm theo cảnh giới / chiêu
def ring_frame(i, S=64):
    from PIL import ImageDraw
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d, c = ImageDraw.Draw(im), S / 2
    r, w = 10 + i * 6.5, max(1, 5 - i)
    a = (255, 245, 230, 200)[i]
    for k, col in ((w + 2, (126, 200, 240, a)), (w, (201, 240, 255, a)), (max(1, w - 2), (255, 255, 255, a))):
        d.ellipse((c - r - k / 2, c - r - k / 2, c + r + k / 2, c + r + k / 2), outline=col, width=k)
    return im
save_strip('fx_circle', [ring_frame(i) for i in range(4)])
save_strip('fx_rock@8', pick(cells((456, 500, 1032, 616), 5), 6))
save_strip('fx_smoke', pick(cells((1064, 500, 1520, 616), 4) + cells((1532, 500, 1852, 620), 3), 6))
save_strip('fx_runeburst', pick(cells((456, 676, 1032, 792), 5), 6))
# đóng băng: phù văn tụ lại -> bong bóng -> vỡ thành lưới lục giác
# bong bóng nằm vắt qua vạch ngăn khung (x ~1290) của ảnh gốc: vá vạch bằng cột pixel bên cạnh rồi mới cắt
_sp = src.load()
_dark = [x for x in range(1270, 1310) if sum(sum(_sp[x, y]) for y in range(700, 780)) < 300 * 80]  # các cột tối = vạch ngăn
_l, _r = min(_dark), max(_dark)
for _x in range(_l, _r + 1):
    for _y in range(676, 800):
        _sp[_x, _y] = _sp[_l - 2, _y] if _x - _l < _r - _x else _sp[_r + 2, _y]
bubble, hexa = one((1232, 680, 1352, 800)), one((1378, 680, 1520, 800))
save_strip('fx_shield', [bubble, bubble, bubble, bubble, hexa, hexa])  # ô fx_shield đơn AI vẽ có khung viền: bỏ

# ---- hình riêng từng chiêu ----
# vùng kiếm vực AI vẽ dẹt (elip): kéo về tròn vì game phủ đúng vùng tròn gây sát thương
kv = one((2058, 84, 2226, 208))
save_single('skill_kiem_vuc', kv.resize((kv.width, kv.width), Image.LANCZOS))
save_strip('skill_kiem_ha', pick(cells((2344, 88, 2788, 200), 4)[:3], 4, [0, 1, 2, 1]))  # dòng kiếm lửa (bỏ ô ấn đỏ cuối)
save_strip('skill_huyet_an', cells((456, 1112, 952, 1220), 4))
save_single('skill_huyet_giot', one((1265, 930, 1298, 968), 3))
save_strip('skill_loi_tia', pick(cells((456, 1292, 952, 1408), 4, th=75), 3, [0, 1, 3]))  # th cao: bỏ dải nền sáng sau tia sét  # dải chú thích nhầm "skill_huyet_gi"
save_single('fx_runes_0', one((1548, 1052, 1756, 1252)))

# ---- icon: giữ nguyên khung tối của icon, build_art tự xoá góc trắng ngoài khung bo tròn ----
ICONS = [['phi_kiem', 'kiem_khi', 'ho_the', 'van_kiem'],
         ['loi_kiem', 'kiem_vuc', 'kiem_ha', 'huyet_kiem'],
         ['doan_hon', 'thoi_khong', 'phan_kiem', 'kim_cang'],
         ['truy_phong', 'kiem_y', 'ngo_tinh', 'thanh_moc'],
         ['than_thuc', 'tinh_tam', 'phap_tuong', 'thien_nhan']]
XS, YS = [1952, 2176, 2396, 2616], [408, 624, 848, 1076, 1304]
for r, row in enumerate(ICONS):
    for c, name in enumerate(row):
        ic = src.crop((XS[c], YS[r], XS[c] + 160, YS[r] + 160)).convert('RGBA')
        if name == 'thien_nhan':
            # logo ngôi sao Gemini bán trong suốt đè nửa dưới icon: nền dưới mắt tô lại màu nền, viền dưới chép từ icon khác cùng khung
            px, bg = ic.load(), ic.getpixel((28, 128))
            ref = src.crop((XS[3], YS[2], XS[3] + 160, YS[2] + 160)).convert('RGBA').load()  # kim_cang
            for y in range(112, 160):
                for x in range(16, 144):
                    if y >= 146:
                        px[x, y] = ref[x, y]
                    else:
                        r_, g_, b_, _ = px[x, y]
                        if max(r_, g_, b_) - min(r_, g_, b_) < 40:
                            px[x, y] = bg
        ic.save(os.path.join(SINGLE, 'icon_%s.png' % name))
print('-> 20 icon art/single/icon_*.png')
