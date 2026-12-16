"""Chụp màn hình preview Cocos để review UI.

python3 shot.py OUT.png [--size 1280x720] [--wait 2.5] [--click "THIÊN BẢNG" --click "Thí luyện tuần"] [--port 7456]

Mở http://localhost:PORT bằng Chrome headless, đợi game nạp xong, bấm "Chơi không cần đăng nhập" nếu gặp màn đăng nhập,
rồi bấm lần lượt các nút theo chữ trên nút và chụp. In ra toàn bộ chữ đang hiện để soát lời văn.
Kích thước dọc như 450x900 cho ra bố cục điện thoại.
"""
import argparse, asyncio, base64, json, shutil, subprocess, sys, tempfile, time, urllib.request

try:
    import websockets
except ImportError:
    sys.exit('Cần python websockets: pip install websockets')

JS = r"""
(async (clicks, wait) => {
  const sleep = t => new Promise(r => setTimeout(r, t));
  const labels = () => { const a = []; const w = n => { if (!n.activeInHierarchy) return;
    const l = n.getComponent('cc.Label'); if (l && l.string.trim()) a.push(l); n.children.forEach(w); };
    if (cc.director.getScene()) w(cc.director.getScene()); return a; };
  const click = txt => { for (const l of labels()) { if (l.string.trim() !== txt) continue; let n = l.node;
    while (n) { if (n.hasEventListener && n.hasEventListener('touch-end')) {
      n.emit('touch-end', { propagationStopped: false, getLocation() { return cc.v2(0, 0); }, getUILocation() { return cc.v2(0, 0); } });
      return true; } n = n.parent; } } return false; };
  const t0 = Date.now();
  // đợi qua màn loading: tới khi có màn đăng nhập hoặc màn chọn nhân vật
  while (Date.now() - t0 < 120000) {
    const s = labels().map(l => l.string.trim());
    if (s.includes('BẮT ĐẦU TU LUYỆN')) break;
    const g = s.find(x => /không cần đăng nhập/i.test(x)); if (g) click(g);
    await sleep(1000);
  }
  const log = [];
  for (const c of clicks) { await sleep(800); log.push(c + ': ' + (click(c) ? 'ok' : 'KHÔNG THẤY')); }
  await sleep(wait * 1000);
  return { log, text: labels().map(l => l.string) };
})
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('--size', default='1280x720')
    ap.add_argument('--click', action='append', default=[])
    ap.add_argument('--port', type=int, default=7456)
    ap.add_argument('--wait', type=float, default=2.5, help='giây chờ sau lần bấm cuối, trước khi chụp')
    a = ap.parse_args()
    W, H = (int(v) for v in a.size.lower().split('x'))
    try:
        urllib.request.urlopen(f'http://localhost:{a.port}/', timeout=3)
    except Exception:
        sys.exit(f'Preview không chạy ở cổng {a.port}: mở Cocos Creator và bấm Preview trước')
    chrome = shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')
    if not chrome:
        sys.exit('Không thấy Chrome')
    prof = tempfile.mkdtemp(prefix='uireview-')
    p = subprocess.Popen([chrome, '--headless=new', '--remote-debugging-port=9334', f'--user-data-dir={prof}',
                          f'--window-size={W},{H}', '--mute-audio', 'about:blank'],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        tabs = None
        for _ in range(50):
            try:
                tabs = json.load(urllib.request.urlopen('http://127.0.0.1:9334/json'))
                break
            except Exception:
                time.sleep(0.2)
        ws_url = [t for t in tabs if t['type'] == 'page'][0]['webSocketDebuggerUrl']

        async def run():
            async with websockets.connect(ws_url, max_size=50_000_000) as ws:
                n = [0]

                async def cmd(m, **pa):
                    n[0] += 1
                    await ws.send(json.dumps({'id': n[0], 'method': m, 'params': pa}))
                    while True:
                        r = json.loads(await ws.recv())
                        if r.get('id') == n[0]:
                            return r
                await cmd('Emulation.setDeviceMetricsOverride', width=W, height=H, deviceScaleFactor=1, mobile=False)
                await cmd('Page.navigate', url=f'http://localhost:{a.port}/')
                for _ in range(60):
                    await asyncio.sleep(1)
                    r = await cmd('Runtime.evaluate', expression='typeof cc!=="undefined" && !!cc.director', returnByValue=True)
                    if r.get('result', {}).get('result', {}).get('value'):
                        break
                r = await cmd('Runtime.evaluate', expression=f'({JS})({json.dumps(a.click)}, {a.wait})', awaitPromise=True, returnByValue=True)
                res = r.get('result', {})
                if 'exceptionDetails' in res:
                    print('Lỗi JS:', res['exceptionDetails'].get('text'))
                v = res.get('result', {}).get('value') or {}
                for line in v.get('log', []):
                    print('bấm', line)
                print('--- chữ đang hiện ---')
                for t in v.get('text', []):
                    print(t.replace('\n', ' / '))
                shot = await cmd('Page.captureScreenshot', format='png')
                open(a.out, 'wb').write(base64.b64decode(shot['result']['data']))
                print('ảnh:', a.out)
        asyncio.run(run())
    finally:
        p.kill()
        shutil.rmtree(prof, ignore_errors=True)


if __name__ == '__main__':
    main()
