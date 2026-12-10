#!/bin/sh
# Đưa bản build Web Mobile lên nhánh web-dist để Coolify tự deploy.
# Cách dùng: build trong Cocos (Web Mobile, bật MD5 Cache) rồi chạy: sh tools/deploy-web.sh
# Nhánh web-dist chỉ chứa Dockerfile, nginx.conf và dist/, không lẫn vào lịch sử nhánh main.
set -e
cd "$(dirname "$0")/.."

# sh tools/deploy-web.sh --build: build Web Desktop bằng dòng lệnh Cocos rồi deploy luôn.
# macOS gọi thẳng app Cocos, Windows chạy trong Git Bash, Linux chạy bản Windows qua Wine.
# Cocos cài chỗ khác thì đặt COCOS_EXE. Nên đóng Cocos Creator đang mở project này trước khi build
if [ "$1" = "--build" ]; then
    BUILD_OPTS="platform=web-desktop;debug=false;md5Cache=true;sourceMaps=false"
    LOG=build/cocos-build.log
    mkdir -p build
    echo "Đang build Web Desktop bằng Cocos, mất khoảng 1 phút..."
    code=0
    case "$(uname -s)" in
        Darwin)
            EXE="${COCOS_EXE:-/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/MacOS/CocosCreator}"
            "$EXE" --project "$PWD" --build "$BUILD_OPTS" > "$LOG" 2>&1 || code=$? ;;
        MINGW*|MSYS*|CYGWIN*)
            EXE="${COCOS_EXE:-/c/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe}"
            "$EXE" --project "$(cygpath -w "$PWD")" --build "$BUILD_OPTS" > "$LOG" 2>&1 || code=$? ;;
        *)
            export WINEPREFIX="${WINEPREFIX:-$HOME/.wine-cocos}" WINEDEBUG=-all
            EXE="${COCOS_EXE:-C:\\ProgramData\\cocos\\editors\\Creator\\3.8.8\\CocosCreator.exe}"
            wine "$EXE" --project "$(winepath -w "$PWD")" --build "$BUILD_OPTS" > "$LOG" 2>&1 || code=$? ;;
    esac
    # Cocos trả 36 khi build thành công
    if [ "$code" != 36 ]; then
        echo "Build lỗi, mã $code. 30 dòng cuối của $LOG:"
        tail -30 "$LOG"
        exit 1
    fi
    echo "Build xong."
    rm -rf build/web-mobile
fi

# lấy bản build mới nhất trong build/web-mobile và build/web-desktop.
# --build dùng Web Desktop vì Cocos qua Wine không hiện Web Mobile; template ở build-templates/web-desktop là bản sao template mobile
SRC=$(dirname "$(ls -t build/web-mobile/index.html build/web-desktop/index.html 2>/dev/null | head -1)")
BRANCH=web-dist
WT=.deploy-web
[ -f "$SRC/index.html" ] || { echo "Chưa có build/web-mobile hay build/web-desktop. Build web trong Cocos trước."; exit 1; }
echo "Dùng bản build: $SRC"

git fetch -q origin "$BRANCH" 2>/dev/null || true
# nhánh web-dist chỉ giữ đúng 1 commit, mỗi lần deploy ghi đè: repo không phình theo số lần deploy.
# Dựng commit thẳng từ thư mục tạm bằng index riêng, không đụng nhánh hay worktree nào trên máy.
rm -rf "$WT"
mkdir -p "$WT"
cp -r "$SRC" "$WT/dist"
cp web/pwa/* "$WT/dist/"
cp web/Dockerfile web/nginx.conf "$WT/"
IDX="$(pwd)/.git/deploy-web-index"
rm -f "$IDX"
GIT_INDEX_FILE="$IDX" GIT_WORK_TREE="$WT" git add -A
TREE=$(GIT_INDEX_FILE="$IDX" git write-tree)
rm -f "$IDX"
rm -rf "$WT"
if git show-ref --quiet "refs/remotes/origin/$BRANCH" && [ "$TREE" = "$(git rev-parse "origin/$BRANCH^{tree}")" ]; then
    echo "Không có gì thay đổi."
else
    COMMIT=$(git commit-tree "$TREE" -m "web build $(date '+%Y-%m-%d %H:%M')")
    git push -q --force origin "$COMMIT:refs/heads/$BRANCH"
    echo "Đã đẩy lên $BRANCH. Coolify sẽ build lại nếu bật auto deploy."
fi
# nhánh web-dist cục bộ do bản script cũ tạo: xoá để lịch sử build cũ không nằm lại trong máy
git branch -D "$BRANCH" "$BRANCH-tmp" >/dev/null 2>&1 || true
git fetch -q --prune origin 2>/dev/null || true
