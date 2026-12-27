# CraftWeb — Minecraft trên Web (Hỗ trợ Server Crack/Offline & Mobile)

Trò chơi voxel 3D kiểu Minecraft chạy trực tiếp trên trình duyệt web (PC & điện thoại màn hình ngang toàn màn hình), kèm cầu nối **Node.js WebSocket ↔ TCP** (và **tự động fallback sang HTTP Long-Poll** khi proxy/webview chặn WebSocket) cho phép kết nối vào **server Minecraft Java Edition thật** bằng **tài khoản crack / offline (`online-mode=false`)**.

## Tính năng chính (v2.0)

- **Chơi đơn Sinh tồn & Sáng tạo đầy đủ:**
  - **Tự động lưu & tải thế giới (`localStorage`):** mọi khối phá/đặt, vị trí, giờ, máu, đói và hotbar đều được giữ nguyên khi tải lại trang; kèm nút **Tạo thế giới mới (Seed mới)** trong menu Tạm dừng.
  - **1.166 khối Minecraft `26.1` (`Uint16Array`, `minecraft-data`) + 35 vật phẩm:** cuốc/rìu/xẻng/kiếm (gỗ, đá, sắt, kim cương), than, quặng thô, thỏi sắt/vàng, kim cương, ngọc lục bảo, gậy gỗ, táo, bánh mì, thịt sống/chín — **vẽ pixel-art 16×16**.
  - **Chế tạo (`2×2` trong túi đồ `E` & `3×3` khi chuột phải Bàn chế tạo)** + **Lò nung (`Furnace`)** nung quặng/thịt/cát/đá cuội bằng than hoặc gỗ.
  - **Đào khối có vết nứt 10 cấp độ** theo độ cứng thực tế + tốc độ tăng theo đúng dụng cụ, **rơi khối 3D & tự hút nhặt** (sỏi, đá cuội, than, quặng thô, kim cương, táo, gậy...), phím **`Q` ném đồ**.
  - **Mob sống:** Lợn, Bò, Cừu, Gà (ban ngày) & Zombie, **Creeper biết phát nổ phá khối** (ban đêm), chiến đấu cận chiến bằng chuột trái (knockback, chớp đỏ, rơi thịt/thuốc súng/len).
  - **Đói/máu/hồi phục:** Chuột phải ăn thức ăn, no (`≥ 18`) tự hồi máu, sát thương rơi + chống rơi mép khi cúi (`Sneak`).
  - **Thế giới & hiệu ứng:** Hang động 3D + hồ dung nham gần đá nền, hình khối 3D thật cho `slab`/`carpet`/`pressure_plate`/`fence`, **bầu trời sao ban đêm**, **ánh sáng ấm khi cầm đuốc/đá phát sáng**, **màn sương xanh khi lặn dưới nước**, **Resource Pack `.zip` nạp ngay trên trình duyệt**, và âm thanh Web Audio đầy đủ (bước chân, phá/đặt, nhặt, ăn, đánh, đau, chế tạo, nổ).
- **Chơi mạng (Multiplayer — Server thật bằng tài khoản Crack/Offline)**:
  - Chỉ sử dụng **tài khoản offline/crack** (tên người chơi 3–16 ký tự `[a-zA-Z0-9_]`, không cần đăng nhập Microsoft).
  - **Tự động giải phân giải SRV DNS (`_minecraft._tcp.*`)** — nhập domain như `crossplayvn.seedloaf.gg` (để cổng `25565`) sẽ tự tìm đúng cổng server thật.
  - **Cầu nối kép (Dual Transport)**: ưu tiên **WebSocket (`/ws`)**, tự động chuyển sang **HTTP Long-Poll (`/api/bridge/*`)** nếu trình duyệt/proxy chặn WebSocket.
  - Kiểm tra **Ping server thật** (`GET /api/ping`): trạng thái online, số người chơi, phiên bản, MOTD, độ trễ ms, favicon.
  - Hỗ trợ tự động nhận diện phiên bản Minecraft Java hoặc chọn thủ công (`1.21.4`, `1.21.1`, `1.20.4`, `1.20.1`, `1.19.4`, `1.18.2`, `1.16.5`, `1.12.2`, `1.8.9`).
  - Đồng bộ chunk nén RLE theo thời gian thực, phá/đặt khối, chat (hỗ trợ `/register`, `/login` cho server AuthMe), danh sách người chơi (`Tab`), máu/đói/XP, dịch chuyển, hồi sinh và hiển thị người chơi/mob dạng khối.
  - Có sẵn danh sách server mẫu (`CrossplayVN — crossplayvn.seedloaf.gg`, `localhost:25565`) lưu trong `localStorage`.
- **Tối ưu điện thoại (Mobile Landscape & Fullscreen)**:
  - Manifest PWA (`display: fullscreen`, `orientation: landscape`), `100dvh`, hỗ trợ `env(safe-area-inset-*)`, màn hình nhắc xoay ngang kèm nút **Toàn màn hình & Xoay ngang**.
  - **Analog Joystick 360°** (đẩy hết vòng trên để tự động chạy nhanh), nút **Cúi/Hạ**, cụm nút kiểu Minecraft PE (**Phá** giữ đào liên tục, **Đặt** chạm/giữ, **Nhảy** chạm đúp bật/tắt bay), xoay camera đa điểm độc lập và thanh nút nhanh góc trên phải (`Chat`, `Túi đồ`, `Bay`, `Toàn màn hình`, `Menu`).
- **Kèm server thử nghiệm nội bộ (`npm run demo-server`)**: Server Minecraft Java `1.16.5` thật chạy `online-mode=false` tại `localhost:25565`.

## Cách chạy

```bash
npm install
npm start
```

Mở trình duyệt tại: `http://localhost:3000`

### Chạy kèm server Minecraft thử nghiệm nội bộ (tùy chọn)

Ở một cửa sổ terminal khác:

```bash
npm run demo-server
```

## Chạy trực tuyến (GitHub Pages + Bridge Server)

- **Giao diện Web (GitHub Pages — tự động deploy qua GitHub Actions):** `https://muitenvn.github.io/craftweb-minecraft/`
  - Chế độ **Chơi đơn** chạy ngay trên trình duyệt mà không cần backend.
  - Vì GitHub Pages chỉ host file tĩnh, để **Chơi mạng (kết nối server Minecraft Java thật)** từ bản GitHub Pages, bạn cần chạy backend Node.js (`server.js`) ở một nơi khác (ví dụ deploy miễn phí bằng **Render** với [render.yaml](render.yaml), **Railway / Fly.io / VPS** với [Dockerfile](Dockerfile), hoặc chạy `npm start` trên máy), rồi dán URL đó (VD: `https://ten-app.onrender.com`) vào ô **Địa chỉ Bridge Server Node.js** trong mục **Chơi mạng**.

## Lưu ý về tài khoản Crack

- Tài khoản offline/crack **kết nối được** tới các máy chủ Minecraft Java cấu hình `online-mode=false` (server crack, LAN, server riêng tự dựng).
- Các máy chủ bản quyền cấu hình `online-mode=true` sẽ **từ chối** xác thực offline — CraftWeb sẽ hiển thị thông báo rõ ràng khi gặp trường hợp này.
