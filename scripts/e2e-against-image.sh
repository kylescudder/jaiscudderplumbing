#!/usr/bin/env bash
# Runs the E2E suite against a built production image: Caddy serving the
# static site, started with the same hardening as compose.yaml, on a free
# loopback port. The container is removed even when the tests fail.
#
#   docker build -t jaiscudderplumbing:e2e .
#   bun run test:e2e:image jaiscudderplumbing:e2e
set -euo pipefail

image=${1:?usage: bun run test:e2e:image <image>}
mkdir -p artifacts/e2e

container=$(docker run -d --read-only --cap-drop ALL \
  --security-opt no-new-privileges:true -p 127.0.0.1::8080 "$image")
cleanup() {
  docker logs "$container" > artifacts/e2e/container.log 2>&1 || true
  docker rm -f "$container" > /dev/null
}
trap cleanup EXIT

port=$(docker port "$container" 8080/tcp | head -n 1 | sed 's/.*://')
base_url="http://127.0.0.1:$port"
for _ in $(seq 1 30); do
  curl -fsS "$base_url/healthz" > /dev/null 2>&1 && break
  sleep 1
done
echo "Production image healthy at $base_url: $(curl -fsS "$base_url/healthz")"

# On Linux, the host's network addresses keep changing for a few seconds
# after Docker attaches a container (for example IPv6 duplicate address
# detection on its veth). Chromium aborts requests in flight when that
# happens (net::ERR_NETWORK_CHANGED), so wait until the addresses have been
# stable for three consecutive seconds before starting the browser.
if command -v ip > /dev/null 2>&1; then
  previous=''
  stable=0
  for _ in $(seq 1 30); do
    current=$(ip -o addr show | sort)
    if [ "$current" = "$previous" ]; then
      stable=$((stable + 1))
      [ "$stable" -ge 3 ] && break
    else
      stable=0
    fi
    previous=$current
    sleep 1
  done
  echo "Host network addresses stable for ${stable}s"
fi

E2E_BASE_URL="$base_url" bun run test:e2e
