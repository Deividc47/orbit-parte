#!/usr/bin/env bash
set -u
mkdir -p runs || exit 2
rm -f runs/offline.json || exit 2
if [ "$(uname -s)" = Darwin ]; then
  rc=0
  node scripts/offline-mac.mjs || rc=$?
  npm run test:ui || exit 1
  exit "$rc"
fi
[ "$(uname -s)" = Linux ] || exit 2
command -v strace >/dev/null || exit 2
command -v unshare >/dev/null || exit 2
tmp=$(mktemp -d) || exit 2
trap 'rm -f "$tmp/control" "$tmp/trace"; rmdir "$tmp"' EXIT
capture() {
  local log=$1
  shift
  unshare --user --map-root-user --net -- strace -f -s 0 -e trace=connect,sendto,sendmsg,sendmmsg -o "$log" "$@"
}
capture "$tmp/control" node -e "require('node:net').connect(9,'127.0.0.1').on('error',()=>{})" || exit 2
grep -q 'AF_INET' "$tmp/control" || exit 2
rm -f runs/real.json || exit 2
rc=0
capture "$tmp/trace" node scripts/check.mjs real || rc=$?
if grep -Eq 'AF_INET6?' "$tmp/trace"; then exit 1; fi
if [ "$rc" -ne 0 ]; then
  if [ "$rc" -eq 1 ] && [ -f runs/real.json ]; then exit 1; fi
  exit 2
fi
node scripts/trace.mjs "$tmp/control" "$tmp/trace" || exit $?
npm run test:ui || exit 1
