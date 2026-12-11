# Sao lưu database giữa Mac mini và máy Linux

## Tình trạng hiện tại

- **Mac mini là máy chính.** Chạy web, server, database bằng `docker-compose.yml`. Cloudflare Tunnel `mac-mini` nhận `game.` và `api.`.
- **Linux là máy dự phòng.** Tunnel `home-server` chỉ còn giữ `coolify.`. Dữ liệu cũ trên Linux bỏ, sẽ bị ghi đè bằng dữ liệu từ Mac.
- Mac tự sao lưu mỗi giờ vào `~/tutien-backup/`, giữ 48 bản. Nhật ký ở `~/tutien-backup/backup.log`.

> ⚠️ **Nguyên tắc:** lúc nào cũng chỉ **một** máy có route `game` và `api`. Hai máy cùng nhận người chơi thì database tách đôi, không gộp lại được.

Hai script dùng trong tài liệu này, chạy trên Mac, trong thư mục `game-2d`:

| Lệnh | Làm gì |
|---|---|
| `sh tools/backup-db.sh` | Sao lưu database của Mac ra `~/tutien-backup/` |
| `SSH_HOST=... PG_CONTAINER=... sh tools/backup-db.sh` | Kéo database **từ Linux** về Mac |
| `sh tools/restore-db.sh [file]` | Nạp bản sao lưu vào database **của Mac**, ghi đè |
| `SSH_HOST=... PG_CONTAINER=... sh tools/restore-db.sh [file]` | Nạp bản sao lưu vào database **của Linux**, ghi đè |

Bỏ trống `[file]` thì dùng bản mới nhất trong `~/tutien-backup/`.

---

## Phần 1. Chuẩn bị, chỉ làm một lần sau khi bật Linux

### 1.1. Trên Linux: cho user chạy docker không cần sudo

```
sudo usermod -aG docker $USER
```

Đăng xuất rồi đăng nhập lại. Kiểm tra: `docker ps` chạy được, không báo permission denied.

### 1.2. Trên Linux: tìm tên container Postgres

```
docker ps --format '{{.Names}}' | grep -i postgres
```

Ghi lại tên này, gọi là `<PG>`. Coolify đặt tên dạng chuỗi ngẫu nhiên, không đổi trừ khi xoá database tạo lại.

### 1.3. Trên Linux: xem IP trong mạng nhà

```
hostname -I
```

Lấy số đầu tiên, ví dụ `192.168.1.10`. Gọi `user@192.168.1.10` là `<LINUX>`.

### 1.4. Trên Mac: SSH vào Linux không cần mật khẩu

```
ssh-copy-id <LINUX>
ssh <LINUX> "docker ps" 
```

Lệnh thứ hai chạy được mà không hỏi mật khẩu là xong. Mac chưa có key thì `ssh-copy-id` báo lỗi, chạy `ssh-keygen -t ed25519` trước, Enter hết các câu hỏi.

### 1.5. Coolify: dùng chung JWT_SECRET với Mac

Trên Mac xem giá trị:

```
grep JWT_SECRET server/.env
```

Coolify → app server → **Environment Variables** → sửa `JWT_SECRET` cho giống hệt. Khác nhau thì khi chuyển máy, mọi người chơi bị đăng xuất.

### 1.6. Coolify: tắt app server

Coolify → app server → **Stop**. Máy dự phòng không cần chạy server, và tắt đi để lúc nạp dữ liệu không có gì ghi vào database. **Database thì để chạy.**

---

## Phần 2. Đẩy dữ liệu từ Mac sang Linux

Chạy trên Mac:

```
cd "/Users/hongquan/demo/tu tiên/game-2d"
sh tools/backup-db.sh
SSH_HOST=<LINUX> PG_CONTAINER=<PG> sh tools/restore-db.sh
```

Thấy dòng *"Xong. Máy dự phòng đã có dữ liệu"* là được. Vài dòng `NOTICE` hoặc `does not exist, skipping` là vô hại.

✅ **Kiểm tra** số tài khoản hai bên bằng nhau:

```
docker compose exec -T db psql -U postgres -d tutien -tAc "select count(*) from users"
ssh <LINUX> "docker exec <PG> psql -U postgres -d postgres -tAc 'select count(*) from users'"
```

### Đẩy tự động mỗi giờ

Để bản trên Linux luôn mới, thay dòng cron sao lưu cũ trên Mac. Chạy `crontab -e`, xoá dòng `backup-db.sh` cũ, thêm, viết trên một dòng:

```
0 * * * * PATH=/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin sh "/Users/hongquan/demo/tu tiên/game-2d/tools/backup-db.sh" >> "$HOME/tutien-backup/backup.log" 2>&1 && SSH_HOST=<LINUX> PG_CONTAINER=<PG> sh "/Users/hongquan/demo/tu tiên/game-2d/tools/restore-db.sh" >> "$HOME/tutien-backup/backup.log" 2>&1
```

Linux tắt thì phần đẩy báo lỗi trong `backup.log`, phần sao lưu trên Mac vẫn chạy bình thường.

---

## Phần 3. Khi Mac hỏng: cho Linux chạy thay

1. Nếu Mac còn chạy được lệnh thì đẩy lần cuối như Phần 2. Không thì Linux dùng bản đẩy gần nhất.
2. Coolify → app server → **Start**. Chờ chấm xanh, mở `https://coolify.hquanpham.id.vn` nếu ở xa.
3. Cloudflare → **DNS → Records** → sửa Target của `game` và `api` thành `<ID tunnel home-server>.cfargotunnel.com`, giữ Proxied. ID lấy ở Zero Trust → Networks → Tunnels → home-server.
4. Thêm route trong tunnel home-server nếu chưa có: `game` và `api` cùng trỏ `http://localhost:80`, vì Linux đi qua proxy của Coolify.
5. Kiểm tra bằng điện thoại 4G: `https://api.hquanpham.id.vn/health` ra `{"ok":true}`.

Từ lúc này Linux là máy chính. Muốn Mac giữ bản sao thì đổi cron trên Mac thành kéo về:

```
0 * * * * PATH=/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin SSH_HOST=<LINUX> PG_CONTAINER=<PG> sh "/Users/hongquan/demo/tu tiên/game-2d/tools/backup-db.sh" >> "$HOME/tutien-backup/backup.log" 2>&1
```

---

## Phần 4. Chuyển về Mac làm máy chính

1. Coolify → app server → **Stop**.
2. Trên Mac kéo dữ liệu về rồi nạp:
   ```
   SSH_HOST=<LINUX> PG_CONTAINER=<PG> sh tools/backup-db.sh
   sh tools/restore-db.sh
   ```
3. Cloudflare → DNS → sửa Target của `game` và `api` về `<ID tunnel mac-mini>.cfargotunnel.com`.
4. Trả cron trên Mac về như Phần 2.

---

## Gặp lỗi

| Hiện tượng | Cách sửa |
|---|---|
| `Permission denied (publickey)` | Làm lại 1.4 |
| `permission denied ... docker.sock` | Làm lại 1.1, nhớ đăng xuất đăng nhập lại |
| `No such container` | Tên `<PG>` sai, xem lại 1.2 |
| `Không thấy file sao lưu` | Chưa có bản nào trong `~/tutien-backup/`, chạy `sh tools/backup-db.sh` |
| Restore treo lâu | App server trên Linux chưa Stop, đang giữ bảng. Làm 1.6 rồi chạy lại |
| Sau khi chuyển máy, người chơi bị đăng xuất | Hai máy khác `JWT_SECRET`, làm lại 1.5 |
| Trang báo lỗi 1033 | DNS trỏ vào tunnel của máy đang tắt. Sửa Target như Phần 3 hoặc 4 |

---

## Prompt cho AI

Mở Claude Code trong thư mục `game-2d` **trên Mac**, dán đoạn dưới. Thay `<LINUX>` nếu đã biết, không thì để AI hỏi.

```
Máy Linux dự phòng vừa bật lại. Đọc BACKUP.md rồi làm Phần 1 và Phần 2 để đẩy database từ Mac sang Linux.

- Mac là máy chính, đang nhận người chơi. Không đổi route Cloudflare, không dừng docker compose trên Mac.
- Linux là máy dự phòng, địa chỉ SSH: <LINUX>. Dữ liệu cũ trên Linux bỏ được, ghi đè thoải mái.
- Việc cần sudo trên Linux hoặc thao tác trên giao diện Coolify, Cloudflare thì đưa tôi lệnh hoặc các bước để tôi tự làm, chờ tôi báo xong rồi làm tiếp.
- Trước khi restore sang Linux, xác nhận app server trong Coolify đã Stop và JWT_SECRET hai máy giống nhau.
- Xong thì kiểm tra số tài khoản hai bên bằng nhau như BACKUP.md hướng dẫn, rồi hỏi tôi có muốn đổi cron sang đẩy tự động mỗi giờ không.
- Không in JWT_SECRET hay mật khẩu ra màn hình, chỉ so sánh.
```
