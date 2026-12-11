#!/bin/sh
# Sao lưu database về ~/tutien-backup, giữ 48 bản mới nhất.
#   sh tools/backup-db.sh
#       máy này là máy chính: lấy từ docker-compose.yml trên máy này
#   SSH_HOST=user@ip PG_CONTAINER=<tên container postgres> sh tools/backup-db.sh
#       máy chính là máy khác chạy Coolify: kéo về qua SSH
# Đặt lịch mỗi giờ: crontab -e, thêm dòng
#   0 * * * * PATH=/usr/local/bin:/opt/homebrew/bin:$PATH sh "/đường/dẫn/game-2d/tools/backup-db.sh"
set -e
cd "$(dirname "$0")/.."
DIR="${BACKUP_DIR:-$HOME/tutien-backup}"
mkdir -p "$DIR"
OUT="$DIR/$(date +%F-%H%M).dump"
# ghi ra file tạm để lỗi giữa chừng không để lại bản hỏng
if [ -z "$SSH_HOST" ]; then
    docker compose exec -T db pg_dump -U postgres -Fc tutien > "$OUT.tmp"
else
    : "${PG_CONTAINER:?Thiếu PG_CONTAINER, xem bằng: docker ps | grep postgres}"
    # database của Coolify tên postgres
    ssh -o BatchMode=yes "$SSH_HOST" "docker exec $PG_CONTAINER pg_dump -U postgres -Fc postgres" > "$OUT.tmp"
fi
mv "$OUT.tmp" "$OUT"
ls -t "$DIR"/*.dump | tail -n +49 | xargs rm -f
echo "Đã lưu $OUT"
