#!/usr/bin/env bash
# Publishes a new release of a screenRIG web app: signs in as the GitHub trust
# (a fresh GitHub Actions OIDC token for every CLI command) or as a service
# client with a secret, runs `screenrig app update`, and with promote moves
# every playlist that shows the app to the new release. The screenRIG CLI it
# runs is the one in cli/, pinned with this action's version.
set -euo pipefail
umask 077

fail() {
  echo "::error title=screenRIG::$1"
  exit 1
}

action_dir="${GITHUB_ACTION_PATH:?GITHUB_ACTION_PATH is not set: run this as a GitHub Action}"
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/screenrig.XXXXXXXX")"
trap 'rm -rf -- "${work}"' EXIT

client_id="${INPUT_CLIENT_ID:-}"
app="${INPUT_APP:-}"
directory="${INPUT_PATH:-}"
promote="${INPUT_PROMOTE:-false}"
secret="${INPUT_CLIENT_SECRET:-}"
api="${INPUT_API_URL:-https://api.screenrig.ai}"
api="${api%/}"

[[ "${client_id}" =~ ^((stage|qa|development)_)?scl_[A-Za-z0-9_-]+$ ]] || fail "client-id must be the GitHub trust's id (scl_...), shown on the web app's GitHub tab."
[[ "${app}" =~ ^((stage|qa|development)_)?app_[A-Za-z0-9_-]+$ ]] || fail "app must be the web app's id (app_...)."
[[ -d "${directory}" ]] || fail "path ${directory} is not a directory: build the app first."
[[ "${api}" =~ ^(https://[A-Za-z0-9.-]+|http://([A-Za-z0-9-]+\.)*localhost)(:[0-9]+)?$ ]] || fail "api-url must be an https origin, such as https://api.screenrig.ai."
case "${promote}" in true | false) ;; *) fail "promote must be true or false." ;; esac
if [[ -n "${secret}" ]]; then
  echo "::add-mask::${secret}"
fi

# Node: the runner's own when the CLI accepts it, else a pinned, checked
# download kept in this job's temporary directory (the job's PATH is untouched).
node_supported() {
  local version major minor patch
  version="$("$1" --version 2>/dev/null)" || return 1
  [[ "${version}" =~ ^v([0-9]+)\.([0-9]+)\.([0-9]+)$ ]] || return 1
  major="${BASH_REMATCH[1]}" minor="${BASH_REMATCH[2]}" patch="${BASH_REMATCH[3]}"
  case "${major}" in
    22) ((minor > 23 || minor == 23 && patch >= 4)) ;;
    24) ((minor > 22 || minor == 22 && patch >= 1)) ;;
    26) ((minor > 12 || minor == 12 && patch >= 1)) ;;
    *) ((major > 26)) ;;
  esac
}

sha256_of() {
  if command -v sha256sum >/dev/null; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi
}

node_bin="$(command -v node || true)"
if [[ -z "${node_bin}" ]] || ! node_supported "${node_bin}"; then
  node_version="24.22.1"
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64) platform="linux-x64" digest="6c172a9ab6718f7b801fb5a7bd486af2ee5e32758086a04b84fcce2aa77095e6" ;;
    Linux-aarch64 | Linux-arm64) platform="linux-arm64" digest="dbabf7a1cbf947e6059ffad2c27b80041db97dea1e553b62afdee7f13fca336e" ;;
    Darwin-x86_64) platform="darwin-x64" digest="65e450f90a6eaacd5000f611861c4ce65fadc87f813795dc4ed0c0e5f2fca2d4" ;;
    Darwin-arm64) platform="darwin-arm64" digest="654ba79de6155647e22321932b45f2a1ccb705976cc337c9b8e278beb085a628" ;;
    *) fail "This action runs on Linux and macOS runners (x64 or arm64)." ;;
  esac
  archive="${work}/node.tar.xz"
  curl -fsSL --retry 3 -o "${archive}" "https://nodejs.org/dist/v${node_version}/node-v${node_version}-${platform}.tar.xz" ||
    fail "Node ${node_version} could not be downloaded."
  [[ "$(sha256_of "${archive}")" == "${digest}" ]] || fail "The Node ${node_version} download does not match its checksum."
  tar -xJf "${archive}" -C "${work}"
  node_bin="${work}/node-v${node_version}-${platform}/bin/node"
fi

config="${work}/config.json"
cli() {
  "${node_bin}" "${action_dir}/cli/dist/bin.js" --json --api-url "${api}" --config "${config}" "$@"
}

# json FILE EXPRESSION prints one value of a CLI envelope ("" when absent).
json() {
  "${node_bin}" -e '
    const envelope = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const value = new Function("e", "return " + process.argv[2])(envelope);
    process.stdout.write(value === undefined || value === null ? "" : String(value));
  ' "$1" "$2"
}

# run NAME ARGS... runs one CLI command into ${work}/NAME.json, and on failure
# prints the problem the CLI answered and stops.
run() {
  local name="$1" status=0
  shift
  if [[ -z "${secret}" ]]; then
    fresh_token
  fi
  cli "$@" >"${work}/${name}.json" 2>"${work}/${name}.err" || status=$?
  if ((status != 0)); then
    local code detail hint
    code="$(json "${work}/${name}.json" 'e.error && e.error.code' 2>/dev/null || true)"
    detail="$(json "${work}/${name}.json" 'e.error && (e.error.detail || e.error.title)' 2>/dev/null || true)"
    hint="$(json "${work}/${name}.json" 'e.error && e.error.hint' 2>/dev/null || true)"
    sed -e 's/^/  /' "${work}/${name}.err" >&2 || true
    fail "screenrig ${name} failed (exit ${status})${code:+: ${code}}${detail:+: ${detail}}${hint:+ ${hint}}"
  fi
}

# fresh_token asks GitHub for a new OIDC token for this API: each one is
# accepted once, so every CLI command gets its own.
fresh_token() {
  [[ -n "${ACTIONS_ID_TOKEN_REQUEST_URL:-}" && -n "${ACTIONS_ID_TOKEN_REQUEST_TOKEN:-}" ]] ||
    fail "GitHub issued no OIDC token to this job. Add 'permissions: id-token: write' to the job (or the workflow), or set client-secret."
  local audience response
  audience="$("${node_bin}" -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "${api}")"
  response="${work}/oidc.json"
  curl -fsS --retry 3 -H "Authorization: bearer ${ACTIONS_ID_TOKEN_REQUEST_TOKEN}" \
    "${ACTIONS_ID_TOKEN_REQUEST_URL}&audience=${audience}" -o "${response}" || fail "GitHub refused this job an OIDC token."
  "${node_bin}" -e '
    const fs = require("fs");
    const token = JSON.parse(fs.readFileSync(process.argv[1], "utf8")).value;
    if (typeof token !== "string" || !token) process.exit(1);
    fs.writeFileSync(process.argv[2], token, { mode: 0o600 });
    process.stdout.write("::add-mask::" + token + "\n");
  ' "${response}" "${work}/assertion" || fail "GitHub's OIDC answer held no token."
  rm -f -- "${response}"
}

if [[ -n "${secret}" ]]; then
  printf '%s' "${secret}" >"${work}/secret"
  run login login --client-id "${client_id}" --client-secret-file "${work}/secret"
else
  : >"${work}/assertion"
  run login login --client-id "${client_id}" --client-assertion-file "${work}/assertion"
fi

run update app update "${app}" "${directory}"
release="$(json "${work}/update.json" 'e.data.application.release_id')"
state="$(json "${work}/update.json" 'e.data.operation && e.data.operation.state')"
[[ -n "${release}" ]] || fail "screenrig app update answered no release id."
[[ "${state}" == "succeeded" ]] || fail "The release ${release} did not publish (state ${state:-unknown})."
echo "Published ${release} of ${app}."
{
  echo "release-id=${release}"
  echo "operation-state=${state}"
} >>"${GITHUB_OUTPUT:-/dev/null}"
summary="### screenRIG\n\nPublished release \`${release}\` of \`${app}\`."

if [[ "${promote}" == "true" ]]; then
  run promote app use-release "${app}" "${release}" --apply
  count() { json "${work}/promote.json" "(e.data.playlists || []).filter((p) => p.outcome === '$1').length"; }
  ids() { json "${work}/promote.json" "(e.data.playlists || []).filter((p) => p.outcome === '$1').map((p) => p.playlist_id + (p.review_id ? ' (review ' + p.review_id + ')' : '') + (p.problem ? ': ' + p.problem.code : '')).join(', ')"; }
  applied="$(count applied)" proposed="$(count proposed)" refused="$(count refused)" unchanged="$(count unchanged)"
  {
    echo "playlists-moved=${applied}"
    echo "playlists-proposed=${proposed}"
  } >>"${GITHUB_OUTPUT:-/dev/null}"
  echo "Playlists: ${applied} moved, ${proposed} sent to Reviews, ${unchanged} unchanged, ${refused} refused."
  summary+="\n\nPlaylists: ${applied} moved, ${proposed} sent to Reviews, ${unchanged} already on it, ${refused} refused."
  if ((proposed > 0)); then
    echo "::notice title=screenRIG::${proposed} playlist moves wait in Reviews for a person to approve: $(ids proposed)"
  fi
  if ((refused > 0)); then
    printf '%b\n' "${summary}" >>"${GITHUB_STEP_SUMMARY:-/dev/null}"
    fail "${refused} playlists were not moved to ${release}: $(ids refused)"
  fi
fi
printf '%b\n' "${summary}" >>"${GITHUB_STEP_SUMMARY:-/dev/null}"
