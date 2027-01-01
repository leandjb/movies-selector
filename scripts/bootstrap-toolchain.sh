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

# Whether the nearest existing ancestor of a path is writable without privilege.
can_write() {
  probe=$1
  while [ ! -d "$probe" ]; do
    probe=$(dirname -- "$probe")
  done
  [ -w "$probe" ]
}

# Sets PRIV for writes under a path: empty when writable, "sudo -n" when only
# non-interactive escalation works. Returns non-zero when neither works.
resolve_privilege() {
  if can_write "$1"; then
    PRIV=""
  elif command -v sudo >/dev/null 2>&1 && sudo -n true >/dev/null 2>&1; then
    PRIV="sudo -n"
  else
    return 1
  fi
}

fail_unwritable() {
  echo "Cannot write $1: the directory is not writable and sudo needs a password." >&2
  echo "Run this script with sudo (sudo $0) or make $1 writable." >&2
  exit 1
}

# Replaces $2 with the prepared directory $1. $1 must live beside $2 so the
# move is a rename. A failed swap restores the previous directory.
swap_directory() {
  if [ -e "$2" ]; then
    old="$2.old.$$"
    $PRIV mv "$2" "$old"
    if ! $PRIV mv "$1" "$2"; then
      $PRIV mv "$old" "$2"
      $PRIV rm -rf "$1"
      return 1
    fi
    $PRIV rm -rf "$old"
  else
    $PRIV mv "$1" "$2"
  fi
}

# Copies the verified package to a staging path beside $1, then swaps it in.
install_package() {
  stage="$1.new.$$"
  $PRIV mkdir -p "$(dirname -- "$1")"
  $PRIV rm -rf "$stage"
  if ! $PRIV cp -R "$extracted_package" "$stage"; then
    $PRIV rm -rf "$stage"
    return 1
  fi
  $PRIV chmod 755 "$stage/dist/corepack.js"
  swap_directory "$stage" "$1"
}

corepack_bin=""
active_bin=""
if command -v corepack >/dev/null 2>&1; then
  active_bin=$(command -v corepack)
  if [ "$("$active_bin" --version 2>/dev/null || true)" = "$COREPACK_VERSION" ]; then
    corepack_bin=$active_bin
  fi
fi

if [ -z "$corepack_bin" ]; then
  # Resolve the destination before downloading so an unwritable host fails fast.
  # Preferred: replace the active installation's package directory in place.
  # Otherwise install into INSTALL_DIR and relink the active (or default) shim.
  mode=prefix
  active_package=""
  if [ -n "$active_bin" ]; then
    active_real=$(readlink -f "$active_bin" 2>/dev/null || true)
    case "$active_real" in
      */dist/corepack.js)
        candidate=$(dirname -- "$(dirname -- "$active_real")")
        if [ -f "$candidate/package.json" ] &&
          grep -q '"name"[[:space:]]*:[[:space:]]*"corepack"' "$candidate/package.json" &&
          can_write "$(dirname -- "$candidate")"; then
          mode=in-place
          active_package=$candidate
        fi
        ;;
    esac
  fi

  if [ "$mode" = "prefix" ]; then
    resolve_privilege "$INSTALL_DIR" || fail_unwritable "$INSTALL_DIR"
    install_priv=$PRIV
    link_path=${active_bin:-"$BIN_DIR/corepack"}
    resolve_privilege "$(dirname -- "$link_path")" || fail_unwritable "$(dirname -- "$link_path")"
    link_priv=$PRIV
  fi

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
  extracted_package="$temp_dir/extracted/package"

  if [ "$mode" = "in-place" ]; then
    PRIV=""
    install_package "$active_package"
    corepack_bin=$active_bin
  else
    PRIV=$install_priv
    install_package "$INSTALL_DIR"
    PRIV=$link_priv
    $PRIV mkdir -p "$(dirname -- "$link_path")"
    $PRIV ln -sf "$INSTALL_DIR/dist/corepack.js" "$link_path"
    corepack_bin="$INSTALL_DIR/dist/corepack.js"
  fi

  if [ -n "$active_bin" ] && [ "$("$active_bin" --version 2>/dev/null || true)" != "$COREPACK_VERSION" ]; then
    echo "The corepack on PATH ($active_bin) still does not report $COREPACK_VERSION." >&2
    exit 1
  fi
fi

cd "$ROOT"
COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$corepack_bin" enable
COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$corepack_bin" prepare --activate
