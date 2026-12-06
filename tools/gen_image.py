"""Tạo hình bằng Gemini API với key riêng trong .key (dòng API_GEMINI_KEY=...).

    python3 -I tools/gen_image.py --prompt "spirit wolf" --out art/single/wolf.png
    python3 -I tools/gen_image.py --prompt "..." --out art/single/x.png --ref art/single/wolf.png
    python3 -I tools/gen_image.py --prompt "..." --out art/single/x.png --art   # tự nối mẫu prompt STYLE.md

--ref dùng để giữ đúng style hiện có: ảnh tham chiếu không bị sửa, chỉ định hướng vẽ.

Model rẻ nhất là gemini-2.5-flash-image (mặc định). Đổi bằng --model.
Xong thì chạy: python3 -I tools/build_art.py
"""
import argparse
import base64
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY_FILES = [os.path.join(ROOT, '.key'), os.path.expanduser('~/.config/opencode/.key')]
API = 'https://generativelanguage.googleapis.com/v1beta/models'

DEFAULT_MODEL = 'gemini-2.5-flash-image'

# Cuối mọi prompt (art/STYLE.md)
STYLE_SUFFIX = ('pixel art, 32x32 sprite, top-down 3/4 view, chibi proportions, '
                '1px dark outline, limited palette, flat shading with 3 tones, '
                'light from top-left, plain solid background, no text, no watermark, '
                'original character design')


def read_key():
    for p in KEY_FILES:
        if not os.path.exists(p):
            continue
        for line in open(p, encoding='utf-8'):
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            if '=' in line:
                name, val = line.split('=', 1)
                if name.strip() in ('API_GEMINI_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY'):
                    return val.strip().strip('"\'')
            elif line.startswith(('AIza', 'AQ.')):
                return line
    sys.exit('Không tìm thấy API_GEMINI_KEY trong ' + ' hoặc '.join(KEY_FILES))


def ref_part(path):
    mime = mimetypes.guess_type(path)[0] or 'image/png'
    with open(path, 'rb') as f:
        data = base64.b64encode(f.read()).decode()
    return {'inlineData': {'mimeType': mime, 'data': data}}


def call(model, prompt, refs, aspect, key):
    parts = [{'text': prompt}] + [ref_part(p) for p in refs]
    body = {
        'contents': [{'role': 'user', 'parts': parts}],
        'generationConfig': {'responseModalities': ['IMAGE']},
    }
    if aspect:
        body['generationConfig']['imageConfig'] = {'aspectRatio': aspect}

    for attempt in (0, 1):
        req = urllib.request.Request(
            '%s/%s:generateContent' % (API, model),
            data=json.dumps(body).encode(),
            headers={'Content-Type': 'application/json', 'x-goog-api-key': key},
            method='POST')
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')
            # model cũ không nhận imageConfig -> thử lại không có nó
            if attempt == 0 and 'imageConfig' in body['generationConfig'] and e.code == 400:
                del body['generationConfig']['imageConfig']
                continue
            sys.exit('HTTP %s: %s' % (e.code, msg[:800]))
        except urllib.error.URLError as e:
            sys.exit('Không gọi được API: %s' % e.reason)


def save(resp, out):
    cands = resp.get('candidates') or []
    if not cands:
        fb = resp.get('promptFeedback', {})
        sys.exit('Không có kết quả. promptFeedback=%s' % json.dumps(fb, ensure_ascii=False)[:400])
    parts = (cands[0].get('content') or {}).get('parts') or []
    for p in parts:
        inline = p.get('inlineData') or p.get('inline_data')
        if inline and inline.get('data'):
            out_dir = os.path.dirname(os.path.abspath(out))
            os.makedirs(out_dir, exist_ok=True)
            raw = base64.b64decode(inline['data'])
            with open(out, 'wb') as f:
                f.write(raw)
            return out, len(raw)
    text = ' '.join(p.get('text', '') for p in parts).strip()
    sys.exit('Không có ảnh trong phản hồi. Model nói: %s' % (text[:500] or 'rỗng'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--prompt', required=True)
    ap.add_argument('--out', required=True, help='đường dẫn file ảnh, vd art/single/wolf.png')
    ap.add_argument('--model', default=DEFAULT_MODEL)
    ap.add_argument('--ref', action='append', default=[], help='ảnh tham chiếu, lặp lại được')
    ap.add_argument('--aspect', default=None, help='1:1, 16:9, 9:16, 4:3, 3:4')
    ap.add_argument('--art', action='store_true', help='nối mẫu prompt pixel art trong STYLE.md')
    ap.add_argument('--dry-run', action='store_true', help='chỉ in prompt, không gọi API')
    a = ap.parse_args()

    prompt = a.prompt.strip()
    if a.art:
        prompt = prompt.rstrip(' ,.') + ', ' + STYLE_SUFFIX
    if a.dry_run:
        print(prompt)
        return

    for p in a.ref:
        if not os.path.exists(p):
            sys.exit('Không thấy ảnh tham chiếu: ' + p)

    key = read_key()
    resp = call(a.model, prompt, a.ref, a.aspect, key)
    path, size = save(resp, a.out)
    print('đã lưu %s  %d KB  model=%s' % (path, size // 1024, a.model))


if __name__ == '__main__':
    main()
