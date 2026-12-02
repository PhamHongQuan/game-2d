"""Đổi tông màu cỏ nền (ground_*, detail_*) trong atlas. Dùng chung cho build và xem trước."""
import colorsys

# phương án: (dịch hue, nhân bão hoà, nhân độ sáng)
OPTIONS = {
    'goc': (0.0, 1.0, 1.0),
    'reu': (0.03, 0.62, 0.78),     # rêu núi: xanh rêu dịu
    'ngoc': (0.08, 0.55, 0.72),    # ngọc bích: xanh lá ngả lam
    'suong': (0.06, 0.50, 0.60),   # sương đêm: tối, trầm
    'cay': (0.03, 0.80, 0.90),     # cây / bụi: hạ nhẹ cho hợp nền
    'cay2': (0.05, 0.70, 0.85),
}


def remap(img, opt):
    dh, ks, kv = OPTIONS[opt]
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0: continue
            hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 0.13 <= hh <= 0.42 and s > 0.3:  # chỉ đổi các sắc xanh lá / vàng chanh của cỏ
                hh = hh + dh
                s = min(1, s * ks)
                v = min(1, v * kv)
                r2, g2, b2 = colorsys.hsv_to_rgb(hh, s, v)
                px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    return img
