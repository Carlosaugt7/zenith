#!/bin/sh
set -eu

escape_js() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

RAW_URL="${VITE_SUPABASE_URL:-${NEXT_PUBLIC_SUPABASE_URL:-${SUPABASE_URL:-}}}"
RAW_KEY="${VITE_SUPABASE_ANON_KEY:-${VITE_SUPABASE_PUBLISHABLE_KEY:-${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-${NEXT_PUBLIC_SUPABASE_ANON_KEY:-${SUPABASE_ANON_KEY:-}}}}}"

URL_VAL="$(escape_js "${RAW_URL}")"
KEY_VAL="$(escape_js "${RAW_KEY}")"

cat <<EOF > /usr/share/nginx/html/runtime-env.js
window.__ENV__ = {
  VITE_SUPABASE_URL: "${URL_VAL}",
  VITE_SUPABASE_ANON_KEY: "${KEY_VAL}"
};
EOF
