# CraftWeb Cloud Java Desktop (OpenJDK 21 + noVNC cho Render / Docker)

Đây là cấu hình **Phương án 3** (Cloud Streaming Desktop mã nguồn mở) để chạy **môi trường Java 21 thật trên máy chủ** và điều khiển trực tiếp qua **trình duyệt web (HTML5 noVNC)** trên cả PC lẫn điện thoại màn hình ngang.

Kho mã này **chỉ dùng phần mềm mã nguồn mở** (`ubuntu:24.04`, `openjdk-21-jre`, `xvfb`, `openbox`, `x11vnc`, `novnc`, `websockify`, Mesa software OpenGL) — không chứa file game, JAR hay tài nguyên bản quyền nào.

## Lưu ý quan trọng về cấu hình Render
- **Render Free Tier** chỉ có **512 MB RAM / 0.1 CPU / không GPU / tắt sau 15 phút không dùng**.
  - Free Tier chạy tốt **`craftweb-bridge`** ([`render.yaml`](../render.yaml)) cho bản web **CraftWeb**,
  - **NHƯNG không đủ RAM** để mở Minecraft Java hiện đại (cần **2–4 GB+ RAM**).
- Để chạy Java desktop mượt trên Render, nên chọn tối thiểu gói **`standard` (2 GB RAM)** hoặc **`pro` (4 GB+ RAM)** — hoặc dùng Docker này trên **VPS riêng / PC nhà / server ARM nhiều RAM**.

## Cách triển khai lên Render từ GitHub
1. Đảm bảo repo GitHub đã được push (nhánh `main`).
2. Vào [Render Dashboard](https://dashboard.render.com/) → **New +** → **Web Service** (hoặc **Blueprint** dùng file [`render.cloud-java.yaml`](../render.cloud-java.yaml)).
3. Chọn repo **`muitenvn/craftweb-minecraft`**.
4. Thiết lập:
   - **Language / Runtime:** `Docker`
   - **Root Directory / Docker Context:** `cloud-java`
   - **Dockerfile Path:** `cloud-java/Dockerfile` (hoặc `Dockerfile` nếu đặt Root Directory là `cloud-java`)
5. **Biến môi trường (Environment Variables):**
   - `VNC_PASSWORD`: mật khẩu đăng nhập màn hình desktop (**rất nên đặt**, vì URL Render là công khai!)
   - `SCREEN_RES`: mặc định `1280x720` (có thể đổi sang `960x540` để nhẹ hơn trên điện thoại/mạng yếu)
   - `PORT`: Render tự cấp, container tự lắng nghe đúng cổng đó.
6. Nhấn **Create Web Service**. Khi deploy xong, mở URL Render → trình duyệt tự chuyển thẳng vào màn hình desktop HTML5 (tự co giãn toàn màn hình).

## Chạy Prism Launcher & đăng nhập Microsoft bên trong desktop
1. Trong màn hình desktop noVNC, **chuột phải màn hình nền** → chọn **Cài / Chạy Prism Launcher** (hoặc gõ `./setup-prism.sh` trong Terminal).
2. Script sẽ tự tải bản **Prism Launcher AppImage (mã nguồn mở GPL-3.0)** mới nhất từ GitHub Releases và chạy trực tiếp bằng `--appimage-extract-and-run` (không cần quyền FUSE trong container).
3. Đăng nhập **tài khoản Microsoft** trực tiếp qua OAuth chính chủ trong Prism Launcher.

## Chạy thử bằng Docker trên máy cá nhân (tùy chọn)
```bash
cd cloud-java
docker build -t craftweb-java-desktop .
docker run --rm -p 10000:10000 -e PORT=10000 -e VNC_PASSWORD=changeme -e SCREEN_RES=1280x720 craftweb-java-desktop
```
Rồi mở `http://localhost:10000` trên trình duyệt.
