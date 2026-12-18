#!/bin/sh
# Kiểm tra kiểu toàn project bằng TypeScript đi kèm Cocos Creator. Không lỗi: in "OK", exit 0.
# Đổi COCOS_TSC nếu Cocos cài ở chỗ khác.
cd "$(dirname "$0")/.." || exit 1
TSC="${COCOS_TSC:-/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/Resources/resources/3d/engine/node_modules/typescript/lib/tsc.js}"
CONF=tsconfig.json
TMP=""
# Linux: Cocos chạy trong Wine. tsconfig của project trỏ cc sang đường dẫn Windows nên dùng tsconfig tạm trỏ vào engine
WINE_ENGINE="$HOME/.wine-cocos/drive_c/ProgramData/cocos/editors/Creator/3.8.8/resources/resources/3d/engine"
if [ ! -f "$TSC" ] && [ -z "$COCOS_TSC" ] && [ -f "$WINE_ENGINE/node_modules/typescript/lib/tsc.js" ]; then
    TSC="$WINE_ENGINE/node_modules/typescript/lib/tsc.js"
    TMP=$(mktemp -d)
    trap 'rm -rf "$TMP"' EXIT
    cat > "$TMP/tsconfig.json" <<EOF
{
  "compilerOptions": { "target": "ES2015", "module": "ES2015", "strict": false, "experimentalDecorators": true, "isolatedModules": true,
    "moduleResolution": "node", "noEmit": true, "skipLibCheck": true, "types": [] },
  "files": ["$WINE_ENGINE/bin/.declarations/cc.d.ts", "$WINE_ENGINE/@types/jsb.d.ts", "$PWD/temp/declarations/cc.custom-macro.d.ts", "$PWD/temp/declarations/cc.env.d.ts"],
  "include": ["$PWD/assets/**/*.ts"]
}
EOF
    CONF="$TMP/tsconfig.json"
fi
if [ ! -f "$TSC" ]; then echo "Không thấy tsc của Cocos: $TSC"; exit 2; fi
# không có node thì mượn Electron của VS Code chạy như node
run_node() {
    if command -v node >/dev/null 2>&1; then node "$@"
    elif [ -x /usr/share/code/code ]; then ELECTRON_RUN_AS_NODE=1 /usr/share/code/code "$@"
    else echo "Không thấy node để chạy tsc" >&2; return 2; fi
}
# lỗi trong khai báo của engine không liên quan, chỉ giữ lỗi của assets/
ERR=$(run_node "$TSC" -p "$CONF" --noEmit 2>&1 | grep "assets/" | sed "s|^$PWD/||")
if [ -n "$ERR" ]; then echo "$ERR"; exit 1; fi
# luật project mà tsc không bắt: chữ UI không ngoặc, id/sprite/chiêu boss khớp, giới hạn any, độ dài file, dependency
OUT=$(python3 tools/check_project.py) || { echo "$OUT"; exit 1; }
# giá trị mặc định cho trang cấu hình game của admin, luôn lấy lại từ code
run_node --no-warnings tools/dump_config.mjs || exit 1
echo OK
