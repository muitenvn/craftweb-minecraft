#!/usr/bin/env bash
set -euo pipefail

# Parse optional SCREEN_RES like "1280x720" or "960x540"
if [[ -n "${SCREEN_RES:-}" && "${SCREEN_RES}" =~ ^([0-9]+)x([0-9]+)$ ]]; then
  SCREEN_WIDTH="${BASH_REMATCH[1]}"
  SCREEN_HEIGHT="${BASH_REMATCH[2]}"
fi

export DISPLAY="${DISPLAY:-:1}"
export SCREEN_WIDTH="${SCREEN_WIDTH:-1280}"
export SCREEN_HEIGHT="${SCREEN_HEIGHT:-720}"
export SCREEN_DEPTH="${SCREEN_DEPTH:-24}"
export PORT="${PORT:-10000}"

mkdir -p "$HOME/.vnc" "$HOME/.config/openbox" "$HOME/data"

# Optional VNC password protection (STRONGLY recommended for public Render URLs)
if [[ -n "${VNC_PASSWORD:-}" ]]; then
  x11vnc -storepasswd "$VNC_PASSWORD" "$HOME/.vnc/passwd" >/dev/null
  VNC_AUTH_ARGS="-rfbauth $HOME/.vnc/passwd"
  echo "[cloud-java] VNC password protection: ENABLED"
else
  VNC_AUTH_ARGS="-nopw"
  echo "[cloud-java] WARNING: VNC_PASSWORD is not set — desktop is open without password! Set VNC_PASSWORD in Render Env Vars."
fi

# Generate Openbox autostart so a helpful welcome terminal appears on first connect
cat > "$HOME/.config/openbox/autostart" <<'EOF'
xsetroot -solid "#18201a" &
(
  sleep 1
  xterm -title "CraftWeb Java Desktop — Hướng dẫn nhanh" -geometry 88x22+40+40 -e bash -c '
    echo "========================================================"
    echo "  CraftWeb Cloud Java Desktop (OpenJDK 21 + noVNC)"
    echo "========================================================"
    echo ""
    java -version
    echo ""
    echo "  • OpenGL (Mesa llvmpipe): $(glxinfo -B 2>/dev/null | grep "OpenGL version" || echo "sẵn sàng")"
    echo "  • RAM khả dụng:"
    free -h | awk "NR==1 || NR==2 {print \"    \" \$0}"
    echo ""
    echo "  Chuột phải màn hình nền để mở menu:"
    echo "    1) Cài / Chạy Prism Launcher (open-source GPL-3.0)"
    echo "    2) Kiểm tra Java 21 & OpenGL"
    echo "    3) Mở Terminal"
    echo ""
    echo "  Hoặc chạy lệnh ngay tại đây:  ./setup-prism.sh"
    echo "========================================================"
    exec bash
  '
) &
EOF

# Write supervisord config for Xvfb, Openbox, x11vnc, and websockify/noVNC
SUP_CONF="/tmp/supervisord.conf"
cat > "$SUP_CONF" <<EOF
[supervisord]
nodaemon=true
logfile=/tmp/supervisord.log
pidfile=/tmp/supervisord.pid

[program:xvfb]
command=/usr/bin/Xvfb ${DISPLAY} -screen 0 ${SCREEN_WIDTH}x${SCREEN_HEIGHT}x${SCREEN_DEPTH} -ac +extension GLX +render -noreset
priority=10
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0

[program:openbox]
command=/bin/bash -c "sleep 1 && exec /usr/bin/openbox-session"
environment=DISPLAY="${DISPLAY}",HOME="${HOME}"
priority=20
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0

[program:x11vnc]
command=/bin/bash -c "sleep 2 && exec /usr/bin/x11vnc -display ${DISPLAY} -forever -shared -rfbport 5900 -localhost ${VNC_AUTH_ARGS} -xkb"
priority=30
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0

[program:novnc]
command=/usr/bin/websockify --web=/usr/share/novnc 0.0.0.0:${PORT} 127.0.0.1:5900
priority=40
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0
EOF

echo "[cloud-java] Starting ${SCREEN_WIDTH}x${SCREEN_HEIGHT} desktop on HTTP/WS port ${PORT}..."
exec /usr/bin/supervisord -c "$SUP_CONF"
