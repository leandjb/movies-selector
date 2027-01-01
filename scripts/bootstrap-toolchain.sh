#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
ENV_FILE=${TOOLCHAIN_ENV_FILE:-"$SCRIPT_DIR/toolchain.env"}
INSTALL_DIR=${COREPACK_INSTALL_DIR:-/usr/local/lib/corepack}
BIN_DIR=${COREPACK_BIN_DIR:-/usr/local/bin}

# shellcheck disable=SC1090
. "$ENV_FILE"

if [ -z "${COREPACK_VERSION:-}" ] || [ -z "${COREPACK_SHA512:-}" ]; then
  echo "Corepack version and SHA-512 integrity are required." >&2
  exit 1
fi

corepack_bin=""
if command -v corepack >/dev/null 2>&1; then
  corepack_bin=$(command -v corepack)
  if ! [ "$("$corepack_bin" --version 2>/dev/null || true)" = "$COREPACK_VERSION" ]; then
    corepack_bin=""
  fi
fi

if [ -z "$corepack_bin" ]; then
  temp_dir=$(mktemp -d)
  trap 'rm -rf "$temp_dir"' EXIT HUP INT TERM
  archive="$temp_dir/corepack.tgz"
  curl -fsSL "https://registry.npmjs.org/corepack/-/corepack-$COREPACK_VERSION.tgz" -o "$archive"
  actual_integrity="sha512-$(openssl dgst -sha512 -binary "$archive" | openssl base64 -A)"
  if [ "$actual_integrity" != "$COREPACK_SHA512" ]; then
    echo "Corepack archive integrity mismatch." >&2
    exit 1
  fi

  mkdir -p "$temp_dir/extracted"
  tar -xzf "$archive" -C "$temp_dir/extracted"
  mkdir -p "$(dirname "$INSTALL_DIR")" "$BIN_DIR"
  rm -rf "$INSTALL_DIR"
  mv "$temp_dir/extracted/package" "$INSTALL_DIR"
  chmod 755 "$INSTALL_DIR/dist/corepack.js"
  ln -sf "$INSTALL_DIR/dist/corepack.js" "$BIN_DIR/corepack"
  corepack_bin="$INSTALL_DIR/dist/corepack.js"
fi

cd "$ROOT"
COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$corepack_bin" enable
COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$corepack_bin" prepare --activate
