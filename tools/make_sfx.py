"""Tổng hợp tiếng hiệu ứng riêng của dự án bằng code (kiểu máy game cổ điển, thang ngũ cung cho chất cổ phong).

    python3 -I tools/make_sfx.py            # sinh mọi tiếng có công thức
    python3 -I tools/make_sfx.py shoot gem  # chỉ sinh vài tiếng

Ghi đè assets/resources/audio/sfx/<tên>.wav (giữ tên nên game dùng ngay). Độ to (RMS) được đưa về bằng file cũ
trong tools/legacy/sfx/ vì Audio.ts đã cân âm lượng từng tiếng theo file cũ. Muốn quay lại tiếng cũ: chép từ tools/legacy/sfx/.
Không cần thư viện ngoài. random.seed cố định nên mỗi lần chạy ra cùng một tiếng.
"""
import sys, os, math, random, struct, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'resources', 'audio', 'sfx')
LEGACY = os.path.join(ROOT, 'tools', 'legacy', 'sfx')
SR = 44100
TAU = math.pi * 2


# ---------------- khối dựng ----------------
def tone(dur, f0, f1=None, wave_='square', vib=0.0, vib_hz=6.0, duty=0.5, curve=1.0):
    """một nốt: tần số quét f0 -> f1 (curve > 1 quét nhanh lúc đầu), có thể rung (vib = tỉ lệ lệch)"""
    f1 = f0 if f1 is None else f1
    n, ph, out = int(dur * SR), 0.0, []
    for i in range(n):
        k = i / n
        f = f0 + (f1 - f0) * (1 - (1 - k) ** curve)
        f *= 1 + vib * math.sin(TAU * vib_hz * i / SR)
        ph = (ph + f / SR) % 1
        if wave_ == 'square':
            v = 1.0 if ph < duty else -1.0
        elif wave_ == 'tri':
            v = 4 * abs(ph - 0.5) - 1
        elif wave_ == 'saw':
            v = 2 * ph - 1
        else:
            v = math.sin(TAU * ph)
        out.append(v)
    return out


def noise(dur, lp=1.0):
    """nhiễu trắng qua lọc thông thấp một cực (lp 0..1, nhỏ = trầm, đục)"""
    y, out = 0.0, []
    for _ in range(int(dur * SR)):
        y += lp * (random.uniform(-1, 1) - y)
        out.append(y)
    return out


def env(s, a=0.005, d=None, hold=0.0, power=2.0):
    """bao âm: vào trong a giây, giữ hold giây, rồi tắt dần (power cao = tắt nhanh)"""
    n = len(s)
    na, nh = max(1, int(a * SR)), int(hold * SR)
    out = []
    for i, v in enumerate(s):
        if i < na:
            g = i / na
        elif i < na + nh:
            g = 1.0
        else:
            g = max(0.0, 1 - (i - na - nh) / max(1, n - na - nh)) ** power
        out.append(v * g)
    return out


def mix(*parts):
    """trộn (tín hiệu, độ to, giây bắt đầu)"""
    n = max(int(st * SR) + len(s) for s, _, st in parts)
    out = [0.0] * n
    for s, g, st in parts:
        o = int(st * SR)
        for i, v in enumerate(s):
            out[o + i] += v * g
    return out


def lowpass(s, k):
    y, out = 0.0, []
    for v in s:
        y += k * (v - y)
        out.append(y)
    return out


def highpass(s, k):
    return [v - w for v, w in zip(s, lowpass(s, k))]


def note(n):
    """thang ngũ cung từ C5: 0=C5 1=D5 2=E5 3=G5 4=A5 5=C6..."""
    steps = [0, 2, 4, 7, 9]
    return 523.25 * 2 ** ((12 * (n // 5) + steps[n % 5]) / 12)


# ---------------- công thức từng tiếng ----------------
def shoot():
    # phi kiếm xé gió: tiếng "vút" mảnh, cao, rất ngắn (phát liên tục nên không được chói)
    whoosh = env(highpass(noise(0.12, 0.9), 0.15), 0.01, power=1.6)
    zing = env(tone(0.09, 2200, 900, 'tri', curve=2), 0.002, power=2.5)
    return mix((whoosh, 0.7, 0), (zing, 0.35, 0))


def hit():
    # trúng đòn: tiếng "bộp" gọn = nhiễu ngắn đục + nhịp trầm quét xuống
    thud = env(tone(0.09, 220, 70, 'sine', curve=2), 0.001, power=2)
    crack = env(noise(0.04, 0.5), 0.0005, power=3)
    return mix((thud, 0.9, 0), (crack, 0.6, 0))


def kill():
    # quái tan biến: "pụp" sóng vuông quét xuống + tàn khí xì nhẹ
    pop = env(tone(0.16, 700, 140, 'square', duty=0.3, curve=1.5), 0.002, power=1.8)
    puff = env(lowpass(noise(0.18, 0.6), 0.3), 0.01, power=2)
    return mix((pop, 0.55, 0), (puff, 0.5, 0.01))


def gem():
    # linh thạch: hai nốt ngũ cung leo lên, trong như ngọc chạm
    a = env(tone(0.07, note(7), wave_='square', duty=0.25), 0.002, power=1.5)
    b = env(tone(0.2, note(9), wave_='square', duty=0.25), 0.002, power=2)
    shine = env(tone(0.2, note(14), wave_='sine'), 0.002, power=3)
    return mix((a, 0.5, 0), (b, 0.5, 0.06), (shine, 0.25, 0.06))


def levelup():
    # lên cấp: chuỗi ngũ cung leo nhanh (C D E G A C) + ngân rung như chuông khánh
    parts = []
    for i, n in enumerate([5, 6, 7, 8, 9, 10]):
        parts.append((env(tone(0.16, note(n), wave_='square', duty=0.25), 0.002, power=2), 0.32, i * 0.045))
    bell = env(tone(0.5, note(10), wave_='tri', vib=0.006, vib_hz=7), 0.003, hold=0.05, power=1.6)
    shimmer = env(tone(0.5, note(15), wave_='sine', vib=0.01, vib_hz=9), 0.01, power=2)
    parts += [(bell, 0.45, 0.27), (shimmer, 0.18, 0.27)]
    return mix(*parts)


RECIPES = {'shoot': shoot, 'hit': hit, 'kill': kill, 'gem': gem, 'levelup': levelup}


# ---------------- ghi file ----------------
def rms_of_wav(path):
    w = wave.open(path)
    d = w.readframes(w.getnframes())
    s = struct.unpack('<%dh' % (len(d) // 2), d)
    return math.sqrt(sum(v * v for v in s) / max(1, len(s)))


def write(name, s):
    peak = max(abs(v) for v in s) or 1
    s = [v / peak for v in s]
    rms = math.sqrt(sum(v * v for v in s) / len(s))
    target = rms_of_wav(os.path.join(LEGACY, name + '.wav')) / 32767
    g = min(target / rms, 0.98)  # cùng độ to với file cũ, không vượt ngưỡng vỡ tiếng
    base = [v * g for v in s]
    s = base
    # tiếng ngắn đỉnh nhọn chạm trần trước khi đủ to: nén mềm (tanh) mạnh dần tới khi bằng độ to cũ
    drive = 1.0
    while math.sqrt(sum(v * v for v in s) / len(s)) < target * 0.97 and drive < 8:
        drive *= 1.08
        s = [math.tanh(drive * v / 0.98) / math.tanh(drive) * 0.98 for v in base]
    rms, g = math.sqrt(sum(v * v for v in s) / len(s)), 1.0
    # 8ms cuối tắt hẳn để khỏi tiếng "tách"
    fade = int(0.008 * SR)
    for i in range(fade):
        s[-1 - i] *= i / fade
    w = wave.open(os.path.join(OUT, name + '.wav'), 'wb')
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(b''.join(struct.pack('<h', int(v * 32767)) for v in s))
    w.close()
    print('-> %s.wav  %.2fs  rms %d (cũ %d)' % (name, len(s) / SR, rms * g * 32767, target * 32767))


if __name__ == '__main__':
    for name in sys.argv[1:] or RECIPES:
        random.seed(name)
        write(name, RECIPES[name]())
