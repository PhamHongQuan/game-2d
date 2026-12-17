#!/bin/sh
# Kiểm tra kiểu toàn project bằng TypeScript đi kèm Cocos Creator. Không lỗi: in "OK", exit 0.
# Đổi COCOS_TSC nếu Cocos cài ở chỗ khác.
cd "$(dirname "$0")/.." || exit 1
TSC="${COCOS_TSC:-/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/Resources/resources/3d/engine/node_modules/typescript/lib/tsc.js}"
if [ ! -f "$TSC" ]; then echo "Không thấy tsc của Cocos: $TSC"; exit 2; fi
# lỗi trong khai báo của engine không liên quan, chỉ giữ lỗi của assets/
ERR=$(node "$TSC" -p tsconfig.json --noEmit 2>&1 | grep "^assets")
if [ -n "$ERR" ]; then echo "$ERR"; exit 1; fi
# luật project mà tsc không bắt: chữ UI không ngoặc, id/sprite/chiêu boss khớp, giới hạn any, độ dài file, dependency
OUT=$(python3 tools/check_project.py) || { echo "$OUT"; exit 1; }
# giá trị mặc định cho trang cấu hình game của admin, luôn lấy lại từ code
node --no-warnings tools/dump_config.mjs || exit 1
echo OK
