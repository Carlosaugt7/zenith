#!/bin/sh
set -eu

escape_js() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

URL_VAL="$(escape_js "${VITE_SUPABASE_URL:-}")"
KEY_VAL="$(escape_js "${VITE_SUPABASE_ANON_KEY:-}")"

cat <<EOF > /usr/share/nginx/html/env-config.js
window.__ENV__ = {
  VITE_SUPABASE_URL: "${URL_VAL}",
  VITE_SUPABASE_ANON_KEY: "${KEY_VAL}"
};
EOF
