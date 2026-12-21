import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  processSettings
} from "./chunk-RSXEZUCE.js";
import {
  SCREEN_TAG_PATTERN,
  isResourceID,
  screenFolderId
} from "./chunk-FHX5YTTO.js";
import {
  CliError,
  ExitCode,
  OAUTH_PROBLEMS,
  configError,
  fileError,
  makeProblem,
  networkError,
  parseRetryAfter,
  redactTextForSurface,
  unexpectedResponseError,
  usageError,
  withRetryAfter
} from "./chunk-I3OHWFXH.js";
import {
  __export
} from "./chunk-3FYAGULW.js";

// dist/oauth.js
var oauth_exports = {};
__export(oauth_exports, {
  ACCESS_LEVELS: () => ACCESS_LEVELS,
  GRANT_DEVICE_CODE: () => GRANT_DEVICE_CODE,
  OAUTH_CLIENT_ID: () => OAUTH_CLIENT_ID,
  OAUTH_TIMEOUT_MS: () => OAUTH_TIMEOUT_MS,
  OAuthClient: () => OAuthClient,
  SCOPE_IDENTITY: () => SCOPE_IDENTITY,
  accessClaims: () => accessClaims,
  accessFromScope: () => accessFromScope,
  accessLabel: () => accessLabel,
  clientAssertion: () => clientAssertion,
  isServiceClientId: () => isServiceClientId,
  isSessionJwt: () => isSessionJwt,
  jwkThumbprint: () => jwkThumbprint,
  loopbackOrigin: () => loopbackOrigin,
  newOAuthRequestId: () => newOAuthRequestId,
  oauthUnavailable: () => oauthUnavailable,
  publicJwk: () => publicJwk,
  readKeyFile: () => readKeyFile,
  serviceCredentialsFromConfig: () => serviceCredentialsFromConfig
});
import { createHash, createPrivateKey, createPublicKey, randomBytes, sign } from "node:crypto";
var OAUTH_CLIENT_ID = "screenrig-cli";
var GRANT_DEVICE_CODE = "urn:ietf:params:oauth:grant-type:device_code";
var SCOPE_IDENTITY = "identity";
var OAUTH_TIMEOUT_MS = 6e4;
var ACCESS_LEVELS = ["read", "propose", "manage"];
function accessLabel(level) {
  return level === "manage" ? "Manage" : level === "propose" ? "Propose" : "Read only";
}
function accessFromScope(scope) {
  return ACCESS_LEVELS.find((level) => scope.includes("access:".concat(level))) ?? "read";
}
function isSessionJwt(token) {
  return typeof token === "string" && /^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
}
function accessClaims(token) {
  if (!isSessionJwt(token))
    return void 0;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    if (typeof payload.exp !== "number")
      return void 0;
    const scope = typeof payload.scope === "string" ? payload.scope.split(" ").filter(Boolean) : [];
    return {
      exp: payload.exp,
      ...payload.projects && typeof payload.projects === "object" && !Array.isArray(payload.projects) ? { projects: payload.projects } : {},
      ...typeof payload.prj === "string" && payload.prj ? { prj: payload.prj } : {},
      ...typeof payload.sid === "string" && payload.sid ? { sid: payload.sid } : {},
      ...typeof payload.sub === "string" ? { sub: payload.sub } : {},
      ...typeof payload.client_id === "string" ? { clientId: payload.client_id } : {},
      scope
    };
  } catch {
    return void 0;
  }
}
function newOAuthRequestId() {
  return randomBytes(32).toString("base64url");
}
function loopbackOrigin(url) {
  const host = url.hostname;
  return url.protocol === "http:" && (host === "localhost" || host.endsWith(".localhost") || host === "127.0.0.1" || host === "[::1]");
}
function oauthProblem(error, status, description, retryAfter) {
  if (error === "invalid_scope" && description?.startsWith("project_selection_inactive:")) {
    return new CliError(makeProblem("project_selection_inactive", "Project selection changed", status, "A selected project is no longer available. Use screenrig project list to find remaining projects. If none remain, ask an administrator for access.", { next: { command: "screenrig project token --projects <project-id>", reason: "Select a project already approved for this sign-in." } }), ExitCode.Auth);
  }
  const row = Object.hasOwn(OAUTH_PROBLEMS, error) ? OAUTH_PROBLEMS[error] : void 0;
  const rawDetail = description ? "".concat(description, " (").concat(error, ")") : "The authorization server answered ".concat(error, ".");
  const detail = redactTextForSurface(rawDetail, "oauth_error");
  if (!row) {
    return new CliError(makeProblem("oauth_error", "Authorization failed", status, detail));
  }
  const problem = withRetryAfter(makeProblem(row.code, row.title, status, detail, row.next ? { next: row.next } : void 0), parseRetryAfter(retryAfter, Date.now()));
  return new CliError(problem, row.exitCode);
}
function oauthUnavailable(detail, status = 404) {
  return new CliError(makeProblem("oauth_unavailable", "Sign-in unavailable", status, redactTextForSurface(detail, "oauth_error")), ExitCode.Unexpected);
}
function errorBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return void 0;
  const { error, error_description: description } = body;
  return typeof error === "string" && error ? { error, ...typeof description === "string" ? { error_description: description } : {} } : void 0;
}
function jsonObject(response) {
  let body = response.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return void 0;
    }
  }
  return body && typeof body === "object" && !Array.isArray(body) && !(body instanceof Uint8Array) ? body : void 0;
}
function unexpected(status, detail) {
  return new CliError(makeProblem("unexpected_response", "Unexpected response", status, redactTextForSurface(detail, "oauth_error")), status >= 500 ? ExitCode.Server : ExitCode.Unexpected);
}
function refusal(response, what) {
  const body = errorBody(jsonObject(response));
  const retryAfter = response.headers["retry-after"];
  if (response.status === 429)
    return oauthProblem("rate_limited", 429, void 0, retryAfter);
  if (body?.error === "invalid_grant" && response.status !== 400 && response.status !== 401) {
    if (response.status >= 500)
      return oauthProblem("temporarily_unavailable", response.status, void 0, retryAfter);
    return unexpected(response.status, "The authorization server returned an inconsistent grant refusal. Retry the request.");
  }
  if (body) {
    if (body.error === "authorization_pending" || body.error === "slow_down") {
      return new CliError(makeProblem(body.error, body.error, response.status, redactTextForSurface(body.error_description ?? body.error, "oauth_error")));
    }
    return oauthProblem(body.error, response.status, body.error_description, retryAfter);
  }
  return unexpected(response.status, "The authorization server answered ".concat(what, " with HTTP ").concat(response.status, " and no OAuth error."));
}
function tokenSet(response) {
  const body = jsonObject(response);
  const accessToken = body?.access_token;
  const refreshToken = body?.refresh_token;
  if (!body || typeof accessToken !== "string" || !isSessionJwt(accessToken) || typeof body.token_type !== "string" || body.token_type.toLowerCase() !== "bearer" || refreshToken !== void 0 && (typeof refreshToken !== "string" || !refreshToken)) {
    throw unexpected(response.status, "The token response does not carry a bearer session JWT.");
  }
  const refreshExpiresAt = body.refresh_expires_at;
  return {
    accessToken,
    expiresIn: typeof body.expires_in === "number" ? body.expires_in : 900,
    ...typeof refreshToken === "string" ? { refreshToken } : {},
    ...typeof refreshExpiresAt === "number" ? { refreshExpiresAt } : {},
    scope: typeof body.scope === "string" ? body.scope.split(" ").filter(Boolean) : accessClaims(accessToken)?.scope ?? []
  };
}
function formEncode(value) {
  return encodeURIComponent(value).replace(/%20/g, "+");
}
var OAuthClient = class {
  apiUrl;
  transport;
  service;
  metadata;
  constructor(apiUrl, transport, service) {
    this.apiUrl = apiUrl;
    this.transport = transport;
    this.service = service;
  }
  get issuer() {
    return new URL(this.apiUrl).origin;
  }
  /** One request to the authorization server, never redirected. */
  async send(method, endpoint, form, headers = {}) {
    const target = new URL(endpoint);
    if (target.origin !== this.issuer) {
      throw oauthUnavailable("The authorization server named ".concat(target.origin, ", not ").concat(this.issuer, ". Nothing was sent."), 400);
    }
    const response = await this.transport.request({
      method,
      path: target.pathname,
      headers: { accept: "application/json", ...form ? { "content-type": "application/x-www-form-urlencoded" } : {}, ...headers },
      ...form ? { body: form.toString() } : {},
      credential: true,
      timeout_ms: OAUTH_TIMEOUT_MS
    });
    if (response.status >= 300 && response.status < 400) {
      throw new CliError(makeProblem("credential_redirect_refused", "Redirect refused", response.status, redactTextForSurface("The authorization server answered ".concat(target.pathname, " with a redirect (HTTP ").concat(response.status, "). Nothing was sent onward."), "oauth_error")), ExitCode.Unexpected);
    }
    return response;
  }
  discover() {
    this.metadata ??= this.discoverOnce();
    return this.metadata;
  }
  /** Fetch and validate the discovery document, so no lock is held for it. */
  async ready() {
    await this.discover();
  }
  /** RFC 8414 metadata, accepted only when it names this exact origin and serves every endpoint from it. */
  async discoverOnce() {
    const server = new URL(this.issuer);
    if (server.protocol !== "https:" && !loopbackOrigin(server)) {
      throw oauthUnavailable("".concat(server.origin, " is not HTTPS. Nothing was sent."), 400);
    }
    const response = await this.send("GET", "".concat(server.origin, "/.well-known/oauth-authorization-server"));
    const metadata = response.status === 200 ? jsonObject(response) : void 0;
    if (!metadata)
      throw oauthUnavailable("".concat(server.origin, " has no authorization server metadata (HTTP ").concat(response.status, ")."), response.status === 200 ? 502 : response.status);
    if (metadata.issuer !== server.origin) {
      throw oauthUnavailable("The authorization server metadata names issuer ".concat(JSON.stringify(metadata.issuer), ", not ").concat(server.origin, ". Nothing was sent."), 400);
    }
    for (const name of ["token_endpoint", "revocation_endpoint", "device_authorization_endpoint"]) {
      const value = metadata[name];
      if (value === void 0)
        continue;
      let endpoint;
      try {
        endpoint = new URL(String(value));
      } catch {
        throw oauthUnavailable("The authorization server metadata has an invalid ".concat(name, ". Nothing was sent."), 400);
      }
      if (typeof value !== "string" || endpoint.origin !== server.origin || endpoint.protocol !== "https:" && !loopbackOrigin(endpoint)) {
        throw oauthUnavailable("The authorization server metadata puts ".concat(name, " at ").concat(endpoint.origin, ", not ").concat(server.origin, ". Nothing was sent."), 400);
      }
    }
    if (typeof metadata.token_endpoint !== "string")
      throw oauthUnavailable("The authorization server metadata has no token endpoint. Nothing was sent.");
    return metadata;
  }
  /** Client authentication: a service client by HTTP Basic or a signed assertion, the CLI by its public client_id. */
  async authenticate(form, metadata) {
    const service = this.service;
    if (!service) {
      form.set("client_id", OAUTH_CLIENT_ID);
      return {};
    }
    if (service.method === "client_secret_basic") {
      return { authorization: "Basic ".concat(Buffer.from("".concat(formEncode(service.clientId), ":").concat(formEncode(service.secret))).toString("base64")) };
    }
    form.set("client_id", service.clientId);
    form.set("client_assertion_type", CLIENT_ASSERTION_TYPE);
    form.set("client_assertion", service.method === "client_assertion" ? await service.assertion() : clientAssertion(service, metadata.issuer));
    return {};
  }
  async grant(params) {
    const metadata = await this.discover();
    const form = new URLSearchParams(params);
    const headers = await this.authenticate(form, metadata);
    const response = await this.send("POST", metadata.token_endpoint, form, headers);
    if (response.status !== 200)
      throw refusal(response, "the token request");
    return tokenSet(response);
  }
  async refresh(refreshToken, options) {
    const tokens = await this.grant({
      grant_type: "refresh_token",
      resource: "".concat(this.issuer, "/api"),
      refresh_token: refreshToken,
      request_id: options.requestId,
      ...options.projects?.length ? { projects: options.projects.join(" ") } : options.projects ? { scope: SCOPE_IDENTITY } : {}
    });
    if (!tokens.refreshToken?.trim() || tokens.refreshToken.trim() !== tokens.refreshToken || tokens.refreshToken === refreshToken) {
      throw unexpected(200, "The renewal response was incomplete. Retry the same command.");
    }
    return { ...tokens, refreshToken: tokens.refreshToken };
  }
  async startDevice(options) {
    const metadata = await this.discover();
    if (!metadata.device_authorization_endpoint)
      throw oauthUnavailable("The authorization server offers no device sign-in.");
    const form = new URLSearchParams({
      scope: "access:".concat(options.access),
      agent_type: "cli",
      ...options.projectId ? { project_id: options.projectId } : {},
      ...options.name ? { name: options.name } : {},
      ...options.platform ? { platform: options.platform } : {},
      ...options.version ? { version: options.version } : {},
      ...options.installSource ? { install_source: options.installSource } : {}
    });
    const headers = { ...await this.authenticate(form, metadata), ...options.bearer ? { authorization: "Bearer ".concat(options.bearer) } : {} };
    const response = await this.send("POST", metadata.device_authorization_endpoint, form, headers);
    if (response.status !== 200)
      throw refusal(response, "the device sign-in");
    const body = jsonObject(response);
    if (!body || typeof body.device_code !== "string" || typeof body.user_code !== "string" || typeof body.verification_uri !== "string" || typeof body.verification_uri_complete !== "string" || typeof body.expires_in !== "number") {
      throw unexpected(200, "The device sign-in answer is incomplete.");
    }
    return {
      deviceCode: body.device_code,
      userCode: body.user_code,
      verificationUri: body.verification_uri,
      verificationUriComplete: body.verification_uri_complete,
      expiresIn: body.expires_in,
      interval: typeof body.interval === "number" && body.interval >= 5 ? body.interval : 5
    };
  }
  /** A service client's token: 15 minutes, its project, no refresh token. */
  clientCredentials(options = {}) {
    if (!this.service)
      throw new CliError(makeProblem("client_not_allowed", "Client not allowed", 400, "Only a service client uses client credentials."), ExitCode.Auth);
    return this.grant({ grant_type: "client_credentials", ...options.resource ? { resource: options.resource } : {} });
  }
  /** One poll of a device login. Pending and slow_down are states, not errors. */
  async pollDevice(deviceCode) {
    try {
      return { status: "approved", tokens: await this.grant({ grant_type: GRANT_DEVICE_CODE, device_code: deviceCode }) };
    } catch (err) {
      if (err instanceof CliError && err.problem.code === "authorization_pending")
        return { status: "pending" };
      if (err instanceof CliError && err.problem.code === "slow_down")
        return { status: "slow_down" };
      throw err;
    }
  }
  /** RFC 7009. The server answers 200 for an unknown or expired token too. */
  async revoke(token) {
    const metadata = await this.discover();
    if (!metadata.revocation_endpoint)
      throw oauthUnavailable("The authorization server offers no revocation endpoint.");
    const form = new URLSearchParams({ token, token_type_hint: "refresh_token" });
    const headers = await this.authenticate(form, metadata);
    const response = await this.send("POST", metadata.revocation_endpoint, form, headers);
    if (response.status !== 200)
      throw refusal(response, "the revocation");
  }
};
var CLIENT_ASSERTION_TYPE = "urn:ietf:params:oauth:client-assertion-type:jwt-bearer";
var ASSERTION_LIFETIME_S = 60;
function clientAssertion(service, issuer, now = Date.now()) {
  const iat = Math.floor(now / 1e3);
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const input = "".concat(part({ alg: service.alg, kid: service.kid, typ: "JWT" }), ".").concat(part({
    iss: service.clientId,
    sub: service.clientId,
    aud: issuer,
    iat,
    nbf: iat,
    exp: iat + ASSERTION_LIFETIME_S,
    jti: randomBytes(16).toString("base64url")
  }));
  const data = Buffer.from(input);
  const signature = service.alg === "EdDSA" ? sign(null, data, service.key) : service.alg === "ES384" ? sign("sha384", data, { key: service.key, dsaEncoding: "ieee-p1363" }) : service.alg === "ES256" ? sign("sha256", data, { key: service.key, dsaEncoding: "ieee-p1363" }) : sign("sha256", data, service.key);
  return "".concat(input, ".").concat(signature.toString("base64url"));
}
var SERVICE_CLIENT_ID_RE = /^(?:(?:stage|qa|development)_)?scl_[A-Za-z0-9_-]+$/;
function isServiceClientId(value) {
  return typeof value === "string" && SERVICE_CLIENT_ID_RE.test(value);
}
function credentialsError(detail) {
  return new CliError(makeProblem("config_error", "Service client configuration", 400, redactTextForSurface(detail, "oauth_error"), {
    next: { command: "screenrig service-client --help", reason: "Shows how a service client is created and which variables a run sets." }
  }), ExitCode.Config);
}
function algorithmOf(jwk) {
  if (jwk.kty === "EC" && jwk.crv === "P-384")
    return "ES384";
  if (jwk.kty === "OKP" && jwk.crv === "Ed25519")
    return "EdDSA";
  if (jwk.kty === "EC" && jwk.crv === "P-256")
    return "ES256";
  if (jwk.kty === "RSA" && typeof jwk.n === "string" && Buffer.from(jwk.n, "base64url").length * 8 >= 2048)
    return "RS256";
  throw credentialsError("The key must be EC P-384, Ed25519, EC P-256 or RSA of at least 2048 bits.");
}
function publicJwk(jwk) {
  const { d: _d, p: _p, q: _q, dp: _dp, dq: _dq, qi: _qi, oth: _oth, k: _k, priv: _priv, key_ops: _ops, ext: _ext, ...rest } = jwk;
  return rest;
}
function jwkThumbprint(jwk) {
  const required = jwk.kty === "RSA" ? { e: jwk.e, kty: jwk.kty, n: jwk.n } : jwk.kty === "EC" ? { crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y } : { crv: jwk.crv, kty: jwk.kty, x: jwk.x };
  return createHash("sha256").update(JSON.stringify(required)).digest("base64url");
}
function readKeyFile(text) {
  const trimmed = text.trim();
  let jwk;
  let privateKey;
  try {
    if (trimmed.startsWith("{")) {
      jwk = JSON.parse(trimmed);
      if (typeof jwk.d === "string")
        privateKey = createPrivateKey({ key: jwk, format: "jwk" });
    } else if (trimmed.includes("PRIVATE KEY")) {
      privateKey = createPrivateKey(trimmed);
      jwk = privateKey.export({ format: "jwk" });
    } else {
      jwk = createPublicKey(trimmed).export({ format: "jwk" });
    }
  } catch {
    throw credentialsError("The key file is not a JWK or a PEM key.");
  }
  if (!jwk || typeof jwk !== "object" || typeof jwk.kty !== "string")
    throw credentialsError("The key file is not a JWK or a PEM key.");
  const alg = algorithmOf(jwk);
  const publicKey = publicJwk(jwk);
  const kid = typeof jwk.kid === "string" && jwk.kid ? jwk.kid : jwkThumbprint(publicKey);
  return { publicKey: { ...publicKey, kid }, ...privateKey ? { privateKey } : {}, kid, alg };
}
async function serviceCredentialsFromConfig(stored, readText) {
  const clientId = stored.client_id;
  if (!isServiceClientId(clientId))
    throw credentialsError("The saved service client id is not a service client id (scl_...); run screenrig login --client-id again.");
  const files = [stored.key_file, stored.secret_file, stored.assertion_file].filter(Boolean);
  if (files.length !== 1)
    throw credentialsError("The saved service client needs exactly one of a key file, a secret file or an assertion file; run screenrig login --client-id again.");
  const file = files[0];
  const kind = stored.key_file ? "key" : stored.secret_file ? "secret" : "assertion";
  const readTrimmed = async () => {
    let text2;
    try {
      text2 = await readText(file);
    } catch {
      throw credentialsError("The service client's ".concat(kind, " file ").concat(file, " cannot be read."));
    }
    return text2.trim();
  };
  if (stored.assertion_file) {
    if (!await readTrimmed())
      throw credentialsError("The service client's assertion file ".concat(file, " is empty."));
    return {
      clientId,
      method: "client_assertion",
      assertion: async () => {
        const assertion = await readTrimmed();
        if (!assertion)
          throw credentialsError("The service client's assertion file ".concat(file, " is empty."));
        return assertion;
      }
    };
  }
  const text = await readTrimmed();
  if (stored.secret_file) {
    if (!text)
      throw credentialsError("The service client's secret file ".concat(file, " is empty."));
    return { clientId, method: "client_secret_basic", secret: text };
  }
  const key = readKeyFile(text);
  if (!key.privateKey)
    throw credentialsError("The service client's key file ".concat(file, " must hold the private key; the server keeps only the public one."));
  return { clientId, method: "private_key_jwt", key: key.privateKey, kid: key.kid, alg: key.alg };
}

// dist/screen-control.js
var screen_control_exports = {};
__export(screen_control_exports, {
  LEVEL_DISPLAYS_MAX: () => LEVEL_DISPLAYS_MAX,
  LEVEL_IDLE_DEFAULT_S: () => LEVEL_IDLE_DEFAULT_S,
  LEVEL_IDLE_MAX_S: () => LEVEL_IDLE_MAX_S,
  LEVEL_IDLE_MIN_S: () => LEVEL_IDLE_MIN_S,
  SCHEDULE_DATES_MAX: () => SCHEDULE_DATES_MAX,
  SCHEDULE_ENTRIES_MAX: () => SCHEDULE_ENTRIES_MAX,
  SCHEDULE_EXCEPT_MAX: () => SCHEDULE_EXCEPT_MAX,
  SCHEDULE_MONTHLY_MAX: () => SCHEDULE_MONTHLY_MAX,
  SCHEDULE_WINDOWS_MAX: () => SCHEDULE_WINDOWS_MAX,
  TAKEOVER_FOR_MAX_MS: () => TAKEOVER_FOR_MAX_MS,
  TAKEOVER_MAX_MS: () => TAKEOVER_MAX_MS,
  TAKEOVER_REASON_MAX: () => TAKEOVER_REASON_MAX,
  assignmentLine: () => assignmentLine,
  dataConditionText: () => dataConditionText,
  dateText: () => dateText,
  durationMs: () => durationMs,
  durationOption: () => durationOption,
  effectivePlaylistText: () => effectivePlaylistText,
  instantInZone: () => instantInZone,
  interactionText: () => interactionText,
  isCivilDate: () => isCivilDate,
  levelPlacementParts: () => levelPlacementParts,
  levelRuleParts: () => levelRuleParts,
  monthlyText: () => monthlyText,
  normalizeInstant: () => normalizeInstant,
  playlistInUseProblem: () => playlistInUseProblem,
  scheduleData: () => scheduleData,
  scheduleDate: () => scheduleDate,
  scheduleDisplays: () => scheduleDisplays,
  scheduleEntries: () => scheduleEntries,
  scheduleExcept: () => scheduleExcept,
  scheduleInteraction: () => scheduleInteraction,
  scheduleLevelMembers: () => scheduleLevelMembers,
  scheduleMonthly: () => scheduleMonthly,
  scheduleTableLines: () => scheduleTableLines,
  scheduleWindow: () => scheduleWindow,
  screenControlProblem: () => screenControlProblem,
  takeoverForProblem: () => takeoverForProblem,
  takeoverLine: () => takeoverLine,
  takeoverReason: () => takeoverReason,
  takeoverUntil: () => takeoverUntil,
  takeoverUntilOption: () => takeoverUntilOption,
  timezoneLine: () => timezoneLine
});
var SCHEDULE_ENTRIES_MAX = 32;
var SCHEDULE_WINDOWS_MAX = 16;
var SCHEDULE_MONTHLY_MAX = 16;
var SCHEDULE_DATES_MAX = 100;
var SCHEDULE_EXCEPT_MAX = 100;
var LEVEL_DISPLAYS_MAX = 12;
var LEVEL_IDLE_MIN_S = 5;
var LEVEL_IDLE_MAX_S = 3600;
var LEVEL_IDLE_DEFAULT_S = 60;
var TAKEOVER_REASON_MAX = 120;
var TAKEOVER_MAX_MS = 7 * 24 * 60 * 60 * 1e3;
var DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
var CLOCK = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
var CIVIL = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]$/;
var ENTRY_ID = /^[A-Za-z0-9_-]{1,64}$/;
var CIVIL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
var NTHS = [1, 2, 3, 4, -1];
var COVERS = ["full", "main", "header", "footer", "side"];
var STARTS = ["next_item", "on_time"];
var DATA_KEY = /^(?:[A-Za-z0-9][A-Za-z0-9._:/-]{0,255}|\{screen\.weather\})$/;
var ENTRY_KEYS = ["id", "playlist_id", "from", "until", "windows", "monthly", "dates", "except", "data", "interaction", "covers", "displays", "start", "paused"];
var RFC3339 = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;
function record(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : void 0;
}
function scheduleError(path3, message) {
  return usageError("Schedule file: ".concat(path3, " ").concat(message), {
    command: "screenrig screen schedule --help",
    reason: 'The file is {"entries": [{"id"?, "playlist_id", "from"?, "until"?, "windows"?, "monthly"?, "dates"?, "except"?, "data"?, "interaction"?, "covers"?, "displays"?, "start"?}]} in priority order, each entry with at least one of from, until, windows, monthly, dates, except, data or interaction.'
  });
}
function onlyKeys(value, allowed, path3, fail = scheduleError) {
  const extra = Object.keys(value).find((key) => !allowed.includes(key));
  if (extra !== void 0)
    throw fail(path3, "has unknown field ".concat(JSON.stringify(extra).slice(0, 80), "; allowed: ").concat(allowed.join(", "), "."));
}
function clockEdges(item, path3, fail) {
  for (const key of ["start", "end"]) {
    if (item[key] !== void 0 && (typeof item[key] !== "string" || !CLOCK.test(item[key]))) {
      throw fail("".concat(path3, ".").concat(key), "must be HH:MM in 24-hour time, such as 07:30.");
    }
  }
  if (item.start === void 0 !== (item.end === void 0)) {
    throw fail(path3, "must set both start and end, or neither for the whole day.");
  }
}
function scheduleWindow(value, path3, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path3, "must be an object with days and optional start and end.");
  const extra = Object.keys(item).find((key) => !["days", "start", "end"].includes(key));
  if (extra !== void 0)
    throw fail(path3, "has unknown field ".concat(JSON.stringify(extra).slice(0, 80), "; allowed: days, start, end."));
  const days = item.days;
  if (!Array.isArray(days) || days.length < 1 || days.length > 7)
    throw fail("".concat(path3, ".days"), "must list 1 to 7 days.");
  days.forEach((day, index) => {
    if (typeof day !== "string" || !DAYS.includes(day)) {
      throw fail("".concat(path3, ".days[").concat(index, "]"), "must be one of ".concat(DAYS.join(", "), "."));
    }
  });
  if (new Set(days).size !== days.length)
    throw fail("".concat(path3, ".days"), "must not repeat a day.");
  clockEdges(item, path3, fail);
  return item;
}
function isCivilDate(value) {
  const match = typeof value === "string" ? CIVIL_DATE.exec(value) : null;
  if (!match)
    return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12 && Number(match[3]) >= 1 && Number(match[3]) <= daysInMonth(Number(match[1]), month);
}
function scheduleMonthly(value, path3, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path3, "must be an object with day, or nth and weekday, and optional start and end.");
  onlyKeys(item, ["day", "nth", "weekday", "start", "end"], path3, fail);
  if (item.day !== void 0) {
    if (item.nth !== void 0 || item.weekday !== void 0)
      throw fail(path3, "must set either day, or nth and weekday, not both.");
    if (typeof item.day !== "number" || !Number.isInteger(item.day) || item.day < 1 || item.day > 31) {
      throw fail("".concat(path3, ".day"), "must be a day of the month from 1 to 31.");
    }
  } else {
    if (item.nth === void 0 && item.weekday === void 0)
      throw fail(path3, "must set day, or nth and weekday.");
    if (!NTHS.includes(item.nth))
      throw fail("".concat(path3, ".nth"), "must be 1, 2, 3, 4 or -1 for the last, with weekday.");
    if (typeof item.weekday !== "string" || !DAYS.includes(item.weekday)) {
      throw fail("".concat(path3, ".weekday"), "must be one of ".concat(DAYS.join(", "), ", with nth."));
    }
  }
  clockEdges(item, path3, fail);
  return {
    ...item.day !== void 0 ? { day: item.day } : { nth: item.nth, weekday: item.weekday },
    ...item.start !== void 0 ? { start: item.start, end: item.end } : {}
  };
}
function scheduleDate(value, path3, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path3, "must be an object with date and optional start and end.");
  onlyKeys(item, ["date", "start", "end"], path3, fail);
  if (!isCivilDate(item.date))
    throw fail("".concat(path3, ".date"), "must be a real civil date such as 2026-12-24.");
  clockEdges(item, path3, fail);
  return { date: item.date, ...item.start !== void 0 ? { start: item.start, end: item.end } : {} };
}
function scheduleExcept(value, path3, fail = scheduleError) {
  if (!Array.isArray(value) || value.length < 1 || value.length > SCHEDULE_EXCEPT_MAX)
    throw fail(path3, "must list 1 to ".concat(SCHEDULE_EXCEPT_MAX, " dates."));
  value.forEach((date, index) => {
    if (!isCivilDate(date))
      throw fail("".concat(path3, "[").concat(index, "]"), "must be a real civil date such as 2026-12-25.");
  });
  const dates = [...value].sort();
  const repeated = dates.find((date, index) => index > 0 && date === dates[index - 1]);
  if (repeated !== void 0)
    throw fail(path3, "must not repeat ".concat(repeated, "."));
  return dates;
}
function scheduleData(value, path3, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path3, "must be an object with key and optional path and equals.");
  onlyKeys(item, ["key", "path", "equals"], path3, fail);
  if (typeof item.key !== "string" || !DATA_KEY.test(item.key) || item.key.startsWith("feed:")) {
    throw fail("".concat(path3, ".key"), "must name card data (a project data key or card instance ID, or {screen.weather}), not a feed.");
  }
  const pointer = item.path;
  if (pointer !== void 0 && (typeof pointer !== "string" || Buffer.byteLength(pointer, "utf8") > 256 || pointer !== "" && !pointer.startsWith("/") || /~(?:[^01]|$)/.test(pointer) || pointer.split("/").length > 17)) {
    throw fail("".concat(path3, ".path"), "must be an RFC 6901 pointer of at most 256 bytes and 16 segments.");
  }
  if (Object.hasOwn(item, "equals")) {
    const expected = item.equals;
    if (expected !== null && typeof expected !== "string" && typeof expected !== "boolean" && !(typeof expected === "number" && Number.isFinite(expected))) {
      throw fail("".concat(path3, ".equals"), "must be a string, number, boolean or null.");
    }
    if (typeof expected === "string" && Buffer.byteLength(expected, "utf8") > 1024)
      throw fail("".concat(path3, ".equals"), "must be at most 1024 bytes.");
  }
  return {
    key: item.key,
    ...pointer !== void 0 ? { path: pointer } : {},
    ...Object.hasOwn(item, "equals") ? { equals: item.equals } : {}
  };
}
function scheduleInteraction(value, path3, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path3, "must be an object with an optional idle_s.");
  onlyKeys(item, ["idle_s"], path3, fail);
  if (item.idle_s !== void 0 && (typeof item.idle_s !== "number" || !Number.isInteger(item.idle_s) || item.idle_s < LEVEL_IDLE_MIN_S || item.idle_s > LEVEL_IDLE_MAX_S)) {
    throw fail("".concat(path3, ".idle_s"), "must be a whole number of seconds from ".concat(LEVEL_IDLE_MIN_S, " to ").concat(LEVEL_IDLE_MAX_S, "."));
  }
  return item.idle_s !== void 0 ? { idle_s: item.idle_s } : {};
}
function scheduleDisplays(value, path3, fail = scheduleError) {
  if (!Array.isArray(value) || value.length < 1 || value.length > LEVEL_DISPLAYS_MAX)
    throw fail(path3, "must list 1 to ".concat(LEVEL_DISPLAYS_MAX, " displays."));
  value.forEach((display, index) => {
    if (typeof display !== "number" || !Number.isInteger(display) || display < 1 || display > LEVEL_DISPLAYS_MAX) {
      throw fail("".concat(path3, "[").concat(index, "]"), "must be a display number from 1 to ".concat(LEVEL_DISPLAYS_MAX, "."));
    }
  });
  if (new Set(value).size !== value.length)
    throw fail(path3, "must not repeat a display.");
  return [...value].sort((a, b) => a - b);
}
function memberList(value, path3, max, noun, each, fail) {
  if (!Array.isArray(value) || value.length < 1 || value.length > max)
    throw fail(path3, "must list 1 to ".concat(max, " ").concat(noun, "."));
  return value.map((item, index) => each(item, "".concat(path3, "[").concat(index, "]")));
}
function scheduleLevelMembers(item, path3, fail = scheduleError) {
  const members = {};
  if (item.windows !== void 0) {
    members.windows = memberList(item.windows, "".concat(path3, ".windows"), SCHEDULE_WINDOWS_MAX, "windows", (window, windowPath) => {
      const checked = scheduleWindow(window, windowPath, fail);
      return { days: checked.days, ...checked.start !== void 0 ? { start: checked.start, end: checked.end } : {} };
    }, fail);
  }
  if (item.monthly !== void 0)
    members.monthly = memberList(item.monthly, "".concat(path3, ".monthly"), SCHEDULE_MONTHLY_MAX, "monthly rules", (monthly, monthlyPath) => scheduleMonthly(monthly, monthlyPath, fail), fail);
  if (item.dates !== void 0)
    members.dates = memberList(item.dates, "".concat(path3, ".dates"), SCHEDULE_DATES_MAX, "dates", (date, datePath) => scheduleDate(date, datePath, fail), fail);
  if (item.except !== void 0)
    members.except = scheduleExcept(item.except, "".concat(path3, ".except"), fail);
  if (item.data !== void 0)
    members.data = scheduleData(item.data, "".concat(path3, ".data"), fail);
  if (item.interaction !== void 0)
    members.interaction = scheduleInteraction(item.interaction, "".concat(path3, ".interaction"), fail);
  if (item.covers !== void 0) {
    if (!COVERS.includes(item.covers))
      throw fail("".concat(path3, ".covers"), "must be full, main, header, footer or side.");
    members.covers = item.covers;
  }
  if (item.displays !== void 0)
    members.displays = scheduleDisplays(item.displays, "".concat(path3, ".displays"), fail);
  if (item.start !== void 0) {
    if (!STARTS.includes(item.start))
      throw fail("".concat(path3, ".start"), "must be next_item or on_time.");
    members.start = item.start;
  }
  return members;
}
function entry(value, path3) {
  const item = record(value);
  if (!item)
    throw scheduleError(path3, "must be an object.");
  onlyKeys(item, ENTRY_KEYS, path3);
  if (item.id !== void 0 && (typeof item.id !== "string" || !ENTRY_ID.test(item.id))) {
    throw scheduleError("".concat(path3, ".id"), "must be 1 to 64 letters, digits, - or _.");
  }
  if (typeof item.playlist_id !== "string" || !item.playlist_id)
    throw scheduleError("".concat(path3, ".playlist_id"), "is required.");
  for (const key of ["from", "until"]) {
    if (item[key] !== void 0 && (typeof item[key] !== "string" || !CIVIL.test(item[key]))) {
      throw scheduleError("".concat(path3, ".").concat(key), "must be a civil minute such as 2026-12-24T18:00 (screen timezone, no offset).");
    }
  }
  if (typeof item.from === "string" && typeof item.until === "string" && item.from >= item.until) {
    throw scheduleError(path3, "from must be before until.");
  }
  const members = scheduleLevelMembers(item, path3);
  if (item.paused !== void 0 && typeof item.paused !== "boolean")
    throw scheduleError("".concat(path3, ".paused"), "must be true (a draft) or false.");
  if (item.from === void 0 && item.until === void 0 && !["windows", "monthly", "dates", "except", "data", "interaction"].some((key) => item[key] !== void 0)) {
    throw scheduleError(path3, "must set at least one rule: windows, monthly, dates, except, from, until, data or interaction.");
  }
  return {
    ...item.id !== void 0 ? { id: item.id } : {},
    playlist_id: item.playlist_id,
    ...item.from !== void 0 ? { from: item.from } : {},
    ...item.until !== void 0 ? { until: item.until } : {},
    ...members,
    ...item.paused !== void 0 ? { paused: item.paused } : {}
  };
}
function scheduleEntries(document) {
  let entries = document;
  const envelope = record(document);
  if (envelope && envelope.ok === true && record(envelope.data))
    document = envelope.data;
  const object = record(document);
  entries = object ? void 0 : document;
  if (object) {
    onlyKeys(object, ["entries", "updated_at", "effective_playlist"], "document");
    entries = object.entries;
  }
  if (!Array.isArray(entries))
    throw scheduleError("entries", "must be an array of schedule entries.");
  if (entries.length < 1) {
    throw usageError("Schedule file: entries must list at least one entry. To remove a schedule, run screen schedule clear.", {
      command: "screenrig screen schedule clear <id>",
      reason: "Clearing is its own command."
    });
  }
  if (entries.length > SCHEDULE_ENTRIES_MAX)
    throw scheduleError("entries", "must list at most ".concat(SCHEDULE_ENTRIES_MAX, " entries."));
  const parsed = entries.map((item, index) => entry(item, "entries[".concat(index, "]")));
  const ids = parsed.map((item) => item.id).filter((id) => id !== void 0);
  if (new Set(ids).size !== ids.length)
    throw scheduleError("entries", "must not repeat an entry id.");
  return parsed;
}
var TAKEOVER_FOR_MAX_MS = TAKEOVER_MAX_MS - 6e4;
function durationMs(value) {
  const match = /^(?:(\d+)d)?(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value.trim());
  const ms = match && value.trim() ? (Number(match[1] ?? 0) * 86400 + Number(match[2] ?? 0) * 3600 + Number(match[3] ?? 0) * 60 + Number(match[4] ?? 0)) * 1e3 : NaN;
  if (!Number.isFinite(ms) || ms <= 0)
    throw usageError("--for takes a duration such as 30m, 2h, 1h30m, or 3d.");
  if (ms > TAKEOVER_FOR_MAX_MS) {
    throw usageError("--for must be under 7 days (at most 6d23h59m), leaving a minute for clock differences with the server. Use --until for an exact end, or --until none to hold until cleared.");
  }
  return ms;
}
function durationOption(value) {
  durationMs(value);
  return value;
}
function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
function normalizeInstant(value) {
  const match = RFC3339.exec(value);
  if (!match)
    return void 0;
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59 || second > 59)
    return void 0;
  const offset = match[8];
  if (offset !== "Z" && (Number(offset.slice(1, 3)) > 23 || Number(offset.slice(4, 6)) > 59))
    return void 0;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms))
    return void 0;
  return new Date(ms).toISOString().replace(/\.000Z$/, "Z");
}
function takeoverUntilOption(value) {
  if (value === "none")
    return value;
  if (normalizeInstant(value) === void 0) {
    throw usageError("--until takes an RFC 3339 instant with seconds and an offset, such as 2026-09-26T18:00:00Z or 2026-09-26T11:00:00-07:00, or none.");
  }
  return value;
}
function takeoverUntil(until, forValue, now) {
  if (until !== void 0 && forValue !== void 0)
    throw usageError("Use --until or --for, not both.");
  if (forValue !== void 0)
    return new Date(now.getTime() + durationMs(forValue)).toISOString().replace(/\.\d{3}Z$/, "Z");
  if (until === void 0)
    return void 0;
  if (until === "none")
    return null;
  takeoverUntilOption(until);
  return normalizeInstant(until);
}
function takeoverReason(value) {
  const trimmed = value.trim();
  if (!trimmed)
    throw usageError("--reason must not be empty.");
  if ([...trimmed].length > TAKEOVER_REASON_MAX)
    throw usageError("--reason must be at most ".concat(TAKEOVER_REASON_MAX, " characters."));
  if (new RegExp("\\p{Cc}", "u").test(trimmed))
    throw usageError("--reason must not contain control characters.");
  return trimmed;
}
function instantInZone(value, timezone) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms))
    return value;
  const render = (zone) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date(ms)).map((part) => [part.type, part.value]));
    return "".concat(parts.year, "-").concat(parts.month, "-").concat(parts.day, " ").concat(parts.hour, ":").concat(parts.minute, " ").concat(zone);
  };
  if (timezone) {
    try {
      return render(timezone);
    } catch {
    }
  }
  return render("UTC");
}
function effectivePlaylistText(effective, takeover, timezone) {
  if (!effective || typeof effective.id !== "string")
    return void 0;
  const until = typeof effective.until === "string" ? " until ".concat(instantInZone(effective.until, timezone)) : "";
  if (effective.source === "takeover") {
    const end = until || (typeof takeover?.until === "string" ? " until ".concat(instantInZone(takeover.until, timezone)) : " until cleared");
    return "".concat(effective.id, " (takeover").concat(end, ")");
  }
  if (effective.source === "campaign") {
    return "".concat(effective.id, " (campaign").concat(effective.entry_id ? " ".concat(effective.entry_id) : "").concat(until, ")");
  }
  if (effective.source === "schedule") {
    return "".concat(effective.id, " (schedule").concat(effective.entry_id ? " entry ".concat(effective.entry_id) : "").concat(until, ")");
  }
  if (effective.source === "folder") {
    return "".concat(effective.id, " (folder").concat(effective.entry_id ? " ".concat(effective.entry_id) : "", " default").concat(until ? ", a campaign or schedule changes it".concat(until) : "", ")");
  }
  return "".concat(effective.id, " (default").concat(until ? ", a campaign or schedule changes it".concat(until) : "", ")");
}
var ZONE_SOURCE_TEXT = { screen: "screen override", device: "device", default: "default: the device reports no zone" };
function timezoneText(screen) {
  if (!screen?.effective_timezone)
    return void 0;
  const source = screen.timezone_source === void 0 ? void 0 : ZONE_SOURCE_TEXT[screen.timezone_source];
  return source ? "".concat(screen.effective_timezone, " (").concat(source, ")") : screen.effective_timezone;
}
function timezoneLine(screen) {
  const text = timezoneText(screen);
  return text ? ["Timezone: ".concat(text)] : [];
}
function assignmentLine(effective, takeover, timezone) {
  const text = effectivePlaylistText(effective, takeover, timezone);
  return text ? ["Assigned: ".concat(text)] : [];
}
function takeoverLine(takeover, timezone) {
  if (!takeover || typeof takeover.playlist_id !== "string")
    return [];
  const until = typeof takeover.until === "string" ? "until ".concat(instantInZone(takeover.until, timezone)) : "until cleared";
  return ["Takeover: ".concat(takeover.playlist_id, " ").concat(until).concat(takeover.reason ? " (".concat(takeover.reason, ")") : "")];
}
function windowText(item) {
  const days = (item.days ?? []).join(",");
  return item.start !== void 0 ? "".concat(days, " ").concat(item.start, "-").concat(item.end) : "".concat(days, " all day");
}
var WEEKDAY_NAMES = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday"
};
var NTH_NAMES = /* @__PURE__ */ new Map([[1, "1st"], [2, "2nd"], [3, "3rd"], [4, "4th"], [-1, "last"]]);
function timesText(item) {
  return item.start !== void 0 && item.end !== void 0 ? " ".concat(item.start, "\u2013").concat(item.end) : "";
}
function monthlyText(item) {
  const what = item.day !== void 0 ? "day ".concat(item.day) : "".concat(NTH_NAMES.get(item.nth ?? 0) ?? String(item.nth), " ").concat(item.weekday ? WEEKDAY_NAMES[item.weekday] ?? item.weekday : "").trimEnd();
  return "".concat(what).concat(timesText(item));
}
function dateText(item) {
  return "".concat(item.date).concat(timesText(item));
}
function dataConditionText(item) {
  return "data ".concat(item.key).concat(item.path ? " ".concat(item.path) : "").concat(Object.hasOwn(item, "equals") ? " = ".concat(JSON.stringify(item.equals)) : " exists");
}
function interactionText(item) {
  return "on touch (idle ".concat(item.idle_s ?? LEVEL_IDLE_DEFAULT_S, " s)");
}
function levelRuleParts(level) {
  return [
    ...(level.monthly ?? []).map(monthlyText),
    ...(level.dates ?? []).map((item) => "on ".concat(dateText(item))),
    ...level.except?.length ? ["except ".concat(level.except.join(", "))] : [],
    ...level.data ? [dataConditionText(level.data)] : [],
    ...level.interaction ? [interactionText(level.interaction)] : []
  ];
}
function levelPlacementParts(level) {
  return [
    ...level.covers && level.covers !== "full" ? ["covers ".concat(level.covers)] : [],
    ...level.displays?.length ? ["displays ".concat(level.displays.join(", "))] : [],
    ...level.start === "on_time" ? ["starts on time"] : []
  ];
}
function scheduleTableLines(entries, timezone) {
  if (!entries?.length)
    return ["No playlist schedule"];
  const rules = entries.map((item) => [...item.paused ? ["draft (paused)"] : [], ...levelRuleParts(item), ...levelPlacementParts(item)].join("; "));
  const withRules = rules.some((text) => text !== "");
  const zone = !timezone ? [] : ["".concat(withRules ? "Windows, FROM/UNTIL and the monthly and date rules" : "Windows and FROM/UNTIL", " are civil times (screen timezone ").concat(timezone, ").")];
  const rows = entries.map((item, index) => [
    item.id ?? "",
    item.playlist_id ?? "",
    (item.windows ?? []).map(windowText).join("; "),
    item.from ?? "",
    item.until ?? "",
    ...withRules ? [rules[index]] : []
  ]);
  const header = ["ENTRY", "PLAYLIST", "WINDOWS", "FROM", "UNTIL", ...withRules ? ["RULES"] : []];
  const widths = header.map((cell, index) => Math.max(cell.length, ...rows.map((row) => row[index].length)));
  const render = (row) => row.map((cell, index) => cell.padEnd(widths[index])).join("  ").trimEnd();
  return [...zone, render(header), ...rows.map(render)];
}
function screenControlProblem(error, id) {
  if (!(error instanceof CliError) || error.problem.next)
    return error;
  const problem = error.problem;
  if (problem.code === "invalid_request" && /^playlist_id:.*default playlist/i.test(problem.detail)) {
    return new CliError({
      ...problem,
      detail: "Assign the screen a default playlist first: ".concat(problem.detail),
      next: {
        command: "screenrig screen assign ".concat(id, " --playlist-id PLAYLIST_ID"),
        reason: "A schedule or takeover falls back to the assigned default when it ends, so the screen needs one. Assign it, then rerun."
      }
    }, error.exitCode, error.warnings);
  }
  if (problem.code === "screen_archived") {
    return new CliError({
      ...problem,
      next: { command: "screenrig screen unarchive ".concat(id), reason: "An archived screen refuses schedules and takeovers. Unarchive it first if it should play again." }
    }, error.exitCode, error.warnings);
  }
  return error;
}
function playlistInUseProblem(error) {
  if (!(error instanceof CliError) || error.problem.next || error.problem.code !== "resource_conflict")
    return error;
  if (!/assigned|schedule|takeover/i.test(error.problem.detail))
    return error;
  return new CliError({
    ...error.problem,
    next: {
      command: "screenrig screen list",
      reason: "A screen can still show this playlist: it is assigned, named by a playlist schedule entry, held by a takeover, shown by a campaign, or effective. screen show ID reports playlist_id, playlist_schedule, takeover, and effective_playlist, and campaign explain ID names the campaign a screen plays; change those first."
    }
  }, error.exitCode, error.warnings);
}
function takeoverForProblem(error) {
  if (!(error instanceof CliError) || error.problem.next)
    return error;
  if (error.problem.code !== "invalid_request" || !/^until: /.test(error.problem.detail))
    return error;
  return new CliError({
    ...error.problem,
    next: {
      command: "rerun with a shorter --for, such as --for 6d23h",
      reason: "--for is converted with this computer's clock, which may differ from the server's. Check the clock, shorten --for, or add --until as an exact instant."
    }
  }, error.exitCode, error.warnings);
}

// dist/campaigns.js
var campaigns_exports = {};
__export(campaigns_exports, {
  CAMPAIGNS_MAX: () => CAMPAIGNS_MAX,
  CAMPAIGN_AUDIENCE_RULES_MAX: () => CAMPAIGN_AUDIENCE_RULES_MAX,
  CAMPAIGN_ID_PATTERN: () => CAMPAIGN_ID_PATTERN,
  CAMPAIGN_NAME_MAX: () => CAMPAIGN_NAME_MAX,
  CAMPAIGN_PRIORITY_MAX: () => CAMPAIGN_PRIORITY_MAX,
  CAMPAIGN_SCREENS_LIMIT_MAX: () => CAMPAIGN_SCREENS_LIMIT_MAX,
  CAMPAIGN_WINDOWS_MAX: () => CAMPAIGN_WINDOWS_MAX,
  audienceRuleCount: () => audienceRuleCount,
  campaignAllScreensAudience: () => campaignAllScreensAudience,
  campaignAnyTagAudience: () => campaignAnyTagAudience,
  campaignAnyTags: () => campaignAnyTags,
  campaignAudienceText: () => campaignAudienceText,
  campaignBounds: () => campaignBounds,
  campaignCountsText: () => campaignCountsText,
  campaignData: () => campaignData,
  campaignDataOption: () => campaignDataOption,
  campaignDate: () => campaignDate,
  campaignDateList: () => campaignDateList,
  campaignDateSpec: () => campaignDateSpec,
  campaignDates: () => campaignDates,
  campaignDisplayList: () => campaignDisplayList,
  campaignDisplays: () => campaignDisplays,
  campaignExceptDates: () => campaignExceptDates,
  campaignExplainLines: () => campaignExplainLines,
  campaignExplainTime: () => campaignExplainTime,
  campaignFolder: () => campaignFolder,
  campaignFolderAudience: () => campaignFolderAudience,
  campaignId: () => campaignId,
  campaignInstant: () => campaignInstant,
  campaignLines: () => campaignLines,
  campaignMonthlies: () => campaignMonthlies,
  campaignMonthly: () => campaignMonthly,
  campaignMonthlyList: () => campaignMonthlyList,
  campaignMonthlySpec: () => campaignMonthlySpec,
  campaignName: () => campaignName,
  campaignNotTags: () => campaignNotTags,
  campaignOnTouch: () => campaignOnTouch,
  campaignPlaylistId: () => campaignPlaylistId,
  campaignPriority: () => campaignPriority,
  campaignProblem: () => campaignProblem,
  campaignPromoteProblem: () => campaignPromoteProblem,
  campaignReachText: () => campaignReachText,
  campaignScreenAudience: () => campaignScreenAudience,
  campaignScreenId: () => campaignScreenId,
  campaignScreenIds: () => campaignScreenIds,
  campaignScreensCursor: () => campaignScreensCursor,
  campaignScreensLimit: () => campaignScreensLimit,
  campaignScreensLines: () => campaignScreensLines,
  campaignStandingDetail: () => campaignStandingDetail,
  campaignTableLines: () => campaignTableLines,
  campaignTagAudience: () => campaignTagAudience,
  campaignTags: () => campaignTags,
  campaignWhenText: () => campaignWhenText,
  campaignWindow: () => campaignWindow,
  campaignWindowList: () => campaignWindowList,
  campaignWindowSpec: () => campaignWindowSpec,
  campaignWindows: () => campaignWindows,
  tagList: () => tagList,
  verdictDetail: () => verdictDetail,
  weeklyWindows: () => weeklyWindows,
  withoutTags: () => withoutTags
});
var CAMPAIGN_ID_PATTERN = /^(?:(?:stage|qa|development)_)?cmp_[A-Za-z0-9_-]+$/;
var CAMPAIGNS_MAX = 100;
var CAMPAIGN_NAME_MAX = 120;
var CAMPAIGN_PRIORITY_MAX = 100;
var CAMPAIGN_WINDOWS_MAX = 16;
var CAMPAIGN_SCREENS_LIMIT_MAX = 500;
var CAMPAIGN_AUDIENCE_RULES_MAX = 500;
var AUDIENCE_LEAVES_MAX = CAMPAIGN_AUDIENCE_RULES_MAX - 1;
var CURSOR_MAX = 200;
var DAYS2 = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
var CLOCK2 = /^([01]\d|2[0-3]):[0-5]\d$/;
var CIVIL2 = /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;
function campaignId(value, command) {
  if (!value)
    throw usageError("campaign ".concat(command, " requires <id>."));
  if (!CAMPAIGN_ID_PATTERN.test(value)) {
    throw usageError("A campaign id looks like cmp_ followed by letters, digits, - or _.", {
      command: "screenrig campaign list",
      reason: "List this project's campaigns and their ids. Advertising campaigns (screenrig ads campaigns list) are a different resource."
    });
  }
  return value;
}
function campaignScreenId(value) {
  if (!value)
    throw usageError("campaign explain requires <screen-id>.");
  if (!isResourceID(value, "screen")) {
    throw usageError("A screen id looks like scr_ followed by letters, digits, - or _.", {
      command: "screenrig screen list",
      reason: "List this project's screens and their ids."
    });
  }
  return value;
}
function campaignName(value) {
  const trimmed = value.trim();
  if (!trimmed || [...trimmed].length > CAMPAIGN_NAME_MAX || new RegExp("\\p{Cc}", "u").test(value)) {
    throw usageError("--name must contain 1 to ".concat(CAMPAIGN_NAME_MAX, " characters without controls."));
  }
  return trimmed;
}
function campaignPlaylistId(value) {
  if (!isResourceID(value, "playlist")) {
    throw usageError("--playlist-id must be a playlist id (pl_\u2026).", {
      command: "screenrig playlist list",
      reason: "List this project's playlists and their ids."
    });
  }
  return value;
}
function campaignPriority(value) {
  if (!/^\d+$/.test(value) || Number(value) > CAMPAIGN_PRIORITY_MAX) {
    throw usageError("--priority must be a whole number from 0 to ".concat(CAMPAIGN_PRIORITY_MAX, "."));
  }
  return value;
}
function campaignScreensLimit(value) {
  const number = Number(value);
  if (!/^\d+$/.test(value) || number < 1 || number > CAMPAIGN_SCREENS_LIMIT_MAX) {
    throw usageError("--limit must be a whole number from 1 to ".concat(CAMPAIGN_SCREENS_LIMIT_MAX, "."));
  }
  return value;
}
function campaignScreensCursor(value) {
  if (!value.trim() || value.length > CURSOR_MAX || new RegExp("\\p{Cc}", "u").test(value)) {
    throw usageError("--cursor takes the data.next_cursor of the previous page.");
  }
  return value;
}
function accumulate(value, previous) {
  return [...previous ? previous.split(",") : [], ...value.split(",").map((item) => item.trim())];
}
function tagList(value, previous, flag) {
  const tags = accumulate(value, previous);
  if (tags.some((tag) => !SCREEN_TAG_PATTERN.test(tag))) {
    throw usageError("".concat(flag, " takes tags of 1 to 32 letters or digits, repeated or comma-separated, for example ").concat(flag, " Lobby,Floor2."));
  }
  if (new Set(tags).size !== tags.length)
    throw usageError("".concat(flag, " lists a tag more than once."));
  if (tags.length > AUDIENCE_LEAVES_MAX)
    throw usageError("".concat(flag, " accepts at most ").concat(AUDIENCE_LEAVES_MAX, " tags: an audience has at most ").concat(CAMPAIGN_AUDIENCE_RULES_MAX, " rules."));
  return tags.join(",");
}
function campaignTags(value, previous) {
  return tagList(value, previous, "--tag");
}
function campaignAnyTags(value, previous) {
  return tagList(value, previous, "--any-tag");
}
function campaignScreenIds(value, previous) {
  const ids = accumulate(value, previous);
  if (ids.some((id) => !isResourceID(id, "screen"))) {
    throw usageError("--screen-id takes screen ids (scr_\u2026), repeated or comma-separated.", {
      command: "screenrig screen list",
      reason: "List this project's screens and their ids."
    });
  }
  if (new Set(ids).size !== ids.length)
    throw usageError("--screen-id lists a screen more than once.");
  if (ids.length > AUDIENCE_LEAVES_MAX) {
    throw usageError("--screen-id accepts at most ".concat(AUDIENCE_LEAVES_MAX, " screens: an audience has at most ").concat(CAMPAIGN_AUDIENCE_RULES_MAX, " rules. Tag the screens and use --tag for a larger fleet."));
  }
  return ids.join(",");
}
function campaignTagAudience(tags) {
  return tags.length === 1 ? { tag: tags[0] } : { all: tags.map((tag) => ({ tag })) };
}
function campaignAnyTagAudience(tags) {
  return { any: tags.map((tag) => ({ tag })) };
}
function campaignNotTags(value, previous) {
  return tagList(value, previous, "--not-tag");
}
function audienceRuleCount(rule) {
  return 1 + [...rule.all ?? [], ...rule.any ?? [], ...rule.not ? [rule.not] : []].reduce((sum, child) => sum + audienceRuleCount(child), 0);
}
function withoutTags(rule, excluded) {
  const not = { not: excluded.length === 1 ? { tag: excluded[0] } : { any: excluded.map((tag) => ({ tag })) } };
  const combined = rule ? { all: [...rule.all ?? [rule], not] } : not;
  if (audienceRuleCount(combined) > CAMPAIGN_AUDIENCE_RULES_MAX) {
    throw usageError("The tags make a rule of ".concat(audienceRuleCount(combined), " rules; an audience has at most ").concat(CAMPAIGN_AUDIENCE_RULES_MAX, "."));
  }
  return combined;
}
function campaignScreenAudience(ids) {
  return ids.length === 1 ? { screen_id: ids[0] } : { any: ids.map((id) => ({ screen_id: id })) };
}
function campaignFolder(value) {
  return screenFolderId(value, "--folder");
}
function campaignFolderAudience(id) {
  return { folder: id };
}
function campaignAllScreensAudience() {
  return { all: [] };
}
function splitTimes(spec, fail) {
  const text = spec.trim();
  const at = text.indexOf("@");
  if (at < 0)
    return { head: text };
  const times = /^(\d{2}:\d{2})-(\d{2}:\d{2})$/.exec(text.slice(at + 1).trim());
  if (!times || !CLOCK2.test(times[1]) || !CLOCK2.test(times[2])) {
    throw fail("The time of day after @ must be HH:MM-HH:MM in 24-hour time, such as 09:00-17:00.");
  }
  return { head: text.slice(0, at).trim(), start: times[1], end: times[2] };
}
function windowError(spec, detail, flag = "--window") {
  return usageError("".concat(flag, " ").concat(JSON.stringify(spec), ": ").concat(detail, ' A window is DAYS or DAYS@HH:MM-HH:MM (a space may stand for the @), such as mon-fri@09:00-17:00, "Mon-Fri 09:00-17:00", sat,sun or daily@22:00-06:00.'));
}
function dayIndex(name, spec, flag) {
  const index = DAYS2.indexOf(name);
  if (index < 0) {
    throw windowError(spec, name === "" ? "A day is missing." : "".concat(JSON.stringify(name), " is not a day; use mon, tue, wed, thu, fri, sat or sun (daily stands alone)."), flag);
  }
  return index;
}
function windowDays(text, spec, flag) {
  if (text === "daily")
    return [...DAYS2];
  const selected = /* @__PURE__ */ new Set();
  for (const item of text.split(",")) {
    const bounds = item.split("-").map((name) => name.trim());
    if (bounds.length > 2)
      throw windowError(spec, "".concat(JSON.stringify(item), " is not a day or a range such as mon-fri."), flag);
    const first = dayIndex(bounds[0], spec, flag);
    const last = bounds.length === 2 ? dayIndex(bounds[1], spec, flag) : first;
    for (let index = first; ; index = (index + 1) % DAYS2.length) {
      selected.add(index);
      if (index === last)
        break;
    }
  }
  return DAYS2.filter((_, index) => selected.has(index));
}
function campaignWindow(spec, flag = "--window") {
  const written = spec.includes("@") ? spec : spec.replace(/^\s*(\S+)\s+(\d{2}:\d{2}\s*-\s*\d{2}:\d{2})\s*$/, "$1@$2");
  const { head, start, end } = splitTimes(written, (detail) => windowError(spec, detail, flag));
  const window = { days: windowDays(head.toLowerCase(), spec, flag) };
  if (start !== void 0) {
    window.start = start;
    window.end = end;
  }
  return scheduleWindow(window, flag, (_path, message) => windowError(spec, message, flag));
}
function daysText(days) {
  const indexes = DAYS2.flatMap((day, index) => days.includes(day) ? [index] : []);
  if (indexes.length !== days.length)
    return days.join(",");
  if (indexes.length === DAYS2.length)
    return "daily";
  const parts = [];
  for (let start = 0; start < indexes.length; ) {
    let end = start;
    while (end + 1 < indexes.length && indexes[end + 1] === indexes[end] + 1)
      end += 1;
    if (end - start >= 2)
      parts.push("".concat(DAYS2[indexes[start]], "-").concat(DAYS2[indexes[end]]));
    else
      for (let index = start; index <= end; index += 1)
        parts.push(DAYS2[indexes[index]]);
    start = end + 1;
  }
  return parts.join(",");
}
function campaignWindowSpec(window) {
  const days = daysText(window.days ?? []);
  return window.start !== void 0 && window.end !== void 0 ? "".concat(days, "@").concat(window.start, "-").concat(window.end) : days;
}
function weeklyWindows(flag) {
  return (value, previous) => {
    const specs = [...previous ? previous.split(";") : [], campaignWindowSpec(campaignWindow(value, flag))];
    if (specs.length > CAMPAIGN_WINDOWS_MAX)
      throw usageError("".concat(flag, " accepts at most ").concat(CAMPAIGN_WINDOWS_MAX, " windows."));
    return specs.join(";");
  };
}
var campaignWindows = weeklyWindows("--window");
function campaignWindowList(accumulated) {
  return accumulated.split(";").map((spec) => campaignWindow(spec));
}
var ORDINALS = { "1st": 1, "2nd": 2, "3rd": 3, "4th": 4, last: -1 };
function monthlyError(spec, detail) {
  return usageError("--monthly ".concat(JSON.stringify(spec), ": ").concat(detail, " A monthly rule is DAY or NTH-WEEKDAY with an optional @HH:MM-HH:MM, such as 15, day15, 1st-mon, 3rd-wed@18:00-21:00 or last-sun@09:00-14:00."));
}
function campaignMonthly(spec) {
  const fail = (detail) => monthlyError(spec, detail);
  const { head, start, end } = splitTimes(spec, fail);
  const text = head.toLowerCase();
  const day = /^(?:day\s*)?(\d{1,2})$/.exec(text);
  const nth = /^([a-z0-9]+)\s*-\s*([a-z]+)$/.exec(text);
  let monthly;
  if (day) {
    if (Number(day[1]) < 1 || Number(day[1]) > 31)
      throw fail("".concat(day[1], " is not a day of the month; use 1 to 31."));
    monthly = { day: Number(day[1]) };
  } else if (nth) {
    const count2 = ORDINALS[nth[1]];
    if (count2 === void 0)
      throw fail("".concat(JSON.stringify(nth[1]), " is not an occurrence; use 1st, 2nd, 3rd, 4th or last."));
    const weekday = DAYS2.find((name) => name === nth[2]);
    if (!weekday)
      throw fail("".concat(JSON.stringify(nth[2]), " is not a day; use mon, tue, wed, thu, fri, sat or sun."));
    monthly = { nth: count2, weekday };
  } else {
    throw fail(text === "" ? "The day or occurrence is missing." : "".concat(JSON.stringify(head), " is not a day of the month or an occurrence such as 1st-mon."));
  }
  if (start !== void 0) {
    monthly.start = start;
    monthly.end = end;
  }
  return scheduleMonthly(monthly, "--monthly", (_path, message) => fail(message));
}
function campaignMonthlySpec(item) {
  const ordinal = Object.entries(ORDINALS).find(([, count2]) => count2 === item.nth)?.[0] ?? String(item.nth);
  const head = item.day !== void 0 ? "day".concat(item.day) : "".concat(ordinal, "-").concat(item.weekday);
  return item.start !== void 0 && item.end !== void 0 ? "".concat(head, "@").concat(item.start, "-").concat(item.end) : head;
}
function campaignMonthlies(value, previous) {
  const specs = [...previous ? previous.split(";") : [], campaignMonthlySpec(campaignMonthly(value))];
  if (specs.length > SCHEDULE_MONTHLY_MAX)
    throw usageError("--monthly accepts at most ".concat(SCHEDULE_MONTHLY_MAX, " rules."));
  return specs.join(";");
}
function campaignMonthlyList(accumulated) {
  return accumulated.split(";").map(campaignMonthly);
}
function dateError(spec, detail) {
  return usageError("--date ".concat(JSON.stringify(spec), ": ").concat(detail, " A date is YYYY-MM-DD with an optional @HH:MM-HH:MM, such as 2026-12-24 or 2026-12-24@18:00-22:00."));
}
function campaignDate(spec) {
  const fail = (detail) => dateError(spec, detail);
  const { head, start, end } = splitTimes(spec, fail);
  if (!isCivilDate(head))
    throw fail(head === "" ? "The date is missing." : "".concat(JSON.stringify(head), " is not a real calendar date written YYYY-MM-DD."));
  return scheduleDate({ date: head, ...start !== void 0 ? { start, end } : {} }, "--date", (_path, message) => fail(message));
}
function campaignDateSpec(item) {
  return item.start !== void 0 && item.end !== void 0 ? "".concat(item.date, "@").concat(item.start, "-").concat(item.end) : item.date;
}
function campaignDates(value, previous) {
  const specs = [...previous ? previous.split(";") : [], campaignDateSpec(campaignDate(value))];
  if (specs.length > SCHEDULE_DATES_MAX)
    throw usageError("--date accepts at most ".concat(SCHEDULE_DATES_MAX, " dates."));
  return specs.join(";");
}
function campaignDateList(accumulated) {
  return accumulated.split(";").map(campaignDate);
}
function campaignExceptDates(value, previous) {
  const dates = accumulate(value, previous);
  const bad = dates.find((date) => !isCivilDate(date));
  if (bad !== void 0) {
    throw usageError("--except takes real calendar dates written YYYY-MM-DD, repeated or comma-separated, for example --except 2026-12-25,2027-01-01; ".concat(JSON.stringify(bad), " is not one."));
  }
  if (new Set(dates).size !== dates.length)
    throw usageError("--except lists a date more than once.");
  if (dates.length > SCHEDULE_EXCEPT_MAX)
    throw usageError("--except accepts at most ".concat(SCHEDULE_EXCEPT_MAX, " dates."));
  return dates.sort().join(",");
}
function campaignDisplays(value) {
  const displays = value.split(",").map((item) => /^\d{1,2}$/.test(item.trim()) ? Number(item) : Number.NaN);
  if (displays.some((display) => !(display >= 1 && display <= LEVEL_DISPLAYS_MAX))) {
    throw usageError("--displays takes display numbers from 1 to ".concat(LEVEL_DISPLAYS_MAX, ", comma-separated, for example --displays 1,2."));
  }
  if (new Set(displays).size !== displays.length)
    throw usageError("--displays lists a display more than once.");
  return displays.sort((a, b) => a - b).join(",");
}
function campaignDisplayList(value) {
  return value.split(",").map(Number);
}
function campaignData(value) {
  let key = "";
  let rest;
  for (let index = 0; index < value.length; index++) {
    if (value[index] === "\\" && value[index + 1] === ":") {
      key += ":";
      index++;
    } else if (value[index] === ":") {
      rest = value.slice(index + 1);
      break;
    } else {
      key += value[index];
    }
  }
  const condition = { key };
  if (rest !== void 0) {
    const equals = rest.indexOf("=");
    condition.path = equals < 0 ? rest : rest.slice(0, equals);
    if (equals >= 0) {
      const text = rest.slice(equals + 1);
      try {
        condition.equals = JSON.parse(text);
      } catch {
        if (/^["\[{]/.test(text.trimStart()))
          throw usageError("--data VALUE must be a JSON scalar or a bare string; quote strings with JSON syntax to preserve their type.");
        condition.equals = text;
      }
    }
  }
  return scheduleData(condition, "--data", (field, reason) => usageError("".concat(field, " ").concat(reason)));
}
function campaignDataOption(value, previous) {
  if (previous !== void 0)
    throw usageError("--data may be given only once.");
  campaignData(value);
  return value;
}
function campaignOnTouch(value) {
  if (!/^\d+$/.test(value) || Number(value) < LEVEL_IDLE_MIN_S || Number(value) > LEVEL_IDLE_MAX_S) {
    throw usageError("--on-touch takes the seconds without input before the screen counts as idle, a whole number from ".concat(LEVEL_IDLE_MIN_S, " to ").concat(LEVEL_IDLE_MAX_S, " (default: ").concat(LEVEL_IDLE_DEFAULT_S, "), for example --on-touch 90."));
  }
  return value;
}
function daysInMonth2(year, month) {
  if (month === 2)
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}
function campaignInstant(flag) {
  return (value) => {
    const match = CIVIL2.exec(value);
    const year = Number(match?.[1]);
    const month = Number(match?.[2]);
    const day = Number(match?.[3]);
    if (!match || month < 1 || month > 12 || day < 1 || day > daysInMonth2(year, month)) {
      throw usageError("".concat(flag, " takes a civil date and time in each screen's timezone as YYYY-MM-DDTHH:MM, such as 2026-12-24T18:00 (no offset, no seconds)."));
    }
    return value;
  };
}
var EXPLAIN_INSTANT = /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d+)?(?:Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/;
function campaignExplainTime(flag) {
  return (value) => {
    const match = EXPLAIN_INSTANT.exec(value) ?? /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(value);
    const year = Number(match?.[1]);
    const month = Number(match?.[2]);
    const day = Number(match?.[3]);
    if (!match || month < 1 || month > 12 || day < 1 || day > daysInMonth2(year, month)) {
      throw usageError("".concat(flag, " takes an instant with a zone, such as 2026-03-08T09:30:00Z or 2026-03-08T01:30:00-08:00, or a time on the screen's clock, such as 2026-03-08T09:30 (no zone)."));
    }
    return value;
  };
}
function campaignBounds(from, until) {
  if (from !== void 0 && until !== void 0 && until <= from)
    throw usageError("--until must be later than --from.");
}
function campaignProblem(error, id, subject = "campaign") {
  if (!(error instanceof CliError))
    return error;
  const problem = error.problem;
  if (problem.code === "campaign_limit_reached") {
    return new CliError({
      ...problem,
      detail: "This organization already has the maximum of ".concat(CAMPAIGNS_MAX, " campaigns across its projects. Nothing was created."),
      next: problem.next ?? {
        command: "screenrig campaign list",
        reason: "Delete a campaign you no longer need with screenrig campaign delete ID, then rerun create."
      }
    }, error.exitCode, error.warnings);
  }
  if (problem.next)
    return error;
  if (problem.code === "revision_conflict" && id) {
    return new CliError({
      ...problem,
      next: { command: "screenrig campaign show ".concat(id), reason: "Read the current revision and state, then rerun with --expect-rev REVISION if the change still applies." }
    }, error.exitCode, error.warnings);
  }
  if (problem.code === "not_found" && id) {
    return new CliError({
      ...problem,
      next: subject === "screen" ? { command: "screenrig screen list", reason: "List this project's screens and their ids." } : { command: "screenrig campaign list", reason: "List this project's campaigns; a deleted campaign does not come back. An id from screenrig ads campaigns list names an advertising campaign, not this resource." }
    }, error.exitCode, error.warnings);
  }
  if (problem.code === "playlist_not_approved") {
    return new CliError({
      ...problem,
      next: { command: "screenrig reviews list", reason: "A campaign shows only an approved playlist. Its review waits for a person; choose an approved playlist with --playlist-id, or rerun once the review is approved." }
    }, error.exitCode, error.warnings);
  }
  if (problem.code === "invalid_request" && problem.errors.some((item) => item?.field === "playlist_id")) {
    return new CliError({
      ...problem,
      next: { command: "screenrig playlist list", reason: "Choose a playlist id from this project for --playlist-id." }
    }, error.exitCode, error.warnings);
  }
  return error;
}
function campaignPromoteProblem(error, id) {
  if (!(error instanceof CliError) || error.problem.next || error.problem.code !== "invalid_request")
    return error;
  return new CliError({
    ...error.problem,
    next: { command: "screenrig campaign revisions ".concat(id), reason: "Promote copies the audience of a revision that was paused (a draft) while the campaign is published for its test. Pick that revision from the list, rerun with --revision N." }
  }, error.exitCode, error.warnings);
}
function when(value, label) {
  return value === void 0 || value === "" ? [] : ["".concat(label, ": ").concat(value)];
}
function clip(text, width) {
  const characters = [...text];
  return characters.length <= width ? text : "".concat(characters.slice(0, width - 1).join(""), "\u2026");
}
function campaignAudienceText(audience, nested = false) {
  if (!audience)
    return "";
  const group = (rules, word) => {
    const parts = rules.map((rule) => campaignAudienceText(rule, true));
    const text = parts.join(" ".concat(word, " "));
    return nested && parts.length > 1 ? "(".concat(text, ")") : text;
  };
  if (audience.all)
    return audience.all.length ? group(audience.all, "and") : "every screen";
  if (audience.any)
    return group(audience.any, "or");
  if (audience.not)
    return "not ".concat(campaignAudienceText(audience.not, true));
  if (audience.tag !== void 0)
    return "tag ".concat(audience.tag);
  if (audience.screen_id !== void 0)
    return "screen ".concat(audience.screen_id);
  if (audience.folder !== void 0)
    return "folder ".concat(audience.folder);
  return JSON.stringify(audience);
}
function campaignWhenText(campaign) {
  const parts = [
    ...campaign.from ? ["from ".concat(campaign.from)] : [],
    ...campaign.until ? ["until ".concat(campaign.until)] : [],
    ...(campaign.windows ?? []).map(campaignWindowSpec),
    ...levelRuleParts(campaign)
  ];
  return parts.length ? parts.join("; ") : "always";
}
function campaignReachText(reach) {
  if (!reach || !Number.isSafeInteger(reach.current) || !Number.isSafeInteger(reach.published))
    return "";
  return "".concat(reach.current, " of ").concat(reach.published);
}
function reachLines(reach) {
  const text = campaignReachText(reach);
  if (!text || !reach)
    return [];
  const dropped = reach.current < reach.published ? " (".concat(reach.published - reach.current, " fewer than when it was published)") : "";
  const empty = Array.isArray(reach.empty_groups) ? reach.empty_groups : [];
  return [
    "reach: ".concat(text, " screens").concat(dropped).concat(reach.at ? ", counted ".concat(reach.at) : ""),
    ...empty.length ? ["empty_groups: ".concat(empty.join(", "), " (no screen matches)")] : []
  ];
}
function campaignLines(campaign) {
  if (!campaign)
    return [];
  const clock = campaignWhenText(campaign);
  const civil = Boolean(campaign.from || campaign.until || campaign.windows?.length || campaign.monthly?.length || campaign.dates?.length || campaign.except?.length);
  return [
    "id: ".concat(campaign.id),
    "name: ".concat(campaign.name),
    "playlist_id: ".concat(campaign.playlist_id),
    "audience: ".concat(campaignAudienceText(campaign.audience)),
    ...reachLines(campaign.reach),
    "when: ".concat(clock).concat(civil ? " (civil times in each screen's timezone)" : ""),
    ...campaign.covers && campaign.covers !== "full" ? ["covers: ".concat(campaign.covers)] : [],
    ...campaign.displays?.length ? ["displays: ".concat(campaign.displays.join(", "))] : [],
    ...campaign.start ? ["start: ".concat(campaign.start === "on_time" ? "on time" : "next item")] : [],
    "priority: ".concat(campaign.priority),
    "paused: ".concat(campaign.paused),
    ...campaign.reserved ? ["reserved: true (only a person who can approve changes it)"] : [],
    ...campaign.editable === false ? ["editable: false (it reaches screens outside this caller's scope, so it is read-only here)"] : [],
    "revision: ".concat(campaign.revision),
    ...when(campaign.created_at, "created_at"),
    ...when(campaign.updated_at, "updated_at")
  ];
}
function table(header, rows) {
  const widths = header.map((cell, index) => Math.max(cell.length, ...rows.map((row) => (row[index] ?? "").length)));
  const render = (row) => row.map((cell, index) => cell.padEnd(widths[index])).join("  ").trimEnd();
  return [render(header), ...rows.map(render)];
}
function campaignTableLines(items) {
  if (!items.length)
    return ["No campaigns"];
  const reach = items.some((item) => campaignReachText(item.reach) !== "");
  const reserved = items.some((item) => item.reserved);
  const scoped = items.some((item) => item.editable !== void 0);
  return table(["ID", "NAME", "PLAYLIST", "AUDIENCE", ...reach ? ["REACH"] : [], "WHEN", "PRIORITY", "PAUSED", ...reserved ? ["RESERVED"] : [], ...scoped ? ["EDITABLE"] : []], items.map((item) => [
    item.id ?? "",
    clip(item.name ?? "", 40),
    item.playlist_id ?? "",
    clip(campaignAudienceText(item.audience), 48),
    ...reach ? [campaignReachText(item.reach)] : [],
    clip(campaignWhenText(item), 56),
    String(item.priority ?? 0),
    item.paused ? "yes" : "no",
    ...reserved ? [item.reserved ? "yes" : "no"] : [],
    ...scoped ? [item.editable === false ? "no" : "yes"] : []
  ]));
}
var STACK_ONLY_DETAIL = "needs a Player that resolves its own stack";
var REGION_DETAIL = "laid out on no display of this screen (a strip of the wrong orientation or over half the display, or a display lock naming none of its outputs)";
function conditionalDetail(reason) {
  return reason === "interaction" ? "plays while someone is using the screen" : reason === "data" ? "plays while its data condition holds" : "plays while the Player's condition holds";
}
var STANDING_ORDER = ["playing", "pending", "waiting", "ended", "outranked", "conditional", "paused", "blocked", "not_in_audience"];
function campaignCountsText(counts) {
  const rank = (name) => {
    const index = STANDING_ORDER.indexOf(name);
    return index < 0 ? STANDING_ORDER.length : index;
  };
  return Object.entries(counts ?? {}).filter(([name, count2]) => name !== "audience" && count2 > 0).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b)).map(([name, count2]) => "".concat(count2, " ").concat(name.replaceAll("_", " "))).join(", ");
}
function campaignStandingDetail(status, screenId) {
  switch (status.status) {
    case "playing":
      return "";
    case "pending":
      return "the switch lands within a minute";
    case "waiting":
      return status.next_start ? "outside from, until and windows now; starts ".concat(status.next_start) : "outside from, until and windows now; no start within eight days";
    case "ended":
      return "until has passed";
    case "paused":
      return "the campaign is paused";
    case "not_in_audience":
      return "the screen is not in the audience";
    case "outranked":
      return status.reason === "takeover" ? "a screen takeover wins" : status.reason === "campaign" ? status.by ? "campaign ".concat(status.by, " wins") : "another campaign wins" : "outranked";
    case "conditional":
      return conditionalDetail(status.reason);
    case "blocked":
      switch (status.reason) {
        case "no_default_playlist":
          return "the screen has no default playlist: screenrig screen assign ".concat(screenId ?? "SCREEN_ID", " --playlist-id PLAYLIST_ID");
        case "playlist_unavailable":
          return "the playlist is missing, unapproved or does not fit the screen";
        case "region_not_laid_out":
          return REGION_DETAIL;
        case "stack_only":
          return STACK_ONLY_DETAIL;
        default:
          return "blocked";
      }
    default:
      return status.reason ?? "";
  }
}
function campaignScreensLines(id, page, limit) {
  const audience = page?.counts?.audience ?? 0;
  const items = Array.isArray(page?.items) ? page.items : [];
  const counts = campaignCountsText(page?.counts);
  const next = typeof page?.next_cursor === "string" ? page.next_cursor : void 0;
  return [
    "Campaign ".concat(id, " reaches ").concat(audience, " screen").concat(audience === 1 ? "" : "s"),
    ...counts ? ["counts: ".concat(counts)] : [],
    ...items.length ? table(["SCREEN", "NAME", "STATUS", "DETAIL"], items.map((item) => [
      item.screen_id ?? "",
      clip(item.screen_name ?? "", 32),
      item.status ?? "",
      campaignStandingDetail(item)
    ])) : [audience === 0 ? "No live screen is in the audience. screenrig campaign show ".concat(id, " prints the audience, and screenrig screen tag sets a screen's tags.") : "No screens on this page."],
    ...next ? ["next: screenrig campaign screens ".concat(id, " --cursor ").concat(next).concat(limit ? " --limit ".concat(limit) : "")] : []
  ];
}
function verdictDetail(verdict, screenId, timezone) {
  const next = verdict.next_start ? instantInZone(verdict.next_start, timezone) : void 0;
  switch (verdict.verdict) {
    case "won":
      return "";
    case "outranked": {
      const by = verdict.by;
      const who = !by ? "another candidate" : by.kind === "takeover" ? "the screen takeover" : by.kind === "campaign" ? "campaign ".concat(by.id ?? "").trim() : "schedule entry ".concat(by.id ?? "").trim();
      return "".concat(who, " wins");
    }
    case "not_started":
      return next ? "before its from; starts ".concat(next) : "before its from";
    case "outside_hours":
      return next ? "outside its windows; holds again ".concat(next) : "outside its windows; no start within eight days";
    case "ended":
      return verdict.kind === "takeover" && verdict.until ? "ended ".concat(instantInZone(verdict.until, timezone)) : "until has passed";
    case "conditional":
      return conditionalDetail(verdict.reason);
    case "off":
      switch (verdict.reason) {
        case "paused":
          return verdict.kind === "schedule" ? "the schedule entry is paused (a draft)" : "the campaign is paused";
        case "not_in_audience":
          return "the screen is not in the audience";
        case "no_default_playlist":
          return "the screen has no default playlist: screenrig screen assign ".concat(screenId, " --playlist-id PLAYLIST_ID");
        case "playlist_unavailable":
          return "the playlist is missing, unapproved or not in the stack this screen's Player receives";
        case "region_not_laid_out":
          return REGION_DETAIL;
        case "stack_only":
          return STACK_ONLY_DETAIL;
        default:
          return "does not apply";
      }
    default:
      return "";
  }
}
function candidateText(verdict) {
  return verdict.kind === "takeover" ? "takeover" : verdict.kind === "campaign" ? "campaign ".concat(verdict.id ?? "").trim() : "schedule entry ".concat(verdict.id ?? "").trim();
}
function campaignExplainAtLines(screenId, at) {
  const zone = at.timezone || void 0;
  const effective = effectivePlaylistText(at.effective_playlist ?? void 0, void 0, zone);
  const clock = at.local && zone ? "".concat(at.local.replace("T", " "), " ").concat(zone) : instantInZone(at.instant, zone);
  const when2 = "".concat(clock, " (").concat(at.instant, ")");
  const lines = [effective ? "Screen ".concat(screenId, " at ").concat(when2, " plays ").concat(effective) : "Screen ".concat(screenId, " at ").concat(when2, " plays no playlist")];
  const verdicts = Array.isArray(at.verdicts) ? at.verdicts : [];
  lines.push(...verdicts.length ? ["Takeover, campaigns and schedule entries, in the order the screen reads them", ...table(["CANDIDATE", "PLAYLIST", "VERDICT", "DETAIL"], verdicts.map((verdict) => [
    candidateText(verdict),
    verdict.playlist_id ?? "",
    verdict.verdict ?? "",
    verdictDetail(verdict, screenId, zone)
  ]))] : ["No takeover, campaigns or schedule entries apply to this screen"]);
  const timeline = Array.isArray(at.timeline) ? at.timeline : [];
  if (timeline.length) {
    const last = timeline[timeline.length - 1];
    lines.push("Switches from ".concat(instantInZone(timeline[0].from, zone), " to ").concat(instantInZone(last.to, zone)).concat(at.timeline_truncated ? " (stopped early; ask again with --at ".concat(last.to, ")") : ""), ...table(["FROM", "TO", "PLAYS"], timeline.map((segment) => [
      instantInZone(segment.from, zone),
      instantInZone(segment.to, zone),
      segment.playlist_id ? "".concat(segment.playlist_id, " (").concat(segment.source).concat(segment.entry_id ? " ".concat(segment.entry_id) : "", ")") : "no playlist"
    ])));
  }
  const notJudged = Array.isArray(at.not_judged) ? at.not_judged : [];
  if (notJudged.length)
    lines.push("Not judged", ...notJudged.map((item) => "  ".concat(item.detail)));
  return lines;
}
function campaignExplainLines(screenId, view) {
  if (view?.at)
    return campaignExplainAtLines(screenId, view.at);
  const effective = effectivePlaylistText(view?.effective_playlist ?? void 0);
  const items = Array.isArray(view?.items) ? view.items : [];
  return [
    effective ? "Screen ".concat(screenId, " plays ").concat(effective) : "Screen ".concat(screenId, " plays no playlist"),
    ...items.length ? ["Campaigns, in precedence order (".concat(items.length, ")"), ...table(["CAMPAIGN", "STATUS", "DETAIL"], items.map((item) => [
      item.campaign_id ?? "",
      item.status ?? "",
      campaignStandingDetail(item, screenId)
    ]))] : ["No campaigns in this project"]
  ];
}

// dist/reviews.js
var reviews_exports = {};
__export(reviews_exports, {
  DECISION_NOTE_MAX: () => DECISION_NOTE_MAX,
  PENDING_REVIEW_SENTENCE: () => PENDING_REVIEW_SENTENCE,
  PROTECTED_REVIEW_SENTENCE: () => PROTECTED_REVIEW_SENTENCE,
  REVIEW_NOTE_HEADER: () => REVIEW_NOTE_HEADER,
  REVIEW_NOTE_MAX: () => REVIEW_NOTE_MAX,
  accessFields: () => accessFields,
  accessLimitHint: () => accessLimitHint,
  decisionNote: () => decisionNote,
  mediaChangeText: () => mediaChangeText,
  mediaReplaceLines: () => mediaReplaceLines,
  pendingReviewLines: () => pendingReviewLines,
  pendingReviewOf: () => pendingReviewOf,
  pendingReviewWarning: () => pendingReviewWarning,
  plainText: () => plainText,
  playlistChangeText: () => playlistChangeText,
  protectedChangeLines: () => protectedChangeLines,
  reviewDetailLines: () => reviewDetailLines,
  reviewListLines: () => reviewListLines,
  reviewNext: () => reviewNext,
  reviewNote: () => reviewNote,
  reviewNoteHeaders: () => reviewNoteHeaders
});
var REVIEW_NOTE_HEADER = "screenrig-review-note";
var REVIEW_NOTE_MAX = 280;
var DECISION_NOTE_MAX = 500;
function plainNote(value, flag, max) {
  const note = value.trim();
  const scalars = [...note];
  if (!note || scalars.length > max || new RegExp("\\p{Cc}", "u").test(note) || scalars.some((char) => {
    const code = char.codePointAt(0);
    return code >= 55296 && code <= 57343;
  })) {
    throw usageError("".concat(flag, " takes plain text of 1 to ").concat(max, " characters, without control characters."));
  }
  return note;
}
function reviewNote(value) {
  return plainNote(value, "--note", REVIEW_NOTE_MAX);
}
function decisionNote(value) {
  return plainNote(value, "--note", DECISION_NOTE_MAX);
}
function reviewNoteHeaders(note) {
  return note === void 0 ? {} : { [REVIEW_NOTE_HEADER]: encodeURIComponent(note) };
}
function pendingReviewOf(response) {
  if (response.status !== 202)
    return void 0;
  const body = response.body;
  if (!body || typeof body !== "object" || body.status !== "pending_review")
    return void 0;
  const review = body.review;
  if (!review || typeof review.id !== "string" || !review.id || typeof review.url !== "string" || !review.url || typeof review.kind !== "string" || !review.subject || typeof review.subject.id !== "string") {
    throw unexpectedResponseError("A pending_review answer does not match the generated ReviewPending contract.", void 0, "The write may have become a review. List reviews with screenrig reviews list before writing again.");
  }
  return body;
}
function reviewNext(id) {
  return { command: "screenrig reviews show ".concat(id), argv: ["reviews", "show", id], reason: "Check the decision after the person reviews it." };
}
function pendingReviewWarning(review) {
  return { code: "pending_review", message: "Waiting for a person to approve: ".concat(review.url) };
}
var PENDING_REVIEW_SENTENCE = "Nothing changes on glass until a person approves it; they can also reject it or ask for changes. Do not repeat the write: check the decision later.";
var PROTECTED_REVIEW_SENTENCE = "This change reaches a protected screen folder, so an approver other than the person who proposed it, or who is responsible for this agent, must decide it. Nothing changes until then. Do not repeat the write: check the decision later.";
function plainText(value) {
  return value.replace(new RegExp("\\p{Cc}", "gu"), " ");
}
var KIND_LABELS = {
  playlist_change: "Playlist change",
  screen_change: "Screen change",
  ad_creative: "Ad creative",
  protected_change: "Protected change"
};
function kindLabel(kind) {
  return KIND_LABELS[kind] ?? kind;
}
function reviewLabel(review) {
  if (review.subject?.type !== "media")
    return kindLabel(review.kind);
  if (review.playlist_change?.operation === "media_replace")
    return review.playlist_change.media_replace?.source === "restore" ? "Media restore" : "Media replacement";
  return review.playlist_change?.media_change?.before ? "Media change" : "New media";
}
function subjectText(subject) {
  if (!subject)
    return void 0;
  return "".concat(subject.type, " ").concat(plainText(subject.name), " (").concat(subject.id, ")");
}
function screensText(count2) {
  return "".concat(count2, " screen").concat(count2 === 1 ? "" : "s");
}
function pendingReviewLines(review) {
  return [
    "".concat(kindLabel(review.kind), " waiting for review"),
    "review_id: ".concat(review.id),
    ...review.subject ? ["subject: ".concat(subjectText(review.subject))] : [],
    ...typeof review.impact?.screens === "number" ? ["impact: approving changes ".concat(screensText(review.impact.screens))] : [],
    "url: ".concat(review.url),
    "next: screenrig reviews show ".concat(review.id),
    review.kind === "protected_change" ? PROTECTED_REVIEW_SENTENCE : PENDING_REVIEW_SENTENCE
  ];
}
function proposerText(proposer) {
  if (!proposer)
    return void 0;
  const who = proposer.kind === "agent" ? "agent ".concat(plainText(proposer.agent_name ?? proposer.agent_id ?? "")) : proposer.kind === "client" ? "service client ".concat(plainText(proposer.client_name ?? proposer.client_id ?? "")) : "buyer ".concat(plainText(proposer.organization_name ?? proposer.project_id ?? ""));
  return proposer.person ? "".concat(who.trim(), ", for ").concat(plainText(proposer.person.name)) : who.trim();
}
function deciderText(review) {
  const by = review.decided_by;
  const name = by ? plainText(by.name ?? by.agent_name ?? by.user_id ?? by.agent_id ?? "") : "";
  if (!review.decided_at && !name)
    return void 0;
  return [review.state, name ? "by ".concat(name) : "", review.decided_at ? "at ".concat(review.decided_at) : ""].filter(Boolean).join(" ");
}
function count(items) {
  return Array.isArray(items) ? items.length : 0;
}
function playlistChangeText(change) {
  const diff = change.diff;
  const operation = change.operation === "create" ? "new playlist" : change.operation === "media_replace" ? "".concat(change.media_replace?.source === "restore" ? "restore of an earlier file" : "replacement file", " for media that playlists and schedules already play") : change.operation === "selector_refresh" ? "".concat(change.media_change?.before ? "changed tags or folder of approved media" : "new media", " for the tag, folder or all selectors of approved playlists") : "update of revision ".concat(change.base_revision);
  if (!diff)
    return operation;
  const pages = [
    count(diff.pages_changed) ? "".concat(count(diff.pages_changed), " changed") : "",
    count(diff.pages_added) ? "".concat(count(diff.pages_added), " added") : "",
    count(diff.pages_removed) ? "".concat(count(diff.pages_removed), " removed") : ""
  ].filter(Boolean);
  const media = [
    count(diff.media_added) ? "".concat(count(diff.media_added), " added") : "",
    count(diff.media_removed) ? "".concat(count(diff.media_removed), " removed") : ""
  ].filter(Boolean);
  return [
    operation,
    pages.length ? "pages ".concat(pages.join(", ")) : "pages unchanged",
    ...diff.name_changed ? ["name changed"] : [],
    diff.soundtrack_changed ? "soundtrack changed" : "soundtrack unchanged",
    ...media.length ? ["media ".concat(media.join(", "))] : []
  ].join("; ");
}
var SCREEN_ACTION_LABELS = {
  assign: "assign a playlist",
  set_playlist_schedule: "set the playlist schedule",
  clear_playlist_schedule: "clear the playlist schedule",
  takeover: "take over",
  takeover_clear: "clear the takeover"
};
function screenChangeLines(change) {
  const screens = change.screens ?? { count_at_request: 0 };
  const target = screens.tag !== void 0 ? "tag ".concat(plainText(screens.tag)) : Array.isArray(screens.ids) ? screens.ids.join(", ") : void 0;
  const result = change.result;
  return [
    "action: ".concat(SCREEN_ACTION_LABELS[change.action] ?? change.action),
    ...target ? ["screens: ".concat(target, " (").concat(screensText(screens.count_at_request ?? 0), " when proposed)")] : [],
    ...Array.isArray(change.playlist_ids) && change.playlist_ids.length ? ["playlists: ".concat(change.playlist_ids.join(", "))] : [],
    ...result ? ["result: ".concat(result.matched, " matched, ").concat(result.succeeded, " succeeded, ").concat(result.failed, " failed").concat(result.applying ? "; still applying to the rest" : "")] : []
  ];
}
function previouslyRejectedText(change) {
  const listed = change?.previously_rejected_media;
  const ids = Array.isArray(listed) ? listed.filter((id) => typeof id === "string" && id) : [];
  if (!ids.length)
    return void 0;
  return "".concat(ids.join(", "), " ").concat(ids.length === 1 ? "was" : "were", " rejected before");
}
function tagList2(tags) {
  return Array.isArray(tags) && tags.length ? tags.map(plainText).join(", ") : "none";
}
function folderText(folderId) {
  return folderId ? "folder ".concat(plainText(folderId)) : "library root";
}
function sameTags(a, b) {
  const left = [...a ?? []].sort(), right = [...b ?? []].sort();
  return left.length === right.length && left.every((tag, index) => tag === right[index]);
}
function mediaChangeText(change) {
  const after = change.after ?? {};
  if (!change.before)
    return "new upload; tags ".concat(tagList2(after.tags), "; ").concat(folderText(after.folder_id));
  const before = change.before;
  const tags = sameTags(before.tags, after.tags) ? "tags ".concat(tagList2(after.tags), " unchanged") : "tags ".concat(tagList2(before.tags), " \u2192 ").concat(tagList2(after.tags));
  const folder = (before.folder_id ?? "") === (after.folder_id ?? "") ? "".concat(folderText(after.folder_id), " unchanged") : "".concat(folderText(before.folder_id), " \u2192 ").concat(folderText(after.folder_id));
  return "".concat(tags, "; ").concat(folder);
}
function mediaPlaylistText(playlist) {
  const ids = (list) => Array.isArray(list) ? list.filter((id) => typeof id === "string" && id) : [];
  const added = ids(playlist.media_added), removed = ids(playlist.media_removed);
  const changes = [
    ...added.length ? ["starts playing ".concat(added.join(", "))] : [],
    ...removed.length ? ["stops playing ".concat(removed.join(", "))] : []
  ];
  return "".concat(plainText(playlist.name), " (").concat(playlist.id, ", ").concat(screensText(playlist.screens), ")").concat(changes.length ? ": ".concat(changes.join("; ")) : "");
}
function fileText(file) {
  if (!file)
    return "-";
  const size = typeof file.width === "number" && typeof file.height === "number" ? " ".concat(file.width, "x").concat(file.height) : "";
  const duration = typeof file.duration_ms === "number" ? " ".concat((file.duration_ms / 1e3).toFixed(1), " s") : "";
  return "".concat(plainText(file.content_type)).concat(size).concat(duration, ", ").concat(file.bytes, " bytes, sha256 ").concat(plainText(file.sha256).slice(0, 12));
}
function mediaReplaceLines(change) {
  const playlists = Array.isArray(change.playlists) ? change.playlists : [];
  return [
    "file: ".concat(plainText(change.filename), " (").concat(change.media_id, ")"),
    "source: ".concat(change.source === "restore" ? "restore of version ".concat(change.restored_from ?? "?") : "replacement", "; becomes version ").concat(change.version),
    ...change.note === void 0 ? [] : ["note: ".concat(plainText(change.note))],
    "before: ".concat(fileText(change.before)),
    "after: ".concat(fileText(change.after)),
    ...change.aspect_changed ? ["aspect ratio: changed, so check how the playlists below look"] : [],
    ...playlists.length ? ["playlists: ".concat(playlists.map((playlist) => "".concat(plainText(playlist.name), " (").concat(playlist.id, ")")).join(", "))] : []
  ];
}
var PROTECTED_SUBKINDS = {
  campaign_create: "create a campaign",
  campaign_update: "change a campaign",
  campaign_delete: "delete a campaign",
  folder_create: "create a screen folder",
  folder_update: "change a screen folder",
  folder_delete: "delete a screen folder",
  folder_unprotect: "remove a screen folder's protection",
  screens_move: "move screens and screen folders"
};
function idList(ids) {
  return Array.isArray(ids) && ids.length ? ids.map(plainText).join(", ") : "none";
}
function protectedChangeLines(change) {
  const lines = ["".concat(PROTECTED_SUBKINDS[change.subkind] ?? plainText(String(change.subkind)))];
  const campaign = change.campaign;
  if (campaign) {
    const body = campaign.body ?? {};
    const audience = body.audience && typeof body.audience === "object" ? campaignAudienceText(body.audience) : void 0;
    const others = Object.keys(body).filter((key) => !["name", "playlist_id", "audience"].includes(key)).map(plainText);
    lines.push(...campaign.id ? ["campaign: ".concat(plainText(campaign.id))] : [], ...typeof body.name === "string" ? ["name: ".concat(plainText(body.name))] : [], ...typeof body.playlist_id === "string" ? ["playlist: ".concat(plainText(body.playlist_id))] : [], ...audience ? ["audience: ".concat(plainText(audience))] : [], ...others.length ? ["also sets: ".concat(others.join(", "))] : []);
  }
  const folder = change.folder;
  if (folder) {
    lines.push(...folder.id ? ["folder: ".concat(plainText(folder.id))] : [], ...folder.name !== void 0 ? ["name: ".concat(plainText(folder.name))] : [], ...change.subkind === "folder_create" || folder.move ? ["".concat(folder.move ? "moves to" : "inside", ": ").concat(folder.parent_id ? "folder ".concat(plainText(folder.parent_id)) : "the project root")] : [], ...folder.set_default ? ["default playlist: ".concat(folder.default_playlist_id ? plainText(folder.default_playlist_id) : "cleared")] : []);
  }
  const move = change.move;
  if (move) {
    lines.push("into: ".concat(move.folder_id ? "folder ".concat(plainText(move.folder_id)) : "the project root"), "screens: ".concat(idList(move.screen_ids)), "folders: ".concat(idList(move.folder_ids)));
  }
  return lines;
}
function reviewDetailLines(review) {
  const fields = [
    ["subject", subjectText(review.subject)],
    ["proposed_by", proposerText(review.proposer)],
    ["note", review.note === void 0 ? void 0 : plainText(review.note)],
    ["created_at", review.created_at],
    ["decision", deciderText(review)],
    ["decision_note", review.decision_note === void 0 ? void 0 : plainText(review.decision_note)],
    ["impact", typeof review.impact?.screens === "number" ? "approving changes ".concat(screensText(review.impact.screens)) : void 0],
    ["change", review.playlist_change ? playlistChangeText(review.playlist_change) : void 0],
    ["protected", review.protected ? "a second approver decides this: not the proposer, nor the person responsible for the proposing agent" : void 0],
    ["protected_change", review.protected_change ? protectedChangeLines(review.protected_change) : void 0],
    ["media_change", review.playlist_change?.media_change ? mediaChangeText(review.playlist_change.media_change) : void 0],
    ["media_replace", review.playlist_change?.media_replace ? mediaReplaceLines(review.playlist_change.media_replace) : void 0],
    ["applied_revision", review.playlist_change?.applied_revision === void 0 ? void 0 : String(review.playlist_change.applied_revision)],
    ["creative", review.ad_creative ? "".concat(review.ad_creative.creative_id, " revision ").concat(review.ad_creative.creative_revision) : void 0],
    ["media_playlists", review.playlist_change?.media_playlists?.length ? review.playlist_change.media_playlists.map(mediaPlaylistText) : void 0],
    ...review.blockers?.length ? [["blockers", review.blockers.map((blocker) => "".concat(blocker.id, " ").concat(blocker.state, " (").concat(subjectText(blocker.subject) ?? "-", ")")).join("; ")]] : [["blocked_by", review.blocked_by?.length ? review.blocked_by.join(", ") : void 0]],
    ["dependents", review.dependents?.length ? review.dependents.join(", ") : void 0],
    ["previously_rejected_media", previouslyRejectedText(review.playlist_change)],
    ["previous_review_id", review.previous_review_id],
    ["superseded_by", review.superseded_by],
    ["url", review.url]
  ];
  return [
    "Review ".concat(review.id, ": ").concat(reviewLabel(review), ", ").concat(review.state),
    ...fields.flatMap(([key, value]) => Array.isArray(value) ? ["".concat(key, ":"), ...value.map((line) => "  ".concat(line))] : value ? ["".concat(key, ": ").concat(value)] : []),
    ...review.screen_change ? screenChangeLines(review.screen_change) : []
  ];
}
function reviewListLines(list) {
  const items = Array.isArray(list.items) ? list.items : [];
  return [
    "Reviews (".concat(items.length, "; ").concat(list.pending_count ?? 0, " pending)"),
    ...items.map((review) => [
      review.id,
      review.kind,
      review.state,
      ...review.protected && review.kind !== "protected_change" ? ["protected"] : [],
      subjectText(review.subject) ?? "-",
      review.created_at,
      ...review.playlist_change?.media_change ? [mediaChangeText(review.playlist_change.media_change)] : [],
      ...review.playlist_change?.media_replace ? ["".concat(review.playlist_change.media_replace.source === "restore" ? "restore" : "replacement", " becomes version ").concat(review.playlist_change.media_replace.version)] : []
    ].join("  "))
  ];
}
var LIMITED_BY = {
  project: "the project requires review for agent changes",
  person: "the responsible person cannot approve reviews"
};
function accessFields(self) {
  const effective = self.effective_access ?? self.access;
  const limited = self.access_limited_by && effective !== self.access ? self.access_limited_by : void 0;
  return {
    data: {
      ...self.access ? { access: self.access } : {},
      ...effective ? { effective_access: effective } : {},
      ...limited ? { access_limited_by: limited } : {}
    },
    lines: [
      ["access", self.access ? accessLabel(self.access) : void 0],
      ["effective_access", effective && limited ? "".concat(accessLabel(effective), " (").concat(LIMITED_BY[limited], ")") : void 0]
    ]
  };
}
function accessLimitHint(limitedBy) {
  return limitedBy === "project" ? "This project requires review for agent changes, so this credential acts with Propose access whatever its sign-in grants: it proposes playlist and screen changes for review and cannot do this. A person does it in the dashboard, or turns off Require review for agent changes there." : "The person responsible for this agent cannot approve reviews in this project, so the agent acts with Propose access: it proposes playlist and screen changes for review and cannot do this. The project owner can turn on Can approve for that person in the dashboard, or a person does it there.";
}

// dist/config.js
var config_exports = {};
__export(config_exports, {
  DEFAULT_API_URL: () => DEFAULT_API_URL,
  LOCAL_DEV_API_URL: () => LOCAL_DEV_API_URL,
  assertCredentialOrigin: () => assertCredentialOrigin,
  assertSignIn: () => assertSignIn,
  defaultConfigDir: () => defaultConfigDir,
  defaultConfigPath: () => defaultConfigPath,
  describeTokenPresence: () => describeTokenPresence,
  hasToken: () => hasToken,
  isRetiredCredential: () => isRetiredCredential,
  isWorldOrGroupReadable: () => isWorldOrGroupReadable,
  preserveLogSocket: () => preserveLogSocket,
  readConfigFile: () => readConfigFile,
  reclaimDirectoryLock: () => reclaimDirectoryLock,
  resolveConfig: () => resolveConfig,
  sameCredential: () => sameCredential,
  signInKey: () => signInKey,
  validateLogSocketPath: () => validateLogSocketPath,
  withConfigLock: () => withConfigLock,
  withDirectoryLock: () => withDirectoryLock,
  writeConfigAtomic: () => writeConfigAtomic
});
import { createHash as createHash2, randomBytes as randomBytes2 } from "node:crypto";
import path from "node:path";
var DEFAULT_API_URL = "https://api.screenrig.ai";
var LOCAL_DEV_API_URL = "http://api.screenrig.localhost:18880";
var DEFAULT_CONFIG_NAME = "config.json";
var LOCAL_DEV_CONFIG_NAME = "config.local-dev.json";
function defaultConfigDir(fsLike) {
  const xdg = fsLike.settings.XDG_CONFIG_HOME;
  if (xdg && xdg.length > 0) {
    return path.join(xdg, "screenrig");
  }
  if (process.platform === "win32") {
    const appdata = fsLike.settings.APPDATA;
    if (appdata && appdata.length > 0) {
      return path.join(appdata, "screenrig");
    }
  }
  return path.join(fsLike.homedir(), ".config", "screenrig");
}
async function defaultConfigPath(fsLike) {
  const fromEnv = fsLike.settings.SCREENRIG_CONFIG;
  if (fromEnv && fromEnv.length > 0) {
    return fromEnv;
  }
  return path.join(defaultConfigDir(fsLike), DEFAULT_CONFIG_NAME);
}
function isWorldOrGroupReadable(mode, platform = process.platform) {
  return platform !== "win32" && (mode & 63) !== 0;
}
async function fsyncDir(dir, fsLike) {
  const handle = await fsLike.open(dir, "r");
  try {
    await handle.sync();
  } catch {
  } finally {
    await handle.close();
  }
}
async function readConfigFile(configPath, fsLike, options = {}) {
  return withConfigLog(fsLike, "config.read", configPath, async () => {
    let info;
    try {
      info = await fsLike.stat(configPath);
    } catch (err) {
      const code = err.code;
      if (code === "ENOENT") {
        return void 0;
      }
      throw err;
    }
    if (isWorldOrGroupReadable(info.mode)) {
      if (!options.repair) {
        throw configError("Refusing to read group/world-readable config at ".concat(configPath), {
          command: "screenrig doctor --repair-config --config ".concat(configPath),
          reason: "Repair permissions to user-only (0600) before reading the token file."
        });
      }
      await fsLike.chmod(configPath, 384);
    }
    const handle = await fsLike.open(configPath, "r");
    try {
      const raw = await handle.readFile("utf8");
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        throw configError("Config file is not a JSON object.");
      }
      return parsed;
    } catch (err) {
      if (err instanceof SyntaxError) {
        throw configError("Config file is not valid JSON: ".concat(configPath));
      }
      throw err;
    } finally {
      await handle.close();
    }
  });
}
function preserveLogSocket(current, next) {
  const fromNext = typeof next.log_socket === "string" ? next.log_socket.trim() : "";
  const fromCurrent = typeof current?.log_socket === "string" ? current.log_socket.trim() : "";
  const logSocket = fromNext || fromCurrent;
  if (logSocket) {
    return { ...next, log_socket: logSocket };
  }
  if ("log_socket" in next) {
    const { log_socket: _omit, ...rest } = next;
    return rest;
  }
  return next;
}
async function withConfigLog(fsLike, op, configPath, work) {
  const logger = fsLike.logger;
  if (!logger?.enabled) {
    return work();
  }
  return logger.withLocal({ op, message: op, config_path: configPath }, async (span) => {
    try {
      const result = await work();
      span.finish({ outcome: "ok", config_path: configPath });
      return result;
    } catch (err) {
      span.error(err, { config_path: configPath });
      throw err;
    }
  });
}
async function writeConfigAtomic(configPath, config, fsLike) {
  return withConfigLog(fsLike, "config.write", configPath, async () => {
    const dir = path.dirname(configPath);
    await fsLike.mkdir(dir, { recursive: true, mode: 448 });
    try {
      await fsLike.chmod(dir, 448);
    } catch {
    }
    const tmp = "".concat(configPath, ".").concat(process.pid, ".").concat(Date.now(), ".tmp");
    const body = "".concat(JSON.stringify(config, null, 2), "\n");
    try {
      const handle = await fsLike.open(tmp, "w", 384);
      try {
        await handle.writeFile(body, "utf8");
        await handle.sync();
      } finally {
        await handle.close();
      }
      await fsLike.chmod(tmp, 384);
      await fsLike.rename(tmp, configPath);
      await fsLike.chmod(configPath, 384);
      if (process.platform !== "win32")
        await fsyncDir(dir, fsLike);
    } catch (err) {
      await fsLike.rm(tmp, { force: true }).catch(() => void 0);
      throw err;
    }
  });
}
var LOCK_OWNER_FILE = "owner.json";
function processAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === "EPERM";
  }
}
async function readLockOwner(lockPath, fsLike) {
  let handle;
  try {
    handle = await fsLike.open(path.join(lockPath, LOCK_OWNER_FILE), "r");
  } catch {
    return void 0;
  }
  try {
    const owner = JSON.parse(await handle.readFile("utf8"));
    return typeof owner.pid === "number" && typeof owner.nonce === "string" && typeof owner.acquired_at === "number" ? { pid: owner.pid, nonce: owner.nonce, acquired_at: owner.acquired_at } : void 0;
  } catch {
    return void 0;
  } finally {
    await handle.close();
  }
}
async function writeLockOwner(lockPath, owner, fsLike) {
  const handle = await fsLike.open(path.join(lockPath, LOCK_OWNER_FILE), "wx", 384);
  try {
    await handle.writeFile(JSON.stringify(owner), "utf8");
  } finally {
    await handle.close();
  }
}
async function reclaimDirectoryLock(lockPath, fsLike, options) {
  const reclaimLockPath = "".concat(lockPath, ".reclaim");
  const reclaimNonce = randomBytes2(16).toString("hex");
  let acquiredReclaim = false;
  try {
    await fsLike.mkdir(reclaimLockPath, { mode: 448 });
    acquiredReclaim = true;
  } catch (err) {
    if (err.code !== "EEXIST") {
      throw err;
    }
    const reclaimOwner = await readLockOwner(reclaimLockPath, fsLike);
    if (reclaimOwner) {
      if (!options.isAlive(reclaimOwner.pid)) {
        const abandonedReclaim = "".concat(reclaimLockPath, ".stale.").concat(randomBytes2(8).toString("hex"));
        await fsLike.rename(reclaimLockPath, abandonedReclaim).catch(() => void 0);
        await fsLike.rm(abandonedReclaim, { recursive: true, force: true }).catch(() => void 0);
      }
    } else {
      const reclaimInfo = await fsLike.stat(reclaimLockPath).catch(() => void 0);
      if (reclaimInfo && options.now() - reclaimInfo.mtimeMs > options.staleMs) {
        const abandonedReclaim = "".concat(reclaimLockPath, ".stale.").concat(randomBytes2(8).toString("hex"));
        await fsLike.rename(reclaimLockPath, abandonedReclaim).catch(() => void 0);
        await fsLike.rm(abandonedReclaim, { recursive: true, force: true }).catch(() => void 0);
      }
    }
    return false;
  }
  try {
    try {
      await writeLockOwner(reclaimLockPath, { pid: process.pid, nonce: reclaimNonce, acquired_at: options.now() }, fsLike);
    } catch (writeErr) {
      if (writeErr.code === "ENOENT") {
        return false;
      }
      throw writeErr;
    }
    if (!await options.verify()) {
      return false;
    }
    const abandoned = "".concat(lockPath, ".stale.").concat(randomBytes2(8).toString("hex"));
    try {
      await fsLike.rename(lockPath, abandoned);
      await fsLike.rm(abandoned, { recursive: true, force: true });
      return true;
    } catch (reclaimError) {
      const code = reclaimError.code;
      if (code !== "ENOENT" && code !== "EEXIST" && code !== "ENOTEMPTY") {
        throw reclaimError;
      }
      return false;
    }
  } finally {
    if (acquiredReclaim) {
      const current = await readLockOwner(reclaimLockPath, fsLike);
      if (!current || current.nonce === reclaimNonce) {
        await fsLike.rm(reclaimLockPath, { recursive: true, force: true }).catch(() => void 0);
      }
    }
  }
}
async function withConfigLock(configPath, fsLike, options, callback) {
  return withConfigLog(fsLike, "config.lock", configPath, async () => {
    const dir = path.dirname(configPath);
    const lockPath = "".concat(configPath, ".lock");
    await fsLike.mkdir(dir, { recursive: true, mode: 448 });
    await fsLike.chmod(dir, 448).catch(() => void 0);
    return withDirectoryLock(lockPath, fsLike, options, () => configError("Timed out waiting for the credential lock at ".concat(lockPath, ".")), callback);
  });
}
async function withDirectoryLock(lockPath, fsLike, options, busy, callback) {
  const retryMs = options.retryMs ?? 50;
  const staleMs = options.staleMs ?? 18e4;
  const maxWaitMs = options.maxWaitMs ?? 18e4;
  const started = options.now();
  const isAlive = options.isAlive ?? processAlive;
  const nonce = randomBytes2(16).toString("hex");
  while (true) {
    try {
      await fsLike.mkdir(lockPath, { mode: 448 });
      await writeLockOwner(lockPath, { pid: process.pid, nonce, acquired_at: options.now() }, fsLike);
      break;
    } catch (err) {
      if (err.code !== "EEXIST") {
        throw err;
      }
      const owner = await readLockOwner(lockPath, fsLike);
      if (owner) {
        if (!isAlive(owner.pid)) {
          const expectedNonce = owner.nonce;
          const reclaimed = await reclaimDirectoryLock(lockPath, fsLike, {
            now: options.now,
            staleMs,
            isAlive,
            verify: async () => {
              const current = await readLockOwner(lockPath, fsLike);
              return current !== void 0 && current.nonce === expectedNonce && !isAlive(current.pid);
            }
          });
          if (reclaimed) {
            continue;
          }
        }
      } else {
        try {
          const info = await fsLike.stat(lockPath);
          if (options.now() - info.mtimeMs > staleMs) {
            const reclaimed = await reclaimDirectoryLock(lockPath, fsLike, {
              now: options.now,
              staleMs,
              isAlive,
              verify: async () => {
                if (await readLockOwner(lockPath, fsLike)) {
                  return false;
                }
                const current = await fsLike.stat(lockPath).catch(() => void 0);
                return current !== void 0 && current.mtimeMs === info.mtimeMs && current.ino === info.ino && (info.birthtimeMs === void 0 || current.birthtimeMs === info.birthtimeMs) && options.now() - current.mtimeMs > staleMs;
              }
            });
            if (reclaimed) {
              continue;
            }
          }
        } catch (statError) {
          if (statError.code !== "ENOENT") {
            throw statError;
          }
          continue;
        }
      }
      if (options.now() - started >= maxWaitMs) {
        throw busy();
      }
      await options.sleep(retryMs);
    }
  }
  try {
    return await callback();
  } finally {
    const owner = await readLockOwner(lockPath, fsLike);
    if (owner?.nonce === nonce) {
      await fsLike.rm(lockPath, { recursive: true, force: true });
    }
  }
}
async function validateLogSocketPath(value, fsLike) {
  if (value === void 0 || value === null) {
    return void 0;
  }
  if (typeof value !== "string") {
    throw configError("log_socket must be a string path to an already-listening Unix socket.");
  }
  const socketPath = value.trim();
  if (socketPath.length === 0) {
    return void 0;
  }
  try {
    const info = await fsLike.stat(socketPath);
    if (info.isDirectory()) {
      throw configError("log_socket is a directory: ".concat(socketPath, ". Set it to a Unix socket path whose consumer is already listening."));
    }
  } catch (err) {
    if (err.code === "ENOENT") {
      return socketPath;
    }
    throw err;
  }
  return socketPath;
}
function holdsCredential(file) {
  return Boolean(file.service_client || file.token || file.identity_token || file.oauth?.refresh_token || file.login?.device_code || Object.values(file.projects ?? {}).some((project) => project?.token));
}
function isRetiredCredential(token) {
  return typeof token === "string" && token.startsWith("sr_live_");
}
function holdsRetiredCredential(file) {
  return [file.token, file.identity_token, ...Object.values(file.projects ?? {}).map((project) => project?.token)].some(isRetiredCredential);
}
function parsedOrigin(value) {
  try {
    return new URL(value);
  } catch {
    throw configError("API URL ".concat(JSON.stringify(value), " is not a valid URL."));
  }
}
function loopbackHost(hostname) {
  return hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1" || hostname === "[::1]";
}
function assertCredentialOrigin(file, apiUrl, issuedFor) {
  const target = parsedOrigin(apiUrl);
  if (target.protocol !== "https:" && !(target.protocol === "http:" && loopbackHost(target.hostname))) {
    throw configError("API URL ".concat(target.origin, " is not HTTPS. ScreenRig sends credentials only over HTTPS, or plain http to localhost."), {
      command: "screenrig doctor",
      reason: "Shows the configured API origin. Use an https:// API URL."
    });
  }
  if (!file || !holdsCredential(file))
    return;
  const issued = parsedOrigin(issuedFor);
  for (const issuer of [file.oauth?.issuer, file.login?.issuer]) {
    if (issuer !== void 0 && parsedOrigin(issuer).origin !== target.origin) {
      throw configError("This config holds a sign-in issued by ".concat(parsedOrigin(issuer).origin, "; it is never sent to ").concat(target.origin, ". Nothing was sent."), {
        command: "screenrig --config PATH ...",
        reason: "Use a separate --config for ".concat(target.origin, ".")
      });
    }
  }
  if (issued.origin !== target.origin) {
    throw configError("This config holds a credential issued for ".concat(issued.origin, "; it is never sent to ").concat(target.origin, ". Nothing was sent."), {
      command: "screenrig --config PATH ...",
      reason: "Drop --api-url and SCREENRIG_API_URL to use ".concat(issued.origin, ", or use a separate --config for ").concat(target.origin, ".")
    });
  }
}
async function resolveConfig(options) {
  const configPath = typeof options.flags.config === "string" && options.flags.config || await defaultConfigPath(options.fs);
  const file = await readConfigFile(configPath, options.fs, { repair: options.repair });
  const flagApi = typeof options.flags["api-url"] === "string" ? options.flags["api-url"] : void 0;
  const envApi = options.fs.settings.SCREENRIG_API_URL;
  const localDevProfile = path.basename(configPath) === LOCAL_DEV_CONFIG_NAME;
  let apiUrl = localDevProfile ? LOCAL_DEV_API_URL : DEFAULT_API_URL;
  let apiSource = localDevProfile ? "local-dev" : "default";
  const storedApiUrl = file?.api_url?.replace(/\/+$/, "");
  if (storedApiUrl && (!localDevProfile || storedApiUrl !== DEFAULT_API_URL)) {
    apiUrl = storedApiUrl;
    apiSource = "config";
  }
  if (envApi) {
    apiUrl = envApi;
    apiSource = "setting";
  }
  if (flagApi) {
    apiUrl = flagApi;
    apiSource = "flag";
  }
  assertCredentialOrigin(file, apiUrl, localDevProfile && (storedApiUrl === void 0 || storedApiUrl === DEFAULT_API_URL) ? LOCAL_DEV_API_URL : storedApiUrl ?? DEFAULT_API_URL);
  let token;
  let tokenSource = "none";
  const selectedId = typeof options.flags["project-id"] === "string" ? options.flags["project-id"] : file?.project_id;
  if (options.flags["project-id"] !== void 0 && !isResourceID(selectedId, "project"))
    throw configError("--project-id must be a project ID from project list.");
  const selected = selectedId && selectedId !== file?.project_id ? file?.projects?.[selectedId] : file;
  const usable = (value) => isRetiredCredential(value) ? void 0 : value;
  const selectedToken = usable(file?.token);
  const identityToken = usable(file?.identity_token);
  if (selectedToken || identityToken) {
    token = selectedToken ?? identityToken;
    tokenSource = "config";
  }
  const logSocket = await validateLogSocketPath(file?.log_socket, options.fs);
  return {
    signInKey: signInKey(file),
    serviceClientId: file?.service_client?.client_id,
    apiUrl: apiUrl.replace(/\/+$/, ""),
    token,
    projectId: selectedId,
    projectName: selected?.project_name,
    organizationId: selected?.organization_id,
    organizationName: selected?.organization_name,
    identityToken,
    agentId: file?.agent_id,
    enrollment: file?.enrollment,
    login: file?.login,
    lastAgent: file?.last_agent,
    ...file?.signed_out_at ? { signedOut: true } : {},
    ...file && !file.oauth && holdsRetiredCredential(file) ? { retiredCredential: true } : {},
    configPath,
    logSocket,
    source: { apiUrl: apiSource, token: tokenSource }
  };
}
function signInKey(file) {
  const token = file?.token ?? file?.identity_token;
  const grant = file?.oauth;
  const holder = grant ? [grant.issuer, grant.client_id, accessClaims(token)?.sid ?? accessClaims(grant.refresh_token)?.sid ?? grant.refresh_token] : file?.service_client ?? token;
  return createHash2("sha256").update(JSON.stringify([file?.api_url, holder])).digest("hex");
}
function assertSignIn(file, key) {
  if (key !== void 0 && key !== signInKey(file)) {
    throw configError("The stored sign-in changed during this command. Check screenrig agent status before continuing.");
  }
}
function sameCredential(a, b, kind = "project") {
  if (a === b)
    return true;
  const left = accessClaims(a);
  const right = accessClaims(b);
  const holder = (claims) => claims?.sid ?? (claims?.clientId ? "client:".concat(claims.clientId) : void 0);
  if (!left || !right || !holder(left) || holder(left) !== holder(right))
    return false;
  return kind === "identity" || (left.projects || right.projects ? JSON.stringify(Object.keys(left.projects ?? {}).sort()) === JSON.stringify(Object.keys(right.projects ?? {}).sort()) : left.prj === right.prj);
}
function hasToken(token) {
  return typeof token === "string" && token.length > 0;
}
function describeTokenPresence(token) {
  return hasToken(token) ? "present" : "(none)";
}

// dist/project-state.js
var project_state_exports = {};
__export(project_state_exports, {
  assertProjectCredential: () => assertProjectCredential,
  projectConfigFor: () => projectConfigFor,
  selectProject: () => selectProject,
  withProjectConfig: () => withProjectConfig
});
var PROJECT_FIELDS = [
  "project_name",
  "organization_id",
  "organization_name",
  "screen_provision",
  "browser_setup",
  "pending_writes"
];
function storedProjects(config) {
  const projects = config.projects ?? {};
  if (!projects || typeof projects !== "object" || Array.isArray(projects) || Object.values(projects).some((entry2) => !entry2 || typeof entry2 !== "object" || Array.isArray(entry2))) {
    throw configError("Stored project state is invalid; no request was sent.");
  }
  return projects;
}
function projectConfigFor(config, resolved) {
  const projects = storedProjects(config);
  const id = resolved.projectId;
  if (id && config.project_id === id)
    return config;
  if (id && Object.hasOwn(projects, id)) {
    const entry2 = projects[id];
    const view = { ...config, project_id: id };
    for (const field of PROJECT_FIELDS)
      delete view[field];
    return { ...view, ...pickProjectState(entry2) };
  }
  if (id && config.project_id !== id) {
    const view = { ...config, project_id: id };
    for (const field of PROJECT_FIELDS)
      delete view[field];
    return view;
  }
  return config;
}
function pickProjectState(config) {
  return Object.fromEntries(PROJECT_FIELDS.filter((field) => config[field] !== void 0).map((field) => [field, config[field]]));
}
function withProjectConfig(config, resolved, updated) {
  const id = resolved.projectId;
  if (!id)
    return updated;
  const projects = { ...storedProjects(config) };
  if (config.project_id) {
    projects[config.project_id] = pickProjectState(config);
  }
  projects[id] = pickProjectState(updated);
  const result = { ...config, projects, updated_at: updated.updated_at ?? config.updated_at };
  if (config.project_id === id) {
    for (const field of PROJECT_FIELDS)
      delete result[field];
    return { ...result, ...projects[id] };
  }
  return result;
}
function assertProjectCredential(config, resolved) {
  if (!sameCredential(config.token ?? (resolved.projectId ? config.identity_token : void 0), resolved.token)) {
    throw configError("The command's project credential changed. Retry with the current membership credential.");
  }
}
function selectProject(config, id) {
  const captured = config.project_id ? withProjectConfig(config, { projectId: config.project_id }, config) : config;
  const slot = storedProjects(captured)[id];
  if (!config.token && !config.identity_token) {
    throw configError("The selected project has no stored credential. Run project list and project use again.");
  }
  const selected = { ...captured, project_id: id };
  for (const field of PROJECT_FIELDS)
    delete selected[field];
  return { ...selected, ...pickProjectState(slot ?? {}) };
}

// dist/ids.js
var ids_exports = {};
__export(ids_exports, {
  ENTROPY_BYTES: () => ENTROPY_BYTES,
  REQUEST_ID_MAX: () => REQUEST_ID_MAX,
  REQUEST_ID_MIN: () => REQUEST_ID_MIN,
  isValidIdempotencyKey: () => isValidIdempotencyKey,
  isValidRequestId: () => isValidRequestId,
  newIdempotencyKey: () => newIdempotencyKey,
  newRequestId: () => newRequestId,
  randomPrefixedId: () => randomPrefixedId,
  randomUrlSafe128: () => randomUrlSafe128
});
import { randomBytes as randomBytes3 } from "node:crypto";
var ENTROPY_BYTES = 16;
function randomUrlSafe128() {
  return randomBytes3(ENTROPY_BYTES).toString("base64url");
}
function randomPrefixedId(prefix, bytes = ENTROPY_BYTES) {
  const encoded = randomBytes3(bytes).toString("base64url");
  return "".concat(prefix, "_").concat(encoded);
}
function newRequestId() {
  return randomPrefixedId("req");
}
function newIdempotencyKey() {
  return randomUrlSafe128();
}
var REQUEST_ID_MIN = 16;
var REQUEST_ID_MAX = 64;
var REQUEST_ID_PATTERN = new RegExp("^req_[A-Za-z0-9_-]{".concat(REQUEST_ID_MIN, ",").concat(REQUEST_ID_MAX, "}$"));
function isValidRequestId(value) {
  return REQUEST_ID_PATTERN.test(value);
}
function isValidIdempotencyKey(value) {
  return /^[A-Za-z0-9._~-]{8,200}$/.test(value);
}

// dist/temp-file.js
var temp_file_exports = {};
__export(temp_file_exports, {
  openTempFile: () => openTempFile,
  removeOnSignal: () => removeOnSignal,
  shellQuote: () => shellQuote,
  tempPathFor: () => tempPathFor
});
import { randomBytes as randomBytes4 } from "node:crypto";
import { rmSync } from "node:fs";
import { open } from "node:fs/promises";
import path2 from "node:path";
function tempPathFor(target) {
  return path2.join(path2.dirname(target), ".".concat(path2.basename(target), ".").concat(randomBytes4(8).toString("hex"), ".part"));
}
function removeOnSignal(file) {
  const signals = ["SIGINT", "SIGTERM"];
  let released = false;
  const handler = (signal) => {
    try {
      rmSync(file, { force: true });
    } catch {
    }
    release();
    if (process.listenerCount(signal) === 0)
      process.kill(process.pid, signal);
  };
  const release = () => {
    if (released)
      return;
    released = true;
    for (const signal of signals)
      process.removeListener(signal, handler);
  };
  for (const signal of signals)
    process.on(signal, handler);
  return release;
}
async function openTempFile(target) {
  const file = tempPathFor(target);
  const handle = await open(file, "wx", 384);
  return { path: file, handle, release: removeOnSignal(file) };
}
function shellQuote(argv) {
  return argv.map((arg) => /^[A-Za-z0-9_./:=@%+,-]+$/.test(arg) ? arg : "'".concat(arg.replaceAll("'", "'\\''"), "'")).join(" ");
}

// dist/playback-export.js
var playback_export_exports = {};
__export(playback_export_exports, {
  AGGREGATE_CSV_COLUMNS: () => AGGREGATE_CSV_COLUMNS,
  AGGREGATE_DEFAULT_DAYS: () => AGGREGATE_DEFAULT_DAYS,
  AGGREGATE_MAX_DAYS: () => AGGREGATE_MAX_DAYS,
  AGGREGATE_PAGE_LIMIT: () => AGGREGATE_PAGE_LIMIT,
  CsvRecordCounter: () => CsvRecordCounter,
  CsvStreamFailure: () => CsvStreamFailure,
  PLAYS_ALL_MAX_PAGES: () => PLAYS_ALL_MAX_PAGES,
  PLAYS_CURSOR_PATTERN: () => PLAYS_CURSOR_PATTERN,
  PLAYS_DEFAULT_RANGE_MS: () => PLAYS_DEFAULT_RANGE_MS,
  PLAYS_LIMIT_MAX: () => PLAYS_LIMIT_MAX,
  PLAYS_MAX_RANGE_MS: () => PLAYS_MAX_RANGE_MS,
  PLAYS_SETTLE_MS: () => PLAYS_SETTLE_MS,
  PLAY_CSV_COLUMNS: () => PLAY_CSV_COLUMNS,
  aggregateCsvRecord: () => aggregateCsvRecord,
  csvByteStream: () => csvByteStream,
  csvCells: () => csvCells,
  csvRecord: () => csvRecord,
  isoUtc: () => isoUtc,
  playCsvRecord: () => playCsvRecord,
  playbackExportBudget: () => playbackExportBudget,
  playsCursor: () => playsCursor,
  playsInstant: () => playsInstant,
  playsInstantOption: () => playsInstantOption,
  playsLimit: () => playsLimit,
  playsRange: () => playsRange,
  previousUtcDay: () => previousUtcDay,
  shiftUtcDay: () => shiftUtcDay,
  unusedPath: () => unusedPath,
  walkAggregatePages: () => walkAggregatePages,
  writeCsvFile: () => writeCsvFile,
  writeCsvStdout: () => writeCsvStdout
});
import { createHash as createHash3 } from "node:crypto";
import { rename, rm, stat } from "node:fs/promises";
var PLAYS_MAX_RANGE_MS = 31 * 864e5;
var PLAYS_DEFAULT_RANGE_MS = 864e5;
var PLAYS_LIMIT_MAX = 1e3;
var AGGREGATE_MAX_DAYS = 366;
var AGGREGATE_PAGE_LIMIT = 200;
var AGGREGATE_DEFAULT_DAYS = 31;
var PLAYS_ALL_MAX_PAGES = 50;
var PLAYS_CURSOR_PATTERN = /^pc_[A-Za-z0-9_-]{1,512}$/;
var PLAYS_SETTLE_MS = 5e3;
var PLAY_CSV_COLUMNS = [
  "screen_id",
  "playlist_id",
  "page_id",
  "primitive_id",
  "media_id",
  "primitive",
  "started_at",
  "received_at",
  "manifest_revision",
  "playlist_revision"
];
var AGGREGATE_CSV_COLUMNS = [
  "screen_id",
  "media_id",
  "filename",
  "primitive",
  "day",
  "play_count",
  "last_page_id",
  "last_manifest_revision",
  "first_started_at",
  "last_started_at"
];
var RELATIVE = /^(\d{1,4})([dhm])$/;
var UNIT_MS = { d: 864e5, h: 36e5, m: 6e4 };
function isoUtc(ms) {
  return new Date(ms).toISOString().replace(/\.000Z$/, "Z");
}
function playsInstant(value, flag, now) {
  const trimmed = value.trim();
  if (trimmed === "now")
    return now.getTime();
  const relative = RELATIVE.exec(trimmed);
  if (relative) {
    return now.getTime() - Number(relative[1]) * UNIT_MS[relative[2]];
  }
  const normalized = normalizeInstant(trimmed);
  if (normalized === void 0) {
    throw usageError("".concat(flag, " takes an RFC 3339 instant with seconds and an offset (2026-09-01T00:00:00Z or 2026-09-01T00:00:00-07:00), now, or an age before now such as 7d, 12h, or 30m."));
  }
  return Date.parse(normalized);
}
function playsInstantOption(flag) {
  return (value) => {
    playsInstant(value, flag, /* @__PURE__ */ new Date());
    return value;
  };
}
function playsRange(from, to, now) {
  const toMs = to === void 0 ? now.getTime() : playsInstant(to, "--to", now);
  const fromMs = from === void 0 ? toMs - PLAYS_DEFAULT_RANGE_MS : playsInstant(from, "--from", now);
  if (fromMs >= toMs)
    throw usageError("--from must be before --to.");
  if (toMs - fromMs > PLAYS_MAX_RANGE_MS) {
    throw usageError("--from to --to must span at most 31 days. Export a longer period as several ranges.");
  }
  return { from: isoUtc(fromMs), to: isoUtc(toMs) };
}
function playsCursor(value) {
  if (!PLAYS_CURSOR_PATTERN.test(value))
    throw usageError("--cursor takes the data.next_cursor value of the previous page (pc_\u2026).");
  return value;
}
function playsLimit(value) {
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > PLAYS_LIMIT_MAX) {
    throw usageError("--limit must be a whole number from 1 to ".concat(PLAYS_LIMIT_MAX, "."));
  }
  return value;
}
function csvCells(record2) {
  const cells = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < record2.length; index += 1) {
    const char = record2[index];
    if (quoted) {
      if (char === '"' && record2[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"')
        quoted = false;
      else
        cell += char;
    } else if (char === '"')
      quoted = true;
    else if (char === ",") {
      cells.push(cell);
      cell = "";
    } else
      cell += char;
  }
  cells.push(cell);
  return cells;
}
function csvRecord(cells) {
  const text = (cell) => {
    let value = cell === null || cell === void 0 ? "" : String(cell);
    if (typeof cell === "string" && /^[=+\-@\t\r]/.test(value))
      value = "'".concat(value);
    return /[",\r\n]/.test(value) ? '"'.concat(value.replaceAll('"', '""'), '"') : value;
  };
  return "".concat(cells.map(text).join(","), "\r\n");
}
function playCsvRecord(play) {
  const playlistRevision = typeof play.playlist_revision === "number" && play.playlist_revision > 0 ? String(play.playlist_revision) : "";
  return csvRecord([
    play.screen_id ?? "",
    play.playlist_id ?? "",
    play.page_id ?? "",
    play.primitive_id ?? "",
    play.media_id ?? "",
    play.primitive ?? "",
    play.started_at ?? "",
    play.received_at ?? "",
    play.manifest_revision ?? "",
    playlistRevision
  ]);
}
function aggregateCsvRecord(row) {
  return csvRecord([
    row.screen_id ?? "",
    row.media_id ?? "",
    row.filename ?? "",
    row.primitive ?? "",
    row.day ?? "",
    row.play_count === void 0 || row.play_count === null ? "" : String(row.play_count),
    row.last_page_id ?? "",
    row.last_manifest_revision ?? "",
    row.first_started_at ?? "",
    row.last_started_at ?? ""
  ]);
}
function previousUtcDay(day) {
  return new Date(Date.parse("".concat(day, "T00:00:00Z")) - 864e5).toISOString().slice(0, 10);
}
function shiftUtcDay(day, days) {
  return new Date(Date.parse("".concat(day, "T00:00:00Z")) + days * 864e5).toISOString().slice(0, 10);
}
async function* walkAggregatePages(bounds, firstItems, fetchPage) {
  const seen = /* @__PURE__ */ new Set();
  const unseen = (rows) => {
    const out = [];
    for (const row of rows) {
      const key = "".concat(row.day, "|").concat(row.screen_id, "|").concat(row.media_id);
      if (seen.has(key))
        continue;
      seen.add(key);
      out.push(row);
    }
    return out;
  };
  let items = [...firstItems];
  if (bounds.day !== void 0 || items.length < AGGREGATE_PAGE_LIMIT) {
    const fresh = unseen(items);
    if (fresh.length > 0)
      yield fresh;
    return;
  }
  const newestDay = items[0]?.day;
  const floorDay = bounds.day_from ?? (newestDay ? shiftUtcDay(newestDay, -(AGGREGATE_DEFAULT_DAYS - 1)) : void 0);
  let cursorDayTo = bounds.day_to;
  for (; ; ) {
    let oldestDay = items[0]?.day ?? "";
    for (const row of items) {
      if (row.day && (!oldestDay || row.day < oldestDay))
        oldestDay = row.day;
    }
    if (!oldestDay || floorDay !== void 0 && oldestDay <= floorDay) {
      const fresh = unseen(floorDay === void 0 ? items : items.filter((row) => row.day >= floorDay));
      if (fresh.length > 0)
        yield fresh;
      return;
    }
    let nextDayTo;
    if (cursorDayTo !== void 0 && oldestDay === cursorDayTo) {
      const fresh = unseen(items);
      if (fresh.length > 0)
        yield fresh;
      nextDayTo = previousUtcDay(oldestDay);
    } else {
      const fresh = unseen(items.filter((row) => row.day > oldestDay));
      if (fresh.length > 0)
        yield fresh;
      nextDayTo = oldestDay;
    }
    if (floorDay !== void 0 && nextDayTo < floorDay)
      return;
    cursorDayTo = nextDayTo;
    items = await fetchPage({ ...floorDay !== void 0 ? { day_from: floorDay } : {}, day_to: cursorDayTo });
    if (items.length < AGGREGATE_PAGE_LIMIT) {
      const fresh = unseen(items);
      if (fresh.length > 0)
        yield fresh;
      return;
    }
  }
}
function csvByteStream(csv) {
  const bytes = new TextEncoder().encode(csv);
  return {
    async *[Symbol.asyncIterator]() {
      if (bytes.byteLength > 0)
        yield bytes;
    }
  };
}
var CsvRecordCounter = class {
  records = 0;
  header;
  last;
  /** Bytes seen, and the offset just past the last complete record. */
  bytes = 0;
  completeBytes = 0;
  current = [];
  quoted = false;
  push(chunk) {
    for (const byte of chunk) {
      this.bytes += 1;
      if (byte === 34)
        this.quoted = !this.quoted;
      if (byte === 10 && !this.quoted) {
        const bytes = this.current.at(-1) === 13 ? this.current.slice(0, -1) : this.current;
        const text = Buffer.from(bytes).toString("utf8");
        if (this.records === 0)
          this.header = text;
        this.last = text;
        this.records += 1;
        this.current = [];
        this.completeBytes = this.bytes;
        continue;
      }
      this.current.push(byte);
    }
  }
  /** True when the body ended on a record boundary (the backend ends every record with CRLF). */
  get complete() {
    return this.records > 0 && this.completeBytes === this.bytes;
  }
  get rows() {
    return Math.max(0, this.records - 1);
  }
  /** Cells of the last complete data row (not the header). */
  lastRow() {
    return this.rows > 0 && this.last !== void 0 ? csvCells(this.last) : void 0;
  }
  headerCells() {
    return csvCells(this.header ?? "");
  }
};
var CsvStreamFailure = class extends CliError {
  failure;
  rows;
  header;
  lastRow;
  partialPath;
  constructor(failure, rows, header, lastRow, partialPath) {
    super(failure.problem, failure.exitCode, failure.warnings);
    this.failure = failure;
    this.rows = rows;
    this.header = header;
    this.lastRow = lastRow;
    this.partialPath = partialPath;
  }
};
function endedMidRow(what, requestId) {
  return networkError("The ".concat(what, " CSV stream ended in the middle of a row."), requestId);
}
async function unusedPath(file, extension = "") {
  const stem = extension && file.endsWith(extension) ? file.slice(0, -extension.length) : file;
  for (let index = 1; index < 1e3; index += 1) {
    const candidate = index === 1 ? file : "".concat(stem, "-").concat(index).concat(extension && file.endsWith(extension) ? extension : "");
    try {
      await stat(candidate);
    } catch (error) {
      if (error.code === "ENOENT")
        return candidate;
      throw error;
    }
  }
  throw usageError("Too many earlier exports named ".concat(file, "; move them away and rerun."));
}
async function writeCsvFile(body, outputPath, what, requestId, keepPartial = false) {
  const hash = createHash3("sha256");
  const counter = new CsvRecordCounter();
  let failure;
  let temp;
  try {
    try {
      temp = await openTempFile(outputPath);
    } catch (error) {
      throw fileError("Cannot create a temporary file beside ".concat(outputPath, "."), error);
    }
    const { handle } = temp;
    try {
      try {
        for await (const chunk of body) {
          counter.push(chunk);
          hash.update(chunk);
          let offset = 0;
          while (offset < chunk.byteLength) {
            const written = await handle.write(chunk, offset, chunk.byteLength - offset);
            offset += written.bytesWritten;
          }
        }
        if (!counter.complete)
          failure = endedMidRow(what, requestId);
      } catch (error) {
        if (!(error instanceof CliError))
          throw fileError("Cannot write the ".concat(what, " CSV beside ").concat(outputPath, "."), error);
        failure = error;
      }
      if (failure && keepPartial && counter.rows > 0)
        await handle.truncate(counter.completeBytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
    if (failure) {
      if (keepPartial && counter.rows > 0) {
        let partialPath;
        try {
          partialPath = await unusedPath("".concat(outputPath, ".partial"));
          await rename(temp.path, partialPath);
        } catch {
          partialPath = void 0;
        }
        throw new CsvStreamFailure(failure, counter.rows, counter.headerCells(), counter.lastRow(), partialPath);
      }
      throw new CsvStreamFailure(failure, counter.rows, counter.headerCells(), counter.lastRow());
    }
    try {
      await rename(temp.path, outputPath);
    } catch (error) {
      throw fileError("Cannot move the ".concat(what, " CSV into place at ").concat(outputPath, "."), error);
    }
  } catch (error) {
    if (temp)
      await rm(temp.path, { force: true });
    if (error instanceof CliError)
      throw error;
    throw fileError("Cannot write the ".concat(what, " CSV to ").concat(outputPath, "."), error);
  } finally {
    temp?.release();
    await body.cancel?.();
  }
  return {
    path: outputPath,
    bytes: counter.bytes,
    rows: counter.rows,
    sha256: hash.digest("hex"),
    header: counter.headerCells(),
    last: counter.lastRow()
  };
}
function writeChunk(stream, chunk) {
  return new Promise((resolve, reject) => {
    const onError = (error) => reject(error);
    stream.once("error", onError);
    stream.write(chunk, (error) => {
      stream.removeListener("error", onError);
      if (error)
        reject(error);
      else
        resolve();
    });
  });
}
async function writeCsvStdout(body, stdout, what, requestId) {
  const counter = new CsvRecordCounter();
  let failure;
  try {
    for await (const chunk of body) {
      counter.push(chunk);
      await writeChunk(stdout, chunk);
    }
    if (!counter.complete)
      failure = endedMidRow(what, requestId);
  } catch (error) {
    if (!(error instanceof CliError))
      throw error;
    failure = error;
  } finally {
    await body.cancel?.();
  }
  if (failure)
    throw new CsvStreamFailure(failure, counter.rows, counter.headerCells(), counter.lastRow());
}
function playbackExportBudget(header) {
  if (!header)
    return void 0;
  let budget;
  for (const member of header.split(",")) {
    const match = /^\s*"?(playback-export-[a-z]+)"?((?:;[a-z]+=\d+)*)\s*$/.exec(member);
    if (!match)
      continue;
    const remaining = /;r=(\d+)/.exec(match[2])?.[1];
    const reset = /;t=(\d+)/.exec(match[2])?.[1];
    if (remaining === void 0)
      continue;
    const next = { remaining: Number(remaining), resetSeconds: reset === void 0 ? 0 : Number(reset) };
    if (!budget || next.remaining < budget.remaining)
      budget = next;
  }
  return budget;
}

// dist/envelope.js
var envelope_exports = {};
__export(envelope_exports, {
  errorEnvelope: () => errorEnvelope,
  successEnvelope: () => successEnvelope
});
function successEnvelope(data, extras) {
  return {
    ok: true,
    data,
    request_id: extras?.request_id,
    operation_id: extras?.operation_id,
    warnings: extras?.warnings ?? []
  };
}
function errorEnvelope(error, extras) {
  const warnings = extras?.warnings ?? [];
  return warnings.length > 0 ? { ok: false, error, warnings } : { ok: false, error };
}

// dist/open-url.js
var open_url_exports = {};
__export(open_url_exports, {
  hasDesktop: () => hasDesktop,
  openExternalUrl: () => openExternalUrl,
  spawnDetached: () => spawnDetached
});
import { spawn } from "node:child_process";
var OPENER_SETTLE_MS = 2e3;
function spawnDetached(command, argv, settleMs = OPENER_SETTLE_MS) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (opened) => {
      if (!settled) {
        settled = true;
        resolve(opened);
      }
    };
    const child = spawn(command, argv, { detached: true, stdio: "ignore", shell: false });
    child.once("error", () => finish(false));
    child.once("exit", (code) => finish(code === 0));
    child.once("spawn", () => {
      const timer = setTimeout(() => {
        child.unref();
        finish(true);
      }, settleMs);
      timer.unref();
      child.once("exit", () => clearTimeout(timer));
    });
  });
}
function hasDesktop(platform = process.platform, settings = processSettings()) {
  if (platform === "darwin" || platform === "win32")
    return true;
  return Boolean(settings.DISPLAY || settings.WAYLAND_DISPLAY);
}
var openExternalUrl = async (url) => {
  const target = new URL(url);
  if (target.protocol !== "https:" && !(target.protocol === "http:" && (target.hostname === "localhost" || target.hostname === "127.0.0.1" || target.hostname.endsWith(".localhost"))))
    return false;
  if (!hasDesktop())
    return false;
  const [command, argv] = process.platform === "darwin" ? ["open", [target.href]] : process.platform === "win32" ? ["rundll32.exe", ["url.dll,FileProtocolHandler", target.href]] : ["xdg-open", [target.href]];
  return spawnDetached(command, argv);
};

export {
  OAUTH_CLIENT_ID,
  SCOPE_IDENTITY,
  ACCESS_LEVELS,
  accessLabel,
  accessFromScope,
  isSessionJwt,
  accessClaims,
  newOAuthRequestId,
  OAuthClient,
  isServiceClientId,
  readKeyFile,
  serviceCredentialsFromConfig,
  oauth_exports,
  LEVEL_IDLE_DEFAULT_S,
  scheduleWindow,
  scheduleEntries,
  durationMs,
  durationOption,
  normalizeInstant,
  takeoverUntilOption,
  takeoverUntil,
  takeoverReason,
  instantInZone,
  effectivePlaylistText,
  timezoneLine,
  assignmentLine,
  takeoverLine,
  scheduleTableLines,
  screenControlProblem,
  playlistInUseProblem,
  takeoverForProblem,
  screen_control_exports,
  CAMPAIGN_WINDOWS_MAX,
  campaignId,
  campaignScreenId,
  campaignName,
  campaignPlaylistId,
  campaignPriority,
  campaignScreensLimit,
  campaignScreensCursor,
  tagList,
  campaignTags,
  campaignAnyTags,
  campaignScreenIds,
  campaignTagAudience,
  campaignAnyTagAudience,
  campaignNotTags,
  withoutTags,
  campaignScreenAudience,
  campaignFolder,
  campaignFolderAudience,
  campaignAllScreensAudience,
  campaignWindow,
  campaignWindowSpec,
  weeklyWindows,
  campaignWindows,
  campaignWindowList,
  campaignMonthlies,
  campaignMonthlyList,
  campaignDates,
  campaignDateList,
  campaignExceptDates,
  campaignDisplays,
  campaignDisplayList,
  campaignData,
  campaignDataOption,
  campaignOnTouch,
  campaignInstant,
  campaignExplainTime,
  campaignBounds,
  campaignProblem,
  campaignPromoteProblem,
  campaignAudienceText,
  campaignLines,
  campaignTableLines,
  campaignScreensLines,
  campaignExplainLines,
  campaigns_exports,
  reviewNote,
  decisionNote,
  reviewNoteHeaders,
  pendingReviewOf,
  reviewNext,
  pendingReviewWarning,
  PENDING_REVIEW_SENTENCE,
  plainText,
  pendingReviewLines,
  reviewDetailLines,
  reviewListLines,
  accessFields,
  accessLimitHint,
  reviews_exports,
  DEFAULT_API_URL,
  defaultConfigDir,
  defaultConfigPath,
  isWorldOrGroupReadable,
  readConfigFile,
  preserveLogSocket,
  writeConfigAtomic,
  reclaimDirectoryLock,
  withConfigLock,
  withDirectoryLock,
  isRetiredCredential,
  assertCredentialOrigin,
  resolveConfig,
  signInKey,
  assertSignIn,
  sameCredential,
  hasToken,
  describeTokenPresence,
  config_exports,
  projectConfigFor,
  withProjectConfig,
  assertProjectCredential,
  selectProject,
  project_state_exports,
  randomPrefixedId,
  newRequestId,
  newIdempotencyKey,
  REQUEST_ID_MIN,
  REQUEST_ID_MAX,
  isValidRequestId,
  isValidIdempotencyKey,
  ids_exports,
  tempPathFor,
  removeOnSignal,
  openTempFile,
  shellQuote,
  temp_file_exports,
  PLAYS_LIMIT_MAX,
  AGGREGATE_MAX_DAYS,
  PLAYS_ALL_MAX_PAGES,
  PLAYS_SETTLE_MS,
  PLAY_CSV_COLUMNS,
  AGGREGATE_CSV_COLUMNS,
  isoUtc,
  playsInstant,
  playsInstantOption,
  playsRange,
  playsCursor,
  playsLimit,
  csvRecord,
  playCsvRecord,
  aggregateCsvRecord,
  walkAggregatePages,
  csvByteStream,
  CsvStreamFailure,
  unusedPath,
  writeCsvFile,
  writeCsvStdout,
  playbackExportBudget,
  playback_export_exports,
  successEnvelope,
  errorEnvelope,
  envelope_exports,
  openExternalUrl,
  open_url_exports
};
