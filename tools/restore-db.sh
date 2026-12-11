#!/bin/sh
# Nạp bản sao lưu vào database, ghi đè toàn bộ dữ liệu đang có ở đó.
#   sh tools/restore-db.sh [file.dump]
#       nạp vào docker-compose.yml trên máy này rồi chạy game
#   SSH_HOST=user@ip PG_CONTAINER=<tên container postgres> sh tools/restore-db.sh [file.dump]
#       đẩy sang máy dự phòng chạy Coolify. Nên Stop app server trong Coolify trước
# Bỏ trống file thì lấy bản mới nhất trong ~/tutien-backup. Nhận cả file .dmp Coolify sao lưu lên R2.
set -e
cd "$(dirname "$0")/.."
FILE="${1:-$(ls -t "${BACKUP_DIR:-$HOME/tutien-backup}"/*.dump 2>/dev/null | head -1)}"
[ -f "$FILE" ] || { echo "Không thấy file sao lưu."; exit 1; }
echo "Nạp $FILE"

if [ -n "$SSH_HOST" ]; then
    : "${PG_CONTAINER:?Thiếu PG_CONTAINER, xem bằng: docker ps | grep postgres}"
    ssh -o BatchMode=yes "$SSH_HOST" \
        "docker exec -i $PG_CONTAINER pg_restore -U postgres -d postgres --clean --if-exists --no-owner" < "$FILE"
    echo "Xong. Máy dự phòng đã có dữ liệu, chưa nhận người chơi nào."
    exit 0
fi

# dừng server để không ai ghi vào lúc đang nạp
docker compose stop server 2>/dev/null || true
docker compose up -d --wait db
docker compose exec -T db pg_restore -U postgres -d tutien --clean --if-exists --no-owner < "$FILE"
docker compose up -d --build --wait
curl -sf localhost:8080/health && echo
echo "Xong. Giờ chuyển route game và api trên Cloudflare Tunnel về máy này."
