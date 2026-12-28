# Open-source Java Desktop Streaming (OpenJDK 21 + Xvfb + Openbox + Mesa OpenGL + noVNC)
# Ready for Render / Railway / Fly.io / VPS / local Docker.
# Contains ZERO copyrighted game files, JARs, or assets.
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    DISPLAY=:1 \
    SCREEN_WIDTH=1280 \
    SCREEN_HEIGHT=720 \
    SCREEN_DEPTH=24 \
    PORT=10000 \
    LIBGL_ALWAYS_SOFTWARE=1 \
    GALLIUM_DRIVER=llvmpipe \
    HOME=/home/player

RUN apt-get update && apt-get install -y --no-install-recommends \
      openjdk-21-jre \
      xvfb \
      openbox \
      x11vnc \
      novnc \
      websockify \
      xterm \
      supervisor \
      mesa-utils \
      libgl1-mesa-dri \
      libgl1 \
      libopenal1 \
      libxrandr2 \
      libxi6 \
      libxcursor1 \
      libxxf86vm1 \
      libxtst6 \
      libpulse0 \
      libglib2.0-0 \
      libfontconfig1 \
      libegl1 \
      libfuse2t64 \
      fonts-noto-core \
      curl \
      ca-certificates \
      jq \
      x11-xserver-utils \
    && rm -rf /var/lib/apt/lists/*

# Non-root desktop user
RUN useradd -m -s /bin/bash player \
    && mkdir -p /home/player/.config/openbox /home/player/.vnc /home/player/data \
    && chown -R player:player /home/player

COPY openbox-menu.xml /home/player/.config/openbox/menu.xml
COPY setup-prism.sh /home/player/setup-prism.sh
COPY entrypoint.sh /usr/local/bin/entrypoint.sh

RUN chmod +x /usr/local/bin/entrypoint.sh /home/player/setup-prism.sh \
    && chown player:player /home/player/.config/openbox/menu.xml /home/player/setup-prism.sh

# Auto-redirect noVNC root URL to scaled autoconnect viewer (touch & landscape friendly)
RUN printf '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CraftWeb Java Desktop</title><meta http-equiv="refresh" content="0;url=vnc.html?autoconnect=true&resize=scale&reconnect=true"></head><body style="background:#111;color:#eee;font-family:sans-serif;text-align:center;padding:40px"><h2>Đang mở CraftWeb Java Desktop...</h2><p><a style="color:#84d652" href="vnc.html?autoconnect=true&resize=scale&reconnect=true">Nhấn vào đây nếu trình duyệt không tự chuyển</a></p></body></html>\n' > /usr/share/novnc/index.html

# Render sends HTTP health checks to $PORT
EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${PORT}/" > /dev/null || exit 1

USER player
WORKDIR /home/player

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
