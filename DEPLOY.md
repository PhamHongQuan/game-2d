# Hướng dẫn đưa game lên mạng

Tài liệu này viết cho người **chưa từng deploy**. Cứ làm lần lượt từ trên xuống, mỗi bước đều có cách kiểm tra xem đã đúng chưa. Hết bước này mới sang bước sau.

- **`example.com` là domain giả.** Chỗ nào thấy `example.com` thì thay bằng domain thật của bạn.
- Các ô **💡 Hiểu thêm** giải thích *tại sao* phải làm vậy. Đọc lướt cũng được, nhưng đọc kỹ thì lần sau tự xử lý được lỗi.
- Các ô **⚠️ Dễ vướng** là chỗ đã từng làm sai khi làm thật. Đọc trước khi bấm.
- Giao diện Coolify và Cloudflare đổi thường xuyên. Tài liệu ghi theo **Coolify v4.7** và Cloudflare cuối năm 2026. Thấy tên nút khác một chút thì tìm nút có ý nghĩa tương tự.

---

## Phần 0. Hiểu nhanh trước khi làm

### Sẽ có 3 "chương trình" chạy trên máy bạn

| Tên | Nó là gì | Người chơi truy cập ở |
|---|---|---|
| **web** | Chứa file game sau khi build bằng Cocos. Trình duyệt tải game từ đây. | `https://game.example.com` |
| **server** | "Bộ não" phía sau: đăng nhập, lưu save, bảng xếp hạng. Code nằm trong thư mục `server/`. | `https://api.example.com`, game tự gọi, người chơi không mở trực tiếp |
| **database** | Nơi cất dữ liệu: tài khoản, save, kết quả các ván. Chỉ server được nói chuyện với nó. | Không ai ngoài server truy cập được |

### Các công cụ tham gia

- **Docker**: đóng gói mỗi chương trình thành một "hộp" (gọi là container) chạy độc lập. Bạn không cần biết dùng Docker, Coolify lo hết.
- **Coolify**: một trang quản lý chạy trên máy bạn. Bạn bấm chuột trên giao diện web, Coolify tự lấy code từ GitHub, đóng hộp và chạy.
- **GitHub**: nơi để code. Coolify lấy code từ đây.
- **Cloudflare**: đứng giữa người chơi và máy bạn. Nó cấp HTTPS (ổ khoá trên trình duyệt), giấu IP nhà bạn, và tạo một "đường hầm" (tunnel) từ Internet về máy bạn. Nhờ đường hầm này, bạn **không cần mở port trên modem** và **không cần IP tĩnh**.

### Đường đi của một người chơi

```
Người chơi gõ game.example.com
        │
        ▼
   Cloudflare  ──── đường hầm ────►  máy nhà bạn
                                          │
                                          ▼
                                 proxy của Coolify (cổng 80)
                                      ├─► web      (trả file game)
                                      └─► server   (đăng nhập, save, xếp hạng)
                                             └─► database
```

> 💡 **Hiểu thêm: vì sao không cần mở port?**
> Bình thường muốn người ngoài vào máy nhà thì phải mở port trên modem, và IP nhà phải cố định. Đường hầm làm ngược lại: chương trình `cloudflared` trên máy bạn **tự gọi ra** Cloudflare và giữ kết nối đó. Khi có người vào `game.example.com`, Cloudflare gửi yêu cầu ngược vào qua kết nối có sẵn. Modem chỉ thấy máy bạn đang "đi ra" Internet như lướt web bình thường, nên không phải mở gì.

> 💡 **Hiểu thêm: cổng 80 và cổng 8000 khác nhau thế nào?**
> Coolify có hai thứ chạy trên máy:
> - **Cổng 8000** là **trang quản trị** Coolify, nơi bạn bấm Deploy. Chỉ bạn dùng.
> - **Cổng 80** là **proxy** (tên là Traefik). Nó nhìn tên miền trong yêu cầu để chuyển đi đúng chỗ: `game.` sang container web, `api.` sang container server. Người chơi đi vào cổng này.
>
> Vì vậy đường hầm luôn trỏ về `localhost:80`, không bao giờ trỏ về 8000. Trỏ về 8000 là để lộ trang quản trị ra Internet.

---

## Phần 1. Chuẩn bị

Đánh dấu từng mục trước khi bắt đầu:

- [ ] Một máy chạy **Linux Mint**, Ubuntu hoặc Debian, bật **24/24**. Máy tắt thì game cũng tắt. Nên có tối thiểu 2 GB RAM và 30 GB ổ trống.
- [ ] Máy đó có Internet và bạn có quyền `sudo` (gõ được lệnh quản trị).
- [ ] Đã có **domain** và đăng nhập được trang quản lý của nơi bán domain (Mắt Bão, PA, Tenten, iNET, Namecheap...).
- [ ] Có tài khoản **GitHub** và code game đã push lên repo `game-2d`.
- [ ] Tạo tài khoản **Cloudflare** miễn phí tại cloudflare.com.

---

## Phần 2. Cài Coolify

Làm trên máy sẽ chạy game.

### 2.1. Chuẩn bị riêng cho Linux Mint

Máy ngủ thì game cũng sập, nên làm các việc sau:

1. **Tắt chế độ ngủ:** mở menu → **Power Management**. Ở cột Khi cắm điện, chỉnh **Suspend when inactive for** thành **Never**. Tắt màn hình thì không sao, chỉ đừng cho máy ngủ.
2. **Laptop: gập nắp không được ngủ.** Cũng trong Power Management, mục **When the lid is closed**, chọn **Do nothing** cho lúc cắm điện. Mặc định là Suspend: gập nắp là game sập.
3. **Không cần đăng nhập vẫn chạy:** Docker, Coolify và đường hầm Cloudflare đều tự chạy khi máy bật, kể cả khi đang ở màn hình đăng nhập. Không cần bật Auto login.
4. **Tự bật lại sau khi mất điện** (máy bàn): vào BIOS (thường bấm `F2` hoặc `Del` lúc máy vừa bật), tìm mục **Restore on AC Power Loss** hoặc **AC Back**, chọn **Power On**. Mỗi hãng đặt tên khác nhau, không tìm thấy thì bỏ qua.

Lưu ý thêm:

- **Đừng cài Docker Desktop.** Nếu từng cài Docker qua Software Manager hoặc snap, hãy gỡ đi trước. Script của Coolify sẽ tự cài đúng bản.
- Script cài Coolify sẽ cài thêm **OpenSSH server**; Coolify cần nó để điều khiển chính máy này. Máy nằm sau modem nhà nên người ngoài không vào được cổng này.
- Coolify chiếm các cổng `80`, `443`, `8000`, `8080`, `6001` và `6002`. Phần mềm khác đang dùng các cổng này thì phải tắt đi.

### 2.2. Chạy lệnh cài

1. Mở Terminal, dán lệnh sau rồi Enter. Nhập mật khẩu máy nếu được hỏi:

   ```
   curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash
   ```

   Lệnh chạy khoảng 2 đến 5 phút. Nó tự cài cả Docker.

2. Khi xong, mở trình duyệt **trên chính máy đó** và vào `http://localhost:8000`.
3. Tạo tài khoản quản trị: email và mật khẩu. **Ghi lại mật khẩu này.**
4. Coolify hỏi chọn server: chọn **localhost** (chính máy này).

✅ **Kiểm tra:** vào `http://localhost:8000` thấy Dashboard, mục **Servers** có `localhost` chấm xanh **Ready**.

---

## Phần 3. Chuyển domain về Cloudflare

Cloudflare bản miễn phí chỉ tạo được đường hầm cho domain mà nó quản lý toàn bộ, nên **không có cách nào chỉ chuyển riêng subdomain**.

> 💡 **Hiểu thêm: nameserver và bản ghi DNS**
> - **Nameserver** là "tổng đài" trả lời câu hỏi *"domain này ở IP nào?"*. Nơi bán domain ghi lại tổng đài nào đang phụ trách domain của bạn.
> - **Bản ghi DNS** là danh bạ bên trong tổng đài: `@` trỏ về IP nào, `www` trỏ về đâu, email đi đâu...
>
> Đổi nameserver sang Cloudflare nghĩa là đổi tổng đài. Danh bạ ở tổng đài cũ **không tự chuyển theo**, nên phải chép sang trước, nếu không website cũ sẽ chết.

### 3.1. Thêm domain vào Cloudflare

1. Đăng nhập Cloudflare, bấm **Add a domain**, nhập domain, chọn gói **Free**.
2. Cloudflare tự quét và nhập các bản ghi nó tìm được.

> ⚠️ **Dễ vướng: Cloudflare quét ra cả trăm bản ghi rác.**
> Nếu domain đang dùng nameserver kiểu Vercel, Netlify..., các dịch vụ này trả lời *mọi* subdomain (gọi là wildcard). Cloudflare đoán thử hàng trăm tên phổ biến và tên nào cũng "có", nên nhập gần 200 dòng, đến mức báo *"used 197 of 200 DNS records"*.
>
> **Cách xử lý:** vào **DNS → Records**, tick ô ở dòng tiêu đề để chọn hết, bấm **Delete**, lặp lại tới khi sạch. Rồi chỉ tạo lại những dòng thật sự cần. Lúc này nameserver chưa đổi nên xoá gì trên Cloudflare cũng không ảnh hưởng website đang chạy.

### 3.2. Tạo lại các bản ghi cần thiết

Trước khi đổi, xem domain đang có bản ghi gì. Gõ trong Terminal, thay `example.com`:

```
for t in A AAAA CNAME MX TXT; do echo "== $t"; dig +short $t example.com; done
dig +short www.example.com
```

- Không có dòng **MX** và **TXT** nghĩa là domain không dùng email, không cần chép.
- Website chính trên **Vercel** thì chỉ cần 2 dòng:

| Type | Name | Content | Proxy status |
|---|---|---|---|
| A | `@` | `216.198.79.1` | **DNS only** (đám mây xám) |
| CNAME | `www` | `cname.vercel-dns.com` | **DNS only** (đám mây xám) |

Website ở nơi khác thì chép đúng IP hoặc CNAME mà nơi đó hướng dẫn.

- **Không** chép bản ghi `game`, `api`: Phần 4 sẽ tự tạo.
- **Không** chép bản ghi `CAA`: nó có thể chặn Cloudflare cấp chứng chỉ HTTPS.

> ⚠️ **Dễ vướng:**
> - Ô IPv4 báo *"Enter a valid IPv4 address"*: thường do copy dính dấu cách hoặc dấu `` ` ``, hoặc đang bật bộ gõ tiếng Việt. Gõ tay, chuyển bàn phím sang EN.
> - Bản ghi của Vercel **phải để xám**. Để cam thì Cloudflare và Vercel cùng làm HTTPS, trang bị lỗi chuyển hướng vòng lặp.
> - Trang Overview của Cloudflare có nút cam **"Proxy DNS records"**. **Đừng bấm**: nó bật cam cho mọi bản ghi.

### 3.3. Đổi nameserver

1. Cloudflare đưa ra **2 nameserver** dạng `xxx.ns.cloudflare.com`, `yyy.ns.cloudflare.com`.
2. Mở trang quản lý domain ở nơi bạn mua. Tìm mục **Nameserver** (có nơi gọi là *Máy chủ tên miền*, *Cập nhật DNS*). Mục này **khác** mục *Bản ghi DNS*.
3. Xoá nameserver cũ, nhập 2 cái của Cloudflare, lưu lại.

✅ **Kiểm tra:**

```
dig +short NS example.com @1.1.1.1
```

Ra 2 nameserver của Cloudflare là đổi xong. Trong Cloudflare, trang **Overview** của domain hiện *"Your domain is now protected by Cloudflare"*. Lúc đó nút **Check nameservers** tự ẩn đi, không cần tìm.

> 💡 **Hiểu thêm: vì sao máy mình vẫn thấy kết quả cũ?**
> Mỗi câu trả lời DNS có hạn dùng gọi là **TTL**. Modem nhà và trình duyệt nhớ câu trả lời cũ tới khi hết hạn, có khi vài giờ. Hỏi thẳng tổng đài công cộng như `@1.1.1.1` hay `@8.8.8.8` thì thấy kết quả mới ngay. Đổi nameserver xong mà trên máy mình chưa thấy thay đổi, thường là do bộ nhớ này, không phải làm sai. Cách gỡ xem Phần 12.

---

## Phần 4. Tạo đường hầm Cloudflare Tunnel

1. Trong Cloudflare, mở **Zero Trust**. Lần đầu vào, nó bắt chọn gói: chọn **Free ($0)**. Có thể phải nhập thẻ hoặc Apple Pay để xác minh; gói Free không bị trừ tiền, chỉ đừng bấm nâng gói.
2. Vào **Networks → Tunnels**, bấm **Create Tunnel**, loại **Cloudflared**, đặt tên ví dụ `home-server`.
3. Chọn hệ điều hành **Debian**, kiến trúc **64-bit**. Cloudflare hiện lệnh `sudo cloudflared service install <token>`.

   Trên **Linux Mint**, kho phần mềm thường không nhận, nên cài bằng file `.deb` rồi mới chạy lệnh của Cloudflare:

   ```
   curl -L -o cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
   sudo dpkg -i cloudflared.deb
   sudo cloudflared service install <token>
   ```

   `<token>` là chuỗi dài sau chữ `install`. **Token là chìa khoá của đường hầm**: ai có nó là gắn được máy của họ vào đường hầm của bạn. Đừng dán ở chỗ công khai. Lỡ lộ thì vào tunnel, bấm **Refresh token**.

✅ **Kiểm tra:** trang **Networks → Tunnels** có dòng tunnel với Status **Healthy**. Trên máy:

```
systemctl is-active cloudflared
```

ra `active`.

### 4.1. Thêm route cho `game` và `api`

Bấm vào tên tunnel → tab **Routes** → **Add route** → **Published application**:

| Ô | Route 1 | Route 2 |
|---|---|---|
| Subdomain | `game` | `api` |
| Domain | domain của bạn | domain của bạn |
| Path | để trống | để trống |
| Service URL | `http://localhost:80` | `http://localhost:80` |

> ⚠️ **Dễ vướng:** giao diện mới không còn ô chọn *Type*, nên **Service URL phải ghi cả `http://`**: `http://localhost:80`, không phải `localhost:80`.

Cloudflare tự tạo bản ghi DNS cho `game` và `api`, không cần thêm tay. Nếu trước đó lỡ tạo bản ghi `game` hoặc `api` trong DNS thì xoá đi, nếu không Cloudflare báo trùng.

✅ **Kiểm tra:** mở `https://game.example.com` bằng **điện thoại dùng 4G**. Thấy **404** hoặc **no available server** là **đúng**: đường hầm đã thông, chỉ là chưa có game.

---

## Phần 5. Cho Coolify đọc code trên GitHub

Coolify cần quyền đọc repo, kể cả repo private. Cách gọn nhất là tạo một **GitHub App** riêng cho Coolify.

1. Coolify: menu trái **Integrations** → **Sources** → **+ Add** → GitHub App.
   - **Name:** chữ không dấu, không khoảng trắng, ví dụ `van-yeu-sinh-ton-coolify`. Tên này phải chưa ai dùng trên GitHub.
   - **Organization:** để trống (dùng tài khoản cá nhân).
   - **System wide**, **GitHub Actions runners**: không tick. **Pull request previews**: bỏ tick.
   - Bấm **Continue**.
2. Trang tiếp theo: các ô để mặc định, bấm **Register With GitHub**.
3. GitHub mở ra, bấm **Create GitHub App**.

> ⚠️ **Dễ vướng: GitHub chuyển về một trang quay mãi không vào.**
> GitHub trả bạn về Coolify qua địa chỉ dạng `http://<IP nhà>:8000/webhooks/source/github/redirect?code=...`. Modem không mở cổng 8000 nên trang treo.
> **Cách gỡ:** bấm vào thanh địa chỉ, **đổi phần IP thành `localhost`**, giữ nguyên toàn bộ phần sau, rồi Enter. Mã `code` chỉ dùng được khoảng 1 giờ, nên làm ngay.

4. Về tới Coolify, trang báo *Repository access has not been installed yet*. Bấm **Install Repositories** → chọn tài khoản → **Only select repositories** → chọn `game-2d` → **Install**.
5. GitHub lại chuyển về IP nhà và treo: sửa thành `localhost` y như trên. Nếu thanh địa chỉ vẫn là link GitHub, mở tab Coolify và bấm F5.

✅ **Kiểm tra:** trong **Integrations → Sources**, GitHub App không còn dòng vàng *Setup incomplete*. Trên GitHub, trang `https://github.com/settings/installations` có app của bạn.

---

## Phần 6. Tạo database

1. Coolify: **Projects** → **+**, đặt tên project. Mở project, chọn môi trường **production**.
2. **+ New** → **PostgreSQL** → bản **17**.
3. **Không** bật *Make it publicly available*. Database chỉ cần server đọc được.
4. Bấm **Start**. Log hiện *"Your kernel does not support memory swappiness"* là cảnh báo vô hại.
5. Tab **General**, tìm ô **Postgres URL (internal)**, copy ra Notepad. Nó có dạng:

   ```
   postgres://postgres:<mật khẩu>@<tên container>:5432/postgres
   ```

   Phải lấy ô **internal**: phần sau `@` là tên container, không phải `localhost` hay IP. Trong URL có mật khẩu database, đừng gửi cho ai.

✅ **Kiểm tra:** database có chấm xanh **Running**.

6. Tab **Backups** → **+ Add**, Frequency ghi `0 20 * * *`.

> 💡 **Hiểu thêm:** dòng `0 20 * * *` là lịch kiểu *cron*: phút 0, giờ 20, mọi ngày. Coolify tính giờ theo **UTC**, chậm hơn giờ Việt Nam 7 tiếng, nên 20:00 UTC là **3 giờ sáng** ở Việt Nam. Bản backup *Local only* nằm cùng ổ cứng với database: hỏng ổ là mất cả hai. Sau này nên nối thêm S3, Cloudflare R2 có 10 GB miễn phí.

> 💡 **Hiểu thêm: vì sao gọi database bằng tên container?**
> Mọi container Coolify tạo ra nằm chung một mạng riêng tên `coolify`. Trong mạng đó, container gọi nhau bằng tên như gọi tên người trong phòng. Database không mở ra ngoài nên người ngoài không chạm tới được.

---

## Phần 7. Chạy server

### 7.1. Tạo mã bí mật

Server cần một chuỗi ngẫu nhiên dài để ký vé đăng nhập. Gõ trong Terminal:

```
openssl rand -base64 48
```

Copy kết quả ra Notepad.

> 💡 **Hiểu thêm:** khi người chơi đăng nhập, server phát một "vé" (token) có chữ ký làm từ chuỗi này. Ai biết chuỗi này là tự làm được vé giả, đăng nhập vào tài khoản bất kỳ. Vì vậy **không đưa cho ai, không commit lên GitHub**. Cũng đừng đổi nó sau khi game đã chạy: đổi là mọi vé cũ mất hiệu lực, mọi người bị đăng xuất.

### 7.2. Tạo app server trong Coolify

1. Trong project, chọn **production** → **+ New** → **Git Repository (with GitHub App)** → chọn GitHub App → chọn repo `game-2d` → bấm **Load Repository**.
2. Phần **Build configuration** hiện ra, điền:

   | Ô | Điền |
   |---|---|
   | Branch | `main` |
   | Build pack | `Dockerfile` |
   | Base directory | `/server` |
   | Dockerfile | `Dockerfile` |

> ⚠️ **Dễ vướng:**
> - Smart Scan có thể tự chọn **Dockerfile `server/Dockerfile`** với **Base directory `/`**. Như vậy sẽ **build hỏng**: file `server/Dockerfile` chép `package.json`, `src`... tính từ thư mục build, nên thư mục build phải là `/server`. Sửa Base directory thành `/server` thì ô Dockerfile tự thành `Dockerfile`.
> - Smart Scan đề nghị nhập 9 biến từ `.env.example`. **Đừng nhập**: đó là giá trị mẫu, ví dụ `DATABASE_URL` trỏ `localhost`.

3. Bấm **Continue**. Coolify mở trang của app.
4. **Domains** (menu trái) → xoá domain `...sslip.io` có sẵn → **Add Domain**:

   | Ô | Điền |
   |---|---|
   | Protocol | `http` |
   | Domain | `api.example.com` (không ghi `http://`, không có dấu chấm cuối) |
   | Port | để trống, Coolify tự dùng cổng 8080 khai báo trong Dockerfile |

> 💡 **Hiểu thêm: vì sao `http` mà không phải `https`?**
> HTTPS do Cloudflare lo ở ngoài. Đoạn từ Cloudflare về máy bạn đi trong đường hầm đã mã hoá sẵn. Nếu Coolify cũng đòi `https`, nó sẽ chuyển hướng người chơi sang https, Cloudflare lại gửi vào http, cứ thế lặp mãi: lỗi **Too many redirects**.

5. **Environment Variables**, thêm:

   | Tên | Giá trị |
   |---|---|
   | `DATABASE_URL` | URL internal ở Phần 6 |
   | `JWT_SECRET` | chuỗi ở bước 7.1 |
   | `CORS_ORIGINS` | `https://game.example.com,http://localhost:7456` |
   | `TRUST_CLOUDFLARE` | `1` |
   | `PUBLIC_API_URL` | `https://api.example.com` |

   Bỏ tick *Is Build Variable?* nếu có: các biến này chỉ cần lúc chạy.

> 💡 **Hiểu thêm: CORS là gì?**
> Trình duyệt mặc định chặn một trang web gọi sang domain khác, để trang lạ không lấy được dữ liệu của bạn. Game ở `game.` gọi sang `api.` là khác domain, nên server phải khai rõ *"tôi cho phép `game.example.com` gọi tôi"*. Đó là `CORS_ORIGINS`. `http://localhost:7456` là trang Preview của Cocos, thêm vào để thử game trên máy vẫn gọi được server thật.

6. **Healthcheck**: bật, Path `/health`, Port `8080`.
7. Bấm **Deploy**, mở **Deployment Logs** xem tiến trình.

✅ **Kiểm tra:** log kết thúc bằng *"Rolling update completed"*, app chấm xanh **Running**. Trong **Runtime Logs** có các dòng `migration ...sql` và `server listening on :8080`: server đã nối được database và tạo bảng. Mở:

```
https://api.example.com/health
```

phải thấy `{"ok":true}`. Log deploy có dòng `curl: not found` là vô hại.

---

## Phần 8. Đưa game lên

### 8.1. Báo cho game biết địa chỉ server (chỉ làm 1 lần)

Mở `assets/scripts/core/Net.ts`, gần đầu file có:

```ts
const PROD_API = 'https://api.example.com';
```

Đổi thành domain thật, lưu, commit, push.

### 8.2. Build game trong Cocos

**Cách nhanh, máy Linux chạy Cocos qua Wine:** một lệnh build rồi đẩy lên luôn, bỏ qua 8.2 và 8.3:

```
sh tools/deploy-web.sh --build
```

Script gọi Cocos ở chế độ dòng lệnh, mất khoảng 1 phút, chạy được cả khi Cocos đang mở. Log build nằm ở `build/cocos-build.log`. Cocos để ở chỗ khác thì đặt biến `COCOS_EXE` trỏ tới `CocosCreator.exe` theo đường dẫn Windows trong Wine.

**Cách bấm tay:**

1. Cocos Creator: bấm **Ctrl+Shift+B** để mở bảng **Build**.

> ⚠️ **Dễ vướng:**
> - Menu **Project → Build Bundle** là chỗ khác: nó chỉ đóng gói thư mục `assets/resources`. Ra *"Build Bundle success"* không có nghĩa là đã build game.
> - Cocos chạy qua **Wine** trên Linux thì tab *Domestic/Global* trống, không chọn được **Web Mobile**, chỉ có **Web Desktop**. Cứ chọn **Web Desktop**: repo có sẵn thư mục `build-templates/web-desktop/` là bản sao giao diện Web Mobile, nên bản build vẫn tự co giãn và chạy tốt cả trên điện thoại. Trên Windows hay macOS thấy Web Mobile thì chọn Web Mobile.

2. Chọn **Web Desktop**, hoặc **Web Mobile** nếu có.
3. Tick **MD5 Cache**. **Bắt buộc.**
4. **Source Maps**: OFF. **Debug**: không tick.
5. Bấm **Build** và chờ xong. Nếu báo *build task is busy* thì đang có lượt build khác chạy, chờ nó xong.

> 💡 **Hiểu thêm: MD5 Cache để làm gì?**
> Trình duyệt giữ lại file đã tải để lần sau mở nhanh hơn. Nếu file mới vẫn tên `index.js` như cũ, người chơi sẽ chạy bản cũ trong bộ nhớ. MD5 Cache gắn mã băm vào tên file, ví dụ `index.56f80.js`: nội dung đổi thì tên đổi, trình duyệt buộc phải tải bản mới.

✅ **Kiểm tra:** có file `build/web-desktop/index.html` (hoặc `build/web-mobile/...`). Tiêu đề trong file là *Tu Tiên: Vạn Yêu Sinh Tồn*.

### 8.3. Đẩy bản build lên GitHub

```
sh tools/deploy-web.sh
```

Script lấy `build/web-mobile`, không có thì lấy `build/web-desktop`, chép sang nhánh riêng `web-dist` rồi push. Nhánh `main` vẫn chỉ chứa code, không lẫn file build. Nhánh `web-dist` chỉ giữ **đúng 1 commit**, mỗi lần deploy ghi đè bản cũ, nên repo không phình to dù deploy bao nhiêu lần. Bản build không đổi thì script báo *Không có gì thay đổi* và không đẩy gì.

### 8.4. Tạo app web trong Coolify (chỉ làm lần đầu)

1. **+ New** → **Git Repository (with GitHub App)** → repo `game-2d` → **Load Repository**.
2. Đổi **Branch** thành `web-dist`, rồi **bấm Scan Again**.

> ⚠️ **Dễ vướng:** Smart Scan vẫn giữ kết quả quét của `main`: **Dockerfile `server/Dockerfile`, Port 8080**. Dùng vậy là deploy nhầm server. Sau khi Scan Again, các ô phải là:

   | Ô | Đúng |
   |---|---|
   | Branch | `web-dist` |
   | Build pack | `Dockerfile` |
   | Dockerfile | `Dockerfile`, **không phải** `server/Dockerfile` |
   | Base directory | `/` |
   | Port | `80` |

3. **Continue** → **Domains**: xoá domain sslip.io, thêm Protocol `http`, Domain `game.example.com`, Port trống.
   - Coolify có thể tự thêm dòng `www.game.example.com` báo *DNS mismatch*: **xoá** dòng đó.
4. Không cần Environment Variables. Bấm **Deploy**.

> ⚠️ **Dễ vướng:** đổi domain **sau khi** đã deploy thì phải bấm **Redeploy**. Domain mới chỉ có hiệu lực khi container được tạo lại. Chưa redeploy thì trang ra **503 Site not available**.

✅ **Kiểm tra:** mở `https://game.example.com` bằng điện thoại 4G, game phải chạy. Đăng ký thử một tài khoản, chơi một ván, mở **Thiên Bảng** xem tên mình đã có chưa.

🎉 Xong phần bắt buộc. Game đã online.

---

## Phần 9. Tự deploy khi push

Mục tiêu: push lên `main` thì **server** tự cập nhật; chạy `deploy-web.sh` thì **game** tự cập nhật. Không phải vào Coolify bấm Redeploy.

> 💡 **Hiểu thêm: webhook**
> Mỗi lần bạn push, GitHub **gọi một địa chỉ web** để báo *"repo vừa có commit mới"*. Lời báo đó gọi là webhook. Coolify nghe ở `/webhooks/source/github/events`, nhận báo thì tự deploy.
> Lúc tạo GitHub App ở Phần 5, địa chỉ này là IP nhà, mà modem chặn nên GitHub báo không tới. Ta mở riêng đúng đường dẫn đó qua đường hầm, phần còn lại của Coolify vẫn đóng.

### 9.1. Cloudflare: mở riêng đường webhook

Tunnel → **Routes** → **Add route** → **Published application**:

| Ô | Điền |
|---|---|
| Subdomain | `coolify` |
| Domain | domain của bạn |
| Path | `^/webhooks/` |
| Service URL | `http://localhost:8000` |

Ô **Path** là thứ giữ an toàn: chỉ đường dẫn bắt đầu bằng `/webhooks/` được đi qua. Webhook còn được ký bằng *webhook secret* của GitHub App, nên người khác không giả được.

✅ **Kiểm tra:** `https://coolify.example.com/` phải ra **404**, tức là trang quản trị bị chặn. Gửi thử một webhook:

```
curl -X POST -H "X-GitHub-Event: ping" -d '{}' https://coolify.example.com/webhooks/source/github/events
```

phải ra `pong`.

### 9.2. GitHub: đổi địa chỉ webhook

GitHub → **Settings → Developer settings → GitHub Apps → app của bạn → Edit**:

- **Active**: tick.
- **Webhook URL**: `https://coolify.example.com/webhooks/source/github/events`
- **Đừng bấm Change secret**: Coolify đang giữ secret hiện tại.
- **Save changes**.
- Tab **Permissions & events**: mục *Subscribe to events* phải tick **Push**.

### 9.3. Coolify: bật tự deploy

- **App server** → **Advanced → Build & deploy**: **Auto deploy** = *Deploy on push (webhooks)*. Nếu tìm thấy ô **Watch Paths**, ghi `server/**` để sửa game không làm server build lại.
- **App web** → **Advanced → Build & deploy**: **Auto deploy** = *Deploy on push (webhooks)*.

✅ **Kiểm tra:** GitHub App → **Advanced → Recent Deliveries**. Bấm một dòng → **Redeliver**, dòng mới phải có **tick xanh**. Các dòng tam giác đỏ cũ là lúc webhook còn trỏ về IP nhà, bỏ qua. Push thử một commit: trong khoảng 20 giây, **Deployment Logs** của app server có lượt deploy mới tự chạy.

---

## Phần 10. Đăng nhập bằng Google (không bắt buộc)

### 10.1. Tạo "chìa khoá" trên Google

1. Vào `console.cloud.google.com`. Chọn project ở thanh trên cùng → **New Project**, đặt tên, Create.
2. **APIs & Services → OAuth consent screen** (bản mới gọi là **Google Auth Platform**) → **Get started**: App name, email hỗ trợ, Audience **External**, email liên hệ → Create.
3. **Clients** (hoặc **Credentials**) → **Create client**:
   - Application type: **Web application**
   - **Authorized redirect URIs**: `https://api.example.com/auth/google/callback`
   - **Authorized JavaScript origins**: để trống, không cần.
4. Copy **Client ID** và **Client secret** ra Notepad.
5. **Audience** → **Publish app**. Không bấm thì chỉ các email trong *Test users* đăng nhập được.

> 💡 **Hiểu thêm: vì sao chỉ cần redirect URI?**
> Game dùng cách **chuyển trang**: game → `api.../auth/google/start` → trang Google → Google gọi về `api.../auth/google/callback` → server chuyển lại game kèm mã một lần → game đổi mã lấy vé đăng nhập. Trình duyệt không gọi Google bằng JavaScript, nên *JavaScript origins* không dùng tới. Google chỉ kiểm tra địa chỉ nó gọi về có nằm trong danh sách redirect URI hay không.
>
> **Client secret** chỉ nằm trên server, không bao giờ đưa vào code game: code game ai cũng đọc được.

### 10.2. Khai báo cho server

Coolify → app server → **Environment Variables**, thêm:

| Tên | Giá trị |
|---|---|
| `GOOGLE_CLIENT_ID` | Client ID |
| `GOOGLE_CLIENT_SECRET` | Client secret |
| `PUBLIC_API_URL` | `https://api.example.com` (đã có từ Phần 7) |

Bấm **Redeploy**.

✅ **Kiểm tra:** mở game chưa đăng nhập: sau màn tải là màn **Đăng nhập**. Bấm **Đăng nhập bằng Google**, chọn tài khoản, phải quay lại game và vào thẳng màn chọn nhân vật.

Tài khoản Google và tài khoản tạo bằng mật khẩu là **hai tài khoản riêng**.

---

### 10.3. Gửi mail: xác thực email và quên mật khẩu

Server gửi mã 6 số qua [Resend](https://resend.com) bằng HTTP, không cần SMTP.

1. Tạo tài khoản Resend, **Domains** → thêm domain của game, khai báo các bản ghi DNS Resend đưa.
2. **API Keys** → tạo key quyền gửi.
3. Coolify → app server → **Environment Variables**:

| Tên | Giá trị |
|---|---|
| `RESEND_API_KEY` | key vừa tạo |
| `MAIL_FROM` | `Tu Tiên <no-reply@domain-cua-game>` |

Bỏ trống `RESEND_API_KEY` thì mã chỉ in ra log server, dùng khi chạy thử trên máy. **Không để trống trên server thật.**

✅ **Kiểm tra:** đăng ký tài khoản mới với email thật, thư mã xác thực phải tới trong vài giây.

---

## Phần 11. Những việc làm thường xuyên

| Muốn làm | Cách làm |
|---|---|
| Ra bản game mới | `sh tools/deploy-web.sh --build`. Hoặc build tay trong Cocos rồi chạy `sh tools/deploy-web.sh`. Coolify tự deploy app web, khoảng 1–2 phút sau là có. |
| Thử game khi đang sửa | Dùng Preview của Cocos `localhost:7456`, không cần build. Preview vẫn gọi server thật. Tab Preview luôn hiện tên và logo Cocos, title và favicon thật chỉ có trên bản build. |
| Sửa code server | Commit và push lên `main`. Coolify tự deploy app server. Không thấy chạy thì vào app server bấm **Redeploy**. |
| Push `main` mà game trên web không đổi | Bình thường: game web lấy từ nhánh `web-dist`. Phải build Cocos và chạy `deploy-web.sh`. |
| Xem server có lỗi gì | Coolify → app server → **Runtime Logs** |
| Tắt máy rồi bật lại | Không cần làm gì. Docker, Coolify, các app và `cloudflared` đều tự chạy. Đợi 1–2 phút. |
| Vào Coolify từ máy khác | Xem Phụ lục A |

---

## Phần 12. Gặp lỗi thì xem ở đây

| Hiện tượng | Nguyên nhân hay gặp | Cách sửa |
|---|---|---|
| Trên máy nhà mở game ra **404 của Vercel** hoặc **ERR_QUIC_PROTOCOL_ERROR**, điện thoại 4G thì chạy | Modem nhà còn nhớ DNS cũ | Khởi động lại modem. Trong Chrome vào `chrome://net-internals/#dns` → *Clear host cache*, và `#sockets` → *Flush socket pools*. Kiểm tra: `dig +short game.example.com @192.168.1.1` phải ra IP Cloudflare |
| Trang báo **503 Site not available / no available server** | Coolify chưa gắn domain đó cho app nào, hoặc đã sửa Domains mà chưa Redeploy | Kiểm tra Domains của app, rồi Redeploy |
| Domain trong Coolify báo **DNS mismatch** | Domain đó không có route trong tunnel, ví dụ `www.game...` Coolify tự thêm | Xoá domain thừa |
| Trang báo **Too many redirects** | Ô Domains ghi `https://` | Sửa thành `http` rồi Redeploy |
| Trang báo **Error 1033** | Đường hầm bị ngắt: máy nhà tắt, ngủ hoặc mất mạng | Bật máy, chạy `sudo systemctl restart cloudflared` |
| Trang báo **502 Bad gateway** | App chưa chạy hoặc đang build | Xem Deployment Logs, chờ build xong |
| Build server báo không thấy `package.json` | Base directory để `/` | Sửa Base directory thành `/server` |
| App web chạy ra server, hoặc cổng 8080 | Smart Scan giữ `server/Dockerfile` của nhánh `main` | Dockerfile = `Dockerfile`, Port = `80`, Redeploy |
| `/health` không ra `{"ok":true}` | Sai `DATABASE_URL` hoặc database chưa chạy | Copy lại Postgres URL **internal**, kiểm tra database chấm xanh |
| Game báo **Không kết nối được máy chủ** | `PROD_API` trong `Net.ts` sai, hoặc `CORS_ORIGINS` thiếu domain game | Sửa cả hai, build và deploy lại |
| Ra bản mới mà người chơi vẫn thấy bản cũ | Quên tick MD5 Cache | Build lại có tick |
| Vừa deploy xong, một file báo 404 dù trong container có | Gọi thử đúng lúc đang đổi container, Cloudflare lưu tạm kết quả 404 | Chờ khoảng 3 phút, hoặc Cloudflare → Caching → Purge Cache → Custom purge đúng URL đó |
| `deploy-web.sh` báo chưa có bản build | Bấm nhầm Build Bundle | Build bằng Ctrl+Shift+B (Phần 8.2) |
| Push mà Coolify không tự deploy | Webhook chưa tới | GitHub App → Advanced → Recent Deliveries, xem dòng mới nhất có tick xanh không. Đỏ thì kiểm tra lại Phần 9 |
| GitHub chuyển về trang treo mãi | Link trỏ về IP nhà cổng 8000 | Đổi IP thành `localhost` (Phần 5) |
| Google báo **redirect_uri_mismatch** | Redirect URI trên Google khác `PUBLIC_API_URL` | Hai chỗ phải khớp từng ký tự, kể cả `https` |
| Google báo **access blocked** | App Google còn ở chế độ Testing | Publish app (Phần 10.1 bước 5) |
| Cài Coolify báo lỗi Docker | Docker cũ cài qua snap hoặc Docker Desktop | `sudo snap remove docker` hoặc gỡ Docker Desktop, rồi cài lại |
| Coolify báo cổng 80 hoặc 8080 **already in use** | Phần mềm khác đang dùng cổng | `sudo ss -ltnp \| grep -E ':80 \|:8080 '` để xem, rồi tắt nó |
| Game sập lúc không ai dùng máy | Máy tự ngủ hoặc gập nắp laptop | Làm lại Phần 2.1 |
| Sau deploy, mọi người bị đăng xuất | Đã đổi `JWT_SECRET` | Đừng đổi chuỗi này nếu không cần |

Ngoài các lỗi trên, chụp màn hình **Deployment Logs** hoặc **Runtime Logs** của app bị lỗi và gửi cho người hỗ trợ.

### Lệnh kiểm tra nhanh trên máy nhà

```
systemctl is-active docker cloudflared                 # cả hai phải active
sudo docker ps --format '{{.Names}}\t{{.Status}}'      # các app phải (healthy)
curl -s https://api.example.com/health                 # phải ra {"ok":true}
dig +short NS example.com @1.1.1.1                     # phải ra nameserver Cloudflare
```

---

## Phụ lục A. Vào Coolify từ xa

Mặc định chỉ mở được Coolify trên chính máy nhà. Route `coolify.` ở Phần 9 chỉ cho `/webhooks/` đi qua, nên vẫn chưa vào được trang quản trị. Muốn mở từ chỗ khác:

1. **Khoá trước, mở sau.** Zero Trust → **Access → Applications → Add an application → Self-hosted and private → Public DNS**, subdomain `coolify`, Path để trống, tạo policy **Allow**, Include **Emails** là email của bạn.
2. **Cho webhook đi qua:** policy của Access không lọc theo đường dẫn, nên tạo thêm **một application nữa** cùng subdomain `coolify`, **Path `webhooks`**, policy **Bypass**, Include **Everyone**. Application có path cụ thể hơn được ưu tiên.
3. Sửa route `coolify` ở Phần 9.1: xoá ô **Path** để mọi đường dẫn đi qua.

Từ đó, mỗi lần mở `https://coolify.example.com` Cloudflare sẽ gửi mã đăng nhập vào email của bạn, còn GitHub vẫn gọi được `/webhooks/`.

---

## Phụ lục B. Thông tin kỹ thuật cho lập trình viên

Các endpoint của server, gửi nhận JSON. Endpoint cần đăng nhập thì gửi kèm header `Authorization: Bearer <token>`.

| Method | Path | Ghi chú |
|---|---|---|
| GET | `/health` | kiểm tra server và DB |
| POST | `/auth/register` | `{username, password}` > `{token, user}` |
| POST | `/auth/login` | như trên |
| GET | `/auth/google/start` | `?ret=<trang game>`, chuyển sang Google |
| GET | `/auth/google/callback` | Google gọi về, chuyển lại trang game kèm `#glogin=<mã>` |
| POST | `/auth/google/redeem` | `{code}` > `{token, user}`, mã dùng một lần trong 2 phút |
| GET | `/me` | cần token |
| GET | `/save` | `{data, version, updatedAt}` |
| PUT | `/save` | `{data, baseVersion, force?}`; lệch version trả 409 kèm bản trên server |
| POST | `/runs` | `{charId, weekly, week}` > `{runId}`, gọi lúc bắt đầu ván |
| POST | `/runs/:id/finish` | `{time, level, kills, realmName, ascended}` > `{best, rank}` |
| GET | `/leaderboard` | `?board=all\|weekly&week=&char=&limit=` |
| WS | `/ws` | gửi `{t:'auth', token}` trong 5 giây; nhận `hello`, `online`, `lb` |

Giới hạn hiện tại:

- Save do game gửi lên nguyên khối, nên người chơi rành kỹ thuật vẫn sửa được vàng. Muốn chặn hẳn thì phần vàng và mua bán phải chuyển sang server tính.
- Thiên Bảng chỉ chặn gian lận thô: thời gian sống không được dài hơn thời gian thực kể từ lúc bắt đầu ván, và mỗi ván chỉ nộp một lần.
- Chưa có chức năng quên mật khẩu, vì cần dịch vụ gửi email.
- `CORS_ORIGINS` không được đặt là `*` khi bật Google.
- Server chạy một bản duy nhất. Giới hạn tần suất, WebSocket và mã Google một lần đều nằm trong bộ nhớ của bản đó.

---

## Phụ lục C. Bản đồ toàn cảnh

Khi có lỗi, đi theo đường này từ trên xuống để tìm chỗ hỏng:

```
Trình duyệt người chơi
   │ 1. hỏi DNS: game.example.com ở đâu?      → sai: Phần 3, lỗi DNS cũ ở Phần 12
   ▼
Cloudflare (HTTPS, giấu IP)
   │ 2. route nào khớp tên miền + path?        → không khớp: 404 của Cloudflare, Phần 4.1
   ▼
Đường hầm → cloudflared trên máy nhà           → đứt: Error 1033
   │ 3. gửi tới http://localhost:80
   ▼
Proxy Coolify (Traefik)
   │ 4. app nào nhận domain này?               → không app nào: 503, xem Domains + Redeploy
   ▼
Container web (nginx) hoặc container server (Node)
   │ 5. server gọi database qua mạng coolify   → hỏng: /health lỗi, xem DATABASE_URL
   ▼
Container PostgreSQL
```

Luồng cập nhật:

```
sửa server → git push main ─► GitHub ─webhook─► coolify.example.com/webhooks/ ─► Coolify build server
sửa game   → Cocos Build → deploy-web.sh → push web-dist ─webhook─► Coolify build web
```

## Xử lý người gian lận

Mở Postgres trong Coolify (tab Terminal của database, gõ `psql -U postgres`), rồi:

```sql
-- xem top ván đáng ngờ: sống lâu mà ít quái, hoặc quá nhiều quái mỗi giây
select u.id, u.username, r.time_sec, r.level, r.kills, r.kills / nullif(r.time_sec, 0) as kps
from runs r join users u on u.id = r.user_id where r.finished_at is not null order by r.time_sec desc limit 30;

update users set banned = true where username_lower = 'ten_nguoi_choi';   -- ẩn khỏi Thiên Bảng
update users set banned = false where username_lower = 'ten_nguoi_choi';  -- bỏ ban
delete from runs where user_id = 123;                                      -- xoá hết ván của một người
update users set tokens_valid_after = now() where username_lower = 'ten_nguoi_choi';  -- đăng xuất mọi máy, khi tài khoản bị lộ

-- chat thế giới: xem tin gần đây, cấm chat 1 ngày, bỏ cấm
select u.username, c.text, c.at from chat c join users u on u.id = c.user_id order by c.at desc limit 50;
update users set muted_until = now() + interval '1 day' where username_lower = 'ten_nguoi_choi';
update users set muted_until = null where username_lower = 'ten_nguoi_choi';
```

Thiên Bảng cache 15 giây nên sau khi ban có thể phải chờ một chút. Log server có dòng `implausible run` hoặc `run without checkpoints` khi ai đó nộp kết quả không hợp lý.

## Trang thống kê

Đặt biến `ADMIN_TOKEN` cho service server, chuỗi ngẫu nhiên ít nhất 24 ký tự, ví dụ `openssl rand -base64 32`.
Mở `PUBLIC_API_URL/admin`, ví dụ `https://api.example.com/admin`, dán mã đó vào là xem được: người online, tài khoản mới,
số ván và thời gian sống theo ngày, theo nhân vật, cảnh giới lúc kết thúc. Trang tự làm mới mỗi phút. Bỏ trống `ADMIN_TOKEN` thì trang tắt.
