#!/usr/bin/env bash
# Replaces cli/ with a published screenRIG CLI release: the release archive
# screenrig/cli attached to tag vVERSION, checked against the SHA-256 file
# attached beside it. cli/RELEASE records the version and the archive digest.
#   scripts/vendor-cli.sh 26.12.17
set -euo pipefail
version="${1:?usage: scripts/vendor-cli.sh YY.MM.N}"
[[ "${version}" =~ ^[0-9]{2}\.[0-9]{2}\.[0-9]+$ ]] || { echo "version must be YY.MM.N" >&2; exit 2; }
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf -- "${work}"' EXIT
base="https://github.com/screenrig/cli/releases/download/v${version}"
curl -fsSL --retry 3 -o "${work}/screenrig-cli.tgz" "${base}/screenrig-cli.tgz"
curl -fsSL --retry 3 -o "${work}/screenrig-cli.tgz.sha256" "${base}/screenrig-cli.tgz.sha256"
expected="$(cut -d' ' -f1 "${work}/screenrig-cli.tgz.sha256")"
actual="$( (sha256sum "${work}/screenrig-cli.tgz" 2>/dev/null || shasum -a 256 "${work}/screenrig-cli.tgz") | cut -d' ' -f1)"
[[ "${expected}" == "${actual}" ]] || { echo "screenrig-cli.tgz does not match its SHA-256 file" >&2; exit 1; }
tar -xzf "${work}/screenrig-cli.tgz" -C "${work}"
rm -rf -- "${root}/cli"
mv "${work}/package" "${root}/cli"
printf 'version %s\narchive-sha256 %s\nsource %s/screenrig-cli.tgz\n' "${version}" "${actual}" "${base}" > "${root}/cli/RELEASE"
node "${root}/cli/dist/bin.js" --json version
