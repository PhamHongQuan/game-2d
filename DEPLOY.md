# Hướng dẫn đưa game lên mạng

Tài liệu này viết cho người **chưa từng deploy**. Cứ làm lần lượt từ trên xuống, mỗi bước đều có cách kiểm tra xem đã đúng chưa. Hết bước này mới sang bước sau.

Trong tài liệu, **`example.com` là domain giả**. Chỗ nào thấy `example.com` thì thay bằng domain thật của bạn.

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
                                       Coolify  ──► web      (trả file game)
                                                └─► server   (đăng nhập, save, xếp hạng)
                                                       └─► database
```

---

## Phần 1. Chuẩn bị

Đánh dấu từng mục trước khi bắt đầu:

- [ ] Một máy chạy **Linux Mint**, Ubuntu hoặc Debian, bật **24/24**. Máy tắt thì game cũng tắt. Nên có tối thiểu 2 GB RAM và 30 GB ổ trống.
- [ ] Máy đó có Internet và bạn có quyền `sudo` (gõ được lệnh quản trị).
- [ ] Đã có **domain** và đăng nhập được trang quản lý của nơi bán domain (Mắt Bão, PA, Tenten, Namecheap...).
- [ ] Có tài khoản **GitHub** và code game đã push lên repo `game-2d`.
- [ ] Tạo tài khoản **Cloudflare** miễn phí tại cloudflare.com.

---

## Phần 2. Cài Coolify

Làm trên máy sẽ chạy game.

### 2.1. Chuẩn bị riêng cho Linux Mint

Máy Mint là máy để bàn nên mặc định sẽ tự ngủ khi không dùng. Máy ngủ thì game cũng sập, nên làm 3 việc sau:

1. **Tắt chế độ ngủ:** mở menu → **Power Management**. Ở cả hai cột Khi cắm điện, chỉnh **Suspend when inactive for** thành **Never**. Tắt màn hình thì không sao, chỉ đừng cho máy ngủ.
2. **Không cần đăng nhập vẫn chạy:** Docker, Coolify và đường hầm Cloudflare đều tự chạy khi máy bật, kể cả khi đang ở màn hình đăng nhập. Không cần bật Auto login.
3. **Tự bật lại sau khi mất điện:** khởi động lại máy, vào BIOS (thường bấm `F2` hoặc `Del` lúc máy vừa bật), tìm mục **Restore on AC Power Loss** hoặc **AC Back**, chọn **Power On**. Mỗi hãng main đặt tên khác nhau, không tìm thấy thì bỏ qua.

Lưu ý thêm:

- **Đừng cài Docker Desktop.** Nếu từng cài Docker qua Software Manager hoặc snap, hãy gỡ đi trước. Script của Coolify sẽ tự cài đúng bản.
- Script cài Coolify sẽ cài thêm **OpenSSH server** (cho phép điều khiển máy qua mạng); Coolify cần nó để điều khiển chính máy này. Máy nằm sau modem nhà và đi qua đường hầm Cloudflare, nên người ngoài không vào được cổng này.
- Coolify chiếm các cổng `80`, `443`, `8000`, `8080`, `6001` và `6002` trên máy. Phần mềm khác của bạn mà đang dùng các cổng này, ví dụ một web server tự cài, thì phải tắt đi.

### 2.2. Chạy lệnh cài

1. Mở Terminal, dán lệnh sau rồi Enter. Nhập mật khẩu máy nếu được hỏi:

   ```
   curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash
   ```

   Lệnh chạy khoảng 2 đến 5 phút. Nó tự cài cả Docker.

2. Khi xong, mở trình duyệt **trên chính máy đó** và vào `http://localhost:8000`.
3. Tạo tài khoản quản trị: email và mật khẩu. **Ghi lại mật khẩu này.**
4. Coolify hỏi chọn server: chọn **localhost** (chính máy này).

✅ **Kiểm tra:** vào `http://localhost:8000` thấy bảng điều khiển Coolify, phần Servers có `localhost` màu xanh.

---

## Phần 3. Chuyển domain về Cloudflare

Bước này để Cloudflare quản lý domain của bạn. Cloudflare bản miễn phí chỉ tạo được đường hầm cho domain mà nó quản lý toàn bộ, nên **không có cách nào chỉ chuyển riêng subdomain**.

**Domain chính đang có website hoặc email chạy?** Vẫn làm được và trang cũ không bị ảnh hưởng, miễn là chép đủ bản ghi DNS cũ sang Cloudflare. Hãy làm thêm bước 2a và 2b bên dưới.

1. Đăng nhập Cloudflare, bấm **Add a domain** (hoặc **Add site**), nhập domain của bạn, chọn gói **Free**.
2a. **Chụp lại DNS cũ trước khi đổi:** mở trang quản lý DNS ở nơi đang quản lý domain, chụp màn hình toàn bộ danh sách bản ghi (A, CNAME, MX, TXT...).
2b. Cloudflare tự quét và hiện danh sách bản ghi nó tìm được. So từng dòng với ảnh chụp, **dòng nào thiếu thì bấm Add record để thêm vào**. Hay thiếu nhất là bản ghi **MX** và **TXT** của email, cùng các subdomain ít dùng. Bản ghi của website cũ nên bấm vào đám mây cam để chuyển sang **xám (DNS only)**: website cũ sẽ chạy y như trước, Cloudflare không can thiệp.
2. Cloudflare đưa ra **2 nameserver**, dạng `xxx.ns.cloudflare.com` và `yyy.ns.cloudflare.com`. Giữ tab này.
3. Mở trang quản lý domain ở nơi bạn mua. Tìm mục **Nameserver** (có nơi gọi là DNS server hay Máy chủ tên miền) và thay nameserver cũ bằng 2 cái của Cloudflare. Lưu lại.
4. Quay về Cloudflare, bấm **Check nameservers**.

Việc này mất từ vài phút đến 24 giờ. Cloudflare sẽ gửi email báo khi xong.

✅ **Kiểm tra:** trong Cloudflare, domain của bạn hiện chữ **Active**. Mở thử website chính và gửi thử một email tới địa chỉ dùng domain đó, cả hai vẫn phải chạy bình thường.

5. Vào **SSL/TLS → Overview**. Nếu đã để bản ghi website cũ ở chế độ xám như bước 2b thì chọn **Full**. Nếu để cam thì chọn **Full** khi website cũ có https, còn không có https thì chọn **Flexible**.

---

## Phần 4. Tạo đường hầm Cloudflare Tunnel

1. Trong Cloudflare, mở **Zero Trust** ở menu trái. Lần đầu vào, nó bắt chọn gói: chọn **Free**. Có thể phải nhập thẻ nhưng không bị trừ tiền.
2. Vào **Networks → Tunnels**, bấm **Create a tunnel**.
3. Chọn loại **Cloudflared**, đặt tên, ví dụ `may-nha`, rồi bấm Save.
4. Chọn hệ điều hành **Debian**: Linux Mint và Ubuntu cũng chọn mục này. Kiến trúc chọn **64-bit**. Cloudflare hiện một lệnh bắt đầu bằng `sudo cloudflared service install ...`. Copy toàn bộ khối lệnh cài đặt rồi dán vào Terminal trên máy nhà.

   Nếu lệnh báo lỗi có chữ `zena` hoặc `Release file`, nghĩa là kho phần mềm không nhận ra Mint. Khi đó cài bằng 2 lệnh sau, `<token>` là chuỗi dài sau chữ `install` trong lệnh Cloudflare đưa:

   ```
   curl -L -o cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb && sudo dpkg -i cloudflared.deb
   sudo cloudflared service install <token>
   ```

   ✅ **Kiểm tra:** ở cuối trang Cloudflare, mục Connectors hiện một dòng trạng thái **Connected**. Bấm **Next**.

5. Trang **Public Hostnames** (hoặc **Route traffic**). Thêm dòng đầu tiên:
   - Subdomain: `game`
   - Domain: chọn domain của bạn
   - Type: `HTTP`
   - URL: `localhost:80`

   Bấm Save.
6. Bấm **Add a public hostname** rồi thêm dòng thứ hai giống hệt, chỉ đổi Subdomain thành `api`.

Hai dòng đều trỏ về `localhost:80`, đó là cổng của Coolify. Coolify nhìn tên miền để biết chuyển tiếp yêu cầu tới chương trình nào.

**Không cần IP, không cần tự tạo subdomain.** Khi bạn lưu một public hostname, Cloudflare tự tạo bản ghi DNS cho `game` và `api` (loại CNAME, trỏ vào đường hầm). Đừng tạo bản ghi A hay nhập IP ở đâu cả, kể cả ở trang nơi mua domain. Nếu trước đó lỡ tạo bản ghi `game` hoặc `api` trong mục DNS của Cloudflare, hãy xoá đi, nếu không Cloudflare sẽ báo bản ghi đã tồn tại.

✅ **Kiểm tra:** mở `https://game.example.com` từ điện thoại dùng 4G (không dùng wifi nhà). Thấy trang lỗi **404** hoặc **no available server** là **đúng**: đường hầm đã thông, chỉ là chưa có game.

---

## Phần 5. Cho Coolify đọc code trên GitHub

1. Trong Coolify, vào **Sources** ở menu trái, bấm **+ Add**, chọn **GitHub App**.
2. Làm theo hướng dẫn: Coolify mở trang GitHub để bạn cài app. Khi GitHub hỏi quyền truy cập repo, chọn **Only select repositories** rồi chọn `game-2d`.

✅ **Kiểm tra:** trong Sources có một GitHub App màu xanh.

---

## Phần 6. Tạo database

1. Coolify: vào **Projects**, bấm **+ Add**, đặt tên `tu-tien`. Mở project vừa tạo, chọn môi trường **production**.
2. Bấm **+ New**, chọn **PostgreSQL**, rồi chọn phiên bản **17**.
3. **Không** bật Make it publicly available. Database chỉ cần server đọc được.
4. Bấm **Start**.
5. Trong trang database, tìm ô **Postgres URL (internal)**. Copy nó ra Notepad.
   Nó có dạng `postgres://postgres:matkhaudai@abc123xyz:5432/postgres`.

✅ **Kiểm tra:** database có chấm xanh **Running**.

6. Khuyên làm thêm: tab **Backups**, bật sao lưu tự động mỗi ngày. Máy nhà có thể hỏng ổ cứng, có backup thì không mất tài khoản người chơi.

---

## Phần 7. Chạy server

### 7.1. Tạo mã bí mật

Server cần một chuỗi ngẫu nhiên dài để ký vé đăng nhập. Gõ trong Terminal:

```
openssl rand -base64 48
```

Copy kết quả ra Notepad. **Không đưa chuỗi này cho ai.**

### 7.2. Tạo resource trong Coolify

1. Trong project `tu-tien`, bấm **+ New**, chọn **Private Repository (with GitHub App)**, chọn repo `game-2d`.
2. Điền như sau:

   | Ô | Điền |
   |---|---|
   | Branch | `main` |
   | Build Pack | `Dockerfile` |
   | Base Directory | `/server` |
   | Ports Exposes | `8080` |

   Bấm **Continue**.
3. Ô **Domains**: điền `http://api.example.com`.
   Phải là `http`, **không phải** `https`, vì Cloudflare đã lo phần https. Nếu điền `https`, trang sẽ bị vòng lặp chuyển hướng.
4. Tab **Environment Variables**: thêm từng dòng dưới đây.

   | Tên | Giá trị |
   |---|---|
   | `DATABASE_URL` | URL đã copy ở Phần 6 |
   | `JWT_SECRET` | chuỗi ngẫu nhiên ở bước 7.1 |
   | `CORS_ORIGINS` | `https://game.example.com` |
   | `TRUST_CLOUDFLARE` | `1` |

   `CORS_ORIGINS` là danh sách trang web được phép gọi server. Muốn thử game bằng nút Preview trong Cocos thì thêm `,http://localhost:7456` vào cuối, ví dụ `https://game.example.com,http://localhost:7456`.
5. Tab **Health Checks**: bật lên, Path ghi `/health`, Port ghi `8080`.
6. Tìm ô **Watch Paths** (thường ở General hoặc Advanced) và ghi `server/**`. Làm vậy thì khi bạn chỉ sửa game, server không bị build lại vô ích.
7. Bấm **Deploy**. Lần đầu mất vài phút. Bấm tab **Logs** để xem nó đang làm gì.

✅ **Kiểm tra:** mở `https://api.example.com/health`, phải thấy đúng dòng chữ:

```
{"ok":true}
```

---

## Phần 8. Đưa game lên

### 8.1. Báo cho game biết địa chỉ server (chỉ làm 1 lần)

Mở file `assets/scripts/core/Net.ts`. Ở gần đầu file có dòng:

```ts
const PROD_API = 'https://api.example.com';
```

Đổi `example.com` thành domain của bạn, lưu lại, commit và push.

### 8.2. Build game trong Cocos

1. Cocos Creator: vào menu **Project → Build**.
2. Platform chọn **Web Mobile**.
3. Tick ô **MD5 Cache**. **Bắt buộc phải tick.** Không tick thì khi bạn ra bản mới, người chơi vẫn thấy bản cũ.
4. Bỏ tick **Source Maps**.
5. Bấm **Build** và chờ xong.

### 8.3. Đẩy bản build lên GitHub

Mở Terminal tại thư mục project và gõ:

```
sh tools/deploy-web.sh
```

Script chép bản build sang một nhánh riêng tên `web-dist` trên GitHub. Nhánh `main` vẫn chỉ chứa code, không bị lẫn file build.

### 8.4. Tạo resource web trong Coolify (chỉ làm lần đầu)

1. Trong project `tu-tien`, bấm **+ New**, chọn **Private Repository (with GitHub App)**, chọn repo `game-2d`.
2. Điền như sau:

   | Ô | Điền |
   |---|---|
   | Branch | `web-dist` |
   | Build Pack | `Dockerfile` |
   | Base Directory | `/` |
   | Ports Exposes | `80` |
   | Domains | `http://game.example.com` |

3. Bật **Auto Deploy**: mỗi lần chạy script ở bước 8.3, Coolify tự cập nhật game.
4. Bấm **Deploy**.

✅ **Kiểm tra:** mở `https://game.example.com` trên điện thoại, game phải chạy. Vào **Cài đặt → Đăng nhập · Đăng ký**, tạo thử một tài khoản. Chơi một ván, rồi mở **Thiên Bảng** xem tên mình đã có trên bảng chưa.

🎉 Xong phần bắt buộc. Game đã online.

---

## Phần 9. Đăng nhập bằng Google (không bắt buộc)

### 9.1. Tạo "chìa khoá" trên Google

1. Vào `console.cloud.google.com` bằng tài khoản Google của bạn. Bấm chọn project ở thanh trên cùng, chọn **New Project**, đặt tên `tu-tien`, rồi Create.
2. Menu trái: **APIs & Services → OAuth consent screen** (bản mới gọi là **Google Auth Platform**). Bấm **Get started**:
   - App name: tên game
   - User support email: email của bạn
   - Audience: **External**
   - Contact email: email của bạn

   Bấm Create.
3. Vào **Clients** (hoặc **Credentials**), bấm **Create client**:
   - Application type: **Web application**
   - Authorized redirect URIs: bấm Add URI, điền `https://api.example.com/auth/google/callback`

   Bấm Create.
4. Google hiện **Client ID** và **Client secret**. Copy cả hai ra Notepad.
5. Vào **Audience**, bấm **Publish app**. Nếu không bấm, chỉ những email bạn tự thêm vào Test users mới đăng nhập được.

### 9.2. Khai báo cho server

1. Coolify: mở resource **server**, tab **Environment Variables**, thêm:

   | Tên | Giá trị |
   |---|---|
   | `GOOGLE_CLIENT_ID` | Client ID ở bước 9.1 |
   | `GOOGLE_CLIENT_SECRET` | Client secret ở bước 9.1 |
   | `PUBLIC_API_URL` | `https://api.example.com` |

2. Bấm **Redeploy**.

✅ **Kiểm tra:** trong game vào **Cài đặt → Đăng nhập · Đăng ký → Đăng nhập bằng Google**. Chọn tài khoản Google xong phải quay lại game và đã đăng nhập.

Tài khoản Google và tài khoản tạo bằng mật khẩu là **hai tài khoản riêng**.

---

## Phần 10. Những việc làm thường xuyên

| Muốn làm | Cách làm |
|---|---|
| Ra bản game mới | Build trong Cocos (Phần 8.2), rồi chạy `sh tools/deploy-web.sh`. Xong, khoảng 1 phút sau là có. |
| Sửa code server | Commit và push lên `main`. Coolify tự deploy lại. Nếu không tự chạy, vào resource server và bấm **Redeploy**. |
| Xem server có lỗi gì | Coolify → resource server → tab **Logs** |
| Vào Coolify từ máy khác | Xem phụ lục A |

---

## Phần 11. Gặp lỗi thì xem ở đây

| Hiện tượng | Nguyên nhân hay gặp | Cách sửa |
|---|---|---|
| Trang báo **Too many redirects** | Ô Domains trong Coolify ghi `https://` | Sửa thành `http://...` rồi Redeploy |
| Trang báo **Error 1033** | Đường hầm bị ngắt, thường do máy nhà tắt hoặc mất mạng | Bật máy lên, chạy `sudo systemctl restart cloudflared` |
| Trang báo **Error 502 / Bad gateway** | Chương trình chưa chạy hoặc đang build | Coolify → resource đó → xem Logs, chờ build xong |
| `/health` không ra `{"ok":true}` | Sai `DATABASE_URL` hoặc database chưa chạy | Copy lại Postgres URL (internal), kiểm tra database có chấm xanh |
| Game chạy nhưng đăng nhập báo **Không kết nối được máy chủ** | `PROD_API` trong `Net.ts` sai, hoặc `CORS_ORIGINS` thiếu domain game | Sửa đúng cả hai, build và deploy lại |
| Ra bản mới mà người chơi vẫn thấy bản cũ | Quên tick MD5 Cache khi build | Build lại có tick MD5 Cache |
| Google báo **redirect_uri_mismatch** | Redirect URI trên Google khác với `PUBLIC_API_URL` | Hai chỗ phải khớp từng ký tự, kể cả `https` |
| Google báo **access blocked** | App Google còn ở chế độ Testing | Bấm Publish app (Phần 9.1 bước 5) |
| Cài Coolify báo lỗi Docker | Docker cũ cài qua snap hoặc Docker Desktop | Gỡ bằng `sudo snap remove docker` hoặc gỡ Docker Desktop, rồi chạy lại lệnh cài |
| Coolify báo cổng 80 hoặc 8080 **already in use** | Phần mềm khác trên máy đang dùng cổng đó | Gõ `sudo ss -ltnp \| grep -E ':80 \|:8080 '` để xem phần mềm nào, rồi tắt nó |
| Game sập vài tiếng một lần, lúc không ai dùng máy | Máy tự ngủ | Làm lại Phần 2.1 bước 1 |
| Sau deploy server, mọi người bị đăng xuất | Đã đổi `JWT_SECRET` | Bình thường; đừng đổi chuỗi này nếu không cần |

Ngoài các lỗi trên, chụp màn hình tab **Logs** của resource bị lỗi và gửi cho người hỗ trợ.

---

## Phụ lục A. Vào Coolify từ xa

Mặc định chỉ mở được Coolify trên chính máy nhà. Muốn mở từ chỗ khác:

1. Trong tunnel ở Phần 4, thêm một public hostname: Subdomain `coolify`, Type `HTTP`, URL `localhost:8000`.
2. **Bắt buộc khoá lại**, nếu không ai cũng vào được trang quản trị: Zero Trust → **Access → Applications → Add an application → Self-hosted**, domain `coolify.example.com`, tạo policy **Allow** chỉ cho email của bạn.

Từ đó, mỗi lần mở `https://coolify.example.com` Cloudflare sẽ gửi mã đăng nhập vào email của bạn.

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
