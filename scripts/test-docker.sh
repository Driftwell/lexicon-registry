#!/usr/bin/env bash
# Builds the image of the registry site, starts a container and asks it for a
# search. Needs Docker and network access. Not part of validate.sh, which must
# not need Docker.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

image="lexicon-registry-test:$$"
container=''
cleanup() {
  if [[ -n $container ]]; then docker rm -f "$container" >/dev/null; fi
  docker rmi -f "$image" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker build -f apps/registry/Dockerfile -t "$image" .
container="$(docker run -d -p 127.0.0.1::3000 "$image")"
address="$(docker port "$container" 3000/tcp | head -n 1)"

if ! node --input-type=module -e '
  const [address, namespace] = process.argv.slice(1);
  const expected = `${namespace}.license.statement`;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://${address}/api/search?q=license`);
      const { results } = await response.json();
      if (results[0]?.nsid !== expected) throw new Error(`first result: ${results[0]?.nsid}`);
      console.log(`The container answers: ${expected} comes first for "license".`);
      process.exit(0);
    } catch (error) {
      if (attempt === 49) console.error(error);
      await new Promise((done) => setTimeout(done, 200));
    }
  }
  process.exit(1);
' "$address" "$(node -p 'require("./namespace.json").namespace')"; then
  docker logs "$container" >&2
  exit 1
fi
