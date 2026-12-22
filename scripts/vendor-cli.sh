#!/usr/bin/env bash
# Use the published archive, or --ci for a tagged main build before npm
# publication. Only maintainers run this script. Jobs use the committed CLI.
set -euo pipefail
version="${1:?usage: scripts/vendor-cli.sh YY.MM.N [--ci]}"
[[ "${version}" =~ ^[0-9]{2}\.[0-9]{2}\.[0-9]+$ ]] || { echo "version must be YY.MM.N" >&2; exit 2; }
[[ $# == 1 || ( $# == 2 && "$2" == --ci ) ]] || { echo "usage: scripts/vendor-cli.sh YY.MM.N [--ci]" >&2; exit 2; }
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf -- "${work}"' EXIT
sha256() { (sha256sum "$1" 2>/dev/null || shasum -a 256 "$1") | cut -d' ' -f1; }

repo=https://github.com/screenrig/cli
archive="${work}/screenrig-cli.tgz"
if [[ "${2:-}" == --ci ]]; then
  # The CLI workflow creates an annotated tag and uploads a ZIP. Check the
  # exact tag commit, successful main run and GitHub's ZIP digest before use.
  commit="$(git ls-remote "${repo}.git" "refs/tags/v${version}^{}" | cut -f1)"
  [[ "${commit}" =~ ^[0-9a-f]{40}$ ]] || { echo "Missing annotated CLI tag v${version}" >&2; exit 1; }
  api=repos/screenrig/cli/actions
  run="$(gh api "${api}/workflows/ci.yml/runs?branch=main&event=push&status=success&head_sha=${commit}" \
    --jq '[.workflow_runs[] | select(.head_repository.full_name == "screenrig/cli")][0].id // empty')"
  [[ -n "${run}" ]] || { echo "No successful main build for v${version}" >&2; exit 1; }
  record="$(gh api "${api}/runs/${run}/artifacts" \
    --jq '.artifacts[] | select(.name == "screenrig-cli" and .expired == false) | [.id,.digest] | @tsv')"
  read -r id digest <<<"${record}"
  [[ -n "${id}" && -n "${digest}" ]] || { echo "No current CLI artifact for run ${run}" >&2; exit 1; }
  gh api "${api}/artifacts/${id}/zip" > "${work}/cli.zip"
  [[ "sha256:$(sha256 "${work}/cli.zip")" == "${digest}" ]] || { echo "CLI build checksum mismatch" >&2; exit 1; }
  unzip -p "${work}/cli.zip" screenrig-cli.tgz > "${archive}"
  source_url="${repo}/commit/${commit}"
else
  source_url="${repo}/releases/download/v${version}/screenrig-cli.tgz"
  curl -fsSL --retry 3 -o "${archive}" "${source_url}"
  expected="$(curl -fsSL --retry 3 "${source_url}.sha256" | cut -d' ' -f1)"
  [[ "${expected}" == "$(sha256 "${archive}")" ]] || { echo "CLI release checksum mismatch" >&2; exit 1; }
fi

tar -xzf "${archive}" -C "${work}"
node "${work}/package/dist/bin.js" --json version | node -e '
  const result = JSON.parse(require("fs").readFileSync(0, "utf8"));
  if (!result.ok || result.data.version !== process.argv[1]) throw Error("CLI version mismatch");
' "${version}"
printf 'version %s\narchive-sha256 %s\nsource %s\n' "${version}" "$(sha256 "${archive}")" "${source_url}" > "${work}/package/RELEASE"
if [[ "${2:-}" == --ci ]]; then
  printf 'build %s/actions/runs/%s\n' "${repo}" "${run}" >> "${work}/package/RELEASE"
fi
rm -rf -- "${root}/cli"
mv "${work}/package" "${root}/cli"
cat "${root}/cli/RELEASE"
