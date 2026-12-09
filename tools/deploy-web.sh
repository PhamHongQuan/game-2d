#!/bin/sh
# Đưa bản build Web Mobile lên nhánh web-dist để Coolify tự deploy.
# Cách dùng: build trong Cocos (Web Mobile, bật MD5 Cache) rồi chạy: sh tools/deploy-web.sh
# Nhánh web-dist chỉ chứa Dockerfile, nginx.conf và dist/, không lẫn vào lịch sử nhánh main.
set -e
cd "$(dirname "$0")/.."
SRC=build/web-mobile
# Cocos chạy qua Wine không hiện Web Mobile; build Web Desktop dùng build-templates/web-desktop (bản sao template mobile)
[ -f "$SRC/index.html" ] || SRC=build/web-desktop
BRANCH=web-dist
WT=.deploy-web
[ -f "$SRC/index.html" ] || { echo "Chưa có build/web-mobile hay build/web-desktop. Build web trong Cocos trước."; exit 1; }
echo "Dùng bản build: $SRC"

git fetch origin "$BRANCH" 2>/dev/null || true
rm -rf "$WT"
git worktree prune
if git show-ref --quiet "refs/remotes/origin/$BRANCH"; then
    git worktree add -B "$BRANCH" "$WT" "origin/$BRANCH"
elif git show-ref --quiet "refs/heads/$BRANCH"; then
    git worktree add "$WT" "$BRANCH"
else
    git worktree add --detach "$WT"
    (cd "$WT" && git checkout --orphan "$BRANCH" && git rm -rfq .)
fi

rm -rf "$WT/dist"
cp -r "$SRC" "$WT/dist"
cp web/Dockerfile web/nginx.conf "$WT/"
cd "$WT"
git add -A
if git diff --cached --quiet; then
    echo "Không có gì thay đổi."
else
    git commit -qm "web build $(date '+%Y-%m-%d %H:%M')"
    git push -u origin "$BRANCH"
    echo "Đã đẩy lên $BRANCH. Coolify sẽ build lại nếu bật auto deploy."
fi
cd ..
git worktree remove --force "$WT"
