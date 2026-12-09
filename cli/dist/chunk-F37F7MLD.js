import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  USER_AGENT
} from "./chunk-BFLHHH47.js";
import {
  processSettings
} from "./chunk-P3D5NU6C.js";
import {
  SCREEN_TAG_PATTERN,
  flagString,
  isResourceID,
  readAuthoringText,
  screenFolderId
} from "./chunk-6UCO7CX2.js";
import {
  CliError,
  ExitCode,
  OAUTH_PROBLEMS,
  configError,
  fileError,
  makeProblem,
  networkError,
  normalizeProblem,
  parseRetryAfter,
  redactText,
  redactTextForSurface,
  timeoutError,
  unexpectedResponseError,
  usageError,
  withRetryAfter
} from "./chunk-JARQYDMP.js";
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
  const row = OAUTH_PROBLEMS[error];
  const rawDetail = description ? "".concat(description, " (").concat(error, ")") : "The authorization server answered ".concat(error, ".");
  const detail = redactTextForSurface(rawDetail, "oauth_error");
  if (!row) {
    return new CliError(makeProblem(redactText(error).replace(/[^a-z0-9_]/gi, "_") || "oauth_error", "Authorization failed", status, detail));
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
  if (body) {
    if (body.error === "authorization_pending" || body.error === "slow_down") {
      return new CliError(makeProblem(body.error, body.error, response.status, redactTextForSurface(body.error_description ?? body.error, "oauth_error")));
    }
    return oauthProblem(body.error, response.status, body.error_description, retryAfter);
  }
  if (response.status === 429)
    return oauthProblem("rate_limited", 429, void 0, retryAfter);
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
  refresh(refreshToken, options) {
    return this.grant({
      grant_type: "refresh_token",
      resource: "".concat(this.issuer, "/api"),
      refresh_token: refreshToken,
      request_id: options.requestId,
      ...options.projects ? { projects: options.projects.join(" ") } : {}
    });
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
function readKeyFile(text2) {
  const trimmed = text2.trim();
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
    let text3;
    try {
      text3 = await readText(file);
    } catch {
      throw credentialsError("The service client's ".concat(kind, " file ").concat(file, " cannot be read."));
    }
    return text3.trim();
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
  const text2 = await readTrimmed();
  if (stored.secret_file) {
    if (!text2)
      throw credentialsError("The service client's secret file ".concat(file, " is empty."));
    return { clientId, method: "client_secret_basic", secret: text2 };
  }
  const key = readKeyFile(text2);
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
function scheduleError(path5, message) {
  return usageError("Schedule file: ".concat(path5, " ").concat(message), {
    command: "screenrig screen schedule --help",
    reason: 'The file is {"entries": [{"id"?, "playlist_id", "from"?, "until"?, "windows"?, "monthly"?, "dates"?, "except"?, "data"?, "interaction"?, "covers"?, "displays"?, "start"?}]} in priority order, each entry with at least one of from, until, windows, monthly, dates, except, data or interaction.'
  });
}
function onlyKeys(value, allowed, path5, fail = scheduleError) {
  const extra = Object.keys(value).find((key) => !allowed.includes(key));
  if (extra !== void 0)
    throw fail(path5, "has unknown field ".concat(JSON.stringify(extra).slice(0, 80), "; allowed: ").concat(allowed.join(", "), "."));
}
function clockEdges(item, path5, fail) {
  for (const key of ["start", "end"]) {
    if (item[key] !== void 0 && (typeof item[key] !== "string" || !CLOCK.test(item[key]))) {
      throw fail("".concat(path5, ".").concat(key), "must be HH:MM in 24-hour time, such as 07:30.");
    }
  }
  if (item.start === void 0 !== (item.end === void 0)) {
    throw fail(path5, "must set both start and end, or neither for the whole day.");
  }
}
function scheduleWindow(value, path5, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path5, "must be an object with days and optional start and end.");
  const extra = Object.keys(item).find((key) => !["days", "start", "end"].includes(key));
  if (extra !== void 0)
    throw fail(path5, "has unknown field ".concat(JSON.stringify(extra).slice(0, 80), "; allowed: days, start, end."));
  const days = item.days;
  if (!Array.isArray(days) || days.length < 1 || days.length > 7)
    throw fail("".concat(path5, ".days"), "must list 1 to 7 days.");
  days.forEach((day, index) => {
    if (typeof day !== "string" || !DAYS.includes(day)) {
      throw fail("".concat(path5, ".days[").concat(index, "]"), "must be one of ".concat(DAYS.join(", "), "."));
    }
  });
  if (new Set(days).size !== days.length)
    throw fail("".concat(path5, ".days"), "must not repeat a day.");
  clockEdges(item, path5, fail);
  return item;
}
function isCivilDate(value) {
  const match = typeof value === "string" ? CIVIL_DATE.exec(value) : null;
  if (!match)
    return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12 && Number(match[3]) >= 1 && Number(match[3]) <= daysInMonth(Number(match[1]), month);
}
function scheduleMonthly(value, path5, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path5, "must be an object with day, or nth and weekday, and optional start and end.");
  onlyKeys(item, ["day", "nth", "weekday", "start", "end"], path5, fail);
  if (item.day !== void 0) {
    if (item.nth !== void 0 || item.weekday !== void 0)
      throw fail(path5, "must set either day, or nth and weekday, not both.");
    if (typeof item.day !== "number" || !Number.isInteger(item.day) || item.day < 1 || item.day > 31) {
      throw fail("".concat(path5, ".day"), "must be a day of the month from 1 to 31.");
    }
  } else {
    if (item.nth === void 0 && item.weekday === void 0)
      throw fail(path5, "must set day, or nth and weekday.");
    if (!NTHS.includes(item.nth))
      throw fail("".concat(path5, ".nth"), "must be 1, 2, 3, 4 or -1 for the last, with weekday.");
    if (typeof item.weekday !== "string" || !DAYS.includes(item.weekday)) {
      throw fail("".concat(path5, ".weekday"), "must be one of ".concat(DAYS.join(", "), ", with nth."));
    }
  }
  clockEdges(item, path5, fail);
  return {
    ...item.day !== void 0 ? { day: item.day } : { nth: item.nth, weekday: item.weekday },
    ...item.start !== void 0 ? { start: item.start, end: item.end } : {}
  };
}
function scheduleDate(value, path5, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path5, "must be an object with date and optional start and end.");
  onlyKeys(item, ["date", "start", "end"], path5, fail);
  if (!isCivilDate(item.date))
    throw fail("".concat(path5, ".date"), "must be a real civil date such as 2026-12-24.");
  clockEdges(item, path5, fail);
  return { date: item.date, ...item.start !== void 0 ? { start: item.start, end: item.end } : {} };
}
function scheduleExcept(value, path5, fail = scheduleError) {
  if (!Array.isArray(value) || value.length < 1 || value.length > SCHEDULE_EXCEPT_MAX)
    throw fail(path5, "must list 1 to ".concat(SCHEDULE_EXCEPT_MAX, " dates."));
  value.forEach((date, index) => {
    if (!isCivilDate(date))
      throw fail("".concat(path5, "[").concat(index, "]"), "must be a real civil date such as 2026-12-25.");
  });
  const dates = [...value].sort();
  const repeated = dates.find((date, index) => index > 0 && date === dates[index - 1]);
  if (repeated !== void 0)
    throw fail(path5, "must not repeat ".concat(repeated, "."));
  return dates;
}
function scheduleData(value, path5, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path5, "must be an object with key and optional path and equals.");
  onlyKeys(item, ["key", "path", "equals"], path5, fail);
  if (typeof item.key !== "string" || !DATA_KEY.test(item.key) || item.key.startsWith("feed:")) {
    throw fail("".concat(path5, ".key"), "must name card data (a project data key or card instance ID, or {screen.weather}), not a feed.");
  }
  const pointer = item.path;
  if (pointer !== void 0 && (typeof pointer !== "string" || Buffer.byteLength(pointer, "utf8") > 256 || pointer !== "" && !pointer.startsWith("/") || /~(?:[^01]|$)/.test(pointer) || pointer.split("/").length > 17)) {
    throw fail("".concat(path5, ".path"), "must be an RFC 6901 pointer of at most 256 bytes and 16 segments.");
  }
  if (Object.hasOwn(item, "equals")) {
    const expected = item.equals;
    if (expected !== null && typeof expected !== "string" && typeof expected !== "boolean" && !(typeof expected === "number" && Number.isFinite(expected))) {
      throw fail("".concat(path5, ".equals"), "must be a string, number, boolean or null.");
    }
    if (typeof expected === "string" && Buffer.byteLength(expected, "utf8") > 1024)
      throw fail("".concat(path5, ".equals"), "must be at most 1024 bytes.");
  }
  return {
    key: item.key,
    ...pointer !== void 0 ? { path: pointer } : {},
    ...Object.hasOwn(item, "equals") ? { equals: item.equals } : {}
  };
}
function scheduleInteraction(value, path5, fail = scheduleError) {
  const item = record(value);
  if (!item)
    throw fail(path5, "must be an object with an optional idle_s.");
  onlyKeys(item, ["idle_s"], path5, fail);
  if (item.idle_s !== void 0 && (typeof item.idle_s !== "number" || !Number.isInteger(item.idle_s) || item.idle_s < LEVEL_IDLE_MIN_S || item.idle_s > LEVEL_IDLE_MAX_S)) {
    throw fail("".concat(path5, ".idle_s"), "must be a whole number of seconds from ".concat(LEVEL_IDLE_MIN_S, " to ").concat(LEVEL_IDLE_MAX_S, "."));
  }
  return item.idle_s !== void 0 ? { idle_s: item.idle_s } : {};
}
function scheduleDisplays(value, path5, fail = scheduleError) {
  if (!Array.isArray(value) || value.length < 1 || value.length > LEVEL_DISPLAYS_MAX)
    throw fail(path5, "must list 1 to ".concat(LEVEL_DISPLAYS_MAX, " displays."));
  value.forEach((display, index) => {
    if (typeof display !== "number" || !Number.isInteger(display) || display < 1 || display > LEVEL_DISPLAYS_MAX) {
      throw fail("".concat(path5, "[").concat(index, "]"), "must be a display number from 1 to ".concat(LEVEL_DISPLAYS_MAX, "."));
    }
  });
  if (new Set(value).size !== value.length)
    throw fail(path5, "must not repeat a display.");
  return [...value].sort((a, b) => a - b);
}
function memberList(value, path5, max, noun, each, fail) {
  if (!Array.isArray(value) || value.length < 1 || value.length > max)
    throw fail(path5, "must list 1 to ".concat(max, " ").concat(noun, "."));
  return value.map((item, index) => each(item, "".concat(path5, "[").concat(index, "]")));
}
function scheduleLevelMembers(item, path5, fail = scheduleError) {
  const members = {};
  if (item.windows !== void 0) {
    members.windows = memberList(item.windows, "".concat(path5, ".windows"), SCHEDULE_WINDOWS_MAX, "windows", (window, windowPath) => {
      const checked = scheduleWindow(window, windowPath, fail);
      return { days: checked.days, ...checked.start !== void 0 ? { start: checked.start, end: checked.end } : {} };
    }, fail);
  }
  if (item.monthly !== void 0)
    members.monthly = memberList(item.monthly, "".concat(path5, ".monthly"), SCHEDULE_MONTHLY_MAX, "monthly rules", (monthly, monthlyPath) => scheduleMonthly(monthly, monthlyPath, fail), fail);
  if (item.dates !== void 0)
    members.dates = memberList(item.dates, "".concat(path5, ".dates"), SCHEDULE_DATES_MAX, "dates", (date, datePath) => scheduleDate(date, datePath, fail), fail);
  if (item.except !== void 0)
    members.except = scheduleExcept(item.except, "".concat(path5, ".except"), fail);
  if (item.data !== void 0)
    members.data = scheduleData(item.data, "".concat(path5, ".data"), fail);
  if (item.interaction !== void 0)
    members.interaction = scheduleInteraction(item.interaction, "".concat(path5, ".interaction"), fail);
  if (item.covers !== void 0) {
    if (!COVERS.includes(item.covers))
      throw fail("".concat(path5, ".covers"), "must be full, main, header, footer or side.");
    members.covers = item.covers;
  }
  if (item.displays !== void 0)
    members.displays = scheduleDisplays(item.displays, "".concat(path5, ".displays"), fail);
  if (item.start !== void 0) {
    if (!STARTS.includes(item.start))
      throw fail("".concat(path5, ".start"), "must be next_item or on_time.");
    members.start = item.start;
  }
  return members;
}
function entry(value, path5) {
  const item = record(value);
  if (!item)
    throw scheduleError(path5, "must be an object.");
  onlyKeys(item, ENTRY_KEYS, path5);
  if (item.id !== void 0 && (typeof item.id !== "string" || !ENTRY_ID.test(item.id))) {
    throw scheduleError("".concat(path5, ".id"), "must be 1 to 64 letters, digits, - or _.");
  }
  if (typeof item.playlist_id !== "string" || !item.playlist_id)
    throw scheduleError("".concat(path5, ".playlist_id"), "is required.");
  for (const key of ["from", "until"]) {
    if (item[key] !== void 0 && (typeof item[key] !== "string" || !CIVIL.test(item[key]))) {
      throw scheduleError("".concat(path5, ".").concat(key), "must be a civil minute such as 2026-12-24T18:00 (screen timezone, no offset).");
    }
  }
  if (typeof item.from === "string" && typeof item.until === "string" && item.from >= item.until) {
    throw scheduleError(path5, "from must be before until.");
  }
  const members = scheduleLevelMembers(item, path5);
  if (item.paused !== void 0 && typeof item.paused !== "boolean")
    throw scheduleError("".concat(path5, ".paused"), "must be true (a draft) or false.");
  if (item.from === void 0 && item.until === void 0 && !["windows", "monthly", "dates", "except", "data", "interaction"].some((key) => item[key] !== void 0)) {
    throw scheduleError(path5, "must set at least one rule: windows, monthly, dates, except, from, until, data or interaction.");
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
  const text2 = timezoneText(screen);
  return text2 ? ["Timezone: ".concat(text2)] : [];
}
function assignmentLine(effective, takeover, timezone) {
  const text2 = effectivePlaylistText(effective, takeover, timezone);
  return text2 ? ["Assigned: ".concat(text2)] : [];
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
  const withRules = rules.some((text2) => text2 !== "");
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
  const text2 = spec.trim();
  const at = text2.indexOf("@");
  if (at < 0)
    return { head: text2 };
  const times = /^(\d{2}:\d{2})-(\d{2}:\d{2})$/.exec(text2.slice(at + 1).trim());
  if (!times || !CLOCK2.test(times[1]) || !CLOCK2.test(times[2])) {
    throw fail("The time of day after @ must be HH:MM-HH:MM in 24-hour time, such as 09:00-17:00.");
  }
  return { head: text2.slice(0, at).trim(), start: times[1], end: times[2] };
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
function windowDays(text2, spec, flag) {
  if (text2 === "daily")
    return [...DAYS2];
  const selected = /* @__PURE__ */ new Set();
  for (const item of text2.split(",")) {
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
  const text2 = head.toLowerCase();
  const day = /^(?:day\s*)?(\d{1,2})$/.exec(text2);
  const nth = /^([a-z0-9]+)\s*-\s*([a-z]+)$/.exec(text2);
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
    throw fail(text2 === "" ? "The day or occurrence is missing." : "".concat(JSON.stringify(head), " is not a day of the month or an occurrence such as 1st-mon."));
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
      const text2 = rest.slice(equals + 1);
      try {
        condition.equals = JSON.parse(text2);
      } catch {
        if (/^["\[{]/.test(text2.trimStart()))
          throw usageError("--data VALUE must be a JSON scalar or a bare string; quote strings with JSON syntax to preserve their type.");
        condition.equals = text2;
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
function clip(text2, width) {
  const characters = [...text2];
  return characters.length <= width ? text2 : "".concat(characters.slice(0, width - 1).join(""), "\u2026");
}
function campaignAudienceText(audience, nested = false) {
  if (!audience)
    return "";
  const group = (rules, word) => {
    const parts = rules.map((rule) => campaignAudienceText(rule, true));
    const text2 = parts.join(" ".concat(word, " "));
    return nested && parts.length > 1 ? "(".concat(text2, ")") : text2;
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
  const text2 = campaignReachText(reach);
  if (!text2 || !reach)
    return [];
  const dropped = reach.current < reach.published ? " (".concat(reach.published - reach.current, " fewer than when it was published)") : "";
  const empty = Array.isArray(reach.empty_groups) ? reach.empty_groups : [];
  return [
    "reach: ".concat(text2, " screens").concat(dropped).concat(reach.at ? ", counted ".concat(reach.at) : ""),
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

// dist/object-context.js
var object_context_exports = {};
__export(object_context_exports, {
  APPLICATION_CONTEXT_HEADER: () => APPLICATION_CONTEXT_HEADER,
  CONTEXT_FIELD: () => CONTEXT_FIELD,
  CONTEXT_INPUT_MAX_BYTES: () => CONTEXT_INPUT_MAX_BYTES,
  CONTEXT_MISSING: () => CONTEXT_MISSING,
  CONTEXT_NOT_STORED: () => CONTEXT_NOT_STORED,
  CONTEXT_PATH: () => CONTEXT_PATH,
  CONTEXT_TYPES: () => CONTEXT_TYPES,
  CREATE_CONTEXT_FLAGS: () => CREATE_CONTEXT_FLAGS,
  ContextApi: () => ContextApi,
  SET_CONTEXT_FLAGS: () => SET_CONTEXT_FLAGS,
  applicationContextHeaders: () => applicationContextHeaders,
  contextAnswerLines: () => contextAnswerLines,
  contextBody: () => contextBody,
  contextHistoryLines: () => contextHistoryLines,
  contextIfMatch: () => contextIfMatch,
  contextListLines: () => contextListLines,
  contextPath: () => contextPath,
  contextRevision: () => contextRevision,
  contextSectionLines: () => contextSectionLines,
  contextTarget: () => contextTarget,
  contextType: () => contextType,
  liftContextWarnings: () => liftContextWarnings,
  printable: () => printable,
  readContextText: () => readContextText,
  selfContextField: () => selfContextField,
  selfContextLines: () => selfContextLines,
  withoutContextMembers: () => withoutContextMembers
});
var CONTEXT_PATH = "/api/context";
var CONTEXT_FIELD = "context";
var APPLICATION_CONTEXT_HEADER = "screenrig-application-context";
var CONTEXT_MISSING = "context_missing";
var CONTEXT_NOT_STORED = "context_not_stored";
var CONTEXT_WARNING_CODES = [CONTEXT_MISSING, CONTEXT_NOT_STORED];
var CONTEXT_INPUT_MAX_BYTES = 64 * 1024;
var CONTEXT_TYPES = ["project", "screen", "playlist", "page", "card", "media", "app"];
var WIRE_TYPE = {
  project: "project",
  screen: "screen",
  playlist: "playlist",
  page: "page",
  card: "card",
  media: "media",
  app: "application"
};
var ENVIRONMENT = "(?:(?:stage|qa|development)_)?";
var ID_PATTERN = {
  project: { prefix: "prj_", pattern: new RegExp("^".concat(ENVIRONMENT, "prj_[A-Za-z0-9_-]+$")) },
  screen: { prefix: "scr_", pattern: new RegExp("^".concat(ENVIRONMENT, "scr_[A-Za-z0-9_-]+$")) },
  playlist: { prefix: "pl_", pattern: new RegExp("^".concat(ENVIRONMENT, "pl_[A-Za-z0-9_-]+$")) },
  card: { prefix: "crd_", pattern: new RegExp("^".concat(ENVIRONMENT, "crd_[A-Za-z0-9_-]+$")) },
  media: { prefix: "med_", pattern: /^med_[A-Za-z0-9_-]+$/ },
  app: { prefix: "app_", pattern: new RegExp("^".concat(ENVIRONMENT, "app_[A-Za-z0-9_-]+$")) }
};
var PAGE_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
function contextType(value) {
  if (!CONTEXT_TYPES.includes(value)) {
    throw usageError("TYPE must be one of ".concat(CONTEXT_TYPES.join(", "), "; got ").concat(value || "nothing", "."));
  }
  return value;
}
function contextTarget(type, id, playlistId) {
  if (type === "page") {
    if (!playlistId)
      throw usageError("A page's context needs --playlist-id PLAYLIST_ID, the playlist the page belongs to.");
    if (!ID_PATTERN.playlist.pattern.test(playlistId))
      throw usageError("--playlist-id requires a playlist ID (pl_...).");
    if (!PAGE_ID_PATTERN.test(id))
      throw usageError("A page ID is a letter, then up to 63 letters, digits, underscores or hyphens.");
    return { type, id, playlistId };
  }
  if (playlistId !== void 0)
    throw usageError("--playlist-id applies to a page; a ".concat(type, " takes only its own ID."));
  const { prefix, pattern } = ID_PATTERN[type];
  if (!pattern.test(id))
    throw usageError("A ".concat(type, " context needs a ").concat(type, " ID (").concat(prefix, "...); got ").concat(id || "nothing", "."));
  return { type, id };
}
function contextPath(target) {
  const id = encodeURIComponent(target.id);
  return target.type === "page" ? "/api/playlists/".concat(encodeURIComponent(target.playlistId), "/pages/").concat(id, "/context") : "".concat(CONTEXT_PATH, "/").concat(WIRE_TYPE[target.type], "/").concat(id);
}
function contextRevision(value) {
  if (!/^(?:0|[1-9]\d{0,9})$/.test(value))
    throw usageError("--expect-rev must be a revision from 0 up; 0 means the object has no context yet.");
  return value;
}
function contextIfMatch(revision) {
  return '"'.concat(revision, '"');
}
var ContextApi = class {
  client;
  constructor(client) {
    this.client = client;
  }
  /** Every page of the project's contexts, newest change first. */
  list(type) {
    return this.client.listAll(CONTEXT_PATH, type ? { type: WIRE_TYPE[type] } : void 0);
  }
  show(target) {
    return this.client.call({ method: "GET", path: contextPath(target) });
  }
  history(target) {
    return this.client.listAll("".concat(contextPath(target), "/history"));
  }
  set(target, text2, expectRev) {
    return this.client.call({
      method: "PUT",
      path: contextPath(target),
      idempotent: true,
      body: { [CONTEXT_FIELD]: text2 },
      ...expectRev !== void 0 ? { headers: { "if-match": contextIfMatch(expectRev) } } : {}
    });
  }
  delete(target) {
    return this.client.call({ method: "DELETE", path: contextPath(target), idempotent: true });
  }
};
var CREATE_CONTEXT_FLAGS = { text: "context", file: "context-file" };
var SET_CONTEXT_FLAGS = { text: "text", file: "file" };
async function readContextText(args, runtime, flags, required) {
  const text2 = args.flags[flags.text];
  const file = flagString(args.flags, flags.file);
  if (typeof text2 !== "string" && file === void 0) {
    if (required)
      throw usageError("Provide --".concat(flags.text, " TEXT or --").concat(flags.file, " FILE: what the object is for, where it is used and how it stays current."));
    return void 0;
  }
  const value = (typeof text2 === "string" ? text2 : await readAuthoringText(file, runtime, CONTEXT_INPUT_MAX_BYTES)).trim();
  if (!value) {
    throw usageError(flags === SET_CONTEXT_FLAGS ? "The context is empty. Use context delete TYPE ID to remove an object's context." : "--".concat(typeof text2 === "string" ? flags.text : flags.file, " is empty. Say what the object is for, where it is used and how it stays current."));
  }
  return value;
}
function contextBody(text2) {
  return text2 === void 0 ? {} : { [CONTEXT_FIELD]: text2 };
}
function applicationContextHeaders(text2) {
  return text2 === void 0 ? {} : { [APPLICATION_CONTEXT_HEADER]: Buffer.from(text2, "utf8").toString("base64url") };
}
function liftContextWarnings(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { body, warnings: [] };
  const answer = body;
  if (!Array.isArray(answer.warnings))
    return { body, warnings: [] };
  const lifted = [];
  const kept = [];
  for (const item of answer.warnings) {
    const entry2 = item;
    if (entry2 && CONTEXT_WARNING_CODES.includes(entry2.code) && typeof entry2.message === "string")
      lifted.push({ code: entry2.code, message: printable(entry2.message) });
    else
      kept.push(item);
  }
  if (!lifted.length)
    return { body, warnings: [] };
  const { warnings: _all, ...rest } = answer;
  return { body: kept.length ? { ...rest, warnings: kept } : rest, warnings: lifted };
}
function printable(text2) {
  return text2.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, "\uFFFD");
}
function indent(text2, by) {
  return printable(text2).split("\n").map((line) => "".concat(by).concat(line).trimEnd());
}
function chainLines(chain) {
  const entries = (chain ?? []).filter((entry2) => typeof entry2.context === "string" && entry2.context !== "");
  if (!entries.length)
    return [];
  return [
    "Also applies, from the objects above it:",
    ...entries.flatMap((entry2) => [
      "  ".concat(entry2.type).concat(entry2.name ? " ".concat(printable(entry2.name)) : "", " (").concat(entry2.id, ")").concat(entry2.revision ? ", revision ".concat(entry2.revision) : ""),
      ...indent(entry2.context, "    ")
    ])
  ];
}
function actorText(actor) {
  if (!actor)
    return void 0;
  const name = actor.name ? printable(actor.name) : actor.id;
  if (!name)
    return void 0;
  return "".concat(actor.kind ? "".concat(actor.kind, " ") : "").concat(name).concat(actor.agent_type ? " (".concat(printable(actor.agent_type), ")") : "");
}
function contextSectionLines(body, target) {
  const answer = body && typeof body === "object" ? body : void 0;
  const member = answer?.context;
  if (!member || typeof member !== "object" || Array.isArray(member))
    return [];
  const { text: text2, revision, chain } = member;
  const pages = answer?.page_contexts && typeof answer.page_contexts === "object" && !Array.isArray(answer.page_contexts) ? Object.entries(answer.page_contexts).filter((entry2) => typeof entry2[1] === "string" && entry2[1] !== "") : [];
  return [
    "",
    typeof text2 === "string" && text2 !== "" ? "Context (revision ".concat(revision ?? 0, "), the owner's standing preferences for this ").concat(target.type, ":") : "Context: none yet. Write it with: screenrig context set ".concat(target.type, " ").concat(target.id, " --text TEXT"),
    ...typeof text2 === "string" && text2 !== "" ? indent(text2, "  ") : [],
    ...chainLines(chain),
    ...pages.length ? ["Page contexts:", ...pages.flatMap(([page, value]) => ["  ".concat(page), ...indent(value, "    ")])] : []
  ];
}
function withoutContextMembers(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return body;
  const { context: _context, page_contexts: _pages, ...rest } = body;
  return "context" in body || "page_contexts" in body ? rest : body;
}
function contextAnswerLines(answer) {
  const text2 = typeof answer.context === "string" ? answer.context : "";
  const by = actorText(answer.updated_by);
  const subject = "".concat(answer.type, " ").concat(answer.id).concat(answer.parent_id ? " (in ".concat(answer.parent_id, ")") : "").concat(answer.name ? ": ".concat(printable(answer.name)) : "");
  return [
    text2 ? "Context of ".concat(subject).concat(answer.read_only ? " (read only here: it belongs to the organization Library)" : "", ", revision ").concat(answer.revision ?? 0).concat(answer.updated_at ? ", updated ".concat(answer.updated_at) : "").concat(by ? " by ".concat(by) : "") : "".concat(subject, " has no context. Write it with: screenrig context set ").concat(answer.type === "application" ? "app" : answer.type, " ").concat(answer.id, " --text TEXT"),
    ...text2 ? indent(text2, "  ") : [],
    ...chainLines(answer.chain)
  ];
}
function contextListLines(items) {
  if (!items.length)
    return ["No object has context."];
  return [
    "Type	ID	Name	Revision	Bytes	Updated	By",
    ...items.map((item) => [
      item.type,
      item.parent_id ? "".concat(item.parent_id, "/").concat(item.id) : item.id,
      printable(item.name ?? ""),
      item.revision ?? "",
      item.bytes ?? "",
      item.updated_at ?? "",
      actorText(item.updated_by) ?? ""
    ].join("	"))
  ];
}
function contextHistoryLines(items) {
  if (!items.length)
    return ["No earlier revisions."];
  return items.flatMap((item, index) => [
    ...index ? [""] : [],
    "Revision ".concat(item.revision).concat(item.updated_at ? ", ".concat(item.updated_at) : "").concat(actorText(item.updated_by) ? " by ".concat(actorText(item.updated_by)) : ""),
    ...indent(item.context ?? "", "  ")
  ]);
}
function selfContextField(body) {
  const field = body && typeof body === "object" ? body.context : void 0;
  return field && typeof field === "object" && !Array.isArray(field) ? field : void 0;
}
function selfContextLines(context) {
  const parts = [["Organization context", context?.organization], ["Project context", context?.project]];
  return parts.flatMap(([title, text2]) => typeof text2 === "string" && text2 !== "" ? ["", "".concat(title, ":"), ...indent(text2, "  ")] : []);
}

// dist/config.js
var config_exports = {};
__export(config_exports, {
  DEFAULT_API_URL: () => DEFAULT_API_URL,
  LOCAL_DEV_API_URL: () => LOCAL_DEV_API_URL,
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
  validateLogSocketPath: () => validateLogSocketPath,
  withConfigLock: () => withConfigLock,
  writeConfigAtomic: () => writeConfigAtomic
});
import { randomBytes as randomBytes2 } from "node:crypto";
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
function modeOf(value) {
  return value.mode & 511;
}
function isWorldOrGroupReadable(mode) {
  return (mode & 63) !== 0;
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
    if (isWorldOrGroupReadable(modeOf(info))) {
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
    const retryMs = options.retryMs ?? 50;
    const staleMs = options.staleMs ?? 18e4;
    const maxWaitMs = options.maxWaitMs ?? 18e4;
    const started = options.now();
    await fsLike.mkdir(dir, { recursive: true, mode: 448 });
    await fsLike.chmod(dir, 448).catch(() => void 0);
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
          throw configError("Timed out waiting for the credential lock at ".concat(lockPath, "."));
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
  });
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
  return Boolean(file.token || file.identity_token || file.oauth?.refresh_token || file.login?.device_code || Object.values(file.projects ?? {}).some((project) => project?.token));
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

// dist/project-context.js
var project_context_exports = {};
__export(project_context_exports, {
  cacheProjectContexts: () => cacheProjectContexts,
  clearResultContext: () => clearResultContext,
  contextFromProject: () => contextFromProject,
  formatResultContext: () => formatResultContext,
  projectName: () => projectName,
  resultContext: () => resultContext,
  setResultContext: () => setResultContext,
  validateProjectContext: () => validateProjectContext
});
var contexts = /* @__PURE__ */ new WeakMap();
function resultContext(runtime) {
  return contexts.get(runtime);
}
function clearResultContext(runtime) {
  contexts.delete(runtime);
}
function formatResultContext(runtime) {
  const context = resultContext(runtime);
  if (!context)
    return "";
  const safe = (value) => value.replace(/[\p{Cc}\p{Cf}]/gu, (character) => JSON.stringify(character).slice(1, -1));
  return "organization: ".concat(safe(context.organization?.name ?? "(unknown)"), "\nproject: ").concat(safe(context.project.name), " (").concat(safe(context.project.id), ")");
}
function setResultContext(runtime, resolved) {
  if (!resolved.projectId || !resolved.projectName)
    return;
  contexts.set(runtime, {
    project: { id: resolved.projectId, name: resolved.projectName },
    ...resolved.organizationId && resolved.organizationName ? { organization: { id: resolved.organizationId, name: resolved.organizationName } } : {}
  });
}
function projectName(value, label = "Project name") {
  if (typeof value !== "string" || !value.trim() || [...value.trim()].length > 60 || /[\p{Cc}\p{Cf}]/u.test(value)) {
    throw usageError("".concat(label, " must contain 1\u201360 characters without controls."));
  }
  return value.trim();
}
function validateProjectContext(value) {
  const context = value;
  if (!context?.project || !isResourceID(context.project.id, "project") || typeof context.project.name !== "string" || !context.project.name || !context.organization || typeof context.organization.id !== "string" || !/^(?:(?:stage|qa|development)_)?org_[A-Za-z0-9_-]+$/.test(context.organization.id) || typeof context.organization.name !== "string" || !context.organization.name || context.project.organization_id && context.project.organization_id !== context.organization.id) {
    throw configError("Project response does not match its organization and project context.");
  }
  return {
    project: context.project,
    organization: { id: context.organization.id, name: context.organization.name },
    ...typeof context.owner_user_id === "string" ? { owner_user_id: context.owner_user_id } : {}
  };
}
function contextFromProject(project) {
  return validateProjectContext({ project, organization: { id: project.organization_id, name: project.organization_name } });
}
async function cacheProjectContexts(runtime, resolved, values, options = {}) {
  const verified = values.map(validateProjectContext);
  const fs = { ...runtime.fs, settings: runtime.settings, homedir: runtime.homedir };
  await withConfigLock(resolved.configPath, fs, { sleep: runtime.sleep, now: () => runtime.now().getTime() }, async () => {
    let current = await readConfigFile(resolved.configPath, fs);
    if (!current || current.api_url.replace(/\/+$/, "") !== resolved.apiUrl)
      throw configError("Stored API configuration changed before project context persistence.");
    if (options.identityToken && !sameCredential(current.identity_token, options.identityToken, "identity"))
      throw configError("Identity credential changed before project selection.");
    if (options.credential && !sameCredential(projectConfigFor(current, resolved).token ?? current.identity_token, options.credential)) {
      throw configError("Project credential changed before its context was stored.");
    }
    for (const context of verified) {
      const id = context.project.id;
      const view = current.projects?.[id] ? projectConfigFor(current, { ...resolved, projectId: id }) : current.project_id === id || !current.project_id && options.credential && current.token === options.credential ? current : { ...current, project_id: id, screen_provision: void 0, browser_setup: void 0, pending_writes: void 0 };
      current = withProjectConfig(current, { ...resolved, projectId: id }, {
        ...view,
        project_name: context.project.name,
        organization_id: context.organization.id,
        organization_name: context.organization.name,
        updated_at: runtime.now().toISOString()
      });
    }
    if (options.select)
      current = selectProject(current, options.select);
    else if (!current.project_id && options.credential && verified.length === 1)
      current = selectProject(current, verified[0].project.id);
    await writeConfigAtomic(resolved.configPath, current, fs);
  });
  const selected = verified.find((context) => context.project.id === (options.select ?? resolved.projectId)) ?? (!resolved.projectId && options.credential && verified.length === 1 ? verified[0] : void 0);
  if (!selected)
    return resolved;
  const updated = {
    ...resolved,
    projectId: selected.project.id,
    projectName: selected.project.name,
    organizationId: selected.organization.id,
    organizationName: selected.organization.name
  };
  setResultContext(runtime, updated);
  return updated;
}

// dist/project-routing.js
var project_routing_exports = {};
__export(project_routing_exports, {
  projectRequest: () => projectRequest,
  projectStreamQuery: () => projectStreamQuery
});
var PROJECT_ROUTES = /* @__PURE__ */ new Set([
  "project",
  "project/deletion-preview",
  "project/move",
  "project/moves",
  "project/capabilities",
  "project/browser-links/claim",
  "invitations",
  "applications",
  "applications/uploads",
  "playlists",
  "screens",
  "screens/pair",
  "screens/provision",
  "screens/actions",
  "screens/move",
  "screen-folders",
  "triggers",
  "campaigns",
  "events",
  "billing/balance",
  "billing/statement",
  "billing/usage",
  "advertising/network",
  "advertising/network/rate",
  "advertising/inventory",
  "advertising/slots",
  "advertising/memberships",
  "advertising/networks",
  "advertising/creatives",
  "advertising/campaigns",
  "advertising/reviews",
  "advertising/reports/spend",
  "advertising/reports/delivery",
  "advertising/reports/fill",
  "advertising/direct-campaigns",
  "advertising/availability",
  "playback",
  "playback/plays",
  "playback/totals",
  "playback/completeness",
  "health/trend",
  "uptime/daily",
  "card-types",
  "card-data",
  "cards",
  "media",
  "media-folders",
  "media/move",
  "media/uploads",
  "backgrounds/categories",
  "backgrounds/sets",
  "selectors/preview",
  "feedback/bugs",
  "feedback/features",
  "service-clients",
  "fleet-links",
  "webhooks",
  "notifications",
  "alerts",
  "alert-mutes",
  "context",
  "support/status",
  "support/conversations",
  "reviews",
  "agents/self",
  "agents/self/disconnect"
]);
var GLOBAL_LISTS = /* @__PURE__ */ new Set(["screens", "applications", "playlists", "media", "cards", "media-folders", "screen-folders"]);
function projectRequest(request, projectId) {
  if (!projectId)
    return request;
  const route = request.path.startsWith("/api/") ? request.path.slice(5) : "";
  const read = request.method === "GET" || request.method === "HEAD";
  if (read && /^playlists\/[^/]+(?:\/instances)?$/.test(route) || request.method === "POST" && /^playlists\/[^/]+\/expand$/.test(route)) {
    return { ...request, query: { ...request.query, project: projectId } };
  }
  if (read && GLOBAL_LISTS.has(route))
    return { ...request, query: { ...request.query, project: projectId } };
  if (route === "card-types" || route.startsWith("card-types/"))
    return { ...request, query: { ...request.query, project: projectId } };
  if (/^backgrounds\/(?:sets\/[^/]+|bg_[^/]+)$/.test(route))
    return { ...request, query: { ...request.query, project: projectId } };
  if (PROJECT_ROUTES.has(route) || route.startsWith("card-data/") || route.startsWith("feeds/") || /^advertising\/networks\/[^/]+\/inventory$/.test(route)) {
    return { ...request, path: "/api/projects/".concat(encodeURIComponent(projectId), "/").concat(route) };
  }
  return request;
}
function projectStreamQuery(projectId) {
  return projectId ? { project: projectId } : {};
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
  AGGREGATE_MAX_DAYS: () => AGGREGATE_MAX_DAYS,
  CsvRecordCounter: () => CsvRecordCounter,
  CsvStreamFailure: () => CsvStreamFailure,
  PLAYBACK_CSV_IDLE_TIMEOUT_MS: () => PLAYBACK_CSV_IDLE_TIMEOUT_MS,
  PLAYS_ALL_MAX_PAGES: () => PLAYS_ALL_MAX_PAGES,
  PLAYS_CURSOR_PATTERN: () => PLAYS_CURSOR_PATTERN,
  PLAYS_DEFAULT_RANGE_MS: () => PLAYS_DEFAULT_RANGE_MS,
  PLAYS_LIMIT_MAX: () => PLAYS_LIMIT_MAX,
  PLAYS_MAX_RANGE_MS: () => PLAYS_MAX_RANGE_MS,
  PLAYS_SETTLE_MS: () => PLAYS_SETTLE_MS,
  csvByteStream: () => csvByteStream,
  csvCells: () => csvCells,
  csvRecord: () => csvRecord,
  isoUtc: () => isoUtc,
  playbackExportBudget: () => playbackExportBudget,
  playsCursor: () => playsCursor,
  playsInstant: () => playsInstant,
  playsInstantOption: () => playsInstantOption,
  playsLimit: () => playsLimit,
  playsRange: () => playsRange,
  requireCsvResponse: () => requireCsvResponse,
  unusedPath: () => unusedPath,
  writeCsvFile: () => writeCsvFile,
  writeCsvStdout: () => writeCsvStdout
});
import { createHash as createHash2 } from "node:crypto";
import { rename, rm, stat } from "node:fs/promises";
var PLAYS_MAX_RANGE_MS = 31 * 864e5;
var PLAYS_DEFAULT_RANGE_MS = 864e5;
var PLAYS_LIMIT_MAX = 1e3;
var AGGREGATE_MAX_DAYS = 366;
var PLAYS_ALL_MAX_PAGES = 50;
var PLAYS_CURSOR_PATTERN = /^pc_[A-Za-z0-9_-]{1,512}$/;
var PLAYBACK_CSV_IDLE_TIMEOUT_MS = 6e4;
var PLAYS_SETTLE_MS = 5e3;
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
  const text2 = (cell) => {
    const value = cell === null || cell === void 0 ? "" : String(cell);
    return /[",\r\n]/.test(value) ? '"'.concat(value.replaceAll('"', '""'), '"') : value;
  };
  return "".concat(cells.map(text2).join(","), "\r\n");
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
        const text2 = Buffer.from(bytes).toString("utf8");
        if (this.records === 0)
          this.header = text2;
        this.last = text2;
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
function requireCsvResponse(headers, what, requestId) {
  const type = (headers["content-type"] ?? "").split(";", 1)[0].trim().toLowerCase();
  if (type !== "text/csv")
    throw unexpectedResponseError("The ".concat(what, " export answered ").concat(type || "without a Content-Type", ", not text/csv."), requestId);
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
  const hash = createHash2("sha256");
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

// dist/series.js
var series_exports = {};
__export(series_exports, {
  HEALTH_DEFAULT_WINDOW_MS: () => HEALTH_DEFAULT_WINDOW_MS,
  HEALTH_HOURLY_MAX_DAYS: () => HEALTH_HOURLY_MAX_DAYS,
  HEALTH_RAW_MAX_DAYS: () => HEALTH_RAW_MAX_DAYS,
  PRESENCE_DEFAULT_WINDOW_MS: () => PRESENCE_DEFAULT_WINDOW_MS,
  PRESENCE_MAX_DAYS: () => PRESENCE_MAX_DAYS,
  SERIES_PAGE_SIZE: () => SERIES_PAGE_SIZE,
  UPTIME_MAX_DAYS: () => UPTIME_MAX_DAYS,
  seriesWindow: () => seriesWindow
});
var SERIES_PAGE_SIZE = "500";
var HOUR_MS = 36e5;
var DAY_MS = 864e5;
var HEALTH_DEFAULT_WINDOW_MS = 24 * HOUR_MS;
var PRESENCE_DEFAULT_WINDOW_MS = 30 * DAY_MS;
var HEALTH_RAW_MAX_DAYS = 31;
var HEALTH_HOURLY_MAX_DAYS = 93;
var PRESENCE_MAX_DAYS = 366;
var UPTIME_MAX_DAYS = 366;
function seriesWindow(input) {
  const iso = (ms) => new Date(ms).toISOString().replace(/\.000Z$/, "Z");
  const toMs = input.to === void 0 ? input.now.getTime() : playsInstant(input.to, input.toFlag, input.now);
  const fromMs = input.from === void 0 ? toMs - input.defaultMs : playsInstant(input.from, input.fromFlag, input.now);
  if (fromMs >= toMs)
    throw usageError("".concat(input.fromFlag, " must be before ").concat(input.toFlag, "."));
  if (toMs - fromMs > input.maxDays * DAY_MS) {
    throw usageError("".concat(input.fromFlag, " to ").concat(input.toFlag, " must span at most ").concat(input.maxDays, " days").concat(input.advice ?? "", "."));
  }
  return { from: iso(fromMs), to: iso(toMs) };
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

// dist/report-export.js
var report_export_exports = {};
__export(report_export_exports, {
  REPORT_FORMATS: () => REPORT_FORMATS,
  downloadReportFile: () => downloadReportFile,
  downloadToFile: () => downloadToFile,
  reportFileResult: () => reportFileResult,
  reportFormat: () => reportFormat,
  reportOutputPath: () => reportOutputPath,
  wantsReportFile: () => wantsReportFile
});
import { createHash as createHash3 } from "node:crypto";
import { rename as rename2, rm as rm2, stat as stat2 } from "node:fs/promises";
import path3 from "node:path";
var REPORT_FORMATS = ["json", "csv", "xlsx", "pdf"];
var CONTENT_TYPES = {
  csv: "text/csv",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf"
};
function reportFormat(args) {
  const value = flagString(args.flags, "format") ?? "json";
  if (!REPORT_FORMATS.includes(value))
    throw usageError("--format must be json, csv, xlsx or pdf.");
  return value;
}
function wantsReportFile(format, nativeCsv = false) {
  return format !== "json" && !(nativeCsv && format === "csv");
}
async function reportOutputPath(request) {
  const relative = request.output ?? "./".concat(request.stem, ".").concat(request.format);
  if (relative.endsWith("/") || relative.endsWith("\\"))
    throw usageError("--output must be a file path, not a directory.");
  const target = path3.resolve(request.cwd, relative);
  const existing = await stat2(target).catch((error) => {
    if (error.code === "ENOENT")
      return void 0;
    throw usageError("--output must be a file path, not a directory.");
  });
  if (existing?.isDirectory())
    throw usageError("--output must be a file path, not a directory.");
  return target;
}
async function downloadToFile(client, request) {
  const response = await client.download({ method: "GET", path: request.path, query: request.query });
  const type = (response.headers["content-type"] ?? "").split(";", 1)[0]?.trim().toLowerCase();
  if (type !== request.contentType) {
    await response.body?.cancel?.();
    throw unexpectedResponseError("The ".concat(request.what, " export answered ").concat(type || "without a Content-Type", ", not ").concat(request.contentType, "."), response.headers["x-request-id"]);
  }
  if (!response.body)
    throw unexpectedResponseError("The ".concat(request.what, " export returned no body."), response.headers["x-request-id"]);
  const temp = await openTempFile(request.target);
  const hash = createHash3("sha256");
  let bytes = 0;
  try {
    for await (const chunk of response.body) {
      let offset = 0;
      while (offset < chunk.byteLength) {
        const result = await temp.handle.write(chunk, offset, chunk.byteLength - offset);
        offset += result.bytesWritten;
      }
      bytes += chunk.byteLength;
      hash.update(chunk);
    }
    await temp.handle.sync();
    await temp.handle.close();
    await rename2(temp.path, request.target);
  } catch (error) {
    await temp.handle.close().catch(() => void 0);
    await rm2(temp.path, { force: true });
    throw error;
  } finally {
    temp.release();
  }
  return { path: request.target, bytes, sha256: hash.digest("hex"), content_type: request.contentType, format: "", requestId: response.headers["x-request-id"] };
}
async function downloadReportFile(client, request) {
  const target = await reportOutputPath(request);
  const file = await downloadToFile(client, {
    path: request.path,
    query: { ...request.query, format: request.format },
    target,
    contentType: CONTENT_TYPES[request.format],
    what: request.what
  });
  return { ...file, format: request.format };
}
function reportFileResult(file, extra = {}) {
  const data = { path: file.path, bytes: file.bytes, sha256: file.sha256, content_type: file.content_type, format: file.format, ...extra };
  return {
    envelope: successEnvelope(data, { request_id: file.requestId }),
    human: ["Report written: ".concat(file.path), "  format: ".concat(file.format), "  bytes: ".concat(file.bytes), "  sha256: ".concat(file.sha256)].join("\n")
  };
}

// dist/playlist-warnings.js
var playlist_warnings_exports = {};
__export(playlist_warnings_exports, {
  IFRAME_FRAMING_REFUSED: () => IFRAME_FRAMING_REFUSED,
  SCREEN_FACT_MISSING: () => SCREEN_FACT_MISSING,
  hasFramingRefusal: () => hasFramingRefusal,
  playlistAnswerWarnings: () => playlistAnswerWarnings,
  playlistWarning: () => playlistWarning,
  playlistWarningItems: () => playlistWarningItems,
  playlistWarnings: () => playlistWarnings,
  withoutAnswerWarnings: () => withoutAnswerWarnings
});
var IFRAME_FRAMING_REFUSED = "iframe_framing_refused";
var SCREEN_FACT_MISSING = "screen_fact_missing";
function text(value, max = 600) {
  return typeof value === "string" && value.trim() ? plainText(value).trim().slice(0, max) : void 0;
}
function playlistWarningItems(value) {
  if (!Array.isArray(value))
    return [];
  const items = [];
  for (const raw of value) {
    const item = raw;
    if (!item || typeof item !== "object")
      continue;
    const code = text(item.code, 80);
    const message = text(item.message, 1e3);
    if (!code || !message)
      continue;
    items.push({
      code,
      message,
      ...text(item.page_id, 200) ? { page_id: text(item.page_id, 200) } : {},
      ...text(item.primitive_id, 200) ? { primitive_id: text(item.primitive_id, 200) } : {},
      ...text(item.src, 2e3) ? { src: text(item.src, 2e3) } : {},
      ...text(item.reason, 80) ? { reason: text(item.reason, 80) } : {},
      ...Array.isArray(item.tokens) ? { tokens: item.tokens.flatMap((token) => text(token, 100) ?? []).slice(0, 64) } : {},
      ...Array.isArray(item.screen_ids) ? { screen_ids: item.screen_ids.flatMap((id) => text(id, 200) ?? []).slice(0, 20) } : {},
      ...typeof item.screen_count === "number" && Number.isSafeInteger(item.screen_count) && item.screen_count > 0 ? { screen_count: item.screen_count } : {}
    });
  }
  return items;
}
function playlistWarning(item, playlistId, pending = false) {
  if (item.code === SCREEN_FACT_MISSING)
    return screenFactWarning(item);
  if (item.code !== IFRAME_FRAMING_REFUSED)
    return { code: item.code, message: item.message };
  const where = [
    item.page_id ? "page ".concat(item.page_id) : void 0,
    item.primitive_id ? "primitive ".concat(item.primitive_id) : void 0,
    item.src ? item.src : void 0
  ].filter(Boolean).join(", ");
  const edit = playlistId ? "screenrig playlist patch ".concat(playlistId) : "screenrig playlist patch ID";
  return {
    code: item.code,
    message: "".concat(item.message, " ").concat(pending ? "The change waits for review as written." : "The playlist was saved as written.", " Next: ").concat(where ? "replace the iframe (".concat(where, ") with a page that allows framing from the Player origin, or ask the page's owner to allow it") : "replace the iframe with a page that allows framing from the Player origin, or ask the page's owner to allow it", "; edit the pages with ").concat(edit, " FILE.")
  };
}
function screenFactWarning(item) {
  const ids = item.screen_ids ?? [];
  const more = item.screen_count !== void 0 && item.screen_count > ids.length ? " and ".concat(item.screen_count - ids.length, " more") : "";
  const screens = ids.length ? " Screens: ".concat(ids.join(", ")).concat(more, ".") : "";
  const tokens = item.tokens?.length ? " Tokens: ".concat(item.tokens.join(", "), ".") : "";
  const where = item.page_id || item.primitive_id ? " First use: ".concat([item.page_id ? "page ".concat(item.page_id) : "", item.primitive_id ? "primitive ".concat(item.primitive_id) : ""].filter(Boolean).join(", "), ".") : "";
  const next = ids.length ? " Next: screenrig screen update ".concat(ids[0], " --field NAME=VALUE (or --location LAT,LON, --timezone ZONE) gives a screen the value; screenrig screen show ").concat(ids[0], " lists what it has.") : "";
  return { code: item.code, message: "".concat(item.message).concat(where).concat(tokens).concat(screens).concat(next) };
}
function playlistWarnings(items, playlistId, pending = false) {
  return playlistWarningItems(items).map((item) => playlistWarning(item, playlistId, pending));
}
function playlistAnswerWarnings(body) {
  const answer = body;
  if (!answer || typeof answer !== "object")
    return [];
  const id = typeof answer.id === "string" ? answer.id : typeof answer.playlist?.id === "string" ? answer.playlist.id : void 0;
  return playlistWarnings(answer.warnings, id, answer.status === "pending_review");
}
function withoutAnswerWarnings(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || !("warnings" in body))
    return body;
  const { warnings: _lifted, ...rest } = body;
  return rest;
}
function hasFramingRefusal(warnings) {
  return warnings.some((warning) => warning.code === IFRAME_FRAMING_REFUSED);
}

// dist/write-recovery.js
var write_recovery_exports = {};
__export(write_recovery_exports, {
  WriteRecovery: () => WriteRecovery,
  manageWriteRecovery: () => manageWriteRecovery
});
import { createHash as createHash4 } from "node:crypto";
var SAFE_REPLAY_MS = 23 * 60 * 60 * 1e3;
var commandGroups = ["kv", "context", "feedback", "support", "operations", "app", "playlist", "media", "screen", "project", "invitations", "dashboard", "webhooks", "notifications", "alerts", "source", "connection"];
var commandActions = ["create", "update", "delete", "upload", "set", "put", "assign", "pair", "unpair", "clear", "toast", "screenshot", "reload", "restart", "cancel", "submit", "set-timezone", "archive", "unarchive", "rotate-public-id", "tag", "bug", "feature", "rename", "revoke", "reset-sign-in", "rotate-secret", "test", "schedule", "takeover", "ack", "snooze", "mute", "unmute", "refresh", "promote", "restore", "version", "connect"];
function safeCommand(value) {
  if (typeof value !== "string")
    return null;
  const parts = value.split(" ");
  return parts.length === 2 && commandGroups.includes(parts[0]) && commandActions.includes(parts[1]) ? value : null;
}
function ledger(config) {
  const value = config.pending_writes === void 0 ? {} : config.pending_writes;
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.entries(value).some(([hash, entry2]) => !/^[a-f0-9]{64}$/.test(hash) || !entry2 || typeof entry2.idempotency_key !== "string" || !isValidIdempotencyKey(entry2.idempotency_key) || typeof entry2.created_at !== "string" || !Number.isFinite(Date.parse(entry2.created_at)))) {
    throw configError("Pending write recovery state is invalid; no request was sent.");
  }
  return value;
}
var WriteRecovery = class {
  resolved;
  runtime;
  command;
  touched = /* @__PURE__ */ new Map();
  constructor(resolved, runtime, command) {
    this.resolved = resolved;
    this.runtime = runtime;
    this.command = command;
  }
  async update(work) {
    const fs = { ...this.runtime.fs, settings: this.runtime.settings, homedir: this.runtime.homedir };
    return withConfigLock(this.resolved.configPath, fs, { sleep: this.runtime.sleep, now: () => this.runtime.now().getTime() }, async () => {
      const stored = await readConfigFile(this.resolved.configPath, fs);
      const config = stored ? this.resolved.identityWriteScope ? { ...stored, token: stored.identity_token, pending_writes: stored.identity_writes } : projectConfigFor(stored, this.resolved) : void 0;
      if (!config) {
        throw configError("Agent credential changed during write recovery; retry with the current installation.");
      }
      if (this.command === "project create") {
        if (!sameCredential(config.token ?? config.identity_token, this.resolved.token, "identity")) {
          throw configError("The sign-in changed during project creation. Retry with the current sign-in.");
        }
      } else
        assertProjectCredential(config, this.resolved);
      const pending = ledger(config);
      const result = work(config, pending);
      const { pending_writes: _old, ...rest } = config;
      if (this.resolved.identityWriteScope) {
        const { identity_writes: _old2, ...global } = stored;
        await writeConfigAtomic(this.resolved.configPath, { ...global, ...Object.keys(pending).length ? { identity_writes: pending } : {} }, fs);
      } else {
        await writeConfigAtomic(this.resolved.configPath, withProjectConfig(stored, this.resolved, { ...rest, ...Object.keys(pending).length ? { pending_writes: pending } : {} }), fs);
      }
      return result;
    });
  }
  /**
   * `supersede` names a write whose request is derived from a fresh read (for
   * example a tag edit guarded by the revision just read). Its fingerprint
   * includes that derived guard, so a rerun after an ambiguous failure reads a
   * new revision and fingerprints differently. The earlier entry is then
   * obsolete: its guard names a revision that is no longer current, so its
   * replay could only fail. Entries sharing the same `supersede` hash with a
   * different fingerprint are dropped instead of lingering as orphans.
   */
  async prepare(request, requestedKey, supersede) {
    const headers = Object.entries(request.headers ?? {}).filter(([name]) => !["x-request-id", "idempotency-key"].includes(name.toLowerCase())).map(([name, value]) => [name.toLowerCase(), value]).sort(([a], [b]) => a.localeCompare(b));
    const body = request.body === void 0 ? void 0 : request.body instanceof Uint8Array ? request.body : typeof request.body === "string" ? request.body : JSON.stringify(request.body);
    const fingerprintFor = (credential) => {
      const hash = createHash4("sha256").update(JSON.stringify([
        this.resolved.apiUrl,
        credential,
        request.method,
        request.path,
        Object.entries(request.query ?? {}).sort(),
        headers,
        body === void 0 ? "absent" : "present"
      ]));
      if (body !== void 0)
        hash.update(body);
      return hash.digest("hex");
    };
    const grant = this.command === "project create" ? accessClaims(this.resolved.token)?.sid : void 0;
    const fingerprint = fingerprintFor(grant ? "grant:".concat(grant) : this.resolved.token);
    const legacyFingerprint = fingerprintFor(this.resolved.token);
    const scope = supersede === void 0 ? void 0 : createHash4("sha256").update(JSON.stringify([this.resolved.apiUrl, this.resolved.token, "supersede", supersede])).digest("hex");
    const pending = await this.update((_config, entries) => {
      if (scope) {
        for (const [other, entry2] of Object.entries(entries)) {
          if (other !== fingerprint && entry2.supersede === scope)
            delete entries[other];
        }
      }
      const existing = entries[fingerprint] ?? entries[legacyFingerprint];
      const reuse = existing && (!requestedKey || requestedKey === existing.idempotency_key);
      if (reuse && this.runtime.now().getTime() - Date.parse(existing.created_at) >= SAFE_REPLAY_MS) {
        throw usageError("This unresolved write is older than the safe replay window. Run screenrig recovery list and inspect the resource before using screenrig recovery reconcile ID or explicitly supplying a new --idempotency-key for a reconciled write.");
      }
      if (!existing && Object.keys(entries).length >= 256) {
        throw configError("Too many unresolved writes. Run screenrig recovery list, inspect the remote outcome, then use screenrig recovery reconcile ID before starting another mutation.");
      }
      const key = reuse ? existing.idempotency_key : requestedKey ?? newIdempotencyKey();
      if (legacyFingerprint !== fingerprint)
        delete entries[legacyFingerprint];
      entries[fingerprint] = reuse ? existing : {
        idempotency_key: key,
        created_at: this.runtime.now().toISOString(),
        ...safeCommand(this.command) ? { command: safeCommand(this.command) } : {},
        ...scope ? { supersede: scope } : {}
      };
      return { fingerprint, key };
    });
    this.touched.set(fingerprint, pending);
    return pending;
  }
  async clear(pending) {
    await this.update((_config, entries) => {
      if (entries[pending.fingerprint]?.idempotency_key === pending.key)
        delete entries[pending.fingerprint];
    });
    this.touched.delete(pending.fingerprint);
  }
  get hasPending() {
    return this.touched.size > 0;
  }
  async finish() {
    if (!this.touched.size)
      return;
    await this.update((_config, entries) => {
      for (const pending of this.touched.values()) {
        if (entries[pending.fingerprint]?.idempotency_key === pending.key)
          delete entries[pending.fingerprint];
      }
    });
    this.touched.clear();
  }
};
function recoveryId(fingerprint, entry2) {
  return "wr_" + createHash4("sha256").update(JSON.stringify([fingerprint, entry2.idempotency_key, entry2.created_at])).digest("hex");
}
function describeEntry(fingerprint, entry2, now) {
  const expiry = Date.parse(entry2.created_at) + SAFE_REPLAY_MS;
  return {
    id: recoveryId(fingerprint, entry2),
    command: safeCommand(entry2.command),
    created_at: entry2.created_at,
    replay_expires_at: new Date(expiry).toISOString(),
    replay_status: now >= expiry ? "expired" : "within_window"
  };
}
async function manageWriteRecovery(resolved, runtime, action, id) {
  if (action !== "list" && (!id || !/^wr_[a-f0-9]{64}$/.test(id))) {
    throw usageError("Use a recovery ID returned by screenrig recovery list.");
  }
  const fs = { ...runtime.fs, settings: runtime.settings, homedir: runtime.homedir };
  return withConfigLock(resolved.configPath, fs, { sleep: runtime.sleep, now: () => runtime.now().getTime() }, async () => {
    const stored = await readConfigFile(resolved.configPath, fs);
    const config = stored ? projectConfigFor(stored, resolved) : void 0;
    const pending = ledger(config ?? { api_url: resolved.apiUrl });
    const globalPending = ledger({ api_url: resolved.apiUrl, pending_writes: stored?.identity_writes });
    const entries = Object.entries(pending).map(([fingerprint, entry3]) => describeEntry(fingerprint, entry3, runtime.now().getTime()));
    entries.push(...Object.entries(globalPending).map(([fingerprint, entry3]) => ({ ...describeEntry(fingerprint, entry3, runtime.now().getTime()), scope: "identity" })));
    entries.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
    if (action === "list")
      return entries;
    const entry2 = entries.find((entry3) => entry3.id === id);
    if (!entry2)
      throw usageError("Recovery entry is no longer pending. Run screenrig recovery list for current IDs; nothing was changed.");
    if (action === "reconcile") {
      const globalFingerprint = Object.keys(globalPending).find((hash) => recoveryId(hash, globalPending[hash]) === id);
      if (globalFingerprint) {
        delete globalPending[globalFingerprint];
        const { identity_writes: _old2, ...rest2 } = stored;
        await writeConfigAtomic(resolved.configPath, { ...rest2, ...Object.keys(globalPending).length ? { identity_writes: globalPending } : {} }, fs);
        return [entry2];
      }
      const fingerprint = Object.keys(pending).find((hash) => recoveryId(hash, pending[hash]) === id);
      delete pending[fingerprint];
      const { pending_writes: _old, ...rest } = config;
      await writeConfigAtomic(resolved.configPath, withProjectConfig(stored, resolved, { ...rest, ...Object.keys(pending).length ? { pending_writes: pending } : {} }), fs);
    }
    return [entry2];
  });
}

// dist/memory-config.js
var memory_config_exports = {};
__export(memory_config_exports, {
  memoryConfigFs: () => memoryConfigFs
});
import path4 from "node:path";
function errno(code, target) {
  const err = new Error("".concat(code, ": ").concat(target));
  err.code = code;
  return err;
}
function memoryConfigFs(base, root) {
  const entries = /* @__PURE__ */ new Map([[root, { kind: "dir", data: "", mode: 448, mtimeMs: Date.now() }]]);
  const inside = (target) => {
    const resolved = path4.resolve(String(target));
    return resolved === root || resolved.startsWith("".concat(root).concat(path4.sep)) ? resolved : void 0;
  };
  const children = (dir) => [...entries.keys()].filter((key) => key.startsWith("".concat(dir).concat(path4.sep)));
  const handle = (target, entry2, writable) => ({
    readFile: async () => {
      if (!entry2 || entry2.kind !== "file")
        throw errno("EISDIR", target);
      return entry2.data;
    },
    writeFile: async (data) => {
      if (!writable || !entry2)
        throw errno("EBADF", target);
      entry2.data = typeof data === "string" ? data : Buffer.from(data).toString("utf8");
      entry2.mtimeMs = Date.now();
    },
    sync: async () => void 0,
    close: async () => void 0
  });
  const fs = {
    ...base,
    mkdir: (async (target, options) => {
      const at = inside(target);
      if (!at)
        return base.mkdir(target, options);
      if (entries.has(at)) {
        if (options?.recursive)
          return void 0;
        throw errno("EEXIST", at);
      }
      if (!entries.has(path4.dirname(at)) && !options?.recursive)
        throw errno("ENOENT", at);
      entries.set(at, { kind: "dir", data: "", mode: options?.mode ?? 448, mtimeMs: Date.now() });
      return void 0;
    }),
    open: (async (target, flags, mode) => {
      const at = inside(target);
      if (!at)
        return base.open(target, flags, mode);
      const existing = entries.get(at);
      if (flags === "w" || flags === "wx") {
        if (flags === "wx" && existing)
          throw errno("EEXIST", at);
        if (!entries.has(path4.dirname(at)))
          throw errno("ENOENT", at);
        const entry2 = { kind: "file", data: "", mode: mode ?? 384, mtimeMs: Date.now() };
        entries.set(at, entry2);
        return handle(at, entry2, true);
      }
      if (!existing)
        throw errno("ENOENT", at);
      return handle(at, existing, false);
    }),
    rename: (async (from, to) => {
      const source = inside(from);
      const target = inside(to);
      if (!source && !target)
        return base.rename(from, to);
      if (!source || !target)
        throw errno("EXDEV", String(from));
      const entry2 = entries.get(source);
      if (!entry2)
        throw errno("ENOENT", source);
      for (const child of children(source)) {
        entries.set(target + child.slice(source.length), entries.get(child));
        entries.delete(child);
      }
      entries.delete(source);
      entries.set(target, entry2);
    }),
    rm: (async (target, options) => {
      const at = inside(target);
      if (!at)
        return base.rm(target, options);
      if (!entries.has(at)) {
        if (options?.force)
          return;
        throw errno("ENOENT", at);
      }
      for (const child of children(at))
        entries.delete(child);
      entries.delete(at);
    }),
    chmod: (async (target, mode) => {
      const at = inside(target);
      if (!at)
        return base.chmod(target, mode);
      const entry2 = entries.get(at);
      if (!entry2)
        throw errno("ENOENT", at);
      entry2.mode = mode;
    }),
    stat: (async (target) => {
      const at = inside(target);
      if (!at)
        return base.stat(target);
      const entry2 = entries.get(at);
      if (!entry2)
        throw errno("ENOENT", at);
      return { mode: entry2.mode, mtimeMs: entry2.mtimeMs, isDirectory: () => entry2.kind === "dir", isFile: () => entry2.kind === "file", size: entry2.data.length };
    })
  };
  return fs;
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

// dist/runtime.js
var runtime_exports = {};
__export(runtime_exports, {
  SIGNED_PUT_ANSWER_MS: () => SIGNED_PUT_ANSWER_MS,
  SIGNED_PUT_IDLE_MS: () => SIGNED_PUT_IDLE_MS,
  fetchSignedRawPut: () => fetchSignedRawPut,
  processRuntime: () => processRuntime,
  signedPutDispatcher: () => signedPutDispatcher,
  spawnRunProcess: () => spawnRunProcess,
  storageError: () => storageError
});
import { spawn as spawn2 } from "node:child_process";
import { chmod, mkdir, open as open2, rename as rename3, rm as rm3, stat as stat3 } from "node:fs/promises";
import { homedir } from "node:os";
import { Readable } from "node:stream";
var STDERR_TAIL_LIMIT = 8192;
function spawnRunProcess() {
  return (request) => new Promise((resolve) => {
    let child;
    try {
      child = spawn2(request.command, request.args, {
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true
      });
    } catch (error) {
      resolve({
        code: null,
        signal: null,
        stdout: "",
        stderrTail: "",
        spawnError: error instanceof Error ? error.message : "spawn failed"
      });
      return;
    }
    const streaming = typeof request.onStdoutLine === "function";
    let stdout = "";
    let pending = "";
    let stderrPending = "";
    let outputTruncated = false;
    let stoppedEarly = false;
    let stderrTail = "";
    let settled = false;
    let timedOut = false;
    const timer = request.timeoutMs && request.timeoutMs > 0 ? setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, request.timeoutMs) : void 0;
    const emit = (line, callback) => {
      if (stoppedEarly)
        return;
      if (request.maxLineChars && line.length > request.maxLineChars) {
        outputTruncated = true;
        stoppedEarly = true;
      } else if (callback(line.replace(/\r$/, "")) === false) {
        stoppedEarly = true;
      }
      if (stoppedEarly)
        child.kill("SIGKILL");
    };
    const lines = (previous, chunk, callback) => {
      if (stoppedEarly)
        return "";
      const text2 = previous + chunk;
      let start = 0;
      for (let end = text2.indexOf("\n"); end >= 0; end = text2.indexOf("\n", start)) {
        emit(text2.slice(start, end), callback);
        start = end + 1;
        if (stoppedEarly)
          return "";
      }
      const rest = text2.slice(start);
      if (request.maxLineChars && rest.length > request.maxLineChars) {
        outputTruncated = true;
        stoppedEarly = true;
        child.kill("SIGKILL");
        return "";
      }
      return rest;
    };
    child.stdout?.setEncoding("utf8");
    child.stdout?.on("data", (chunk) => {
      if (!streaming) {
        stdout += chunk;
        return;
      }
      pending = lines(pending, chunk, request.onStdoutLine);
    });
    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", (chunk) => {
      if (request.onStderrLine)
        stderrPending = lines(stderrPending, chunk, request.onStderrLine);
      else
        stderrTail = (stderrTail + chunk).slice(-STDERR_TAIL_LIMIT);
    });
    const settle = (result) => {
      if (settled)
        return;
      settled = true;
      if (timer)
        clearTimeout(timer);
      if (streaming && pending.length > 0) {
        emit(pending, request.onStdoutLine);
        pending = "";
      }
      if (request.onStderrLine && stderrPending)
        emit(stderrPending, request.onStderrLine);
      resolve({ ...result, outputTruncated, stoppedEarly });
    };
    child.on("error", (error) => {
      settle({
        code: null,
        signal: null,
        stdout,
        stderrTail,
        spawnError: error instanceof Error ? error.message : "spawn failed"
      });
    });
    child.on("close", (code, signal) => {
      settle({ code, signal, stdout, stderrTail, timedOut });
    });
  });
}
var SIGNED_PUT_IDLE_MS = 10 * 6e4;
var SIGNED_PUT_ANSWER_MS = 30 * 6e4;
function signedPutDispatcher(timeouts = { headersTimeout: 0, bodyTimeout: 0 }) {
  const base = globalThis[/* @__PURE__ */ Symbol.for("undici.globalDispatcher.1")];
  if (typeof base?.dispatch !== "function")
    return void 0;
  return { dispatch: (options, handler) => base.dispatch({ ...options, ...timeouts }, handler) };
}
function stalled(code) {
  return Object.assign(new Error(code === "UPLOAD_STALLED" ? "No upload bytes moved." : "Storage did not answer the upload."), { code });
}
var STORAGE_ERROR_BYTES = 8 * 1024;
var XML_ENTITIES = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };
function storageError(text2) {
  const field = (name) => new RegExp("<".concat(name, ">([^<]{1,2000})</").concat(name, ">")).exec(text2)?.[1]?.replace(/&(lt|gt|amp|quot|apos);/g, (_entity, name2) => XML_ENTITIES[name2] ?? "").replace(/\s+/g, " ").trim();
  const code = field("Code");
  const message = field("Message");
  const cleaned = message === void 0 ? "" : redactTextForSurface(message, "storage_error").replace(/\bhttps?:\/\/\S+/gi, "[url]").replace(/\.$/, "");
  return {
    ...code && /^[A-Za-z][A-Za-z0-9.]{0,63}$/.test(code) ? { errorCode: code } : {},
    ...cleaned ? { errorMessage: cleaned.length > 300 ? "".concat(cleaned.slice(0, 300), "\u2026") : cleaned } : {}
  };
}
async function readStorageError(response) {
  const reader = response.body?.getReader();
  if (!reader)
    return {};
  const parts = [];
  let size = 0;
  try {
    while (size < STORAGE_ERROR_BYTES) {
      const { done, value } = await reader.read();
      if (done)
        break;
      parts.push(value);
      size += value.byteLength;
    }
  } catch {
    return {};
  } finally {
    await reader.cancel().catch(() => void 0);
  }
  return storageError(Buffer.concat(parts).subarray(0, STORAGE_ERROR_BYTES).toString("utf8"));
}
function fetchSignedRawPut(fetchImpl = fetch) {
  return async (request) => {
    const source = request.body;
    const controller = new AbortController();
    let timer;
    let finished = false;
    const arm = (ms, code) => {
      clearTimeout(timer);
      if (finished)
        return;
      timer = setTimeout(() => controller.abort(stalled(code)), ms);
      timer.unref?.();
    };
    const chunks = source instanceof Uint8Array ? (function* () {
      for (let offset = 0; offset < source.byteLength; offset += 256 * 1024) {
        yield source.subarray(offset, Math.min(offset + 256 * 1024, source.byteLength));
      }
    })() : source;
    const watched = (async function* () {
      for await (const chunk of chunks) {
        arm(SIGNED_PUT_IDLE_MS, "UPLOAD_STALLED");
        yield chunk;
      }
      arm(SIGNED_PUT_ANSWER_MS, "UPLOAD_UNANSWERED");
    })();
    const body = Readable.from(watched, { objectMode: false, highWaterMark: 256 * 1024 });
    try {
      if (request.expiresAt !== void 0 && request.expiresAt <= Date.now())
        throw new Error("Media upload session expired.");
      arm(SIGNED_PUT_IDLE_MS, "UPLOAD_STALLED");
      const dispatcher = signedPutDispatcher();
      const response = await fetchImpl(request.url, {
        method: request.method,
        headers: { "user-agent": USER_AGENT, ...request.headers },
        body,
        credentials: request.credentials,
        redirect: request.redirect,
        signal: controller.signal,
        duplex: "half",
        ...dispatcher ? { dispatcher } : {}
      });
      if (response.status >= 200 && response.status < 300) {
        await response.body?.cancel();
        return { status: response.status };
      }
      arm(SIGNED_PUT_IDLE_MS, "UPLOAD_STALLED");
      return { status: response.status, ...await readStorageError(response) };
    } catch (error) {
      throw controller.signal.aborted && controller.signal.reason instanceof Error ? controller.signal.reason : error;
    } finally {
      finished = true;
      clearTimeout(timer);
      body.destroy();
      if (source instanceof Readable)
        source.destroy();
    }
  };
}
function processRuntime() {
  const settings = processSettings();
  return {
    argv: process.argv.slice(2),
    stdin: process.stdin,
    isStdinTty: () => process.stdin.isTTY === true,
    settings,
    stdout: process.stdout,
    stderr: process.stderr,
    now: () => /* @__PURE__ */ new Date(),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    homedir,
    cwd: () => process.cwd(),
    signedRawPut: fetchSignedRawPut(),
    openUrl: openExternalUrl,
    runProcess: spawnRunProcess(),
    isStderrTty: () => process.stderr.isTTY === true,
    fs: {
      mkdir,
      open: open2,
      rename: rename3,
      rm: rm3,
      chmod,
      stat: stat3,
      homedir,
      settings
    }
  };
}

// dist/oauth-session.js
var oauth_session_exports = {};
__export(oauth_session_exports, {
  ACCESS_RENEW_MARGIN_S: () => ACCESS_RENEW_MARGIN_S,
  OAuthSession: () => OAuthSession,
  REFRESH_EXPIRY_WARNINGS_DAYS: () => REFRESH_EXPIRY_WARNINGS_DAYS,
  isSessionEnded: () => isSessionEnded,
  placeAccessToken: () => placeAccessToken,
  refreshExpiryDays: () => refreshExpiryDays,
  withoutSession: () => withoutSession
});
import { createHash as createHash5 } from "node:crypto";
var ACCESS_RENEW_MARGIN_S = 120;
var REFRESH_EXPIRY_WARNINGS_DAYS = [30, 7];
function digest(value) {
  return createHash5("sha256").update("screenrig/cli-oauth/v1\0").update(value).digest("hex");
}
function isSessionEnded(err) {
  return err instanceof CliError && err.problem.code === "session_ended";
}
function placeAccessToken(file, accessToken, scope) {
  const claims = accessClaims(accessToken);
  const next = {
    ...file,
    token: accessToken,
    token_projects: claims?.projects ? Object.keys(claims.projects) : claims?.prj ? [claims.prj] : []
  };
  if (!next.project_id && next.token_projects?.length === 1)
    next.project_id = next.token_projects[0];
  if (next.projects)
    next.projects = Object.fromEntries(Object.entries(next.projects).map(([id, slot]) => {
      const { token: _token, ...state } = slot;
      return [id, state];
    }));
  delete next.identity_token;
  if (scope.includes(SCOPE_IDENTITY))
    next.identity_token = accessToken;
  return next;
}
function withoutSession(file) {
  const { oauth: _grant, login: _login, ...rest } = file;
  const next = { ...rest };
  if (isSessionJwt(next.token))
    delete next.token;
  delete next.token_projects;
  if (isSessionJwt(next.identity_token))
    delete next.identity_token;
  if (next.projects) {
    next.projects = Object.fromEntries(Object.entries(next.projects).map(([id, slot]) => {
      if (!isSessionJwt(slot?.token))
        return [id, slot];
      const { token: _token, ...kept } = slot;
      return [id, kept];
    }));
  }
  return next;
}
var OAuthSession = class {
  configPath;
  apiUrl;
  runtime;
  service;
  client;
  /** A service client's token lives only in memory; it is minted again rather than refreshed. */
  serviceAccess;
  constructor(configPath, apiUrl, transport, runtime, service) {
    this.configPath = configPath;
    this.apiUrl = apiUrl;
    this.runtime = runtime;
    this.service = service;
    this.client = new OAuthClient(apiUrl, transport, service);
  }
  get serviceMode() {
    return this.service !== void 0;
  }
  /** The service token, minted when there is none or it is about to expire, or when the API refused it. */
  async serviceToken(rejected) {
    const claims = accessClaims(this.serviceAccess);
    if (this.serviceAccess && this.serviceAccess !== rejected && claims && claims.exp - this.nowMs() / 1e3 > ACCESS_RENEW_MARGIN_S) {
      return this.serviceAccess;
    }
    const tokens = await this.client.clientCredentials();
    this.serviceAccess = tokens.accessToken;
    await this.locked(async () => {
      const current = await this.read() ?? { api_url: this.apiUrl };
      await this.write(placeAccessToken(current, tokens.accessToken, []));
    });
    return tokens.accessToken;
  }
  get oauth() {
    return this.client;
  }
  nowMs() {
    return this.runtime.now().getTime();
  }
  read() {
    return readConfigFile(this.configPath, this.runtime.fs);
  }
  write(config) {
    return writeConfigAtomic(this.configPath, { ...config, updated_at: this.runtime.now().toISOString() }, this.runtime.fs);
  }
  locked(action) {
    return withConfigLock(this.configPath, this.runtime.fs, { sleep: this.runtime.sleep, now: () => this.nowMs() }, action);
  }
  /** Renew one current token without changing its subset for the command's selection. */
  async prepare(resolved, _options = {}) {
    if (this.service) {
      const token2 = await this.serviceToken();
      const project = accessClaims(token2)?.prj;
      if (resolved.projectId && project !== resolved.projectId) {
        throw configError("This service client belongs to another project than --project-id names. Nothing else was sent.");
      }
      return { ...resolved, token: token2, ...project ? { projectId: project } : {} };
    }
    const file = await this.read();
    if (!file?.oauth)
      return resolved;
    const token = await this.accessFor(void 0);
    if (!token)
      return resolved;
    const claims = accessClaims(token);
    return { ...resolved, token, ...claims?.scope.includes(SCOPE_IDENTITY) ? { identityToken: token } : {} };
  }
  /** An access token carrying identity scope, renewed when needed; undefined when the grant has no identity access. */
  async identityToken() {
    if (this.service)
      return void 0;
    const file = await this.read();
    if (!file?.oauth?.identity)
      return void 0;
    return this.accessFor(void 0);
  }
  /** ApiClient hook for a 401 on an access token: an invalid_token refusal renews the token once. */
  async renewRejected(token, invalidToken = true) {
    if (this.service)
      return invalidToken ? this.serviceToken(token) : void 0;
    const claims = accessClaims(token);
    if (!claims?.sid)
      return void 0;
    return invalidToken ? this.accessFor(void 0, token) : void 0;
  }
  /**
   * The current access token, independent of project selection,
   * renewed under the lock. The holder re-reads the config first: another
   * process may have refreshed already, and then nothing is sent.
   */
  async accessFor(_projectId, rejected) {
    if (this.service)
      return this.serviceToken(rejected);
    const stored = (file) => {
      const token = file.token ?? file.identity_token;
      const claims = accessClaims(token);
      return token && token !== rejected && claims && claims.exp - this.nowMs() / 1e3 > ACCESS_RENEW_MARGIN_S ? token : void 0;
    };
    const unlocked = await this.read();
    if (!unlocked?.oauth)
      return void 0;
    const ready = stored(unlocked);
    if (ready)
      return ready;
    await this.client.ready();
    return this.locked(async () => {
      const file = await this.read();
      const grant = file?.oauth;
      if (!file || !grant)
        return void 0;
      return stored(file) ?? this.refreshLocked(file, grant);
    });
  }
  async refreshLocked(file, grant, projects, recoveredExpiredAccess = false) {
    if (grant.client_id !== "screenrig-cli")
      throw configError("The stored refresh family belongs to another client. Sign in with this CLI.");
    const from = digest(grant.refresh_token);
    let pending = grant.refresh_request;
    if (!pending || pending.from !== from) {
      const claims2 = accessClaims(file.token ?? file.identity_token);
      const selected = projects ?? file.token_projects ?? (claims2?.projects ? Object.keys(claims2.projects) : claims2?.prj ? [claims2.prj] : void 0);
      pending = { request_id: newOAuthRequestId(), from, started_at: this.runtime.now().toISOString(), ...selected ? { projects: selected } : {} };
      await this.write({ ...file, oauth: { ...grant, refresh_request: pending } });
    }
    let tokens;
    try {
      tokens = await this.client.refresh(grant.refresh_token, { requestId: pending.request_id, ...pending.projects ? { projects: pending.projects } : {} });
    } catch (err) {
      if (isSessionEnded(err)) {
        const current2 = await this.read() ?? file;
        await this.write({ ...withoutSession(current2), signed_out_at: this.runtime.now().toISOString() });
      }
      if (err instanceof CliError && !isSessionEnded(err) && err.problem.status >= 400 && err.problem.status < 500 && ![408, 429].includes(err.problem.status)) {
        const { refresh_request: _refused, ...kept } = grant;
        await this.write({ ...file, oauth: kept });
      }
      throw err;
    }
    const current = await this.read() ?? file;
    if (current.oauth?.refresh_token !== grant.refresh_token) {
      throw configError("The stored sign-in changed during a refresh. Run the command again.");
    }
    const { refresh_request: _done, ...settled } = grant;
    const next = placeAccessToken(current, tokens.accessToken, tokens.scope);
    const updated = {
      ...next,
      oauth: {
        ...settled,
        refresh_token: tokens.refreshToken ?? grant.refresh_token,
        ...tokens.refreshExpiresAt !== void 0 ? { refresh_expires_at: tokens.refreshExpiresAt } : {},
        identity: Boolean(grant.identity || tokens.scope.includes(SCOPE_IDENTITY))
      }
    };
    await this.write(updated);
    const claims = accessClaims(tokens.accessToken);
    if (!claims || claims.exp - this.nowMs() / 1e3 <= ACCESS_RENEW_MARGIN_S) {
      if (recoveredExpiredAccess) {
        throw new CliError(makeProblem("unexpected_response", "Expired access token", 502, "The server returned expired access tokens twice. The sign-in and latest refresh token were preserved; retry the command."), ExitCode.Server);
      }
      return this.refreshLocked(updated, updated.oauth, projects, true);
    }
    return tokens.accessToken;
  }
  /** Replace the token subset explicitly; directory memberships never expand it implicitly. */
  async selectProjects(projects) {
    if (!projects.length || projects.length > 64 || new Set(projects).size !== projects.length)
      throw configError("Select 1\u201364 distinct project IDs.");
    await this.client.ready();
    return this.locked(async () => {
      const file = await this.read();
      if (!file?.oauth)
        throw configError("Sign in before selecting token projects.");
      if (file.oauth.refresh_request) {
        const pendingProjects = file.oauth.refresh_request.projects;
        const token = await this.refreshLocked(file, file.oauth);
        if (pendingProjects && JSON.stringify([...pendingProjects].sort()) === JSON.stringify([...projects].sort()))
          return token;
        const settled = await this.read();
        return this.refreshLocked(settled, settled.oauth, projects);
      }
      return this.refreshLocked(file, file.oauth, projects);
    });
  }
  /**
   * RFC 7009 revocation of the refresh token, which revokes the grant, then
   * the grant and its access tokens leave the config. A failure that might
   * not have reached the server keeps them.
   */
  async logout() {
    const file = await this.read();
    const grant = file?.oauth;
    if (!grant) {
      if (file?.login)
        await this.locked(async () => {
          const current = await this.read();
          if (current?.login) {
            const { login: _pending, ...rest } = current;
            await this.write(rest);
          }
        });
      return { revoked: false };
    }
    await this.client.revoke(grant.refresh_token);
    await this.locked(async () => {
      const current = await this.read();
      if (!current)
        return;
      await this.write({ ...withoutSession(current), signed_out_at: this.runtime.now().toISOString() });
    });
    return { revoked: true };
  }
};
function refreshExpiryDays(grant, now) {
  if (!grant?.refresh_expires_at)
    return void 0;
  const days = Math.floor((grant.refresh_expires_at * 1e3 - now.getTime()) / 864e5);
  return days <= REFRESH_EXPIRY_WARNINGS_DAYS[0] ? Math.max(days, 0) : void 0;
}

// dist/transport/http.js
var http_exports = {};
__export(http_exports, {
  FetchTransport: () => FetchTransport
});
function fetchFailure(err, fallback) {
  if (!(err instanceof Error))
    return redactTextForSurface(fallback, "transport_error");
  const cause = err.cause;
  const code = cause && typeof cause === "object" ? cause.code : void 0;
  const causeMessage = cause instanceof Error ? cause.message : void 0;
  const detail = [typeof code === "string" ? code : void 0, causeMessage && causeMessage !== code ? causeMessage : void 0].filter(Boolean).join(": ");
  return redactTextForSurface(detail && !err.message.includes(detail) ? "".concat(err.message, " (").concat(detail, ")") : err.message || fallback, "transport_error");
}
function headerMap(headers) {
  const out = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}
function decodeTextBody(text2, contentType) {
  if (text2 && (contentType.includes("json") || text2.startsWith("{") || text2.startsWith("["))) {
    try {
      return JSON.parse(text2);
    } catch {
      return text2;
    }
  }
  return text2 || void 0;
}
function buildUrl(base, path5, query, repeated) {
  const url = new URL(path5, base.endsWith("/") ? base : "".concat(base, "/"));
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== void 0 && value !== "") {
        url.searchParams.set(key, value);
      }
    }
  }
  if (repeated) {
    for (const [key, values] of Object.entries(repeated)) {
      for (const value of values)
        url.searchParams.append(key, value);
    }
  }
  return url.toString();
}
function carriesCredential(req, headers) {
  return req.credential === true || headers.authorization !== void 0;
}
function redirectRefused(req, status) {
  return new CliError(makeProblem("credential_redirect_refused", "Redirect refused", status, redactTextForSurface("The API answered ".concat(req.method, " ").concat(req.path, " with a redirect (HTTP ").concat(status, "). The CLI never follows a redirect with a credential, so nothing was sent onward."), "transport_error"), {
    request_id: req.headers?.["x-request-id"],
    hint: "Check the API origin with screenrig doctor. A proxy in front of the API may be redirecting requests."
  }), ExitCode.Unexpected);
}
var FetchTransport = class {
  apiUrl;
  token;
  fetchImpl;
  constructor(apiUrl, token, fetchImpl = fetch) {
    this.apiUrl = apiUrl;
    this.token = token;
    this.fetchImpl = fetchImpl;
  }
  headers(req) {
    const headers = {
      "user-agent": USER_AGENT,
      accept: req.binary ? "image/webp" : req.json === false ? "*/*" : "application/json",
      ...req.headers
    };
    if (this.token && !headers.authorization) {
      headers.authorization = "Bearer ".concat(this.token);
    }
    if (req.body !== void 0 && headers["content-type"] === void 0) {
      headers["content-type"] = req.body instanceof Uint8Array ? "application/octet-stream" : "application/json";
    }
    return headers;
  }
  serialize(body) {
    if (body === void 0) {
      return void 0;
    }
    if (body instanceof Uint8Array) {
      return Buffer.from(body);
    }
    if (typeof body === "string") {
      return body;
    }
    return JSON.stringify(body);
  }
  async request(req) {
    const controller = new AbortController();
    const signal = req.signal ? AbortSignal.any([req.signal, controller.signal]) : controller.signal;
    const timer = req.timeout_ms && req.timeout_ms > 0 ? setTimeout(() => controller.abort(), req.timeout_ms) : void 0;
    const requestHeaders = this.headers(req);
    const manual = carriesCredential(req, requestHeaders);
    try {
      const response = await this.fetchImpl(buildUrl(this.apiUrl, req.path, req.query, req.queryRepeated), {
        method: req.method,
        headers: requestHeaders,
        body: this.serialize(req.body),
        signal,
        redirect: manual ? "manual" : "follow"
      });
      if (manual && response.status >= 300 && response.status < 400) {
        await response.body?.cancel().catch(() => void 0);
        throw redirectRefused(req, response.status);
      }
      const headers = headerMap(response.headers);
      if (req.binary) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (response.status >= 400) {
          const text3 = new TextDecoder().decode(bytes);
          return { status: response.status, headers, body: decodeTextBody(text3, headers["content-type"] ?? ""), rawText: text3 };
        }
        return { status: response.status, headers, body: bytes };
      }
      const text2 = await response.text();
      return { status: response.status, headers, body: decodeTextBody(text2, headers["content-type"] ?? ""), rawText: text2 };
    } catch (err) {
      if (err instanceof CliError)
        throw err;
      if (signal.aborted || err.name === "AbortError") {
        throw timeoutError("API request timed out", req.headers?.["x-request-id"]);
      }
      throw networkError(fetchFailure(err, "API request failed"), req.headers?.["x-request-id"]);
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }
  async stream(req) {
    let response;
    const streamHeaders = { ...this.headers(req), accept: "text/event-stream" };
    const manual = carriesCredential(req, streamHeaders);
    try {
      response = await this.fetchImpl(buildUrl(this.apiUrl, req.path, req.query, req.queryRepeated), {
        method: req.method,
        headers: streamHeaders,
        signal: req.signal,
        redirect: manual ? "manual" : "follow"
      });
    } catch (err) {
      if (err.name === "AbortError") {
        throw timeoutError("SSE connection timed out", req.headers?.["x-request-id"]);
      }
      throw networkError(fetchFailure(err, "SSE connection failed"), req.headers?.["x-request-id"]);
    }
    if (manual && response.status >= 300 && response.status < 400) {
      await response.body?.cancel().catch(() => void 0);
      throw redirectRefused(req, response.status);
    }
    if (!response.ok || !response.body) {
      const text2 = await response.text();
      let body = text2;
      try {
        body = JSON.parse(text2);
      } catch {
      }
      const problem = normalizeProblem(body, {
        status: response.status,
        request_id: response.headers.get("x-request-id") ?? req.headers?.["x-request-id"],
        bodyText: text2
      });
      throw new CliError(withRetryAfter(problem, parseRetryAfter(response.headers.get("retry-after") ?? void 0, Date.now())));
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const requestId = req.headers?.["x-request-id"];
    return {
      async *[Symbol.asyncIterator]() {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              break;
            }
            yield decoder.decode(value, { stream: true });
          }
        } catch (err) {
          if (err.name === "AbortError") {
            throw err;
          }
          throw networkError(fetchFailure(err, "SSE stream failed"), requestId);
        } finally {
          try {
            await reader.cancel();
          } catch {
          }
          reader.releaseLock();
        }
      }
    };
  }
  async download(req) {
    const controller = new AbortController();
    const signal = req.signal ? AbortSignal.any([req.signal, controller.signal]) : controller.signal;
    const what = req.label ?? "Media download";
    const idleMs = req.idle_timeout_ms && req.idle_timeout_ms > 0 ? req.idle_timeout_ms : void 0;
    let timer = req.timeout_ms && req.timeout_ms > 0 ? setTimeout(() => controller.abort(), req.timeout_ms) : void 0;
    let idleTimer = idleMs ? setTimeout(() => controller.abort(), idleMs) : void 0;
    const touch = () => {
      if (!idleMs)
        return;
      if (idleTimer)
        clearTimeout(idleTimer);
      idleTimer = setTimeout(() => controller.abort(), idleMs);
    };
    const clearTimers = () => {
      if (timer)
        clearTimeout(timer);
      if (idleTimer)
        clearTimeout(idleTimer);
      timer = void 0;
      idleTimer = void 0;
    };
    let response;
    const downloadHeaders = { ...this.headers(req), accept: "*/*" };
    const manual = carriesCredential(req, downloadHeaders);
    try {
      response = await this.fetchImpl(buildUrl(this.apiUrl, req.path, req.query, req.queryRepeated), {
        method: req.method,
        headers: downloadHeaders,
        signal,
        redirect: manual ? "manual" : "follow"
      });
    } catch (err) {
      clearTimers();
      if (signal.aborted || err.name === "AbortError") {
        throw timeoutError("".concat(what, " timed out"), req.headers?.["x-request-id"]);
      }
      throw networkError(fetchFailure(err, "".concat(what, " failed")), req.headers?.["x-request-id"]);
    }
    if (manual && response.status >= 300 && response.status < 400) {
      clearTimers();
      await response.body?.cancel().catch(() => void 0);
      throw redirectRefused(req, response.status);
    }
    touch();
    const headers = headerMap(response.headers);
    if (response.status >= 400) {
      try {
        const text2 = await response.text();
        return {
          status: response.status,
          headers,
          problem: decodeTextBody(text2, headers["content-type"] ?? ""),
          rawText: text2
        };
      } catch (err) {
        if (signal.aborted || err.name === "AbortError") {
          throw timeoutError("".concat(what, " timed out"), req.headers?.["x-request-id"]);
        }
        throw networkError(fetchFailure(err, "".concat(what, " failed")), req.headers?.["x-request-id"]);
      } finally {
        clearTimers();
      }
    }
    if (!response.body) {
      clearTimers();
      return { status: response.status, headers };
    }
    const reader = response.body.getReader();
    const requestId = req.headers?.["x-request-id"];
    const onAbort = () => {
      void reader.cancel().catch(() => void 0);
    };
    signal.addEventListener("abort", onAbort, { once: true });
    let released = false;
    const cancel = async () => {
      if (released)
        return;
      released = true;
      clearTimers();
      signal.removeEventListener("abort", onAbort);
      try {
        await reader.cancel();
      } catch {
      }
      reader.releaseLock();
    };
    const body = {
      cancel,
      async *[Symbol.asyncIterator]() {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              if (signal.aborted)
                throw new DOMException("aborted", "AbortError");
              break;
            }
            touch();
            yield value;
          }
        } catch (err) {
          if (signal.aborted || err.name === "AbortError")
            throw timeoutError("".concat(what, " timed out"), requestId);
          throw networkError(fetchFailure(err, "".concat(what, " stream failed")), requestId);
        } finally {
          await cancel();
        }
      }
    };
    return { status: response.status, headers, body };
  }
};

// dist/media/webp.js
var webp_exports = {};
__export(webp_exports, {
  readWebpContainer: () => readWebpContainer
});
var RIFF = 1380533830;
var WEBP = 1464156752;
function readWebpContainer(bytes) {
  if (bytes.length < 16) {
    return void 0;
  }
  if (bytes.readUInt32BE(0) !== RIFF || bytes.readUInt32BE(8) !== WEBP) {
    return void 0;
  }
  let offset = 12;
  let result = { animated: false, width: 0, height: 0, lossless: false };
  while (offset + 8 <= bytes.length) {
    const id = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const payload = offset + 8;
    if (size > bytes.length - payload) {
      break;
    }
    if (id === "VP8X" && size >= 10) {
      const flags = bytes.readUInt8(payload);
      result = {
        ...result,
        animated: (flags & 2) !== 0,
        width: bytes.readUIntLE(payload + 4, 3) + 1,
        height: bytes.readUIntLE(payload + 7, 3) + 1
      };
    } else if (id === "VP8L") {
      result.lossless = true;
      if (result.width === 0 && size >= 5 && bytes.readUInt8(payload) === 47) {
        const bits = bytes.readUInt32LE(payload + 1);
        result.width = (bits & 16383) + 1;
        result.height = (bits >> 14 & 16383) + 1;
      }
    } else if (id === "VP8 " && size >= 10 && result.width === 0) {
      const start = payload + 3;
      if (bytes.readUInt8(start) === 157 && bytes.readUInt8(start + 1) === 1 && bytes.readUInt8(start + 2) === 42) {
        result.width = bytes.readUInt16LE(start + 3) & 16383;
        result.height = bytes.readUInt16LE(start + 5) & 16383;
      }
    }
    offset = payload + size + size % 2;
  }
  return result;
}

// dist/media/video-profile.js
var video_profile_exports = {};
__export(video_profile_exports, {
  DEFAULT_MAX_FPS: () => DEFAULT_MAX_FPS,
  MAX_VIDEO_EDGE: () => MAX_VIDEO_EDGE,
  MAX_VIDEO_PIXELS: () => MAX_VIDEO_PIXELS,
  SIGNAGE_PRESETS: () => SIGNAGE_PRESETS,
  boundedVideoSize: () => boundedVideoSize,
  planVideoDelivery: () => planVideoDelivery,
  validateVideoOutput: () => validateVideoOutput,
  videoBounds: () => videoBounds,
  videoLevel: () => videoLevel
});
var SIGNAGE_PRESETS = ["signage-1080p30", "signage-1080p60", "signage-4k30"];
var AVC_LEVELS = [
  { name: "4.2", id: 42, frame: 8704, rate: 522240, dpb: 34816 },
  { name: "5.1", id: 51, frame: 36864, rate: 983040, dpb: 184320 },
  { name: "5.2", id: 52, frame: 36864, rate: 2073600, dpb: 184320 }
];
var HEVC_LEVELS = [
  { name: "4.1", id: 123, frame: 2228224, rate: 133693440 },
  { name: "5.1", id: 153, frame: 8912896, rate: 534773760 },
  { name: "5.2", id: 156, frame: 8912896, rate: 1069547520 }
];
var MAX_VIDEO_PIXELS = 3840 * 2160;
var MAX_VIDEO_EDGE = 3840;
var DEFAULT_MAX_FPS = 30;
var DEFAULT_BOX = { longEdge: 1920, shortEdge: 1080, pixels: 1920 * 1080 };
var PRESETS = {
  "signage-1080p30": { ...DEFAULT_BOX, fps: 30 },
  "signage-1080p60": { ...DEFAULT_BOX, fps: 60 },
  "signage-4k30": { longEdge: 3840, shortEdge: 2160, pixels: MAX_VIDEO_PIXELS, fps: 30 }
};
function videoBounds(options) {
  if (options.preset) {
    const preset = PRESETS[options.preset];
    const edge = options.maxEdge ?? MAX_VIDEO_EDGE;
    return {
      longEdge: Math.min(edge, preset.longEdge),
      shortEdge: Math.min(edge, preset.shortEdge),
      pixels: preset.pixels,
      fps: Math.min(options.maxFps ?? preset.fps, preset.fps)
    };
  }
  const box = options.maxEdge === void 0 ? DEFAULT_BOX : { longEdge: options.maxEdge, shortEdge: options.maxEdge, pixels: MAX_VIDEO_PIXELS };
  return { ...box, fps: options.maxFps ?? DEFAULT_MAX_FPS };
}
function boundedVideoSize(width, height, options) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2) {
    throw usageError("Video dimensions must be at least 2 pixels on each edge.");
  }
  const bounds = videoBounds(options);
  const scale = Math.min(1, bounds.longEdge / Math.max(width, height), bounds.shortEdge / Math.min(width, height), Math.sqrt(bounds.pixels / width / height));
  const result = { width: Math.floor(width * scale / 2) * 2, height: Math.floor(height * scale / 2) * 2 };
  if (result.width < 2 || result.height < 2)
    throw usageError("Video aspect ratio cannot fit the delivery bounds without upscaling.");
  return result;
}
function videoLevel(codec, width, height, fps) {
  if (!(fps > 0) || !Number.isFinite(fps))
    throw usageError("Video frame rate must be finite and positive.");
  const mbWidth = Math.ceil(width / 16);
  const mbHeight = Math.ceil(height / 16);
  const frame = codec === "h264" ? mbWidth * mbHeight : width * height;
  const level = codec === "h264" ? AVC_LEVELS.find((entry2) => frame <= entry2.frame && frame * fps <= entry2.rate && mbWidth * mbWidth <= 8 * entry2.frame && mbHeight * mbHeight <= 8 * entry2.frame && frame * 4 <= entry2.dpb) : HEVC_LEVELS.find((entry2) => frame <= entry2.frame && frame * fps <= entry2.rate && width * width <= 8 * entry2.frame && height * height <= 8 * entry2.frame);
  if (!level)
    throw usageError("Video dimensions and frame rate exceed the supported codec levels; lower --max-edge or --max-fps.");
  return { level: level.name, levelId: level.id };
}
function planVideoDelivery(probe, options) {
  const size = boundedVideoSize(probe.displayWidth, probe.displayHeight, options);
  const fps = videoBounds(options).fps;
  return { ...size, fps, ...videoLevel(options.codec, size.width, size.height, fps), audio: probe.hasAudio && !options.noAudio };
}
function validateVideoOutput(probe, delivery, options) {
  const errors = [];
  const bounds = videoBounds(options);
  if (!probe.hasVideo || probe.videoStreams !== 1 || probe.codec !== options.codec || !probe.formatNames.includes("mp4"))
    errors.push("codec/container");
  if (probe.profile !== (options.codec === "h264" ? "high" : "main") || probe.level !== delivery.levelId || probe.codecTag !== (options.codec === "h264" ? "avc1" : "hvc1"))
    errors.push("profile/level");
  if (probe.pixelFormat !== "yuv420p" || probe.fieldOrder !== "progressive" && !(options.codec === "hevc" && ["", "unknown"].includes(probe.fieldOrder)))
    errors.push("pixel format/progressive scan");
  const { codedWidth: width, codedHeight: height } = probe;
  if (width < 2 || height < 2 || width % 2 || height % 2 || width !== delivery.width || height !== delivery.height || Math.max(width, height) > bounds.longEdge || Math.min(width, height) > bounds.shortEdge || width * height > bounds.pixels || probe.rotationDegrees !== 0)
    errors.push("dimensions");
  if (!(probe.fps > 0) || Math.abs(probe.fps - delivery.fps) > 2e-3 || probe.fps > bounds.fps + 2e-3)
    errors.push("frame rate");
  if (probe.colorTransfer !== "bt709" || probe.colorPrimaries !== "bt709" || probe.colorSpace !== "bt709" || probe.colorRange !== "tv")
    errors.push("color space");
  if (delivery.audio ? probe.audioStreams !== 1 || probe.audioCodec !== "aac" || probe.audioSampleRate !== 48e3 || probe.audioChannels !== 2 : probe.hasAudio)
    errors.push("audio");
  if (errors.length)
    throw usageError("Encoded video failed delivery validation (".concat(errors.join(", "), "); no upload was started."));
}

export {
  OAUTH_CLIENT_ID,
  SCOPE_IDENTITY,
  ACCESS_LEVELS,
  accessLabel,
  accessFromScope,
  isSessionJwt,
  accessClaims,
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
  CONTEXT_TYPES,
  contextType,
  contextTarget,
  contextRevision,
  ContextApi,
  CREATE_CONTEXT_FLAGS,
  SET_CONTEXT_FLAGS,
  readContextText,
  contextBody,
  applicationContextHeaders,
  liftContextWarnings,
  contextSectionLines,
  withoutContextMembers,
  contextAnswerLines,
  contextListLines,
  contextHistoryLines,
  selfContextField,
  selfContextLines,
  object_context_exports,
  defaultConfigPath,
  readConfigFile,
  preserveLogSocket,
  writeConfigAtomic,
  reclaimDirectoryLock,
  withConfigLock,
  isRetiredCredential,
  resolveConfig,
  sameCredential,
  hasToken,
  describeTokenPresence,
  config_exports,
  projectConfigFor,
  withProjectConfig,
  assertProjectCredential,
  selectProject,
  project_state_exports,
  resultContext,
  clearResultContext,
  formatResultContext,
  setResultContext,
  projectName,
  validateProjectContext,
  contextFromProject,
  cacheProjectContexts,
  project_context_exports,
  projectRequest,
  projectStreamQuery,
  project_routing_exports,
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
  PLAYBACK_CSV_IDLE_TIMEOUT_MS,
  PLAYS_SETTLE_MS,
  isoUtc,
  playsInstant,
  playsInstantOption,
  playsRange,
  playsCursor,
  playsLimit,
  csvRecord,
  csvByteStream,
  CsvStreamFailure,
  requireCsvResponse,
  unusedPath,
  writeCsvFile,
  writeCsvStdout,
  playbackExportBudget,
  playback_export_exports,
  SERIES_PAGE_SIZE,
  HEALTH_DEFAULT_WINDOW_MS,
  PRESENCE_DEFAULT_WINDOW_MS,
  HEALTH_RAW_MAX_DAYS,
  HEALTH_HOURLY_MAX_DAYS,
  PRESENCE_MAX_DAYS,
  UPTIME_MAX_DAYS,
  seriesWindow,
  series_exports,
  successEnvelope,
  errorEnvelope,
  envelope_exports,
  reportFormat,
  wantsReportFile,
  downloadToFile,
  downloadReportFile,
  reportFileResult,
  report_export_exports,
  playlistWarningItems,
  playlistWarnings,
  playlistAnswerWarnings,
  withoutAnswerWarnings,
  hasFramingRefusal,
  playlist_warnings_exports,
  WriteRecovery,
  manageWriteRecovery,
  write_recovery_exports,
  memoryConfigFs,
  memory_config_exports,
  openExternalUrl,
  open_url_exports,
  SIGNED_PUT_IDLE_MS,
  SIGNED_PUT_ANSWER_MS,
  fetchSignedRawPut,
  processRuntime,
  runtime_exports,
  placeAccessToken,
  OAuthSession,
  refreshExpiryDays,
  oauth_session_exports,
  FetchTransport,
  http_exports,
  readWebpContainer,
  webp_exports,
  SIGNAGE_PRESETS,
  MAX_VIDEO_EDGE,
  DEFAULT_MAX_FPS,
  planVideoDelivery,
  validateVideoOutput,
  video_profile_exports
};
