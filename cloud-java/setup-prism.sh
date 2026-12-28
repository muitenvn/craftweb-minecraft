#!/usr/bin/env bash
set -euo pipefail

# Helper script: downloads the official open-source Prism Launcher (GPL-3.0)
# Linux x86_64 AppImage on demand into ~/data (no copyrighted game files bundled).
DATA_DIR="${HOME}/data"
APPIMAGE="${DATA_DIR}/PrismLauncher.AppImage"
mkdir -p "$DATA_DIR"

if [[ ! -f "$APPIMAGE" ]]; then
  echo "[setup-prism] Đang lấy bản phát hành mới nhất từ PrismLauncher/PrismLauncher..."
  API_URL="https://api.github.com/repos/PrismLauncher/PrismLauncher/releases/latest"
  DL_URL="$(curl -fsSL "$API_URL" | jq -r '.assets[] | select(.name | test("Linux-x86_64\\.AppImage$")) | .browser_download_url' | head -n 1)"

  if [[ -z "$DL_URL" || "$DL_URL" == "null" ]]; then
    echo "[setup-prism] Không tìm thấy link AppImage x86_64 trong release mới nhất."
    exit 1
  fi

  echo "[setup-prism] Tải xuống: $DL_URL"
  curl -fL --progress-bar "$DL_URL" -o "$APPIMAGE"
  chmod +x "$APPIMAGE"
  echo "[setup-prism] Tải xong!"
fi

echo "[setup-prism] Khởi chạy Prism Launcher (không cần FUSE trong Docker)..."
export XDG_DATA_HOME="${DATA_DIR}/xdg"
mkdir -p "$XDG_DATA_HOME"
exec "$APPIMAGE" --appimage-extract-and-run
