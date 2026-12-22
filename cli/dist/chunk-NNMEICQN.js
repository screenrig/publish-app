import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  TEMPORARY_PROTOCOL_VERSION
} from "./chunk-ZJCPKAKD.js";
import {
  OAuthSession,
  cacheProjectContexts,
  clearResultContext,
  contextFromProject,
  contextSectionLines,
  formatResultContext,
  liftContextWarnings,
  memoryConfigFs,
  playlistAnswerWarnings,
  refreshExpiryDays,
  resultContext,
  setResultContext,
  validateProjectContext,
  withoutAnswerWarnings,
  withoutContextMembers
} from "./chunk-II6GR5DC.js";
import {
  FetchTransport,
  RateLimitError,
  UPTIME_MAX_DAYS,
  WriteRecovery,
  downloadReportFile,
  fetchSignedRawPut,
  projectRequest,
  readWithRetryAfter,
  reportFileResult,
  reportFormat,
  wantsReportFile
} from "./chunk-SLVROXKO.js";
import {
  AGGREGATE_MAX_DAYS,
  DEFAULT_API_URL,
  REQUEST_ID_MAX,
  REQUEST_ID_MIN,
  accessClaims,
  accessLimitHint,
  assertCredentialOrigin,
  defaultConfigPath,
  isValidIdempotencyKey,
  isValidRequestId,
  newIdempotencyKey,
  newRequestId,
  pendingReviewLines,
  pendingReviewWarning,
  readConfigFile,
  resolveConfig,
  reviewNext,
  reviewNoteHeaders,
  serviceCredentialsFromConfig,
  signInKey,
  successEnvelope
} from "./chunk-JYE4NZ2S.js";
import {
  readMediaHead,
  sniffMediaContainer
} from "./chunk-SIBANFMZ.js";
import {
  CLI_VERSION,
  cliDistribution
} from "./chunk-CBXY3MFS.js";
import {
  RESOURCE_ID_PATTERNS,
  flagBool,
  flagNumber,
  flagString
} from "./chunk-HYMSSQIB.js";
import {
  CliError,
  ExitCode,
  bodySnippet,
  configError,
  isSensitiveKey,
  isSensitiveValue,
  makeProblem,
  normalizeProblem,
  notEnrolledError,
  parseRetryAfter,
  problemCodeOf,
  redactText,
  redactTextDetected,
  redactTextForSurface,
  redactValueDetected,
  timeoutError,
  unexpectedResponseError,
  usageError,
  withOverbookingGuidance,
  withPaymentGuidance,
  withPlanGuidance,
  withQuotaGuidance,
  withRateLimitGuidance,
  withRetryAfter,
  withScreenScopeGuidance
} from "./chunk-TRWXKDRT.js";
import {
  __export
} from "./chunk-NZQ5YDS4.js";

// dist/if-match.js
var if_match_exports = {};
__export(if_match_exports, {
  quotedRevision: () => quotedRevision
});
var POSITIVE_INTEGER = /^(?:"([1-9]\d*)"|([1-9]\d*))$/;
function quotedRevision(raw) {
  const match = POSITIVE_INTEGER.exec(raw);
  const digits = match?.[1] ?? match?.[2];
  if (!digits) {
    throw usageError("--expect-rev must be a positive integer, optionally wrapped in double quotes.");
  }
  return '"'.concat(digits, '"');
}

// dist/log/tag.js
var tag_exports = {};
__export(tag_exports, {
  httpResourceId: () => httpResourceId,
  httpTag: () => httpTag,
  localTag: () => localTag
});
var API_PREFIXES = ["/api/"];
var KEEP = /* @__PURE__ */ new Set([
  "api",
  "screen",
  "native",
  "screens",
  "playlists",
  "media",
  "applications",
  "project",
  "invitations",
  "sign-in-resets",
  "revoke",
  "agents",
  "operations",
  "events",
  "feedback",
  "context",
  "playback",
  "capabilities",
  "enrollments",
  "uploads",
  "generations",
  "commit",
  "content",
  "pair",
  "provision",
  "archive",
  "unarchive",
  "toast",
  "reload",
  "screenshot",
  "status",
  "public-id",
  "rotate",
  "kv",
  "bugs",
  "features",
  "self",
  "activate",
  "browser-links",
  "claim",
  "agent-connections",
  "credential",
  "pairing-sessions",
  "pairing-events",
  "complete",
  "identity",
  "reset",
  "sessions",
  "challenges",
  "observation",
  "reports",
  "manifest",
  "manifests",
  "releases",
  "launch",
  "page",
  "stream",
  "support",
  "log",
  "query",
  "otel",
  "agentid",
  "website",
  "start",
  "callback",
  "health",
  "ready",
  "version",
  ".health",
  ".ready",
  ".version"
]);
var SINGULAR = {
  screens: "screen",
  playlists: "playlist",
  applications: "application",
  operations: "operation",
  uploads: "upload",
  generations: "generation",
  enrollments: "enrollment",
  agent_connections: "agent_connection",
  browser_links: "browser_link",
  pairing_sessions: "pairing_session",
  pairing_events: "pairing_event",
  sessions: "session",
  challenges: "challenge",
  manifests: "manifest",
  releases: "release",
  bugs: "bug",
  features: "feature",
  events: "event"
};
function stripQuery(path6) {
  const query = path6.indexOf("?");
  return query >= 0 ? path6.slice(0, query) : path6;
}
function stripKnownPrefix(path6) {
  for (const prefix of API_PREFIXES) {
    if (path6.startsWith(prefix)) {
      return path6.slice(prefix.length);
    }
  }
  return path6.startsWith("/") ? path6.slice(1) : path6;
}
function keepToken(segment) {
  const folded = segment.replaceAll("-", "_");
  return folded.startsWith(".") ? folded.slice(1) : folded;
}
function pathSegments(path6) {
  return stripKnownPrefix(stripQuery(path6)).split("/").filter((segment) => segment.length > 0);
}
function httpResourceId(path6) {
  for (const segment of pathSegments(path6)) {
    if (!KEEP.has(segment)) {
      return segment;
    }
  }
  return void 0;
}
function httpTag(method, path6) {
  const methodPart = method.toLowerCase();
  const segments = pathSegments(path6);
  const tokens = [];
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    if (segment === void 0 || !KEEP.has(segment)) {
      continue;
    }
    const token = keepToken(segment);
    const next = segments[i + 1];
    if (next !== void 0 && !KEEP.has(next)) {
      const singular = SINGULAR[token] ?? token;
      tokens.push(singular === token ? "".concat(token, "_id") : singular);
      i += 1;
      continue;
    }
    tokens.push(token);
  }
  return tokens.length > 0 ? "".concat(methodPart, "_").concat(tokens.join("_")) : methodPart;
}
function localTag(op) {
  return op.replaceAll(".", "_").replaceAll("-", "_").toLowerCase();
}

// dist/log/types.js
var types_exports = {};
__export(types_exports, {
  LOG_EVENT_VERSION: () => LOG_EVENT_VERSION
});
var LOG_EVENT_VERSION = 1;

// dist/log/logger.js
var logger_exports = {};
__export(logger_exports, {
  LOG_SINK_DEGRADED_CODE: () => LOG_SINK_DEGRADED_CODE,
  commandWords: () => commandWords,
  createMemoryLogger: () => createMemoryLogger,
  createSinkLogger: () => createSinkLogger,
  logSinkDegradedWarning: () => logSinkDegradedWarning,
  loggerOf: () => loggerOf,
  loggingRunProcess: () => loggingRunProcess,
  loggingSignedRawPut: () => loggingSignedRawPut,
  loggingTransport: () => loggingTransport,
  noopLogger: () => noopLogger,
  queryKeys: () => queryKeys,
  requestSummary: () => requestSummary,
  responseSummary: () => responseSummary
});
import { randomUUID } from "node:crypto";
import path from "node:path";
var SUMMARY_LIMIT = 8192;
var LOCAL_PARAM_KEYS = /* @__PURE__ */ new Set([
  "width",
  "height",
  "encoder",
  "file_count",
  "exit_code",
  "state",
  "capture_id",
  "operation_id"
]);
function isLogParamValue(value) {
  return typeof value === "string" || typeof value === "number" && Number.isFinite(value) || typeof value === "boolean";
}
function keepParam(key, value, onLeak) {
  if (isSensitiveKey(key)) {
    if (typeof value === "string" && value.length > 0 && value !== "***" && !/^[a-z_]+_\*\*\*$/i.test(value)) {
      onLeak?.();
    }
    return false;
  }
  if (typeof value === "string" && value.length === 0) {
    return false;
  }
  if (typeof value === "string" && isSensitiveValue(value)) {
    onLeak?.();
    return false;
  }
  return true;
}
function takeParams(source, keys, onLeak) {
  const out = {};
  if (!source) {
    return out;
  }
  for (const [key, value] of Object.entries(source)) {
    if (keys && !keys.has(key)) {
      continue;
    }
    if (!isLogParamValue(value) || !keepParam(key, value, onLeak)) {
      continue;
    }
    out[key] = value;
  }
  return out;
}
function asParamRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return void 0;
  }
  return value;
}
function compactParams(explicit, fields, onLeak) {
  const out = {
    ...takeParams(asParamRecord(explicit), void 0, onLeak),
    ...takeParams(asParamRecord(fields?.params), void 0, onLeak),
    ...takeParams(fields, LOCAL_PARAM_KEYS, onLeak)
  };
  return Object.keys(out).length > 0 ? out : void 0;
}
function omitResourceFields(fields) {
  if (!fields) {
    return void 0;
  }
  const { id: _id, params: _params, ...rest } = fields;
  return rest;
}
function resourceId(explicit, fields) {
  if (typeof explicit === "string" && explicit.length > 0 && !isSensitiveValue(explicit)) {
    return explicit;
  }
  if (!fields) {
    return void 0;
  }
  if (typeof fields.id === "string" && fields.id.length > 0 && !isSensitiveValue(fields.id)) {
    return fields.id;
  }
  for (const key of ["capture_id", "operation_id"]) {
    const value = fields[key];
    if (typeof value === "string" && value.length > 0 && !isSensitiveValue(value)) {
      return value;
    }
  }
  return void 0;
}
function commandWords(positionals) {
  return positionals.slice(0, 2).filter((word) => word.length > 0);
}
function isoNow(now) {
  return now().toISOString();
}
function errorMessage(err, onLeak) {
  const raw = err instanceof CliError ? err.problem.detail || err.problem.title : typeof err === "string" ? err : err instanceof Error ? err.message : void 0;
  if (raw === void 0) {
    return "unknown error";
  }
  const result = redactTextDetected(raw);
  if (result.detected)
    onLeak?.();
  return result.value;
}
function errorProblem(err, onLeak) {
  if (err instanceof CliError) {
    const detail = redactTextDetected(err.problem.detail);
    const title = redactTextDetected(err.problem.title);
    if (detail.detected || title.detected)
      onLeak?.();
    return {
      code: err.problem.code,
      detail: detail.value,
      message: title.value
    };
  }
  return void 0;
}
function summarizeJson(value, onLeak) {
  const result = redactValueDetected(value);
  if (result.detected)
    onLeak?.();
  const redacted = result.value;
  let encoded;
  try {
    encoded = JSON.stringify(redacted);
  } catch {
    return { omitted: "unserializable" };
  }
  if (encoded.length <= SUMMARY_LIMIT) {
    return redacted;
  }
  return {
    truncated: true,
    byte_length: Buffer.byteLength(encoded, "utf8")
  };
}
function requestSummary(body, contentType, onLeak) {
  if (body === void 0) {
    return contentType ? { content_type: contentType } : {};
  }
  if (body instanceof Uint8Array) {
    return { content_type: contentType ?? "application/octet-stream", byte_length: body.byteLength };
  }
  if (typeof body === "string") {
    const redacted = redactTextDetected(body);
    if (redacted.detected)
      onLeak?.();
    return {
      content_type: contentType ?? "text/plain",
      byte_length: Buffer.byteLength(body, "utf8"),
      request: summarizeJson(redacted.value.slice(0, SUMMARY_LIMIT), onLeak)
    };
  }
  return {
    content_type: contentType ?? "application/json",
    request: summarizeJson(body, onLeak)
  };
}
function responseSummary(body, binary, contentType, onLeak) {
  if (binary || body instanceof Uint8Array) {
    const bytes = body instanceof Uint8Array ? body.byteLength : void 0;
    return { content_type: contentType, byte_length: bytes };
  }
  if (body === void 0) {
    return contentType ? { content_type: contentType } : {};
  }
  return { content_type: contentType, response: summarizeJson(body, onLeak) };
}
function serializeEvent(event) {
  const valueResult = redactValueDetected(event);
  const redacted = valueResult.value;
  const rawLine = JSON.stringify(redacted);
  const textResult = redactTextDetected(rawLine);
  return { line: textResult.value, detected: valueResult.detected || textResult.detected };
}
var SpanStack = class {
  ids = [];
  parent() {
    return this.ids[this.ids.length - 1];
  }
  push(id) {
    const parent = this.parent();
    this.ids.push(id);
    return parent;
  }
  pop(id) {
    const index = this.ids.lastIndexOf(id);
    if (index >= 0) {
      this.ids.splice(index, 1);
    }
  }
};
var BaseLogger = class {
  enabled;
  runId;
  command;
  now;
  sink;
  stack = new SpanStack();
  runSpan;
  closed = false;
  /** Nested spans under a quiet parent are omitted. The quiet span itself still emits start/finish. */
  suppressNested = 0;
  constructor(options) {
    this.enabled = options.enabled;
    this.runId = options.runId ?? randomUUID();
    this.command = options.command;
    this.now = options.now;
    this.sink = options.sink;
  }
  setCommand(command) {
    this.command = command;
  }
  droppedLines() {
    return this.sink.droppedCount();
  }
  emitLeakDetected(surface, correlationId) {
    if (!this.enabled || this.closed) {
      return;
    }
    const event = {
      v: LOG_EVENT_VERSION,
      ts: isoNow(this.now),
      event_id: randomUUID(),
      correlation_id: correlationId ?? this.stack.parent() ?? randomUUID(),
      run_id: this.runId,
      command: this.command,
      kind: "local",
      phase: "error",
      op: "security.leak_detected",
      tag: "security_leak_detected",
      level: "error",
      event_code: "security.leak_detected",
      surface,
      message: "credential material redacted before emission"
    };
    try {
      this.sink.writeLine(JSON.stringify(event));
    } catch {
    }
  }
  emitWithLeakSurface(event, preDetectedSurface) {
    if (!this.enabled || this.closed) {
      return;
    }
    const full = {
      ...event,
      v: LOG_EVENT_VERSION,
      ts: isoNow(this.now),
      event_id: randomUUID(),
      run_id: this.runId,
      command: event.command ?? this.command
    };
    const { line, detected } = serializeEvent(full);
    try {
      this.sink.writeLine(line);
    } catch {
    }
    if ((detected || preDetectedSurface) && full.event_code !== "security.leak_detected") {
      this.emitLeakDetected(preDetectedSurface ?? "operation_log", full.correlation_id);
    }
  }
  emit(event) {
    this.emitWithLeakSurface(event);
  }
  startHttp(init) {
    if (this.suppressNested > 0) {
      return silentHttpSpan();
    }
    const correlationId = randomUUID();
    const parent = this.stack.push(correlationId);
    const started = this.now().getTime();
    const tag = httpTag(init.method, init.path);
    const id = resourceId(init.id) ?? httpResourceId(init.path);
    let paramLeak = false;
    const params = compactParams(init.params, void 0, () => {
      paramLeak = true;
    });
    this.emitWithLeakSurface({
      kind: "http",
      phase: "request",
      op: init.op,
      tag,
      correlation_id: correlationId,
      ...parent ? { parent_correlation_id: parent } : {},
      method: init.method,
      path: init.path,
      ...init.query_keys && init.query_keys.length > 0 ? { query_keys: init.query_keys } : {},
      ...init.request_id ? { request_id: init.request_id } : {},
      ...init.invocation_id ? { invocation_id: init.invocation_id } : {},
      ...init.content_type ? { content_type: init.content_type } : {},
      ...init.byte_length !== void 0 ? { byte_length: init.byte_length } : {},
      ...init.request !== void 0 ? { request: init.request } : {},
      ...id ? { id } : {},
      ...params ? { params } : {}
    }, paramLeak ? "operation_log" : void 0);
    let closed = false;
    const close = (phase, fields, preDetectedSurface) => {
      if (closed) {
        return;
      }
      closed = true;
      this.stack.pop(correlationId);
      let closeParamLeak = false;
      const closeParams = compactParams(params, fields, () => {
        closeParamLeak = true;
      }) ?? params;
      this.emitWithLeakSurface({
        kind: "http",
        phase,
        op: init.op,
        correlation_id: correlationId,
        ...parent ? { parent_correlation_id: parent } : {},
        method: init.method,
        path: init.path,
        duration_ms: Math.max(0, this.now().getTime() - started),
        ...init.request_id ? { request_id: init.request_id } : {},
        ...omitResourceFields(fields) ?? {},
        tag,
        ...id ? { id } : {},
        ...closeParams ? { params: closeParams } : {}
      }, preDetectedSurface ?? (closeParamLeak ? "operation_log" : void 0));
    };
    return {
      correlationId,
      get closed() {
        return closed;
      },
      response: (status, fields) => close("response", { status, ...fields ?? {} }),
      error: (err, fields) => {
        let errorLeak = false;
        const onLeak = () => {
          errorLeak = true;
        };
        const problem = errorProblem(err, onLeak);
        close("error", {
          message: errorMessage(err, onLeak),
          ...problem ? { problem } : {},
          ...err instanceof CliError ? { status: err.problem.status } : {},
          ...fields ?? {}
        }, errorLeak ? "http_error_log" : void 0);
      }
    };
  }
  startLocal(init) {
    if (this.suppressNested > 0) {
      return silentLocalSpan();
    }
    const correlationId = randomUUID();
    const parent = this.stack.push(correlationId);
    const started = this.now().getTime();
    const { op, message, id: initId, params: initParams, quiet, ...rest } = init;
    const tag = localTag(op);
    const id = resourceId(typeof initId === "string" ? initId : void 0, rest);
    let paramLeak = false;
    const params = compactParams(initParams, rest, () => {
      paramLeak = true;
    });
    this.emitWithLeakSurface({
      kind: "local",
      phase: "start",
      op,
      correlation_id: correlationId,
      ...parent ? { parent_correlation_id: parent } : {},
      ...message ? { message } : {},
      ...rest,
      tag,
      ...id ? { id } : {},
      ...params ? { params } : {}
    }, paramLeak ? "operation_log" : void 0);
    if (quiet) {
      this.suppressNested += 1;
    }
    let closed = false;
    const close = (phase, fields, preDetectedSurface) => {
      if (closed) {
        return;
      }
      closed = true;
      if (quiet) {
        this.suppressNested = Math.max(0, this.suppressNested - 1);
      }
      this.stack.pop(correlationId);
      const closeId = resourceId(id, fields);
      let closeParamLeak = false;
      const closeParams = compactParams(params, fields, () => {
        closeParamLeak = true;
      });
      this.emitWithLeakSurface({
        kind: "local",
        phase,
        op,
        correlation_id: correlationId,
        ...parent ? { parent_correlation_id: parent } : {},
        duration_ms: Math.max(0, this.now().getTime() - started),
        ...omitResourceFields(fields) ?? {},
        tag,
        ...closeId ? { id: closeId } : {},
        ...closeParams ? { params: closeParams } : {}
      }, preDetectedSurface ?? (closeParamLeak ? "operation_log" : void 0));
    };
    return {
      correlationId,
      get closed() {
        return closed;
      },
      progress: (fields) => {
        if (closed || quiet) {
          return;
        }
        const progressId = resourceId(id, fields);
        let progressParamLeak = false;
        const progressParams = compactParams(params, fields, () => {
          progressParamLeak = true;
        });
        this.emitWithLeakSurface({
          kind: "local",
          phase: "progress",
          op,
          correlation_id: correlationId,
          ...parent ? { parent_correlation_id: parent } : {},
          ...omitResourceFields(fields) ?? {},
          tag,
          ...progressId ? { id: progressId } : {},
          ...progressParams ? { params: progressParams } : {}
        }, progressParamLeak ? "operation_log" : void 0);
      },
      finish: (fields) => close("finish", fields),
      error: (err, fields) => {
        let errorLeak = false;
        const onLeak = () => {
          errorLeak = true;
        };
        const problem = errorProblem(err, onLeak);
        close("error", {
          message: errorMessage(err, onLeak),
          ...problem ? { problem } : {},
          ...fields ?? {}
        }, errorLeak ? "operation_log_error" : void 0);
      }
    };
  }
  async withLocal(init, fn) {
    const span = this.startLocal(init);
    try {
      const result = await fn(span);
      if (!span.closed) {
        span.finish();
      }
      return result;
    } catch (err) {
      if (!span.closed) {
        span.error(err);
      }
      throw err;
    }
  }
  beginRun() {
    if (!this.enabled || this.runSpan) {
      return;
    }
    this.runSpan = this.startLocal({
      op: "cli.run",
      message: this.command.length > 0 ? this.command.join(" ") : "screenrig"
    });
  }
  endRun(err) {
    if (!this.runSpan || this.runSpan.closed) {
      return;
    }
    if (err !== void 0) {
      this.runSpan.error(err);
    } else {
      this.runSpan.finish();
    }
  }
  async close() {
    if (this.closed) {
      return;
    }
    this.closed = true;
    try {
      await this.sink.close();
    } catch {
    }
  }
};
function silentHttpSpan() {
  let closed = false;
  return {
    correlationId: randomUUID(),
    get closed() {
      return closed;
    },
    response() {
      closed = true;
    },
    error() {
      closed = true;
    }
  };
}
function silentLocalSpan() {
  let closed = false;
  return {
    correlationId: randomUUID(),
    get closed() {
      return closed;
    },
    progress() {
    },
    finish() {
      closed = true;
    },
    error() {
      closed = true;
    }
  };
}
var silentSink = {
  writeLine() {
  },
  async close() {
  },
  droppedCount() {
    return 0;
  }
};
var LOG_SINK_DEGRADED_CODE = "log_sink_degraded";
function logSinkDegradedWarning(dropped) {
  if (!Number.isInteger(dropped) || dropped <= 0) {
    return void 0;
  }
  return {
    code: LOG_SINK_DEGRADED_CODE,
    dropped,
    message: "Operation log dropped ".concat(dropped, " line(s) because log_socket was unavailable or the consumer fell behind.")
  };
}
var noopLogger = new BaseLogger({
  enabled: false,
  command: [],
  now: () => /* @__PURE__ */ new Date(),
  sink: silentSink
});
function loggerOf(runtime) {
  return runtime.logger ?? noopLogger;
}
function createMemoryLogger(options = {}) {
  const events = [];
  const sink = {
    writeLine(line) {
      events.push(JSON.parse(line));
    },
    async close() {
    },
    droppedCount() {
      return 0;
    }
  };
  const logger = new BaseLogger({
    enabled: true,
    command: options.command ?? [],
    now: options.now ?? (() => /* @__PURE__ */ new Date()),
    sink
  });
  return { logger, events };
}
function createSinkLogger(options) {
  return new BaseLogger({
    enabled: true,
    command: options.command ?? [],
    now: options.now ?? (() => /* @__PURE__ */ new Date()),
    sink: options.sink,
    runId: options.runId
  });
}
function queryKeys(query) {
  if (!query) {
    return void 0;
  }
  const keys = Object.entries(query).filter(([, value]) => value !== void 0 && value !== "").map(([key]) => key);
  return keys.length > 0 ? keys : void 0;
}
function loggingRunProcess(run, logger) {
  if (!logger.enabled) {
    return run;
  }
  return async (request) => {
    const commandName = path.basename(request.command) || request.command;
    let argsLeak = false;
    const safeArgs = request.args.map((arg) => {
      const result = redactTextDetected(arg);
      if (result.detected)
        argsLeak = true;
      return result.value;
    });
    return logger.withLocal({
      op: "process.spawn",
      message: commandName,
      command_name: commandName,
      args: safeArgs
    }, async (span) => {
      if (argsLeak) {
        logger.emitLeakDetected("process_log", span.correlationId);
      }
      const result = await run(request);
      if (result.spawnError || result.timedOut || result.code !== 0 && result.code !== null) {
        const tail = redactTextDetected(result.stderrTail);
        span.error(result.spawnError ?? "exit ".concat(result.code ?? "unknown"), {
          exit_code: result.code,
          timed_out: result.timedOut,
          stderr_tail: tail.value.slice(-800)
        });
        if (tail.detected) {
          logger.emitLeakDetected("process_log", span.correlationId);
        }
        return result;
      }
      span.finish({ exit_code: result.code });
      return result;
    });
  };
}
function loggingTransport(transport, logger) {
  if (!logger.enabled) {
    return transport;
  }
  return {
    request: (req) => transport.request(req),
    download: (req) => transport.download(req),
    stream: async (req) => {
      const keys = queryKeys(req.query);
      const span = logger.startLocal({
        op: "sse.connect",
        message: "SSE ".concat(req.method, " ").concat(req.path),
        method: req.method,
        path: req.path,
        ...keys ? { query_keys: keys } : {}
      });
      let stream;
      try {
        stream = await transport.stream(req);
      } catch (err) {
        span.error(err);
        throw err;
      }
      return {
        async *[Symbol.asyncIterator]() {
          try {
            for await (const chunk of stream) {
              const eventMatch = /^event:\s*(\S+)/m.exec(chunk);
              if (eventMatch?.[1]) {
                span.progress({ event_type: eventMatch[1] });
              }
              yield chunk;
            }
            span.finish();
          } catch (err) {
            span.error(err);
            throw err;
          }
        }
      };
    }
  };
}
function loggingSignedRawPut(put, logger) {
  if (!logger.enabled) {
    return put;
  }
  return async (request) => {
    const byteLength = request.body instanceof Uint8Array ? request.body.byteLength : void 0;
    return logger.withLocal({
      op: "media.signed_put",
      message: "PUT signed media object",
      method: "PUT",
      ...byteLength !== void 0 ? { byte_length: byteLength } : {}
    }, async (span) => {
      try {
        const response = await put(request);
        if (response.status < 200 || response.status >= 300) {
          span.error("HTTP ".concat(response.status), { status: response.status });
          return response;
        }
        span.finish({ status: response.status, ...byteLength !== void 0 ? { byte_length: byteLength } : {} });
        return response;
      } catch (err) {
        span.error(err);
        throw err;
      }
    });
  };
}

// dist/client.js
var client_exports = {};
__export(client_exports, {
  ApiClient: () => ApiClient,
  LIST_MAX_PAGES: () => LIST_MAX_PAGES,
  RequestIds: () => RequestIds,
  privateBodies: () => privateBodies,
  requireToken: () => requireToken
});
function privateBodies(method, path6) {
  path6 = path6.replace(/^\/api\/projects\/[^/]+\//, "/api/");
  return method === "POST" && (path6 === "/api/invitations" || path6 === "/api/enrollments" || path6 === "/api/screens/provision" || path6 === "/api/media/uploads" || path6 === "/api/applications/uploads" || /^\/api\/applications\/[^/]+\/uploads$/.test(path6)) || /^\/api\/(?:webhooks|notifications|fleet-links|triggers|sources|connections|bi-connections|media-sync-accounts|media-syncs|service-clients|scim-tokens)(?:\/|$)/.test(path6) || /^\/api\/organizations\/[^/]+\/(?:scim\/tokens|notifications|admin-invitations|member-invitations)(?:\/|$)/.test(path6) || /^\/api\/(?:applications|cards)\/[^/]+\/kv-webhooks(?:\/|$)/.test(path6) || /^\/api\/screens\/[^/]+\/(?:link|network|menu-pin)$/.test(path6);
}
function errorBodyText(rawText, body) {
  if (typeof rawText === "string")
    return rawText;
  if (body === void 0 || body === null)
    return "";
  if (typeof body === "string")
    return body;
  if (body instanceof Uint8Array)
    return new TextDecoder().decode(body);
  try {
    return JSON.stringify(body);
  } catch {
    return "";
  }
}
var READ_METHODS = /* @__PURE__ */ new Set(["GET", "HEAD"]);
var LIST_MAX_PAGES = 50;
function withTransportHint(err, method, keyed) {
  if (!(err instanceof CliError) || err.problem.hint)
    return err;
  if (err.problem.code !== "timeout" && err.problem.code !== "transport_error")
    return err;
  const timeout = err.problem.code === "timeout";
  const reach = timeout ? "The API did not answer before --timeout." : "The CLI could not reach the API; check network connectivity and the configured API origin (screenrig doctor shows it).";
  const hint = READ_METHODS.has(method) ? "".concat(reach, " This was a read, so it is safe to run the same command again").concat(timeout ? ", optionally with a larger --timeout" : "", ".") : keyed ? "".concat(reach, " The write may already have happened. Run the identical command again: it reuses the saved idempotency key, so work that already happened is returned, not repeated. screenrig recovery list shows writes still unresolved.") : "".concat(reach, " The write may already have happened. Inspect the resource with its show or list command before running the command again.");
  return new CliError({ ...err.problem, hint }, err.exitCode, err.warnings);
}
function invalidTokenChallenge(response) {
  return response.status === 401 && /error="invalid_token"/.test(response.headers["www-authenticate"] ?? "");
}
function refusedSession(response, token) {
  return response.status === 401 && typeof token === "string" && token.startsWith("eyJ");
}
function withAccessGuidance(problem) {
  if (problem.code === "outside_screen_scope")
    return withScreenScopeGuidance(problem);
  if (problem.code !== "insufficient_access" || problem.next)
    return problem;
  if (problem.access_limited_by)
    return { ...problem, hint: accessLimitHint(problem.access_limited_by) };
  return { ...problem, next: { command: "screenrig login --access manage", argv: ["login", "--access", "manage"], reason: "This sign-in's access level cannot do this. A person approves Manage access in the dashboard." } };
}
function responseError(problem, headers) {
  const guided = withPlanGuidance(withPaymentGuidance(withRateLimitGuidance(withQuotaGuidance(withOverbookingGuidance(withRetryAfter(problem, parseRetryAfter(headers["retry-after"], Date.now())))), headers)));
  return guided.status === 429 ? new RateLimitError(guided, headers.ratelimit) : new CliError(guided);
}
function sessionEnded(problem) {
  return {
    ...problem,
    code: "session_ended",
    title: "Session ended",
    next: { command: "screenrig login", reason: "The server refused a freshly renewed access token. Sign this installation in again." }
  };
}
var RequestIds = class {
  invocationId;
  pending;
  lastId;
  constructor(requested) {
    if (requested !== void 0 && !isValidRequestId(requested)) {
      throw usageError("Invalid --request-id; expected req_ plus ".concat(REQUEST_ID_MIN, "-").concat(REQUEST_ID_MAX, " letters, digits, _ or -."));
    }
    this.invocationId = requested ?? newRequestId();
    this.pending = requested;
  }
  /** The id for the next HTTP request. */
  next() {
    const id = this.pending ?? newRequestId();
    this.pending = void 0;
    this.lastId = id;
    return id;
  }
  /** The id of the most recent HTTP request, or the invocation id before any request. */
  get last() {
    return this.lastId ?? this.invocationId;
  }
};
var ApiClient = class {
  requestIds;
  idempotencyKey;
  token;
  auth;
  projectId;
  transport;
  timeoutMs;
  logger;
  writeRecovery;
  requestedKey;
  /** The X-Request-ID each answer from `call` belongs to, for calls that overlap. */
  answerIds = /* @__PURE__ */ new WeakMap();
  constructor(options) {
    this.transport = options.transport;
    this.writeRecovery = options.writeRecovery;
    this.requestedKey = options.idempotencyKey;
    this.token = options.token;
    this.auth = options.auth;
    this.projectId = options.projectId;
    this.timeoutMs = options.timeoutMs ?? 3e4;
    this.logger = options.logger ?? loggerOf({});
    if (options.idempotencyKey && !isValidIdempotencyKey(options.idempotencyKey)) {
      throw usageError("Invalid --idempotency-key.");
    }
    this.requestIds = options.requestIds ?? new RequestIds(options.requestId);
    this.idempotencyKey = options.idempotencyKey ?? newIdempotencyKey();
  }
  /** A list can replace global detail reads only when the selected project is unambiguous. */
  get singleProjectScope() {
    const grants = accessClaims(this.token)?.projects;
    return !grants || Object.keys(grants).length === 1 && !!this.projectId && Object.hasOwn(grants, this.projectId);
  }
  /** The id of the most recent HTTP request; success envelopes report it. */
  get requestId() {
    return this.requestIds.last;
  }
  /**
   * The request id of one answer from `call`: the server's X-Request-ID, or
   * the one this client sent, including a retry after credential renewal.
   * While other requests overlap it, `requestId` may name one of them instead.
   */
  requestIdOf(response) {
    return this.answerIds.get(response) ?? this.requestId;
  }
  get invocationId() {
    return this.requestIds.invocationId;
  }
  /** A fresh X-Request-ID for a request this client does not send itself (SSE). */
  nextRequestId() {
    return this.requestIds.next();
  }
  headers(idempotent, extra, idempotencyKey) {
    const headers = {
      "x-request-id": this.requestIds.next(),
      ...extra
    };
    if (this.token) {
      headers.authorization = "Bearer ".concat(this.token);
    }
    if (idempotent) {
      headers["idempotency-key"] = idempotencyKey ?? this.idempotencyKey;
    }
    return headers;
  }
  async call(req) {
    req = projectRequest(req, accessClaims(this.token)?.projects ? this.projectId : void 0);
    const { idempotent, idempotencyKey, recoverySupersede, recoveryQuery, retainRecoveryOnRefusal, omitResponseBody, beforeSend, ...transportRequest } = req;
    if (idempotencyKey !== void 0 && !isValidIdempotencyKey(idempotencyKey)) {
      throw usageError("Invalid per-request idempotency key.");
    }
    const recovery = idempotent === true && idempotencyKey === void 0 ? this.writeRecovery : void 0;
    const pending = await recovery?.prepare(recoveryQuery === void 0 ? transportRequest : { ...transportRequest, query: recoveryQuery }, this.requestedKey, recoverySupersede);
    const headers = this.headers(idempotent === true, req.headers, pending?.key ?? idempotencyKey);
    const extraType = req.headers?.["content-type"];
    const hideBodies = !this.logger.enabled || privateBodies(req.method, req.path);
    let requestLeak = false;
    const summary = hideBodies ? requestSummary(void 0, extraType ?? (req.body === void 0 ? void 0 : "application/json")) : requestSummary(req.body, extraType, () => {
      requestLeak = true;
    });
    const keys = queryKeys(req.query);
    const span = this.logger.startHttp({
      op: "".concat(req.method, " ").concat(req.path),
      method: req.method,
      path: req.path,
      query_keys: keys,
      request_id: headers["x-request-id"],
      invocation_id: this.invocationId,
      content_type: summary.content_type,
      byte_length: summary.byte_length,
      request: summary.request
    });
    if (requestLeak) {
      this.logger.emitLeakDetected("http_request_log", span.correlationId);
    }
    let response;
    let renewed = false;
    let sentHeaders = headers;
    const send = async (sent) => {
      sentHeaders = sent;
      try {
        beforeSend?.();
        return await this.transport.request({
          ...transportRequest,
          timeout_ms: req.timeout_ms ?? this.timeoutMs,
          headers: sent
        });
      } catch (err) {
        span.error(err);
        throw withTransportHint(err, req.method, Boolean(pending));
      }
    };
    response = await send(headers);
    if (refusedSession(response, this.token) && this.auth && this.token) {
      const token = await this.auth.renewRejected(this.token, invalidTokenChallenge(response)).catch((err) => {
        span.error(err);
        throw err;
      });
      if (token && token !== this.token) {
        this.token = token;
        renewed = true;
        response = await send(this.headers(idempotent === true, req.headers, pending?.key ?? idempotencyKey));
      }
    }
    if (pending && !retainRecoveryOnRefusal && response.status >= 400 && response.status < 500 && response.status !== 408) {
      await recovery.clear(pending);
    }
    const requestId = response.headers["x-request-id"] ?? sentHeaders["x-request-id"];
    if (response.status >= 400) {
      const normalized = normalizeProblem(response.body, {
        status: response.status,
        request_id: requestId,
        bodyText: errorBodyText(response.rawText, response.body)
      });
      const problem = renewed && invalidTokenChallenge(response) ? sessionEnded(normalized) : withAccessGuidance(normalized);
      const wrapped = responseError(problem, response.headers);
      let errorResponseLeak = false;
      span.error(wrapped, {
        status: response.status,
        request_id: requestId,
        problem: { code: wrapped.problem.code, detail: wrapped.problem.detail, message: wrapped.problem.title },
        ...hideBodies ? { content_type: response.headers["content-type"] } : responseSummary(req.binary ? void 0 : response.body, req.binary === true, response.headers["content-type"], () => {
          errorResponseLeak = true;
        })
      });
      if (errorResponseLeak) {
        this.logger.emitLeakDetected("http_response_log", span.correlationId);
      }
      throw wrapped;
    }
    if (expectsJsonBody(req, response.status) && (response.body === void 0 || typeof response.body === "string")) {
      const snippet = typeof response.body === "string" ? bodySnippet(response.body) : void 0;
      const err = unexpectedResponseError(snippet ? "".concat(req.method, " ").concat(req.path, " answered HTTP ").concat(response.status, " with a body that is not JSON: ").concat(snippet) : "".concat(req.method, " ").concat(req.path, " answered HTTP ").concat(response.status, " with an empty body where a JSON document was expected."), requestId, READ_METHODS.has(req.method) ? "The answer was empty or not JSON, so nothing can be read from it. Run the same command again; if it keeps happening, report the request_id with screenrig feedback bug." : "The server accepted the request but returned nothing usable, so it is unknown whether the change happened. Inspect the resource with its show or list command before retrying, and report the request_id with screenrig feedback bug.");
      span.error(err, { status: response.status, request_id: requestId, content_type: response.headers["content-type"] });
      throw err;
    }
    let responseLeak = false;
    span.response(response.status, {
      request_id: requestId,
      // Never put these bodies in generic logging fields, even before redaction.
      ...hideBodies || omitResponseBody ? { content_type: response.headers["content-type"] } : responseSummary(response.body, req.binary === true, response.headers["content-type"], () => {
        responseLeak = true;
      })
    });
    if (responseLeak) {
      this.logger.emitLeakDetected("http_response_log", span.correlationId);
    }
    if (requestId)
      this.answerIds.set(response, requestId);
    return response;
  }
  async download(req) {
    req = projectRequest(req, accessClaims(this.token)?.projects ? this.projectId : void 0);
    let headers = this.headers(false, req.headers);
    const keys = queryKeys(req.query);
    const span = this.logger.startHttp({
      op: "".concat(req.method, " ").concat(req.path),
      method: req.method,
      path: req.path,
      query_keys: keys,
      request_id: headers["x-request-id"],
      invocation_id: this.invocationId
    });
    let response;
    const send = async () => {
      try {
        return await this.transport.download({
          ...req,
          timeout_ms: req.timeout_ms ?? this.timeoutMs,
          headers
        });
      } catch (err) {
        span.error(err);
        throw withTransportHint(err, req.method, false);
      }
    };
    response = await send();
    let renewed = false;
    if (refusedSession(response, this.token) && this.auth && this.token) {
      const token = await this.auth.renewRejected(this.token, invalidTokenChallenge(response));
      if (token && token !== this.token) {
        this.token = token;
        renewed = true;
        headers = this.headers(false, req.headers);
        response = await send();
      }
    }
    const requestId = response.headers["x-request-id"] ?? headers["x-request-id"];
    const lengthHeader = response.headers["content-length"];
    const parsedLength = lengthHeader !== void 0 ? Number(lengthHeader) : void 0;
    const byteLength = parsedLength !== void 0 && Number.isFinite(parsedLength) ? parsedLength : void 0;
    if (response.status >= 400) {
      const normalized = normalizeProblem(response.problem, {
        status: response.status,
        request_id: requestId,
        bodyText: errorBodyText(response.rawText, response.problem)
      });
      const problem = renewed && invalidTokenChallenge(response) ? sessionEnded(normalized) : withAccessGuidance(normalized);
      const wrapped = responseError(problem, response.headers);
      span.error(wrapped, {
        status: response.status,
        request_id: requestId,
        content_type: response.headers["content-type"],
        ...byteLength !== void 0 ? { byte_length: byteLength } : {},
        problem: { code: wrapped.problem.code, detail: wrapped.problem.detail, message: wrapped.problem.title }
      });
      throw wrapped;
    }
    span.response(response.status, {
      request_id: requestId,
      content_type: response.headers["content-type"],
      ...byteLength !== void 0 ? { byte_length: byteLength } : {}
    });
    return response;
  }
  /**
   * GET a cursor-paged list (screens, media, playlists, applications) whole.
   * Each further page repeats the query with `after` set to the previous
   * page's next_cursor; null or an absent next_cursor ends the list. The answer
   * is the last page's status and headers with every page's items in order and
   * next_cursor null. A first answer that is not a list document comes back
   * unchanged for the caller to judge, as before paging. A later page that is
   * not a list, or a list still offering pages after LIST_MAX_PAGES, is an
   * error: the caller never receives a truncated list. A route whose cursor
   * query parameter or items array has another name (before, cursor; samples,
   * hours) says so in `options`; a first page may already carry its cursor in
   * `query` under that name.
   */
  async listAll(path6, query, options) {
    const itemsKey = options?.itemsKey ?? "items";
    const cursorParam = options?.cursorParam ?? "after";
    const items = [];
    const cursors = /* @__PURE__ */ new Set();
    const start = query?.[cursorParam];
    if (start)
      cursors.add(start);
    let after;
    const readPage = () => this.call({
      method: "GET",
      path: path6,
      query: after === void 0 ? query : { ...query, [cursorParam]: after },
      ...options?.queryRepeated ? { queryRepeated: options.queryRepeated } : {}
    });
    for (let page = 1; ; page += 1) {
      const response = page === 1 && options?.firstPage ? options.firstPage : options?.readTiming ? await readWithRetryAfter(options.readTiming, readPage) : await readPage();
      const body = response.body;
      const rows = body?.[itemsKey];
      if (!body || !Array.isArray(rows)) {
        if (page === 1)
          return response;
        throw unexpectedResponseError("GET ".concat(path6, " answered page ").concat(page, " without ").concat(itemsKey === "items" ? "an items" : "a ".concat(itemsKey), " array, so the list was not read completely."), this.requestId, "Run the same command again; if it keeps happening, report the request_id with screenrig feedback bug.");
      }
      items.push(...rows);
      const next = body.next_cursor;
      if (typeof next !== "string" || next === "") {
        return { status: response.status, headers: response.headers, body: { ...body, [itemsKey]: items, next_cursor: null } };
      }
      if (!options?.uncapped && page >= LIST_MAX_PAGES) {
        throw unexpectedResponseError("GET ".concat(path6, " still offered another page after ").concat(LIST_MAX_PAGES, " pages (").concat(items.length, " rows), so the list was not read completely."), this.requestId, "Narrow the list with a filter where the command has one, or report the request_id with screenrig feedback bug.");
      }
      if (cursors.has(next))
        throw unexpectedResponseError("GET ".concat(path6, " repeated a list cursor, so the list was not read completely."), this.requestId);
      cursors.add(next);
      after = next;
    }
  }
  async getOperation(id, timeoutMs) {
    const response = await this.call({ method: "GET", path: "/api/operations/".concat(id), timeout_ms: timeoutMs });
    return response.body;
  }
  async waitForOperation(id, options) {
    return this.logger.withLocal({ op: "operations.wait", message: "wait for ".concat(id), operation_id: id }, async (span) => {
      const deadline = Date.now() + options.timeoutMs;
      const remaining = () => {
        const budget = deadline - Date.now();
        if (budget <= 0) {
          const err = timeoutError("Timed out waiting for operation ".concat(id), this.requestId, "The operation keeps running on the server; only this wait stopped. Run screenrig operations wait ".concat(id, " to keep waiting (add --timeout for longer), or screenrig operations show ").concat(id, " to check it once."));
          err.problem.operation_id = id;
          err.problem.next = { command: "screenrig operations wait ".concat(id), argv: ["operations", "wait", id], reason: "Resume waiting for the same operation without starting it again." };
          span.error(err);
          throw err;
        }
        return budget;
      };
      while (true) {
        const operation = await this.getOperation(id, Math.min(this.timeoutMs, remaining()));
        remaining();
        span.progress({ operation_id: operation.id, state: operation.state });
        if (operation.state === "succeeded" || operation.state === "failed" || operation.state === "cancelled") {
          if (operation.state !== "succeeded") {
            const refused = REFUSED_UPLOAD_CODES.has(problemCodeOf(operation.error) ?? "");
            const problem = normalizeProblem(operation.error, {
              status: refused ? 400 : 500,
              request_id: operation.request_id ?? this.requestId
            });
            if (operation.error === void 0 || operation.error === null) {
              problem.detail = "Operation ".concat(operation.id, " ended ").concat(operation.state, " without an error report.");
            }
            const upload = refused && (operation.kind === "media.upload" || operation.kind === "application.publish");
            const err = new CliError({
              ...problem,
              operation_id: operation.id,
              request_id: problem.request_id ?? this.requestId,
              code: problem.code === "http_error" ? "operation_failed" : problem.code,
              ...upload && !problem.hint ? { hint: REFUSED_UPLOAD_HINT } : {}
            }, ExitCode.OperationFailed);
            span.error(err, { operation_id: operation.id, state: operation.state });
            throw err;
          }
          span.finish({ operation_id: operation.id, state: operation.state });
          return operation;
        }
        await options.sleep(Math.min(options.pollMs, remaining()));
      }
    });
  }
};
var REFUSED_UPLOAD_CODES = /* @__PURE__ */ new Set(["invalid_request"]);
var REFUSED_UPLOAD_HINT = "This upload is over and nothing was stored, so waiting cannot help. Fix the file if detail says what is wrong with it, then run the upload again.";
function expectsJsonBody(req, status) {
  return status >= 200 && status < 300 && status !== 204 && status !== 205 && req.method !== "HEAD" && req.binary !== true && req.json !== false;
}
function requireToken(token) {
  if (!token) {
    throw new CliError(makeProblem("unauthenticated", "Credential unavailable", 401, "This installation has no durable agent credential.", {
      next: {
        command: "screenrig agent enroll --email ADDRESS --organization NAME",
        reason: "Enrollment is explicit. Create the first agent, then retry the original command."
      }
    }), ExitCode.Auth);
  }
  return token;
}

// dist/media/progress.js
var progress_exports = {};
__export(progress_exports, {
  createProgressReporter: () => createProgressReporter,
  formatBytes: () => formatBytes,
  formatClock: () => formatClock,
  silentProgressReporter: () => silentProgressReporter
});
function silentProgressReporter() {
  return {
    start() {
    },
    update() {
    },
    finish() {
    },
    failed() {
    }
  };
}
function formatClock(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return "--:--";
  }
  const whole = Math.floor(totalSeconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole % 3600 / 60);
  const seconds = whole % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? "".concat(hours, ":").concat(mm, ":").concat(ss) : "".concat(mm, ":").concat(ss);
}
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "0 B";
  }
  const units = ["B", "KiB", "MiB", "GiB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 100 ? 0 : 1;
  return "".concat(value.toFixed(digits), " ").concat(units[unit]);
}
var CLEAR_LINE = "\x1B[2K\r";
function bar(fraction, width = 24) {
  const filled = Math.round(fraction * width);
  return "".concat("#".repeat(filled)).concat("-".repeat(width - filled));
}
function createProgressReporter(options) {
  const throttleMs = options.throttleMs ?? (options.tty ? 200 : 2e3);
  const stepPercent = options.stepPercent ?? 5;
  let info;
  let startedAt = 0;
  let lastEmitAt = 0;
  let lastPercent = -1;
  let wroteInPlaceLine = false;
  let reachedFull = false;
  const write = (text) => {
    options.stderr.write(text);
  };
  const emitJson = (payload) => {
    write("".concat(JSON.stringify(payload), "\n"));
  };
  const clearInPlace = () => {
    if (wroteInPlaceLine) {
      write(CLEAR_LINE);
      wroteInPlaceLine = false;
    }
  };
  return {
    start(next) {
      info = next;
      startedAt = options.now();
      lastEmitAt = 0;
      lastPercent = -1;
      reachedFull = false;
      if (options.json) {
        emitJson({
          event: "transcode_start",
          stage: next.stage,
          target: next.target,
          source_bytes: next.sourceBytes,
          duration_seconds: next.durationSeconds > 0 ? Number(next.durationSeconds.toFixed(3)) : void 0,
          width: next.width,
          height: next.height
        });
        return;
      }
      const size = next.width > 0 && next.height > 0 ? "".concat(next.width, "x").concat(next.height, ", ") : "";
      const length = next.durationSeconds > 0 ? "".concat(formatClock(next.durationSeconds), ", ") : "";
      write("screenrig: transcoding ".concat(next.stage, " to ").concat(next.target, " (").concat(size).concat(length).concat(formatBytes(next.sourceBytes), ")\n"));
    },
    update(rawFraction) {
      if (!info || reachedFull) {
        return;
      }
      const fraction = Math.min(1, Math.max(0, Number.isFinite(rawFraction) ? rawFraction : 0));
      const percent = Math.floor(fraction * 100);
      const nowMs = options.now();
      const elapsedMs = nowMs - startedAt;
      if (percent >= 100) {
        reachedFull = true;
      } else {
        if (nowMs - lastEmitAt < throttleMs) {
          return;
        }
        if (!options.tty && percent - lastPercent < stepPercent) {
          return;
        }
        if (percent === lastPercent) {
          return;
        }
      }
      lastEmitAt = nowMs;
      lastPercent = percent;
      const etaSeconds = fraction > 0.01 ? elapsedMs / fraction * (1 - fraction) / 1e3 : Number.NaN;
      if (options.json) {
        emitJson({
          event: "transcode_progress",
          stage: info.stage,
          percent,
          elapsed_seconds: Number((elapsedMs / 1e3).toFixed(1)),
          eta_seconds: Number.isFinite(etaSeconds) ? Number(etaSeconds.toFixed(1)) : void 0
        });
        return;
      }
      const line = "screenrig: transcode ".concat(bar(fraction), " ").concat(String(percent).padStart(3), "% ") + "elapsed ".concat(formatClock(elapsedMs / 1e3), " eta ").concat(formatClock(etaSeconds));
      if (options.tty) {
        write("".concat(CLEAR_LINE).concat(line));
        wroteInPlaceLine = true;
      } else {
        write("".concat(line, "\n"));
      }
    },
    finish(result) {
      clearInPlace();
      if (options.json) {
        emitJson({
          event: "transcode_complete",
          output_bytes: result.outputBytes,
          elapsed_seconds: Number((result.elapsedMs / 1e3).toFixed(1))
        });
        return;
      }
      write("screenrig: transcode complete in ".concat(formatClock(result.elapsedMs / 1e3), " ") + "(".concat(formatBytes(result.outputBytes), ")\n"));
    },
    failed() {
      clearInPlace();
    }
  };
}

// dist/log/socket.js
var socket_exports = {};
__export(socket_exports, {
  DroppingLogSink: () => DroppingLogSink,
  connectUnixLogSocket: () => connectUnixLogSocket
});
import net from "node:net";
var MAX_PENDING_LOG_BYTES = 1024 * 1024;
var LOG_CLOSE_TIMEOUT_MS = 5e3;
var DroppingLogSink = class {
  dropped = 0;
  writeLine(_line) {
    this.dropped += 1;
  }
  async close() {
  }
  droppedCount() {
    return this.dropped;
  }
};
var UnixSocketSink = class {
  socket;
  failed = false;
  dropped = 0;
  constructor(socket) {
    this.socket = socket;
    this.socket.on("error", () => {
      this.failed = true;
    });
  }
  writeLine(line) {
    if (this.failed || this.socket.destroyed) {
      this.dropped += 1;
      return;
    }
    const payload = line.endsWith("\n") ? line : "".concat(line, "\n");
    if (this.socket.writableLength + Buffer.byteLength(payload) > MAX_PENDING_LOG_BYTES) {
      this.dropped += 1;
      return;
    }
    this.socket.write(payload, (err) => {
      if (err) {
        this.failed = true;
      }
    });
  }
  droppedCount() {
    return this.dropped;
  }
  async close() {
    if (this.socket.destroyed) {
      return;
    }
    try {
      await new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer);
          this.socket.removeListener("finish", onFinish);
          this.socket.removeListener("error", onError);
          this.socket.removeListener("close", onClose);
          resolve();
        };
        const onFinish = () => finish();
        const onError = () => finish();
        const onClose = () => finish();
        const timer = setTimeout(finish, LOG_CLOSE_TIMEOUT_MS);
        this.socket.once("finish", onFinish);
        this.socket.once("error", onError);
        this.socket.once("close", onClose);
        this.socket.end();
      });
    } finally {
      this.socket.destroy();
    }
  }
};
async function connectUnixLogSocket(socketPath) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const socket = net.createConnection({ path: socketPath });
    const fail = (err) => {
      if (settled) {
        return;
      }
      settled = true;
      socket.destroy();
      const code = err.code;
      const hint = code === "ENOENT" || code === "ECONNREFUSED" ? " The consumer must already be listening." : "";
      reject(configError("Cannot connect to log_socket ".concat(socketPath, ": ").concat(redactTextForSurface(err.message, "log_socket_error"), ".").concat(hint)));
    };
    socket.once("error", fail);
    socket.once("connect", () => {
      if (settled) {
        return;
      }
      settled = true;
      socket.removeListener("error", fail);
      resolve(new UnixSocketSink(socket));
    });
  });
}

// dist/log/attach.js
var attach_exports = {};
__export(attach_exports, {
  attachOperationLogger: () => attachOperationLogger
});
function bindLogger(runtime, logger) {
  runtime.logger = logger;
  runtime.fs = { ...runtime.fs, logger };
  if (logger.enabled) {
    runtime.signedRawPut = loggingSignedRawPut(runtime.signedRawPut ?? fetchSignedRawPut(), logger);
  }
  logger.beginRun();
}
async function attachOperationLogger(runtime, args, resolved) {
  const command = commandWords(args.positionals);
  if (runtime.logger) {
    runtime.logger.setCommand(command);
    bindLogger(runtime, runtime.logger);
    return;
  }
  const socketPath = resolved.logSocket;
  if (!socketPath) {
    runtime.logger = noopLogger;
    return;
  }
  let sink;
  try {
    sink = await connectUnixLogSocket(socketPath);
  } catch {
    sink = new DroppingLogSink();
  }
  const logger = createSinkLogger({
    sink,
    command,
    now: runtime.now
  });
  bindLogger(runtime, logger);
}

// dist/media/ffmpeg.js
var ffmpeg_exports = {};
__export(ffmpeg_exports, {
  cwebpLookup: () => cwebpLookup,
  ffmpegLookup: () => ffmpegLookup,
  inputGuardArgs: () => inputGuardArgs,
  parseCwebpVersion: () => parseCwebpVersion,
  parseEncoderNames: () => parseEncoderNames,
  parseFilterNames: () => parseFilterNames,
  parseProbePayload: () => parseProbePayload,
  parseRate: () => parseRate,
  pixelFormatHasAlpha: () => pixelFormatHasAlpha,
  probeMedia: () => probeMedia,
  resetFfmpegToolchainCache: () => resetFfmpegToolchainCache,
  resolveCwebpToolchain: () => resolveCwebpToolchain,
  resolveFfmpegToolchain: () => resolveFfmpegToolchain,
  runProcessFor: () => runProcessFor
});
import path2 from "node:path";
var INSTALL_HINT = "Install ffmpeg 6.0 or newer and make ffmpeg and ffprobe reachable on PATH, or set SCREENRIG_FFMPEG and SCREENRIG_FFPROBE to their absolute paths.";
var VERSION_TIMEOUT_MS = 15e3;
function ffmpegLookup(settings) {
  const ffmpegEnv = trimmed(settings.SCREENRIG_FFMPEG);
  const ffprobeEnv = trimmed(settings.SCREENRIG_FFPROBE);
  return {
    ffmpeg: ffmpegEnv ?? "ffmpeg",
    ffprobe: ffprobeEnv ?? "ffprobe",
    ffmpegFromEnv: ffmpegEnv !== void 0,
    ffprobeFromEnv: ffprobeEnv !== void 0
  };
}
function cwebpLookup(settings) {
  const cwebpEnv = trimmed(settings.SCREENRIG_CWEBP);
  return {
    cwebp: cwebpEnv ?? "cwebp",
    cwebpFromEnv: cwebpEnv !== void 0
  };
}
function trimmed(value) {
  const text = value?.trim();
  return text && text.length > 0 ? text : void 0;
}
function parseCwebpVersion(output) {
  const match = /(\d+\.\d+(?:\.\d+)?)/.exec(output);
  return match?.[1] ?? "unknown";
}
function runProcessFor(runtime) {
  const run = runtime.runProcess;
  if (!run) {
    throw usageError("This runtime cannot start the ffmpeg toolchain.");
  }
  return loggingRunProcess(run, loggerOf(runtime));
}
function missingToolError(binary, result) {
  const reason = result.spawnError ? redactText(result.spawnError) : result.timedOut ? "the version probe timed out" : "it exited with status ".concat(result.code ?? "unknown");
  throw usageError("Cannot run ".concat(binary, ": ").concat(reason, ". ").concat(INSTALL_HINT), {
    command: "screenrig doctor",
    reason: "Report which part of the required ffmpeg toolchain is missing or unusable."
  }, "".concat(INSTALL_HINT, " If you cannot install software, a file already in a format screenRIG accepts can be uploaded unchanged with --no-transcode."));
}
function parseVersion(output) {
  const match = /^ff(?:mpeg|probe) version (\S+)/m.exec(output);
  return match?.[1] ?? "unknown";
}
function parseEncoderNames(output) {
  const names = /* @__PURE__ */ new Set();
  for (const line of output.split("\n")) {
    const match = /^\s[A-Za-z.]{6}\s+([A-Za-z0-9_.-]+)\s+\S/.exec(line);
    const name = match?.[1];
    if (name && name !== "=") {
      names.add(name);
    }
  }
  return names;
}
function parseFilterNames(output) {
  const names = /* @__PURE__ */ new Set();
  for (const line of output.split("\n")) {
    const match = /^\s*\S{2,4}\s+([A-Za-z0-9_]+)\s+[AVN|]+(?:->|→)[AVN|]+/.exec(line);
    const name = match?.[1];
    if (name) {
      names.add(name);
    }
  }
  return names;
}
var cached;
var cwebpCached;
function resetFfmpegToolchainCache() {
  cached = void 0;
  cwebpCached = void 0;
}
async function resolveFfmpegToolchain(runtime) {
  cached ??= probeToolchain(runtime);
  try {
    return await cached;
  } catch (error) {
    cached = void 0;
    throw error;
  }
}
async function probeToolchain(runtime) {
  const run = runProcessFor(runtime);
  const lookup = ffmpegLookup(runtime.settings);
  const probe = (command, flag) => run({ command, args: ["-hide_banner", flag], timeoutMs: VERSION_TIMEOUT_MS });
  const [ffmpegVersionResult, ffprobeVersionResult, encodersResult, filtersResult] = await Promise.all([
    probe(lookup.ffmpeg, "-version"),
    probe(lookup.ffprobe, "-version"),
    probe(lookup.ffmpeg, "-encoders"),
    probe(lookup.ffmpeg, "-filters")
  ]);
  for (const [binary, result] of [
    [lookup.ffmpeg, ffmpegVersionResult],
    [lookup.ffprobe, ffprobeVersionResult],
    [lookup.ffmpeg, encodersResult],
    [lookup.ffmpeg, filtersResult]
  ]) {
    if (result.spawnError || result.code !== 0)
      missingToolError(binary, result);
  }
  return {
    ffmpeg: lookup.ffmpeg,
    ffprobe: lookup.ffprobe,
    ffmpegVersion: parseVersion(ffmpegVersionResult.stdout),
    ffprobeVersion: parseVersion(ffprobeVersionResult.stdout),
    encoders: parseEncoderNames(encodersResult.stdout),
    filters: parseFilterNames(filtersResult.stdout)
  };
}
async function resolveCwebpToolchain(runtime) {
  cwebpCached ??= probeCwebp(runtime);
  try {
    return await cwebpCached;
  } catch (error) {
    cwebpCached = void 0;
    throw error;
  }
}
async function probeCwebp(runtime) {
  const run = runProcessFor(runtime);
  const lookup = cwebpLookup(runtime.settings);
  const result = await run({
    command: lookup.cwebp,
    args: ["-version"],
    timeoutMs: VERSION_TIMEOUT_MS
  });
  if (result.spawnError || result.code !== 0 || result.timedOut) {
    return void 0;
  }
  const version = parseCwebpVersion("".concat(result.stdout, "\n").concat(result.stderrTail));
  return {
    cwebp: lookup.cwebp,
    version,
    fromEnv: lookup.cwebpFromEnv
  };
}
function inputGuardArgs(demuxer) {
  return ["-protocol_whitelist", "file", ...demuxer ? ["-f", demuxer] : []];
}
async function sniffedDemuxer(filePath) {
  return sniffMediaContainer(await readMediaHead(filePath))?.demuxer;
}
var ALPHA_PIXEL_MARKERS = ["rgba", "bgra", "argb", "abgr", "yuva", "gbrap", "pal8"];
function pixelFormatHasAlpha(pixelFormat) {
  if (pixelFormat.length === 0) {
    return false;
  }
  if (/^ya\d/.test(pixelFormat)) {
    return true;
  }
  return ALPHA_PIXEL_MARKERS.some((marker) => pixelFormat.includes(marker));
}
function parseProbePayload(raw) {
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw usageError("ffprobe returned output the CLI could not parse.");
  }
  const streams = payload.streams ?? [];
  const video = streams.find((stream) => stream.codec_type === "video");
  const audio = streams.find((stream) => stream.codec_type === "audio");
  const codedWidth = video?.width ?? 0;
  const codedHeight = video?.height ?? 0;
  const rotationDegrees = normalizeRotation(video);
  const swapped = rotationDegrees === 90 || rotationDegrees === 270;
  const fps = parseRate(video?.avg_frame_rate) || parseRate(video?.r_frame_rate);
  const frameCount = Number.parseInt(video?.nb_frames ?? "", 10);
  const duration = Number.parseFloat(payload.format?.duration ?? "") || Number.parseFloat(video?.duration ?? "") || 0;
  const pixelFormat = normalizeField(video?.pix_fmt);
  return {
    hasVideo: video !== void 0 && codedWidth > 0 && codedHeight > 0,
    hasAudio: audio !== void 0,
    codec: normalizeField(video?.codec_name),
    codecTag: normalizeField(video?.codec_tag_string),
    streamCount: streams.length,
    videoStreamIndex: video?.index ?? streams.indexOf(video),
    audioStreamIndex: audio?.index ?? streams.indexOf(audio),
    audioProfile: normalizeField(audio?.profile),
    timeBase: parseRate(video?.time_base),
    profile: normalizeField(video?.profile),
    level: video?.level ?? 0,
    fieldOrder: normalizeField(video?.field_order),
    colorRange: normalizeField(video?.color_range),
    videoStreams: streams.filter((stream) => stream.codec_type === "video").length,
    audioStreams: streams.filter((stream) => stream.codec_type === "audio").length,
    audioCodec: normalizeField(audio?.codec_name),
    audioSampleRate: Number(audio?.sample_rate ?? 0),
    audioChannels: audio?.channels ?? 0,
    formatNames: (payload.format?.format_name ?? "").split(",").filter((name) => name.length > 0),
    pixelFormat,
    codedWidth,
    codedHeight,
    displayWidth: swapped ? codedHeight : codedWidth,
    displayHeight: swapped ? codedWidth : codedHeight,
    rotationDegrees,
    fps: Number.isFinite(fps) ? fps : 0,
    frameCount: Number.isInteger(frameCount) && frameCount > 0 ? frameCount : 0,
    durationSeconds: Number.isFinite(duration) && duration > 0 ? duration : 0,
    colorTransfer: normalizeField(video?.color_transfer),
    colorPrimaries: normalizeField(video?.color_primaries),
    colorSpace: normalizeField(video?.color_space),
    hasAlpha: pixelFormatHasAlpha(pixelFormat)
  };
}
function normalizeRotation(video) {
  const fromSideData = video?.side_data_list?.find((entry) => typeof entry.rotation === "number")?.rotation;
  const fromTag = Number.parseFloat(video?.tags?.rotate ?? "");
  const raw = typeof fromSideData === "number" ? fromSideData : fromTag;
  if (!Number.isFinite(raw)) {
    return 0;
  }
  const normalized = (Math.round(raw) % 360 + 360) % 360;
  return normalized === 90 || normalized === 180 || normalized === 270 ? normalized : 0;
}
function normalizeField(value) {
  const text = (value ?? "").trim().toLowerCase();
  return text === "unknown" || text === "n/a" ? "" : text;
}
function parseRate(rate) {
  if (!rate) {
    return 0;
  }
  const [numerator, denominator] = rate.split("/", 2);
  const num = Number.parseFloat(numerator ?? "");
  if (!Number.isFinite(num)) {
    return 0;
  }
  if (denominator === void 0) {
    return num;
  }
  const den = Number.parseFloat(denominator);
  return Number.isFinite(den) && den !== 0 ? num / den : 0;
}
function firstProbeError(stderr, filePath) {
  const line = stderr.split("\n").map((text) => text.trim()).find((text) => text.length > 0);
  if (!line)
    return void 0;
  const plain = redactText(line.split(filePath).join(path2.basename(filePath))).replace(/ @ 0x[0-9a-f]+\]/gi, "]");
  return plain.length > 300 ? "".concat(plain.slice(0, 300), "\u2026") : plain;
}
var UNREADABLE_MEDIA_HINT = "The file may be truncated or not a media file. Check that it plays in a media player, or export or download it again, then run the upload again.";
async function probeMedia(runtime, toolchain, filePath) {
  const run = runProcessFor(runtime);
  const demuxer = await sniffedDemuxer(filePath).catch(() => void 0);
  const result = await run({
    command: toolchain.ffprobe,
    args: [
      // Errors only: the line that says why a file cannot be read.
      "-v",
      "error",
      ...inputGuardArgs(demuxer),
      "-print_format",
      "json",
      "-show_streams",
      "-show_format",
      filePath
    ],
    timeoutMs: 12e4
  });
  if (result.spawnError) {
    throw usageError("ffprobe could not read the media file: ".concat(redactText(result.spawnError), "."));
  }
  if (result.code !== 0) {
    const status = "exit status ".concat(result.code ?? "unknown");
    const said = firstProbeError(result.stderrTail, filePath);
    throw usageError("ffprobe could not read the media file: ".concat(said ? "".concat(said, " (").concat(status, ")") : status, "."), void 0, UNREADABLE_MEDIA_HINT);
  }
  const probe = parseProbePayload(result.stdout);
  return demuxer ? { ...probe, inputDemuxer: demuxer } : probe;
}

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
  const level = codec === "h264" ? AVC_LEVELS.find((entry) => frame <= entry.frame && frame * fps <= entry.rate && mbWidth * mbWidth <= 8 * entry.frame && mbHeight * mbHeight <= 8 * entry.frame && frame * 4 <= entry.dpb) : HEVC_LEVELS.find((entry) => frame <= entry.frame && frame * fps <= entry.rate && width * width <= 8 * entry.frame && height * height <= 8 * entry.frame);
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

// dist/media/video-inspection.js
var video_inspection_exports = {};
__export(video_inspection_exports, {
  H264HeaderInspection: () => H264HeaderInspection,
  VideoPacketInspection: () => VideoPacketInspection,
  inspectH264Passthrough: () => inspectH264Passthrough
});
import { createHash } from "node:crypto";
import { constants, createReadStream } from "node:fs";
import { copyFile, mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path3 from "node:path";
var LEVELS = {
  31: [3600, 108e3, 18e3],
  32: [5120, 216e3, 20480],
  40: [8192, 245760, 32768],
  41: [8192, 245760, 32768],
  42: [8704, 522240, 34816],
  50: [22080, 589824, 110400],
  51: [36864, 983040, 184320],
  52: [36864, 2073600, 184320]
};
var INSPECTION_TIMEOUT_MS = 15e3;
var MAX_LINES = 2e6;
var MAX_LINE_CHARS = 16384;
function candidate(probe, options) {
  try {
    if (options.codec !== "h264" || !LEVELS[probe.level] || !(probe.timeBase > 0) || !Number.isFinite(probe.timeBase) || probe.streamCount !== (probe.hasAudio ? 2 : 1) || probe.hasAudio && probe.audioProfile !== "lc")
      return false;
    const delivery = planVideoDelivery(probe, options);
    validateVideoOutput(probe, { ...delivery, levelId: probe.level }, options);
    return true;
  } catch {
    return false;
  }
}
var packetState = () => ({ count: 0, bytes: 0, bucket: 0, pendingPts: [] });
var VideoPacketInspection = class {
  probe;
  maxBytes;
  video = packetState();
  audio = packetState();
  valid = true;
  lines = 0;
  /** `maxBytes` is the project's video limit: a passthrough uploads the source as it is, so a source over it is re-encoded instead. */
  constructor(probe, maxBytes) {
    this.probe = probe;
    this.maxBytes = maxBytes;
  }
  line(line) {
    if (++this.lines > MAX_LINES)
      return this.valid = false;
    if (!line.trim())
      return this.valid;
    const fields = new Map(line.split("|").map((field) => {
      const at = field.indexOf("=");
      return [field.slice(0, at), field.slice(at + 1)];
    }));
    const index = Number(fields.get("stream_index"));
    const video = index === this.probe.videoStreamIndex;
    if (!video && (!this.probe.hasAudio || index !== this.probe.audioStreamIndex))
      return this.valid = false;
    const state = video ? this.video : this.audio;
    const dts = Number(fields.get("dts_time")), pts = Number(fields.get("pts_time"));
    const duration = Number(fields.get("duration_time")), bytes = Number(fields.get("size"));
    if (![dts, pts, duration, bytes].every(Number.isFinite) || duration <= 0 || !Number.isSafeInteger(bytes) || bytes < 1 || !(video ? /^[K_]+$/ : /^[KD_]+$/).test(fields.get("flags") ?? ""))
      return this.valid = false;
    const delta = state.lastDts === void 0 ? 0 : dts - state.lastDts;
    const tolerance = this.tolerance();
    if (video && state.count === 0 && Math.abs(pts) > tolerance)
      return this.valid = false;
    if (state.lastDts !== void 0 && (delta <= 0 || Math.abs(delta - state.lastDuration) > tolerance))
      return this.valid = false;
    const period = 1 / this.probe.fps;
    if (video && (Math.abs(duration - period) > tolerance || Math.abs(pts - dts) > period * 4 + tolerance))
      return this.valid = false;
    state.bucket = Math.max(0, state.bucket - delta * (video ? 8e6 : 192e3)) + bytes * 8;
    if (state.bucket > (video ? 16e6 : 384e3))
      return this.valid = false;
    state.lastDts = dts;
    state.lastDuration = duration;
    state.count++;
    state.bytes += bytes;
    if (state.bytes > this.maxBytes)
      return this.valid = false;
    if (video) {
      state.nextPts ??= pts;
      if (state.pendingPts.some((value) => Math.abs(value - pts) < tolerance))
        return this.valid = false;
      state.pendingPts.push(pts);
      state.pendingPts.sort((a, b) => a - b);
      if (state.pendingPts.length > 5 && !this.presentation())
        return this.valid = false;
    }
    return this.valid;
  }
  tolerance() {
    return Math.min(0.01 / this.probe.fps, Math.max(2e-6, this.probe.timeBase * 2));
  }
  presentation() {
    const pts = this.video.pendingPts.shift();
    if (pts === void 0 || Math.abs(pts - this.video.nextPts) > this.tolerance())
      return false;
    this.video.nextPts += 1 / this.probe.fps;
    return true;
  }
  finish() {
    while (this.valid && this.video.pendingPts.length)
      this.valid = this.presentation();
    return this.valid && this.video.count > 0 && (!this.probe.hasAudio || this.audio.count > 0);
  }
};
var SPS_FIELDS = /* @__PURE__ */ new Set([
  "profile_idc",
  "level_idc",
  "seq_parameter_set_id",
  "chroma_format_idc",
  "bit_depth_luma_minus8",
  "bit_depth_chroma_minus8",
  "max_num_ref_frames",
  "pic_width_in_mbs_minus1",
  "pic_height_in_map_units_minus1",
  "frame_mbs_only_flag",
  "frame_cropping_flag",
  "frame_crop_left_offset",
  "frame_crop_right_offset",
  "frame_crop_top_offset",
  "frame_crop_bottom_offset",
  "vui_parameters_present_flag",
  "video_signal_type_present_flag",
  "video_full_range_flag",
  "colour_description_present_flag",
  "colour_primaries",
  "transfer_characteristics",
  "matrix_coefficients",
  "bitstream_restriction_flag",
  "max_num_reorder_frames",
  "max_dec_frame_buffering",
  "timing_info_present_flag",
  "num_units_in_tick",
  "time_scale",
  "aspect_ratio_info_present_flag",
  "aspect_ratio_idc",
  "sar_width",
  "sar_height",
  "pic_order_cnt_type"
]);
var PPS_FIELDS = /* @__PURE__ */ new Set([
  "pic_parameter_set_id",
  "seq_parameter_set_id",
  "bottom_field_pic_order_in_frame_present_flag",
  "num_slice_groups_minus1",
  "num_ref_idx_l0_default_active_minus1",
  "num_ref_idx_l1_default_active_minus1",
  "redundant_pic_cnt_present_flag"
]);
var SLICE_FIELDS = /* @__PURE__ */ new Set([
  "nal_unit_type",
  "first_mb_in_slice",
  "slice_type",
  "pic_parameter_set_id",
  "field_pic_flag",
  "num_ref_idx_l0_active_minus1",
  "num_ref_idx_l1_active_minus1"
]);
var H264HeaderInspection = class {
  probe;
  packets = 0;
  bytes = 0;
  valid = true;
  lines = 0;
  section = "";
  fields = /* @__PURE__ */ new Map();
  sps = /* @__PURE__ */ new Set();
  pps = /* @__PURE__ */ new Set();
  signature;
  packet;
  lastIdr = -1;
  bRun = 0;
  constructor(probe) {
    this.probe = probe;
  }
  line(line) {
    if (++this.lines > MAX_LINES || /^(?:\[[^\]]+ @ [^\]]+\]\s*)?\[(?:error|fatal|panic)\]/.test(line))
      return this.valid = false;
    const match = /^\[trace_headers @ [^\]]+\]\s*(?:\[info\]\s*)?(.*)/.exec(line);
    if (!match)
      return this.valid;
    const text = match[1];
    if (/\b(error|invalid|failed|corrupt|overread)\b/i.test(text))
      return this.valid = false;
    if (text.startsWith("Packet:")) {
      this.endSection();
      this.endPacket();
      const packet = /^Packet: (\d+) bytes,( key frame,)? pts (-?\d+), dts (-?\d+), duration (\d+)\.$/.exec(text);
      if (!packet || !packet.slice(1).filter((_, index) => index !== 1).every((value) => Number.isSafeInteger(Number(value))))
        return this.valid = false;
      const size = Number(packet[1]);
      if (size < 1 || Number(packet[5]) < 1)
        return this.valid = false;
      this.bytes += size;
      this.packet = { key: Boolean(packet[2]), slices: 0, lastMb: -1 };
      return this.valid;
    }
    const field = /^\d+\s+([a-zA-Z0-9_]+)(?:\[[^\]]+\])?\s+[01]+\s*=\s*(-?\d+)\s*$/.exec(text);
    if (field) {
      const key = field[1], value = Number(field[2]);
      if (!Number.isSafeInteger(value))
        return this.valid = false;
      if (key === "nal_unit_type" && ![1, 5, 6, 7, 8, 9, 12].includes(value))
        return this.valid = false;
      const allowed = this.section === "Sequence Parameter Set" ? SPS_FIELDS : this.section === "Picture Parameter Set" ? PPS_FIELDS : SLICE_FIELDS;
      if (this.section && allowed.has(key))
        this.fields.set(key, value);
      return this.valid;
    }
    this.endSection();
    if (["Sequence Parameter Set", "Picture Parameter Set", "Slice Header"].includes(text))
      this.section = text;
    return this.valid;
  }
  endSection() {
    if (!this.section)
      return;
    const f = this.fields, get = (key) => f.get(key);
    if (this.section === "Sequence Parameter Set") {
      const limits = LEVELS[this.probe.level];
      const width = (get("pic_width_in_mbs_minus1") + 1) * 16;
      const height = (get("pic_height_in_map_units_minus1") + 1) * 16;
      const mbs = width * height / 256, dpb = get("max_dec_frame_buffering"), refs = get("max_num_ref_frames");
      const crop = (key) => get("frame_cropping_flag") === 0 ? 0 : get(key);
      const w = width - 2 * (crop("frame_crop_left_offset") + crop("frame_crop_right_offset"));
      const h = height - 2 * (crop("frame_crop_top_offset") + crop("frame_crop_bottom_offset"));
      const id = get("seq_parameter_set_id");
      const exact = {
        profile_idc: 100,
        level_idc: this.probe.level,
        chroma_format_idc: 1,
        bit_depth_luma_minus8: 0,
        bit_depth_chroma_minus8: 0,
        frame_mbs_only_flag: 1,
        vui_parameters_present_flag: 1,
        video_signal_type_present_flag: 1,
        video_full_range_flag: 0,
        colour_description_present_flag: 1,
        colour_primaries: 1,
        transfer_characteristics: 1,
        matrix_coefficients: 1,
        bitstream_restriction_flag: 1,
        timing_info_present_flag: 1,
        pic_order_cnt_type: 0
      };
      if (!limits || Object.entries(exact).some(([key, value]) => get(key) !== value) || !Number.isInteger(id) || id < 0 || id > 31 || ![0, 1].includes(get("frame_cropping_flag")) || w !== this.probe.codedWidth || h !== this.probe.codedHeight || !(refs >= 0 && refs <= dpb && dpb <= 4 && dpb >= 1) || !(get("max_num_reorder_frames") >= 0 && get("max_num_reorder_frames") <= Math.min(2, dpb)) || !(get("num_units_in_tick") > 0) || !(get("time_scale") > 0) || Math.abs(get("time_scale") / (2 * get("num_units_in_tick")) - this.probe.fps) > 2e-3 || mbs > limits[0] || mbs * this.probe.fps > limits[1] || mbs * dpb > limits[2] || (width / 16) ** 2 > 8 * limits[0] || (height / 16) ** 2 > 8 * limits[0])
        this.valid = false;
      const signature = JSON.stringify([...f].filter(([key]) => key !== "seq_parameter_set_id").sort(([a], [b]) => a.localeCompare(b)));
      if (this.signature !== void 0 && signature !== this.signature)
        this.valid = false;
      this.signature = signature;
      this.sps.add(id);
    } else if (this.section === "Picture Parameter Set") {
      const id = get("pic_parameter_set_id");
      if (!Number.isInteger(id) || id < 0 || id > 255 || !this.sps.has(get("seq_parameter_set_id")) || get("bottom_field_pic_order_in_frame_present_flag") !== 0 || get("num_slice_groups_minus1") !== 0 || get("redundant_pic_cnt_present_flag") !== 0 || !["num_ref_idx_l0_default_active_minus1", "num_ref_idx_l1_default_active_minus1"].every((key) => get(key) >= 0 && get(key) <= 3))
        this.valid = false;
      this.pps.add(id);
    } else {
      const type = get("slice_type"), mb = get("first_mb_in_slice"), nal = get("nal_unit_type");
      if (!this.packet || !this.pps.has(get("pic_parameter_set_id")) || !Number.isInteger(type) || type < 0 || type > 9 || type % 5 > 2 || ![1, 5].includes(nal) || !Number.isInteger(mb) || mb <= (this.packet?.lastMb ?? -1) || mb >= Math.ceil(this.probe.codedWidth / 16) * Math.ceil(this.probe.codedHeight / 16) || get("field_pic_flag") !== void 0 && get("field_pic_flag") !== 0 || ["num_ref_idx_l0_active_minus1", "num_ref_idx_l1_active_minus1"].some((key) => get(key) !== void 0 && !(get(key) >= 0 && get(key) <= 3)))
        this.valid = false;
      if (this.packet) {
        if (this.packet.slices === 0 && mb !== 0 || this.packet.type !== void 0 && this.packet.type !== type % 5 || this.packet.idr !== void 0 && this.packet.idr !== (nal === 5))
          this.valid = false;
        this.packet.slices++;
        this.packet.type = type % 5;
        this.packet.idr = nal === 5;
        this.packet.lastMb = mb;
      }
    }
    this.section = "";
    this.fields = /* @__PURE__ */ new Map();
  }
  endPacket() {
    if (!this.packet)
      return;
    const p = this.packet;
    if (!p.slices || p.key !== p.idr || p.idr && p.type !== 2)
      this.valid = false;
    if (p.idr)
      this.lastIdr = this.packets;
    if (this.lastIdr < 0 || this.packets - this.lastIdr >= Math.max(1, Math.round(this.probe.fps * 2)))
      this.valid = false;
    this.bRun = p.type === 1 ? this.bRun + 1 : 0;
    if (this.bRun > 2)
      this.valid = false;
    this.packets++;
    this.packet = void 0;
  }
  finish() {
    this.endSection();
    this.endPacket();
    return this.valid && this.sps.size > 0 && this.pps.size > 0 && this.packets > 0;
  }
};
function completed(result) {
  return result.code === 0 && !result.signal && !result.spawnError && !result.timedOut && !result.outputTruncated && !result.stoppedEarly;
}
async function inspectH264Passthrough(runtime, toolchain, source, initialProbe, options, maxBytes) {
  if (!candidate(initialProbe, options))
    return void 0;
  let cleanupDir;
  try {
    const sourceInfo = await stat(source);
    if (!sourceInfo.isFile() || sourceInfo.size < 1 || sourceInfo.size > maxBytes)
      return void 0;
    cleanupDir = await mkdtemp(path3.join(tmpdir(), "screenrig-inspect-"));
    const filePath = path3.join(cleanupDir, "".concat(path3.basename(source, path3.extname(source)) || "media", ".mp4"));
    await copyFile(source, filePath, constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL);
    const snapshot = await stat(filePath);
    if (snapshot.size < 1 || snapshot.size > maxBytes)
      return void 0;
    const probe = await probeMedia(runtime, toolchain, filePath);
    if (!candidate(probe, options))
      return void 0;
    const packets = new VideoPacketInspection(probe, maxBytes), headers = new H264HeaderInspection(probe), run = runProcessFor(runtime);
    const packetResult = await run({
      command: toolchain.ffprobe,
      args: ["-v", "error", ...inputGuardArgs(probe.inputDemuxer), "-show_packets", "-show_entries", "packet=stream_index,pts_time,dts_time,duration_time,size,flags", "-of", "compact=p=0:nk=0", filePath],
      timeoutMs: INSPECTION_TIMEOUT_MS,
      maxLineChars: MAX_LINE_CHARS,
      onStdoutLine: (line) => packets.line(line)
    });
    if (!completed(packetResult) || packetResult.stderrTail.trim() !== "" || !packets.finish())
      return void 0;
    const headerResult = await run({
      command: toolchain.ffmpeg,
      args: ["-hide_banner", "-nostdin", "-nostats", "-xerror", "-loglevel", "level+info", "-copyts", ...inputGuardArgs(probe.inputDemuxer), "-i", filePath, "-map", "0:v:0", "-c:v", "copy", "-copytb", "1", "-bsf:v", "trace_headers", "-f", "null", "-"],
      timeoutMs: INSPECTION_TIMEOUT_MS,
      maxLineChars: MAX_LINE_CHARS,
      onStdoutLine: () => false,
      onStderrLine: (line) => headers.line(line)
    });
    if (!completed(headerResult) || !headers.finish() || headers.packets !== packets.video.count || headers.bytes !== packets.video.bytes)
      return void 0;
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(filePath))
      hash.update(chunk);
    const accepted = { filePath, cleanupDir, sha256: hash.digest("hex"), bytes: snapshot.size, probe };
    cleanupDir = void 0;
    return accepted;
  } catch {
    return void 0;
  } finally {
    if (cleanupDir)
      await rm(cleanupDir, { recursive: true, force: true });
  }
}

// dist/media/transcode.js
var transcode_exports = {};
__export(transcode_exports, {
  AUDIO_BITRATE: () => AUDIO_BITRATE,
  DEFAULT_CODEC: () => DEFAULT_CODEC,
  DEFAULT_MAX_FPS: () => DEFAULT_MAX_FPS,
  DEFAULT_WEBP_QUALITY: () => DEFAULT_WEBP_QUALITY,
  MAX_AUDIO_BYTES: () => MAX_AUDIO_BYTES,
  MAX_AUDIO_SECONDS: () => MAX_AUDIO_SECONDS,
  MAX_EDGE: () => MAX_EDGE,
  MIN_AUDIO_SECONDS: () => MIN_AUDIO_SECONDS,
  boundedImageSize: () => boundedImageSize,
  boundedScaleFilter: () => boundedScaleFilter,
  boundedSize: () => boundedSize,
  classifySource: () => classifySource,
  encodeTiming: () => encodeTiming,
  hasWebpEncoder: () => hasWebpEncoder,
  isAnimated: () => isAnimated,
  isHdr: () => isHdr,
  planAudioArgs: () => planAudioArgs,
  summarizeFfmpegError: () => summarizeFfmpegError,
  transcodeForUpload: () => transcodeForUpload,
  videoFilterChain: () => videoFilterChain
});
import { mkdtemp as mkdtemp2, readFile, rm as rm2, stat as stat2 } from "node:fs/promises";
import { tmpdir as tmpdir2 } from "node:os";
import path4 from "node:path";
function loggingProgressReporter(inner, span) {
  let lastPercent = -1;
  return {
    start(info) {
      span.progress({
        stage: info.stage,
        target: info.target,
        source_bytes: info.sourceBytes,
        width: info.width,
        height: info.height
      });
      inner.start(info);
    },
    update(fraction) {
      const percent = Math.floor(Math.min(1, Math.max(0, fraction)) * 100);
      if (percent === 100 || percent - lastPercent >= 5) {
        lastPercent = percent;
        span.progress({ percent });
      }
      inner.update(fraction);
    },
    finish(info) {
      inner.finish(info);
    },
    failed() {
      inner.failed();
    }
  };
}
var MAX_EDGE = MAX_VIDEO_EDGE;
var DEFAULT_WEBP_QUALITY = 90;
function imageMaxEdge(options) {
  return options.maxEdge ?? MAX_EDGE;
}
var DEFAULT_CODEC = "h264";
var VIDEO_EXTENSIONS = /* @__PURE__ */ new Set([
  ".mp4",
  ".m4v",
  ".mov",
  ".webm",
  ".mkv",
  ".avi",
  ".mpg",
  ".mpeg",
  ".ts",
  ".m2ts",
  ".wmv",
  ".flv",
  ".ogv",
  ".3gp"
]);
var IMAGE_EXTENSIONS = /* @__PURE__ */ new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".bmp",
  ".tif",
  ".tiff",
  ".avif",
  ".heic",
  ".heif"
]);
var AUDIO_EXTENSIONS = /* @__PURE__ */ new Set([
  ".mp3",
  ".wav",
  ".wave",
  ".aac",
  ".m4a",
  ".m4b",
  ".ogg",
  ".oga",
  ".opus",
  ".flac",
  ".aif",
  ".aiff",
  ".wma"
]);
function classifySource(filePath, explicitContentType) {
  if (explicitContentType?.startsWith("video/"))
    return "video";
  if (explicitContentType?.startsWith("image/"))
    return "image";
  if (explicitContentType?.startsWith("audio/"))
    return "audio";
  const extension = path4.extname(filePath).toLowerCase();
  if (VIDEO_EXTENSIONS.has(extension))
    return "video";
  if (IMAGE_EXTENSIONS.has(extension))
    return "image";
  if (AUDIO_EXTENSIONS.has(extension))
    return "audio";
  throw usageError("Cannot tell whether ".concat(path4.basename(filePath), " is video, image, or audio from its extension. ") + "Add --content-type with the source type, or add --no-transcode to upload the bytes unchanged.");
}
async function transcodeForUpload(request) {
  const { runtime, filePath, options } = request;
  const logger = loggerOf(runtime);
  return logger.withLocal({ op: "media.transcode", message: "transcode ".concat(path4.basename(filePath)) }, async (transcodeSpan) => {
    const reporter = loggingProgressReporter(request.reporter ?? silentProgressReporter(), transcodeSpan);
    const kind = classifySource(filePath, request.explicitContentType);
    if (kind !== "video" && (options.preset || options.noAudio))
      throw usageError("--preset and --no-audio apply to video uploads only.");
    const toolchain = await resolveFfmpegToolchain(runtime);
    const probe = await probeMedia(runtime, toolchain, filePath);
    const sourceBytes = (await stat2(filePath)).size;
    if (kind === "audio") {
      return transcodeAudio(runtime, toolchain, probe, filePath, sourceBytes, reporter, transcodeSpan);
    }
    const sourceWebpBytes = kind === "image" && (probe.codec === "webp" || path4.extname(filePath).toLowerCase() === ".webp" || request.explicitContentType === "image/webp") ? await readFile(filePath, { flag: "r" }) : void 0;
    const sourceWebp = sourceWebpBytes ? logger.enabled ? await logger.withLocal({ op: "webp.inspect", message: "inspect ".concat(path4.basename(filePath)) }, async (span) => {
      const container = readWebpContainer(sourceWebpBytes);
      span.finish({
        animated: container?.animated,
        lossless: container?.lossless,
        width: container?.width,
        height: container?.height,
        byte_length: sourceWebpBytes.byteLength
      });
      return container;
    }) : readWebpContainer(sourceWebpBytes) : void 0;
    if (!probe.hasVideo) {
      if (sourceWebp?.animated) {
        if (sourceWebp.width > imageMaxEdge(options) || sourceWebp.height > imageMaxEdge(options)) {
          throw usageError("".concat(path4.basename(filePath), " is an animated WebP of ").concat(sourceWebp.width, "x").concat(sourceWebp.height, ", ") + "which exceeds the ".concat(imageMaxEdge(options), "px bound, and ffmpeg cannot decode animated WebP to resize it. ") + "Supply the original source, or add --no-transcode to upload it unchanged.");
        }
        transcodeSpan.finish({
          passthrough: true,
          stage: "image",
          source_bytes: sourceBytes,
          output_bytes: sourceBytes,
          width: sourceWebp.width,
          height: sourceWebp.height
        });
        return {
          filePath,
          filename: path4.basename(filePath),
          contentType: "image/webp",
          passthrough: true,
          reason: "source is already an animated WebP within ".concat(imageMaxEdge(options), "px on both edges"),
          stage: "image",
          sourceBytes,
          outputBytes: sourceBytes,
          durationMs: 0,
          width: sourceWebp.width,
          height: sourceWebp.height,
          sourceWidth: sourceWebp.width,
          sourceHeight: sourceWebp.height,
          // Read from the RIFF header of the exact bytes being uploaded.
          dimensionsMeasured: true,
          warnings: []
        };
      }
      throw usageError("ffprobe found no decodable ".concat(kind, " stream in ").concat(path4.basename(filePath), ". ") + "Add --no-transcode to upload the bytes unchanged.");
    }
    if (kind === "video" && request.videoBytes === void 0)
      throw new Error("A video transcode needs the project's video limit.");
    const verified = kind === "video" ? await inspectH264Passthrough(runtime, toolchain, filePath, probe, options, request.videoBytes) : void 0;
    const passthrough = verified ? "source H.264 passed full compressed-stream delivery checks; original bytes preserved" : passthroughReason(kind, probe, options, sourceWebp);
    if (passthrough) {
      const passedProbe = verified?.probe ?? probe;
      const passedBytes = verified?.bytes ?? sourceBytes;
      transcodeSpan.finish({
        passthrough: true,
        stage: kind,
        source_bytes: passedBytes,
        output_bytes: passedBytes,
        width: passedProbe.displayWidth,
        height: passedProbe.displayHeight,
        reason: passthrough
      });
      return {
        filePath,
        filename: path4.basename(filePath),
        contentType: kind === "video" ? "video/mp4" : "image/webp",
        passthrough: true,
        reason: passthrough,
        ...verified ? {
          filePath: verified.filePath,
          filename: path4.basename(verified.filePath),
          cleanupDir: verified.cleanupDir,
          verifiedSha256: verified.sha256,
          video: videoSummary(verified.probe, options)
        } : {},
        stage: kind,
        sourceBytes: passedBytes,
        outputBytes: passedBytes,
        durationMs: 0,
        width: passedProbe.displayWidth,
        height: passedProbe.displayHeight,
        sourceWidth: passedProbe.displayWidth,
        sourceHeight: passedProbe.displayHeight,
        // A passthrough uploads the probed source verbatim, so this is measured.
        dimensionsMeasured: true,
        warnings: []
      };
    }
    const extension = kind === "video" ? ".mp4" : ".webp";
    const stem = path4.basename(filePath, path4.extname(filePath));
    const filename = "".concat(stem || "media").concat(extension);
    const cleanupDir = await mkdtemp2(path4.join(tmpdir2(), "screenrig-transcode-"));
    const outputPath = path4.join(cleanupDir, filename);
    try {
      const plan = kind === "video" ? planVideo(toolchain, probe, options, filePath, outputPath) : await planImage(runtime, toolchain, probe, options, filePath, outputPath);
      reporter.start({
        stage: kind,
        target: plan.target,
        sourceBytes,
        durationSeconds: plan.progressDurationSeconds,
        width: probe.displayWidth,
        height: probe.displayHeight
      });
      const startedAt = runtime.now().getTime();
      const tool = path4.basename(plan.command) || plan.command;
      if (tool === "cwebp" || tool.endsWith("cwebp")) {
        await logger.withLocal({ op: "webp.encode", message: "cwebp fallback", encoder: "cwebp" }, async (span) => {
          await runEncode(runtime, plan.command, plan.args, plan.progressDurationSeconds, reporter);
          span.finish({ encoder: "cwebp", width: plan.outputWidth, height: plan.outputHeight });
        });
      } else {
        await runEncode(runtime, plan.command, plan.args, plan.progressDurationSeconds, reporter);
      }
      let outputBytes;
      try {
        outputBytes = (await stat2(outputPath)).size;
      } catch {
        throw usageError("".concat(tool, " reported success but wrote no output file."));
      }
      if (outputBytes < 1) {
        throw usageError("".concat(tool, " wrote an empty output file."));
      }
      const durationMs = runtime.now().getTime() - startedAt;
      if (kind === "image") {
        await requireLossyDeliveryWebp(outputPath);
      }
      let video;
      let measured;
      if (plan.delivery) {
        const outputProbe = await probeMedia(runtime, toolchain, outputPath);
        validateVideoOutput(outputProbe, plan.delivery, options);
        measured = { width: outputProbe.displayWidth, height: outputProbe.displayHeight };
        video = videoSummary(outputProbe, options);
      } else {
        measured = await measureOutput(runtime, toolchain, outputPath, kind);
      }
      const warnings = [...plan.warnings];
      const finalWidth = measured?.width ?? plan.outputWidth;
      const finalHeight = measured?.height ?? plan.outputHeight;
      const resized = kind === "image" && (probe.displayWidth > imageMaxEdge(options) || probe.displayHeight > imageMaxEdge(options)) && (finalWidth !== probe.displayWidth || finalHeight !== probe.displayHeight) ? {
        sourceWidth: probe.displayWidth,
        sourceHeight: probe.displayHeight,
        width: finalWidth,
        height: finalHeight,
        maxEdge: imageMaxEdge(options)
      } : void 0;
      if (!measured) {
        warnings.push("The CLI could not measure the transcoded file, so the reported width and height are the planned values and may differ from the delivered file by a pixel or two.");
      }
      reporter.finish({ outputBytes, elapsedMs: durationMs });
      transcodeSpan.finish({
        passthrough: false,
        stage: kind,
        source_bytes: sourceBytes,
        output_bytes: outputBytes,
        width: measured?.width ?? plan.outputWidth,
        height: measured?.height ?? plan.outputHeight,
        dimensions_measured: measured !== void 0,
        encoder: tool,
        duration_ms: durationMs
      });
      return {
        filePath: outputPath,
        filename,
        contentType: kind === "video" ? "video/mp4" : "image/webp",
        passthrough: false,
        reason: plan.reason,
        stage: kind,
        sourceBytes,
        outputBytes,
        durationMs,
        width: finalWidth,
        height: finalHeight,
        sourceWidth: probe.displayWidth,
        sourceHeight: probe.displayHeight,
        dimensionsMeasured: measured !== void 0,
        ...video ? { video } : {},
        ...resized ? { resized } : {},
        warnings,
        cleanupDir
      };
    } catch (error) {
      reporter.failed();
      await rm2(cleanupDir, { recursive: true, force: true });
      throw error;
    }
  });
}
var AUDIO_BITRATE = "128k";
var MIN_AUDIO_SECONDS = 1;
var MAX_AUDIO_SECONDS = 3 * 60 * 60;
var MAX_AUDIO_BYTES = 170 * 1024 * 1024;
function planAudioArgs(probe, filePath, outputPath) {
  const sampleRate = probe.audioSampleRate === 48e3 ? 48e3 : 44100;
  const channels = probe.audioChannels === 1 ? 1 : 2;
  return [
    "-hide_banner",
    "-nostdin",
    "-y",
    ...inputGuardArgs(probe.inputDemuxer),
    "-i",
    filePath,
    "-map",
    "0:a:0",
    "-vn",
    "-sn",
    "-dn",
    "-map_metadata",
    "-1",
    "-c:a",
    "libmp3lame",
    "-b:a",
    AUDIO_BITRATE,
    "-ar",
    String(sampleRate),
    "-ac",
    String(channels),
    "-f",
    "mp3",
    "-progress",
    "pipe:1",
    "-nostats",
    outputPath
  ];
}
function isMp3Source(probe) {
  return probe.audioCodec === "mp3" && probe.formatNames.includes("mp3");
}
async function transcodeAudio(runtime, toolchain, probe, filePath, sourceBytes, reporter, span) {
  const name = path4.basename(filePath);
  if (!probe.hasAudio) {
    throw usageError("ffprobe found no decodable audio stream in ".concat(name, ". Add --no-transcode to upload MP3 bytes unchanged."));
  }
  if (probe.durationSeconds > 0 && (probe.durationSeconds < MIN_AUDIO_SECONDS || probe.durationSeconds > MAX_AUDIO_SECONDS)) {
    throw usageError("".concat(name, " runs ").concat(probe.durationSeconds.toFixed(1), " s; soundtrack audio must be 1 second to 3 hours long."));
  }
  const base = {
    stage: "audio",
    sourceBytes,
    durationMs: 0,
    width: 0,
    height: 0,
    sourceWidth: 0,
    sourceHeight: 0,
    dimensionsMeasured: false,
    warnings: []
  };
  if (isMp3Source(probe) && sourceBytes <= MAX_AUDIO_BYTES) {
    const reason = "source is already MP3; original bytes preserved";
    span.finish({ passthrough: true, stage: "audio", source_bytes: sourceBytes, output_bytes: sourceBytes, reason });
    return { ...base, filePath, filename: name, contentType: "audio/mpeg", passthrough: true, reason, outputBytes: sourceBytes };
  }
  if (!toolchain.encoders.has("libmp3lame")) {
    throw usageError(isMp3Source(probe) ? "".concat(name, " is larger than the ").concat(MAX_AUDIO_BYTES / 1024 / 1024, " MiB audio limit, and the resolved ffmpeg has no libmp3lame encoder ") + "to re-encode it at 128 kb/s. Install an ffmpeg build with LAME, or re-encode it at a lower bitrate yourself." : "The resolved ffmpeg has no libmp3lame encoder, so it cannot convert this audio to MP3. Install an ffmpeg build with LAME, or convert the file to MP3 yourself and upload that.");
  }
  const stem = path4.basename(filePath, path4.extname(filePath));
  const filename = "".concat(stem || "audio", ".mp3");
  const cleanupDir = await mkdtemp2(path4.join(tmpdir2(), "screenrig-transcode-"));
  const outputPath = path4.join(cleanupDir, filename);
  try {
    const target = "MP3 ".concat(AUDIO_BITRATE.replace("k", " kb/s"));
    reporter.start({ stage: "audio", target, sourceBytes, durationSeconds: probe.durationSeconds, width: 0, height: 0 });
    const startedAt = runtime.now().getTime();
    await runEncode(runtime, toolchain.ffmpeg, planAudioArgs(probe, filePath, outputPath), probe.durationSeconds, reporter);
    let outputBytes;
    try {
      outputBytes = (await stat2(outputPath)).size;
    } catch {
      throw usageError("ffmpeg reported success but wrote no output file.");
    }
    if (outputBytes < 1)
      throw usageError("ffmpeg wrote an empty output file.");
    const outputProbe = await probeMedia(runtime, toolchain, outputPath);
    if (!isMp3Source(outputProbe))
      throw usageError("ffmpeg did not write an MP3 file the CLI can read.");
    const durationMs = runtime.now().getTime() - startedAt;
    reporter.finish({ outputBytes, elapsedMs: durationMs });
    const reason = "".concat(probe.audioCodec || "source audio", " converted to ").concat(target);
    span.finish({ passthrough: false, stage: "audio", source_bytes: sourceBytes, output_bytes: outputBytes, encoder: "ffmpeg", duration_ms: durationMs });
    return { ...base, filePath: outputPath, filename, contentType: "audio/mpeg", passthrough: false, reason, outputBytes, durationMs, cleanupDir };
  } catch (error) {
    reporter.failed();
    await rm2(cleanupDir, { recursive: true, force: true });
    throw error;
  }
}
function videoSummary(probe, options) {
  return {
    codec: options.codec,
    profile: probe.profile,
    level: String(probe.level / (options.codec === "h264" ? 10 : 30)),
    fps: probe.fps,
    audio: probe.hasAudio,
    scan: probe.fieldOrder || "unknown",
    ...options.preset ? { preset: options.preset } : {}
  };
}
async function requireLossyDeliveryWebp(outputPath) {
  let bytes;
  try {
    bytes = await readFile(outputPath, { flag: "r" });
  } catch {
    throw usageError("The image encoder reported success but the WebP output could not be read.");
  }
  const container = readWebpContainer(bytes);
  if (!container || container.width < 1 || container.height < 1) {
    throw usageError("The image encoder did not write a WebP file the CLI can read.");
  }
  if (container.lossless) {
    throw usageError("The image encoder wrote lossless WebP (VP8L). Encode lossy WebP that keeps alpha.");
  }
}
async function measureOutput(runtime, toolchain, outputPath, kind) {
  try {
    const probe = await probeMedia(runtime, toolchain, outputPath);
    if (probe.hasVideo && probe.displayWidth > 0 && probe.displayHeight > 0) {
      return { width: probe.displayWidth, height: probe.displayHeight };
    }
  } catch {
  }
  if (kind === "image") {
    try {
      const container = readWebpContainer(await readFile(outputPath, { flag: "r" }));
      if (container && container.width > 0 && container.height > 0) {
        return { width: container.width, height: container.height };
      }
    } catch {
      return void 0;
    }
  }
  return void 0;
}
function passthroughReason(kind, probe, options, sourceWebp) {
  if (kind !== "image") {
    return void 0;
  }
  if (probe.codec !== "webp") {
    return void 0;
  }
  if (sourceWebp?.lossless) {
    return void 0;
  }
  if (probe.displayWidth > imageMaxEdge(options) || probe.displayHeight > imageMaxEdge(options)) {
    return void 0;
  }
  return "source is already WebP within ".concat(imageMaxEdge(options), "px on both edges");
}
function boundedSize(width, height, maxEdge) {
  if (width <= 0 || height <= 0) {
    return { width, height };
  }
  const scale = Math.min(1, maxEdge / width, maxEdge / height);
  if (scale >= 1) {
    return { width, height };
  }
  const even = (value) => Math.max(2, Math.round(value / 2) * 2);
  return { width: even(width * scale), height: even(height * scale) };
}
function boundedImageSize(width, height, maxEdge) {
  if (width <= 0 || height <= 0) {
    return { width, height };
  }
  const scale = Math.min(1, maxEdge / width, maxEdge / height);
  if (scale >= 1) {
    return { width, height };
  }
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}
function hasWebpEncoder(toolchain, animated) {
  return toolchain.encoders.has("libwebp") || animated && toolchain.encoders.has("libwebp_anim");
}
function boundedScaleFilter(maxEdge) {
  return "scale=w='min(".concat(maxEdge, ",iw)':h='min(").concat(maxEdge, ",ih)'") + ":force_original_aspect_ratio=decrease:force_divisible_by=2";
}
function isHdr(probe) {
  if (probe.colorTransfer === "smpte2084" || probe.colorTransfer === "arib-std-b67") {
    return true;
  }
  return probe.colorPrimaries === "bt2020" || probe.colorSpace === "bt2020nc" || probe.colorSpace === "bt2020c";
}
function zscaleInputOptions(probe) {
  let primaries = probe.colorPrimaries;
  let transfer = probe.colorTransfer;
  let matrix = probe.colorSpace;
  if (primaries === "" && (matrix === "bt2020nc" || matrix === "bt2020c")) {
    primaries = "bt2020";
  }
  if (matrix === "" && primaries === "bt2020") {
    matrix = "bt2020nc";
  }
  if (transfer === "" && (primaries === "bt2020" || matrix === "bt2020nc" || matrix === "bt2020c")) {
    transfer = "bt709";
  }
  const options = [];
  if (primaries)
    options.push("pin=".concat(primaries));
  if (transfer)
    options.push("tin=".concat(transfer));
  if (matrix)
    options.push("min=".concat(matrix));
  return options;
}
function videoFilterChain(toolchain, probe, maxEdge, outputSize) {
  const scale = "".concat(outputSize ? "scale=w=".concat(outputSize.width, ":h=").concat(outputSize.height) : boundedScaleFilter(maxEdge), ",setsar=1");
  if (!isHdr(probe)) {
    const colour = [probe.colorPrimaries, probe.colorTransfer, probe.colorSpace];
    if (colour.every((value) => value !== "") && colour.some((value) => value !== "bt709")) {
      if (!toolchain.filters.has("colorspace")) {
        throw usageError("This ffmpeg build has no colorspace filter to convert the SDR source to Rec.709. Install an ffmpeg build with the colorspace filter.");
      }
      return { filter: "".concat(scale, ",colorspace=all=bt709:range=tv:format=yuv420p"), warnings: [] };
    }
    return { filter: scale, warnings: [] };
  }
  if (!toolchain.filters.has("zscale") || !toolchain.filters.has("tonemap")) {
    return {
      filter: "".concat(scale, ",format=yuv420p"),
      warnings: [
        "This ffmpeg build has no zscale or tonemap filter, so the HDR source was converted without tone mapping. Colours may look washed out. Rebuild ffmpeg with libzimg for a tone-mapped result."
      ]
    };
  }
  const inputColor = zscaleInputOptions(probe);
  const hdrTransfer = probe.colorTransfer === "smpte2084" || probe.colorTransfer === "arib-std-b67";
  if (hdrTransfer) {
    return {
      filter: "".concat(scale) + ",zscale=".concat([...inputColor, "t=linear", "npl=100"].join(":")) + ",format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p",
      warnings: []
    };
  }
  return {
    filter: "".concat(scale) + ",zscale=".concat([...inputColor, "p=bt709", "t=bt709", "m=bt709", "r=tv"].join(":")) + ",format=yuv420p",
    warnings: []
  };
}
function encodeTiming(_probe, outputFps) {
  const gop = Math.max(1, Math.round(outputFps * 2));
  return { rate: formatRate(outputFps), gop };
}
function formatRate(fps) {
  const rounded = Math.round(fps);
  return Math.abs(fps - rounded) < 1e-6 ? String(rounded) : fps.toFixed(6).replace(/0+$/, "");
}
var REC709_OUTPUT = [
  "-color_primaries",
  "bt709",
  "-color_trc",
  "bt709",
  "-colorspace",
  "bt709",
  "-color_range",
  "tv"
];
function planVideo(toolchain, probe, options, input, output) {
  const encoder = options.codec === "hevc" ? "libx265" : "libx264";
  const alternate = options.codec === "hevc" ? "--codec h264" : "--codec hevc";
  if (!toolchain.encoders.has(encoder)) {
    throw usageError("This ffmpeg build has no ".concat(encoder, " encoder, so it cannot produce ").concat(options.codec === "hevc" ? "H.265" : "H.264", ". Install an ffmpeg built with ").concat(encoder, ", or add ").concat(alternate, "."), {
      command: "screenrig doctor",
      reason: "Report which encoders the resolved ffmpeg build provides."
    });
  }
  const delivery = planVideoDelivery(probe, options);
  const { filter, warnings } = videoFilterChain(toolchain, probe, MAX_VIDEO_EDGE, delivery);
  const { rate, gop } = encodeTiming(probe, delivery.fps);
  const size = delivery;
  const args = [
    ...inputGuardArgs(probe.inputDemuxer),
    "-i",
    input,
    "-f",
    "mp4",
    "-vf",
    filter,
    "-map",
    "0:v:0",
    ...delivery.audio ? ["-map", "0:a:0?"] : [],
    "-c:v",
    encoder
  ];
  if (options.codec === "hevc") {
    args.push("-tag:v", "hvc1", "-profile:v", "main", "-level:v", delivery.level, "-preset", "fast", "-crf", "28", "-maxrate", "8M", "-bufsize", "16M", "-pix_fmt", "yuv420p", ...REC709_OUTPUT, "-bf", "2", "-r", rate, "-g", String(gop), "-x265-params", "level-idc=".concat(delivery.level, ":colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited:min-keyint=").concat(gop, ":scenecut=0:log-level=error"));
  } else {
    args.push(
      "-profile:v",
      "high",
      "-level:v",
      delivery.level,
      "-preset",
      "fast",
      "-crf",
      "23",
      "-maxrate",
      "8M",
      "-bufsize",
      "16M",
      "-pix_fmt",
      "yuv420p",
      ...REC709_OUTPUT,
      "-bf",
      "2",
      "-r",
      rate,
      "-g",
      String(gop),
      "-x264-params",
      "colorprim=bt709:transfer=bt709:colormatrix=bt709:fullrange=off",
      "-refs",
      "2",
      // Match the fast preset; allow four DPB frames including B-frame reordering.
      "-keyint_min",
      String(gop),
      "-sc_threshold",
      "0"
    );
  }
  args.push("-movflags", "+faststart", ...delivery.audio ? ["-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"] : ["-an"], "-write_tmcd", "0", "-threads", "0", "-progress", "pipe:1", "-nostdin", "-y", output);
  return {
    delivery,
    command: toolchain.ffmpeg,
    args,
    target: options.codec === "hevc" ? "H.265 MP4" : "H.264 MP4",
    reason: "re-encoded to ".concat(options.codec === "hevc" ? "H.265" : "H.264", " MP4, level ").concat(delivery.level, ", ") + "".concat(delivery.width, "x").concat(delivery.height, " at ").concat(rate, " fps").concat(options.preset ? " (".concat(options.preset, ")") : "").concat(options.noAudio ? ", without audio" : ""),
    progressDurationSeconds: probe.durationSeconds,
    outputWidth: size.width,
    outputHeight: size.height,
    warnings
  };
}
function isAnimated(probe) {
  if (probe.frameCount > 1) {
    return true;
  }
  return probe.frameCount === 0 && probe.durationSeconds > 0 && probe.fps > 0 && probe.durationSeconds * probe.fps > 1.5;
}
async function planImage(runtime, toolchain, probe, options, input, output) {
  const animated = isAnimated(probe);
  if (hasWebpEncoder(toolchain, animated)) {
    return planImageFfmpeg(toolchain, probe, options, input, output, animated);
  }
  if (animated) {
    throw usageError("This ffmpeg build has no libwebp encoder, so it cannot produce animated WebP. cwebp encodes stills only. Install an ffmpeg built with libwebp, or add --no-transcode to upload the source unchanged.", {
      command: "screenrig doctor",
      reason: "Report which image encoders the resolved toolchain provides."
    });
  }
  const cwebp = await resolveCwebpToolchain(runtime);
  if (!cwebp) {
    throw usageError("This ffmpeg build has no libwebp encoder, and cwebp is not available, so the CLI cannot produce WebP. Install an ffmpeg built with libwebp, or install cwebp on PATH (or set SCREENRIG_CWEBP). Add --no-transcode only when the source is already delivery WebP.", {
      command: "screenrig doctor",
      reason: "Report which image encoders the resolved toolchain provides."
    });
  }
  return planImageCwebp(cwebp, probe, options, input, output);
}
function planImageFfmpeg(toolchain, probe, options, input, output, animated) {
  const size = boundedSize(probe.displayWidth, probe.displayHeight, imageMaxEdge(options));
  const scale = "scale=w='min(".concat(imageMaxEdge(options), ",iw)':h='min(").concat(imageMaxEdge(options), ",ih)'") + ":force_original_aspect_ratio=decrease";
  const encoder = animated && toolchain.encoders.has("libwebp_anim") ? "libwebp_anim" : "libwebp";
  const args = [...inputGuardArgs(probe.inputDemuxer), "-i", input, "-f", "webp", "-vf", scale];
  if (!animated) {
    args.push("-frames:v", "1");
  } else {
    args.push("-loop", "0");
  }
  args.push("-c:v", encoder, "-pix_fmt", probe.hasAlpha ? "yuva420p" : "yuv420p", "-quality", String(options.webpQuality), "-preset", "picture", "-compression_level", "6", "-progress", "pipe:1", "-nostdin", "-y", output);
  return {
    command: toolchain.ffmpeg,
    args,
    target: animated ? "animated WebP" : "WebP",
    reason: "converted to ".concat(animated ? "animated " : "", "WebP quality ").concat(options.webpQuality, ", bounded to ").concat(imageMaxEdge(options), "px on both edges"),
    progressDurationSeconds: animated ? probe.durationSeconds : 0,
    outputWidth: size.width,
    outputHeight: size.height,
    warnings: []
  };
}
function planImageCwebp(cwebp, probe, options, input, output) {
  const size = boundedImageSize(probe.displayWidth, probe.displayHeight, imageMaxEdge(options));
  const needsResize = size.width !== probe.displayWidth || size.height !== probe.displayHeight;
  const args = ["-q", String(options.webpQuality), "-alpha_q", "100"];
  if (needsResize) {
    args.push("-resize", String(size.width), String(size.height));
  }
  args.push(input, "-o", output);
  return {
    command: cwebp.cwebp,
    args,
    target: "WebP",
    reason: "converted to WebP quality ".concat(options.webpQuality, " with cwebp, bounded to ").concat(imageMaxEdge(options), "px on both edges"),
    progressDurationSeconds: 0,
    outputWidth: size.width,
    outputHeight: size.height,
    warnings: []
  };
}
async function runEncode(runtime, command, args, durationSeconds, reporter) {
  const run = runProcessFor(runtime);
  const tool = path4.basename(command) || command;
  let sawEnd = false;
  const result = await run({
    command,
    args,
    // ffmpeg `-progress pipe:1` is line-oriented. cwebp is not; streaming its
    // stdout as UTF-8 progress records would misread a still encode.
    ...args.includes("-progress") ? {
      onStdoutLine: (line) => {
        const separator = line.indexOf("=");
        if (separator < 0) {
          return;
        }
        const key = line.slice(0, separator).trim();
        const value = line.slice(separator + 1).trim();
        if (key === "out_time_ms" || key === "out_time_us") {
          const micros = Number.parseFloat(value);
          if (durationSeconds > 0 && Number.isFinite(micros) && micros > 0) {
            reporter.update(micros / 1e6 / durationSeconds);
          }
          return;
        }
        if (key === "progress" && value === "end") {
          sawEnd = true;
          reporter.update(1);
        }
      }
    } : {}
  });
  if (result.spawnError) {
    throw usageError("".concat(tool, " could not start: ").concat(redactText(result.spawnError), "."));
  }
  if (result.code !== 0) {
    throw usageError("".concat(tool, " exited with status ").concat(result.code ?? "unknown", ": ").concat(summarizeFfmpegError(result.stderrTail)));
  }
  if (!sawEnd) {
    reporter.update(1);
  }
}
function summarizeFfmpegError(stderrTail) {
  const lines = redactText(stderrTail).split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
  const tail = lines.slice(-4).join(" | ");
  return tail.length > 600 ? "".concat(tail.slice(0, 600), "...") : tail || "no diagnostic output";
}

// dist/commands.js
var commands_exports = {};
__export(commands_exports, {
  EVENT_STREAM_BACKOFF_CAP_MS: () => EVENT_STREAM_BACKOFF_CAP_MS,
  EVENT_STREAM_BACKOFF_MS: () => EVENT_STREAM_BACKOFF_MS,
  FollowBackoff: () => FollowBackoff,
  MEDIA_FOLDER_ID_PATTERN: () => MEDIA_FOLDER_ID_PATTERN,
  PLAYBACK_DAY_PATTERN: () => PLAYBACK_DAY_PATTERN,
  RATE_LIMIT_WAIT_CAP_MS: () => RATE_LIMIT_WAIT_CAP_MS,
  accessibleProjects: () => accessibleProjects,
  adsListOption: () => adsListOption,
  aggregateDays: () => aggregateDays,
  clientFor: () => clientFor,
  commandHandler: () => commandHandler,
  createdJsonBody: () => createdJsonBody,
  credentialRetiredError: () => credentialRetiredError,
  followOutput: () => followOutput,
  handleVersion: () => handleVersion,
  humanLines: () => humanLines,
  identityForCommand: () => identityForCommand,
  isAbortError: () => isAbortError,
  isHardFollowError: () => isHardFollowError,
  isPlainContactEmail: () => isPlainContactEmail,
  isScreenId: () => isScreenId,
  jsonBody: () => jsonBody,
  libraryQuery: () => libraryQuery,
  mediaFolderId: () => mediaFolderId,
  missingCredentialError: () => missingCredentialError,
  oauthSessionFor: () => oauthSessionFor,
  oauthSessions: () => oauthSessions,
  pendingReviewResult: () => pendingReviewResult,
  playbackFormat: () => playbackFormat,
  playlistWriteResult: () => playlistWriteResult,
  progressReporterFor: () => progressReporterFor,
  readFeedbackBody: () => readFeedbackBody,
  reportFileOf: () => reportFileOf,
  requireFlagValue: () => requireFlagValue,
  requireInputFile: () => requireInputFile,
  requirePrivateNoStore: () => requirePrivateNoStore,
  resolveDownloadOutput: () => resolveDownloadOutput,
  resolveProjectContext: () => resolveProjectContext,
  reviewNoteFrom: () => reviewNoteFrom,
  sessionRuntime: () => sessionRuntime,
  showWithContext: () => showWithContext,
  simpleGet: () => simpleGet,
  simpleList: () => simpleList,
  sleepWhileOpen: () => sleepWhileOpen,
  streamEnvelope: () => streamEnvelope,
  streamToken: () => streamToken,
  transcodeOptionsFromArgs: () => transcodeOptionsFromArgs,
  transportFor: () => transportFor,
  uploadScopeFromArgs: () => uploadScopeFromArgs,
  uptimeDays: () => uptimeDays,
  webhookRevisionHeaders: () => webhookRevisionHeaders,
  writeRecoveries: () => writeRecoveries
});
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { finished } from "node:stream";
import { tmpdir as tmpdir3 } from "node:os";
import { readFile as readFile2, stat as stat3 } from "node:fs/promises";
import path5 from "node:path";
function isPlainContactEmail(email) {
  const parts = email.split("@");
  const local = parts[0] ?? "";
  const domain = parts[1] ?? "";
  const localValid = local.length > 0 && local.length <= 64 && !local.startsWith(".") && !local.endsWith(".") && !local.includes("..") && /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/.test(local);
  const labels = domain.split(".");
  const domainValid = labels.length >= 2 && labels.every((label) => label.length > 0 && label.length <= 63 && /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label));
  return email.length >= 3 && email.length <= 254 && parts.length === 2 && localValid && domainValid;
}
function transportFor(runtime, apiUrl, token) {
  const base = runtime.transport ?? new FetchTransport(apiUrl, token);
  return loggingTransport(base, loggerOf(runtime));
}
var oauthSessions = /* @__PURE__ */ new WeakMap();
function sessionRuntime(runtime) {
  return { fs: { ...runtime.fs, settings: runtime.settings, homedir: runtime.homedir }, now: runtime.now, sleep: runtime.sleep, logger: loggerOf(runtime) };
}
function oauthSessionFor(runtime, resolved) {
  let session = oauthSessions.get(runtime);
  if (!session) {
    session = new OAuthSession(resolved.configPath, resolved.apiUrl, transportFor(runtime, resolved.apiUrl), sessionRuntime(runtime), serviceCredentials.get(runtime), resolved.signInKey);
    oauthSessions.set(runtime, session);
  }
  return session;
}
async function streamToken(runtime, token) {
  const claims = accessClaims(token);
  const session = oauthSessions.get(runtime);
  if (!session || !(claims?.sid || session.serviceMode))
    return token;
  return await session.accessFor(void 0) ?? token;
}
var CREDENTIAL_COMMANDS = /* @__PURE__ */ new Set(["project list", "project use", "agent status"]);
var STORED_CREDENTIAL_COMMANDS = /* @__PURE__ */ new Set(["logout", "agent enroll", "agent disconnect", "agent revoke-identity"]);
function credentialRetiredError() {
  return new CliError(makeProblem("credential_retired", "Credential retired", 401, "This installation's stored credential is no longer accepted. Run screenrig login to sign it in; a person approves it in the dashboard. To create a new project instead, screenrig agent enroll --email ADDRESS --organization NAME replaces it. Nothing was sent.", {
    next: { command: "screenrig login", reason: "Signs this installation in; a person approves it in the dashboard." }
  }), ExitCode.Auth);
}
var IDENTITY_COMMANDS = /* @__PURE__ */ new Set(["project list", "project use", "project create", "project token"]);
var writeRecoveries = /* @__PURE__ */ new WeakMap();
var invocationRequestIds = /* @__PURE__ */ new WeakMap();
var invocationTargets = /* @__PURE__ */ new WeakMap();
function requestIdsFor(runtime, args) {
  let ids = invocationRequestIds.get(runtime);
  if (!ids) {
    ids = new RequestIds(flagString(args.flags, "request-id"));
    invocationRequestIds.set(runtime, ids);
  }
  return ids;
}
function clientFor(runtime, args, apiUrl, token, recovery) {
  return new ApiClient({
    transport: transportFor(runtime, apiUrl, token),
    token,
    auth: oauthSessions.get(runtime),
    projectId: token && token === invocationTargets.get(runtime)?.token ? invocationTargets.get(runtime)?.projectId : void 0,
    requestIds: requestIdsFor(runtime, args),
    idempotencyKey: flagString(args.flags, "idempotency-key"),
    timeoutMs: flagNumber(args.flags, "timeout"),
    writeRecovery: recovery ?? (token ? writeRecoveries.get(runtime) : void 0),
    logger: loggerOf(runtime)
  });
}
function jsonBody(response, requestId, extra, warnings = []) {
  const body = response.body ?? {};
  return successEnvelope(extra ? { ...body, ...extra } : body, {
    request_id: body.request_id ?? response.headers["x-request-id"] ?? requestId,
    operation_id: body.operation_id,
    warnings: [...warnings, ...response.headers.warning ? [{ code: "server_warning", message: response.headers.warning }] : []]
  });
}
function createdJsonBody(response, requestId, extra, warnings = []) {
  const lifted = liftContextWarnings(response.body);
  return jsonBody({ ...response, body: lifted.body }, requestId, extra, [...warnings, ...lifted.warnings]);
}
function reviewNoteFrom(args) {
  return reviewNoteHeaders(flagString(args.flags, "note"));
}
function pendingReviewResult(response, pending, requestId, extra) {
  const lifted = playlistAnswerWarnings(response.body);
  return {
    envelope: jsonBody({ ...response, body: withoutAnswerWarnings(response.body) }, requestId, { ...extra, next: reviewNext(pending.review.id) }, [pendingReviewWarning(pending.review), ...lifted]),
    exitCode: ExitCode.Success,
    human: [...pendingReviewLines(pending.review), ...lifted.map((warning) => "warning: ".concat(warning.message))].join("\n")
  };
}
function playlistWriteResult(response, requestId, title) {
  const lifted = playlistAnswerWarnings(response.body);
  return {
    envelope: jsonBody({ ...response, body: withoutAnswerWarnings(response.body) }, requestId, void 0, lifted),
    exitCode: ExitCode.Success,
    human: [title, ...lifted.map((warning) => "warning: ".concat(warning.message))].join("\n")
  };
}
function humanLines(title, fields) {
  const lines = [title];
  for (const [key, value] of fields) {
    if (value) {
      lines.push("".concat(key, ": ").concat(value));
    }
  }
  return lines.join("\n");
}
function streamEnvelope(runtime, data, requestId) {
  const context = resultContext(runtime);
  return { ...successEnvelope(data, { request_id: requestId }), ...context ? { context } : {} };
}
var serviceCredentials = /* @__PURE__ */ new WeakMap();
var AGENT_ONLY_COMMANDS = /* @__PURE__ */ new Set(["project token", "agent enroll", "agent disconnect", "agent revoke-identity"]);
function withServiceClient(run) {
  return async (args, runtime) => {
    const top = args.command[0] ?? "";
    if (top === "login" || top === "logout" || top === "dashboard" && args.command[1] === "reset-sign-in")
      return run(args, runtime);
    const configPath = flagString(args.flags, "config") ?? await defaultConfigPath(runtime.fs);
    const stored = await readConfigFile(configPath, runtime.fs).catch(() => void 0);
    const saved = stored?.service_client;
    if (!saved)
      return run(args, runtime);
    const command = args.command.slice(0, 2).join(" ");
    if (AGENT_ONLY_COMMANDS.has(command) || AGENT_ONLY_COMMANDS.has(top)) {
      throw usageError("".concat(command, " acts as an agent installation; ").concat(configPath, " signs in as service client ").concat(saved.client_id, ". Use another --config, or screenrig logout to remove the service client. Nothing was sent."));
    }
    const issuer = stored.api_url || DEFAULT_API_URL;
    assertCredentialOrigin(stored, flagString(args.flags, "api-url") || runtime.settings.SCREENRIG_API_URL || issuer, issuer);
    const service = await serviceCredentialsFromConfig(saved, (file) => readFile2(file, "utf8"));
    const root = path5.join(tmpdir3(), "screenrig-service-".concat(process.pid, "-").concat(randomBytes(8).toString("hex")));
    const storedFs = runtime.fs;
    runtime.fs = memoryConfigFs(storedFs, root);
    serviceCredentials.set(runtime, { ...service, configPath, signInKey: signInKey(stored) });
    const origin = flagString(args.flags, "api-url") === void 0 && !runtime.settings.SCREENRIG_API_URL && stored?.api_url ? { "api-url": stored.api_url } : {};
    try {
      return await run({ ...args, flags: { ...args.flags, ...origin, config: path5.join(root, "config.json") } }, runtime);
    } finally {
      runtime.fs = storedFs;
      serviceCredentials.delete(runtime);
    }
  };
}
function missingCredentialError(resolved) {
  if (resolved.signedOut) {
    return notEnrolledError("This installation is signed out.", {
      command: "screenrig login",
      reason: "Sign this installation in again; a person approves it in the dashboard."
    });
  }
  if (resolved.lastAgent) {
    return notEnrolledError("This installation is disconnected and cannot run project commands.", {
      command: "screenrig agent enroll --email ADDRESS --organization NAME",
      reason: "Ask the user for their contact email, then create a new project agent. Use screenrig login only when the user asked to join an existing project."
    });
  }
  return notEnrolledError("This installation is not enrolled. Enrollment is an explicit step and is never a side effect of another command.", {
    command: resolved.enrollment ? "screenrig agent enroll" : "screenrig agent enroll --email ADDRESS --organization NAME",
    reason: resolved.enrollment ? "Resume the exact pending enrollment before running pairing or another project command." : "Create the first agent with unverified contact metadata, then retry the original command."
  });
}
async function resolveProjectContext(args, runtime, resolved) {
  const projects = accessClaims(resolved.token)?.projects;
  if (projects && !resolved.projectId) {
    const ids = Object.keys(projects);
    if (ids.length !== 1)
      return resolved;
    resolved = { ...resolved, projectId: ids[0], projectName: void 0, organizationId: void 0, organizationName: void 0 };
  }
  invocationTargets.set(runtime, resolved);
  if (!resolved.projectName || !resolved.organizationName) {
    const client = clientFor(runtime, args, resolved.apiUrl, resolved.token);
    const response = await client.call({ method: "GET", path: "/api/project" }).catch((error) => {
      if (serviceCredentials.has(runtime) && error instanceof CliError && error.problem.status === 403 && error.problem.code === "outside_upload_scope")
        return void 0;
      throw error;
    });
    if (!response)
      return resolved;
    const context = contextFromProject(response.body);
    if (resolved.projectId && context.project.id !== resolved.projectId)
      throw configError("Project credential resolved to a different project.");
    resolved = await cacheProjectContexts(runtime, resolved, [context], { credential: resolved.token });
    invocationTargets.set(runtime, resolved);
  }
  return resolved;
}
function commandHandler(handler, authenticated = true) {
  const run = async (args, runtime) => {
    const repair = flagBool(args.flags, "repair-config");
    let resolved = await resolveConfig({ flags: args.flags, fs: { ...runtime.fs, settings: runtime.settings, homedir: runtime.homedir }, repair });
    if (args.command[0] === "project" && args.command[1] === "create" && resolved.identityToken && !flagString(args.flags, "project-id")) {
      const current = await readConfigFile(resolved.configPath, { ...runtime.fs, settings: runtime.settings, homedir: runtime.homedir });
      if (!resolved.projectId || Object.keys(current?.identity_writes ?? {}).length) {
        resolved = {
          ...resolved,
          token: resolved.identityToken,
          projectId: void 0,
          projectName: void 0,
          organizationId: void 0,
          organizationName: void 0,
          identityWriteScope: true
        };
      }
    }
    await attachOperationLogger(runtime, args, resolved);
    const commandName = args.command.slice(0, 2).join(" ");
    if (resolved.retiredCredential && commandName !== "agent enroll" && (authenticated || CREDENTIAL_COMMANDS.has(commandName) || STORED_CREDENTIAL_COMMANDS.has(commandName) || STORED_CREDENTIAL_COMMANDS.has(args.command[0] ?? ""))) {
      throw credentialRetiredError();
    }
    const originalToken = resolved.token;
    const session = oauthSessionFor(runtime, resolved);
    if (authenticated || CREDENTIAL_COMMANDS.has(commandName)) {
      try {
        resolved = await session.prepare(resolved, { identity: IDENTITY_COMMANDS.has(commandName) });
      } catch (error) {
        oauthSessions.delete(runtime);
        throw error;
      }
    }
    invocationTargets.set(runtime, resolved);
    setResultContext(runtime, resolved);
    if (authenticated && !resolved.token) {
      oauthSessions.delete(runtime);
      throw missingCredentialError(resolved);
    }
    const [group, action] = args.command;
    const ordinary = group === "dashboard" && action === "reset-sign-in" || Boolean(authenticated && resolved.token && (flagString(args.flags, "to-project") !== void 0 || ["kv", "card", "context", "feedback", "support", "operations"].includes(group ?? "") || group === "app" && ["upload", "update", "rename"].includes(action ?? "") || group === "playlist" && ["create", "update", "patch", "rename", "delete", "promote"].includes(action ?? "") || group === "reviews" && action === "withdraw" || group === "media" && ["update", "delete", "restore", "version"].includes(action ?? "") || // A screenshot is an observation: every run requests a new capture.
    group === "screen" && !["provision", "publish", "screenshot"].includes(action ?? "") || group === "invitations" || group === "webhooks" || group === "notifications" || group === "alerts" || group === "source" || group === "connection" || group === "fleet-links" || group === "triggers" || group === "campaign" || group === "project" && ["rename", "create"].includes(action ?? "")));
    let recovery;
    try {
      if (authenticated && resolved.token && args.command[0] !== "agent" && !(args.command[0] === "project" && ["list", "create", "use"].includes(args.command[1] ?? ""))) {
        resolved = await resolveProjectContext(args, runtime, resolved);
      }
      const service = serviceCredentials.get(runtime);
      const target = service ? { ...resolved, configPath: service.configPath, signInKey: service.signInKey, serviceClientId: service.clientId, projectId: void 0 } : resolved.serviceClientId ? { ...resolved, projectId: void 0 } : resolved;
      recovery = ordinary ? new WriteRecovery(target, runtime, args.command.slice(0, 2).join(" "), originalToken) : void 0;
      if (recovery)
        writeRecoveries.set(runtime, recovery);
      let result = await handler(args, runtime, resolved);
      const expiring = signInExpiryWarning((await readConfigFile(resolved.configPath, { ...runtime.fs, settings: runtime.settings, homedir: runtime.homedir }).catch(() => void 0))?.oauth, runtime.now());
      if (expiring && result.output !== "stream") {
        result = { ...result, envelope: { ...result.envelope, warnings: [...result.envelope.warnings ?? [], expiring] } };
      }
      const owner = result.envelope.data?.project_id;
      if (typeof owner === "string" && owner !== resolved.projectId)
        clearResultContext(runtime);
      const context = resultContext(runtime);
      const contextual = context ? { ...result, envelope: { ...result.envelope, context }, human: result.output === "stream" ? result.human : "".concat(formatResultContext(runtime)).concat(result.human ? "\n" + result.human : "") } : result;
      if (recovery && result.keepRecoveryUntilOutput) {
        const retainedRecovery = recovery;
        return { ...contextual, afterOutput: () => retainedRecovery.finish() };
      }
      await recovery?.finish();
      return contextual;
    } catch (caught) {
      const error = caught instanceof CliError && caught.problem.code === "insufficient_access" && serviceCredentials.get(runtime) ? serviceClientAccessRefusal(caught) : caught;
      if (recovery?.hasPending && error instanceof CliError) {
        throw new CliError(error.problem, error.exitCode, [...error.warnings, {
          code: "write_recovery_saved",
          message: "The outcome of this write is unknown, so its key is saved locally. Rerun the same command with unchanged input to reuse it; the server returns work that already happened instead of repeating it. screenrig recovery list shows writes still unresolved."
        }]);
      }
      throw error;
    } finally {
      writeRecoveries.delete(runtime);
      invocationRequestIds.delete(runtime);
      invocationTargets.delete(runtime);
      oauthSessions.delete(runtime);
    }
  };
  return withServiceClient(run);
}
function serviceClientAccessRefusal(error) {
  if (error.problem.next?.argv?.[0] !== "login")
    return error;
  const { next: _login, ...problem } = error.problem;
  return new CliError({ ...problem, hint: "This service client's access level cannot do this. Its access is chosen when it is created (service-client create --access manage)." }, error.exitCode, error.warnings);
}
var handleVersion = async () => {
  const distribution = cliDistribution();
  return {
    envelope: successEnvelope({ version: CLI_VERSION, protocol_adapter: TEMPORARY_PROTOCOL_VERSION, distribution }),
    exitCode: ExitCode.Success,
    human: "screenrig ".concat(CLI_VERSION, "\nDistribution: ").concat(distribution.kind, "\n").concat(distribution.agent_setup)
  };
};
function requirePrivateNoStore(headers, context) {
  if (headers["cache-control"] !== "private, no-store") {
    throw unexpectedResponseError("".concat(context, " did not return the required private, no-store cache policy."));
  }
}
async function identityForCommand(runtime, resolved) {
  const session = oauthSessionFor(runtime, resolved);
  const stored = await readConfigFile(resolved.configPath, { ...runtime.fs, settings: runtime.settings, homedir: runtime.homedir });
  if (!stored?.oauth && !session.serviceMode)
    throw missingCredentialError(resolved);
  const identityToken = await session.identityToken();
  if (!identityToken) {
    throw new CliError(makeProblem("insufficient_access", "Insufficient access", 403, session.serviceMode ? "A service client acts on its own project and has no identity access, so it cannot list, select or create projects." : "This sign-in covers one project and has no identity access, so it cannot list or create projects.", {
      next: { command: "screenrig login", reason: "Sign in again; the approval grants identity access with the project capability." }
    }), ExitCode.Auth);
  }
  return { ...resolved, identityToken };
}
async function accessibleProjects(args, runtime, resolved) {
  const identity = await identityForCommand(runtime, resolved);
  const client = clientFor(runtime, args, identity.apiUrl, identity.identityToken);
  const response = await client.call({ method: "GET", path: "/api/projects" });
  const body = response.body;
  if (!Array.isArray(body?.projects))
    throw configError("Project list does not match the generated contract.");
  const projects = body.projects.map((item) => ({ ...validateProjectContext(item), ...typeof item.in_token === "boolean" ? { in_token: item.in_token } : {} }));
  if (new Set(projects.map((item) => item.project.id)).size !== projects.length)
    throw configError("Project list contains duplicate project IDs.");
  return { resolved: identity, projects, requestId: client.requestId };
}
function adsListOption(value, option) {
  if (value === void 0)
    return [];
  const items = value.split(",").map((item) => item.trim());
  if (items.some((item) => item.length === 0)) {
    throw usageError("--".concat(option, " must be a comma-separated list without empty entries."));
  }
  return items;
}
function uploadScopeFromArgs(args, subject, withAccess) {
  const folders = adsListOption(flagString(args.flags, "folder-id"), "folder-id");
  const playlists = adsListOption(flagString(args.flags, "playlist-id"), "playlist-id");
  if (!folders.length)
    throw usageError("".concat(subject, " needs at least one --folder-id MFD_ID (comma-separated): an uploader works in media folders. media folder list shows them."));
  for (const id of folders)
    mediaFolderId(id, "--folder-id");
  for (const id of playlists)
    if (!RESOURCE_ID_PATTERNS.playlist.test(id))
      throw usageError("--playlist-id takes playlist IDs (pl_...); playlist list shows them.");
  const access = withAccess ? flagString(args.flags, "access") : void 0;
  return { playlist_ids: playlists, folder_ids: folders, ...access !== void 0 ? { access } : {} };
}
async function requireInputFile(resolved, given) {
  let info;
  try {
    info = await stat3(resolved);
  } catch (error) {
    if (error.code === "ENOENT")
      throw usageError("".concat(given, " does not exist."));
    throw usageError("".concat(given, " cannot be read."));
  }
  if (info.isDirectory())
    throw usageError("".concat(given, " is a directory; name a file."));
}
var REPORT_FILE_COMMANDS = {
  "project uptime": "project-uptime",
  "project health-trend": "health-trend",
  "screen uptime": "screen-uptime",
  "screen health-history": "screen-health-history",
  "playback totals": "play-totals",
  "playback completeness": "play-completeness"
};
async function reportFileOf(args, runtime, resolved, pathName, query, stem, what, nativeCsv = false) {
  requireFlagValue(args, "format", "xlsx");
  const format = reportFormat(args);
  if (!wantsReportFile(format, nativeCsv)) {
    if (format === "json" && args.flags.output !== void 0)
      throw usageError("--output applies to --format csv, xlsx or pdf. JSON is the command envelope on stdout.");
    return void 0;
  }
  if (flagString(args.flags, "output") === "-")
    throw usageError("--output - writes only a CSV stream; give a file path.");
  const client = clientFor(runtime, args, resolved.apiUrl, requireToken(resolved.token));
  const file = await downloadReportFile(client, { path: pathName, query, format, output: flagString(args.flags, "output"), stem, cwd: runtime.cwd(), what, now: runtime.now() });
  const result = reportFileResult(file);
  return { envelope: result.envelope, exitCode: ExitCode.Success, human: result.human };
}
async function simpleGet(args, runtime, resolved, pathName, title, query, paged = false) {
  const stem = REPORT_FILE_COMMANDS[args.command.slice(0, 2).join(" ")];
  if (stem !== void 0) {
    const file = await reportFileOf(args, runtime, resolved, pathName, query, stem, title.toLowerCase());
    if (file)
      return file;
  }
  const token = requireToken(resolved.token);
  const client = clientFor(runtime, args, resolved.apiUrl, token);
  const response = paged ? await client.listAll(pathName, query, paged === true ? void 0 : paged) : await client.call({ method: "GET", path: pathName, query });
  return {
    envelope: jsonBody(response, client.requestId),
    exitCode: ExitCode.Success,
    human: "".concat(title, "\n").concat(JSON.stringify(response.body, null, 2))
  };
}
async function showWithContext(args, runtime, resolved, pathName, title, target) {
  const client = clientFor(runtime, args, resolved.apiUrl, requireToken(resolved.token));
  const response = await client.call({ method: "GET", path: pathName });
  return {
    envelope: jsonBody(response, client.requestId),
    exitCode: ExitCode.Success,
    human: ["".concat(title, "\n").concat(JSON.stringify(withoutContextMembers(response.body), null, 2)), ...contextSectionLines(response.body, target)].join("\n")
  };
}
function simpleList(args, runtime, resolved, pathName, title, query, options) {
  return simpleGet(args, runtime, resolved, pathName, title, query, options ?? true);
}
var PLAYBACK_DAY_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
function requireFlagValue(args, name, example) {
  if (args.flags[name] === true) {
    throw usageError("--".concat(name, " requires a value, such as --").concat(name, " ").concat(example, "."));
  }
}
var MEDIA_FOLDER_ID_PATTERN = /^(?:(?:stage|qa|development)_)?mfd_[A-Za-z0-9]{1,64}$/;
function libraryQuery(args) {
  return flagBool(args.flags, "library") ? { library: "true" } : {};
}
function mediaFolderId(value, label) {
  if (!value || !MEDIA_FOLDER_ID_PATTERN.test(value)) {
    throw usageError("".concat(label, " must be a media folder ID (mfd_...); media folder list shows them."));
  }
  return value;
}
function playbackFormat(args, command) {
  requireFlagValue(args, "format", "csv");
  const format = flagString(args.flags, "format") ?? "json";
  if (format !== "json" && format !== "csv")
    throw usageError("--format must be json or csv.");
  if (format === "json" && args.flags.output !== void 0) {
    throw usageError("--output applies to ".concat(command, " --format csv. JSON is the command envelope on stdout."));
  }
  return format;
}
function uptimeDays(args) {
  for (const [name, example] of [["day-from", "2026-09-01"], ["day-to", "2026-09-30"]])
    requireFlagValue(args, name, example);
  return aggregateDays(flagString(args.flags, "day-from"), flagString(args.flags, "day-to"), UPTIME_MAX_DAYS);
}
function aggregateDays(from, to, maxDays = AGGREGATE_MAX_DAYS, scope = "") {
  const parse = (value, flag) => {
    const ms = PLAYBACK_DAY_PATTERN.test(value) ? Date.parse("".concat(value, "T00:00:00Z")) : NaN;
    if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== value) {
      throw usageError("".concat(flag, " must be a UTC calendar day as YYYY-MM-DD."));
    }
    return ms;
  };
  const fromMs = from === void 0 ? void 0 : parse(from, "--day-from");
  const toMs = to === void 0 ? void 0 : parse(to, "--day-to");
  if (fromMs !== void 0 && toMs !== void 0) {
    if (toMs < fromMs)
      throw usageError("--day-from must not be after --day-to.");
    if (toMs - fromMs >= maxDays * 864e5)
      throw usageError("--day-from to --day-to must span at most ".concat(maxDays, " days").concat(scope, "."));
  }
  return { ...from !== void 0 ? { day_from: from } : {}, ...to !== void 0 ? { day_to: to } : {} };
}
function transcodeOptionsFromArgs(args) {
  const preset = flagString(args.flags, "preset");
  if (args.flags.preset !== void 0 && !SIGNAGE_PRESETS.includes(preset)) {
    throw usageError("--preset accepts ".concat(SIGNAGE_PRESETS.join(", "), "."));
  }
  if (args.flags["no-audio"] !== void 0 && args.flags["no-audio"] !== true)
    throw usageError("--no-audio takes no value.");
  const noAudio = flagBool(args.flags, "no-audio");
  if (flagBool(args.flags, "no-transcode") && (preset || noAudio)) {
    throw usageError("--preset and --no-audio require transcoding; remove --no-transcode.");
  }
  for (const flag of ["max-fps", "max-edge", "webp-quality"]) {
    const raw = args.flags[flag];
    if (raw !== void 0 && (typeof raw !== "string" || !Number.isFinite(Number(raw)))) {
      throw usageError("--".concat(flag, " requires a numeric value."));
    }
  }
  const codecFlag = flagString(args.flags, "codec")?.toLowerCase();
  let codec = DEFAULT_CODEC;
  if (codecFlag !== void 0) {
    if (codecFlag === "hevc" || codecFlag === "h265") {
      codec = "hevc";
    } else if (codecFlag === "h264" || codecFlag === "avc") {
      codec = "h264";
    } else {
      throw usageError("--codec accepts hevc or h264.");
    }
  }
  const maxFps = flagNumber(args.flags, "max-fps");
  if (maxFps !== void 0 && (!(maxFps > 0) || maxFps > 240)) {
    throw usageError("--max-fps must be greater than 0 and at most 240.");
  }
  const maxEdge = flagNumber(args.flags, "max-edge");
  if (maxEdge !== void 0 && (!Number.isInteger(maxEdge) || maxEdge < 16 || maxEdge > MAX_EDGE)) {
    throw usageError("--max-edge must be a whole number between 16 and ".concat(MAX_EDGE, "."));
  }
  const webpQuality = flagNumber(args.flags, "webp-quality") ?? DEFAULT_WEBP_QUALITY;
  if (!Number.isInteger(webpQuality) || webpQuality < 1 || webpQuality > 100) {
    throw usageError("--webp-quality must be a whole number between 1 and 100.");
  }
  return {
    codec,
    ...maxFps !== void 0 ? { maxFps } : {},
    ...maxEdge !== void 0 ? { maxEdge } : {},
    webpQuality,
    preset,
    noAudio
  };
}
function progressReporterFor(args, runtime) {
  if (flagBool(args.flags, "no-progress")) {
    return silentProgressReporter();
  }
  const json = !flagBool(args.flags, "human");
  return createProgressReporter({
    stderr: runtime.stderr,
    json,
    tty: !json && runtime.isStderrTty?.() === true,
    now: () => runtime.now().getTime()
  });
}
var SCREEN_ID_PATTERN = RESOURCE_ID_PATTERNS.screen;
async function readFeedbackBody(args, runtime) {
  const inline = flagString(args.flags, "body");
  const file = flagString(args.flags, "body-file");
  if (inline !== void 0 && file !== void 0) {
    throw usageError("Pass either --body or --body-file, not both.");
  }
  if (inline !== void 0) {
    return inline;
  }
  if (file === void 0) {
    throw usageError("feedback requires --body TEXT or --body-file FILE.");
  }
  try {
    return await readFile2(path5.resolve(runtime.cwd(), file), "utf8");
  } catch (error) {
    throw usageError("Cannot read --body-file: ".concat(error instanceof Error ? error.message : "read failed"));
  }
}
function isScreenId(value) {
  return SCREEN_ID_PATTERN.test(value);
}
async function resolveDownloadOutput(cwd, defaultRelative, flags) {
  if (flags.output === true) {
    throw usageError("--output requires a file path.");
  }
  const specified = flagString(flags, "output");
  const relative = specified ?? defaultRelative;
  if (relative.endsWith("/") || relative.endsWith("\\")) {
    throw usageError("--output must be a file path, not a directory.");
  }
  const outputPath = path5.resolve(cwd, relative);
  try {
    const existing = await stat3(outputPath);
    if (existing.isDirectory()) {
      throw usageError("--output must be a file path, not a directory.");
    }
  } catch (error) {
    if (error instanceof CliError) {
      throw error;
    }
    if (error.code !== "ENOENT") {
      throw usageError("--output must be a file path, not a directory.");
    }
  }
  return outputPath;
}
var EVENT_STREAM_BACKOFF_MS = 250;
var EVENT_STREAM_BACKOFF_CAP_MS = 15e3;
var RATE_LIMIT_WAIT_CAP_MS = 36e5;
var SSE_RETRY_CAP_MS = 6e4;
var FollowBackoff = class {
  baseMs = EVENT_STREAM_BACKOFF_MS;
  delayMs = EVENT_STREAM_BACKOFF_MS;
  /** The `retry:` of a received frame becomes the starting wait. */
  serverRetry(ms) {
    if (ms === void 0)
      return;
    this.baseMs = Math.min(Math.max(ms, 0), SSE_RETRY_CAP_MS);
    this.delayMs = this.baseMs;
  }
  /** A connection opened: the next wait starts over. */
  connected() {
    this.delayMs = this.baseMs;
  }
  /** The wait before the next connection after this failure (none: the stream just ended). */
  next(failure) {
    const after = failure instanceof CliError && failure.problem.status === 429 ? failure.problem.retry_after_seconds : void 0;
    if (after !== void 0) {
      return { ms: Math.min(Math.max(after * 1e3, EVENT_STREAM_BACKOFF_MS), RATE_LIMIT_WAIT_CAP_MS), rateLimited: true };
    }
    const ms = this.delayMs;
    this.delayMs = Math.min(Math.max(ms, EVENT_STREAM_BACKOFF_MS) * 2, EVENT_STREAM_BACKOFF_CAP_MS);
    return { ms, rateLimited: false };
  }
};
function followOutput(runtime, controller) {
  const { signal } = controller;
  const watched = /* @__PURE__ */ new Map();
  let failed;
  const fail = (stream) => {
    failed ??= stream;
    controller.abort();
  };
  function write(stream, text) {
    if (signal.aborted)
      return;
    if (!stream.writable)
      return fail(stream);
    if (!watched.has(stream))
      watched.set(stream, finished(stream, { readable: false }, () => fail(stream)));
    try {
      if (stream.write(text))
        return;
    } catch {
      return fail(stream);
    }
    return once(stream, "drain", { signal }).then(() => void 0, () => {
      if (!signal.aborted)
        fail(stream);
    });
  }
  return {
    write: (text) => write(runtime.stdout, text),
    async wait({ ms, rateLimited }) {
      const note = rateLimited && write(runtime.stderr, "screenrig: request limit reached; reconnecting in ".concat(Math.ceil(ms / 1e3), " s\n"));
      await sleepWhileOpen(ms, signal, runtime.sleep);
      if (note)
        await note;
    },
    get exitCode() {
      return failed ? ExitCode.Unexpected : ExitCode.Success;
    },
    close() {
      controller.abort();
      for (const remove of watched.values())
        remove();
      if (failed === runtime.stdout && runtime.stderr.writable) {
        try {
          runtime.stderr.write("error: the follow stream could not be written to stdout.\n");
        } catch {
        }
      }
    }
  };
}
function isAbortError(err) {
  return err instanceof Error && err.name === "AbortError";
}
function isHardFollowError(err) {
  if (!(err instanceof CliError)) {
    return false;
  }
  if (err.problem.code === "transport_error") {
    return false;
  }
  const status = err.problem.status;
  if (status === 408 || status === 429 || status >= 500 || status < 400) {
    return false;
  }
  return true;
}
async function sleepWhileOpen(ms, signal, sleep) {
  if (signal.aborted || ms <= 0) {
    return;
  }
  let onAbort;
  const aborted = new Promise((resolve) => {
    onAbort = () => resolve();
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    await Promise.race([sleep(ms, signal), aborted]);
  } finally {
    if (onAbort) {
      signal.removeEventListener("abort", onAbort);
    }
  }
}
function signInExpiryWarning(grant, now) {
  const days = refreshExpiryDays(grant, now);
  if (days === void 0)
    return void 0;
  return {
    code: "sign_in_expiring",
    message: "This installation's session ends in ".concat(days, " day").concat(days === 1 ? "" : "s", ". Run screenrig login before then; a person approves it in the dashboard.")
  };
}
function webhookRevisionHeaders(args) {
  const revision = flagString(args.flags, "expect-rev");
  return revision ? { "if-match": quotedRevision(revision) } : void 0;
}

export {
  quotedRevision,
  if_match_exports,
  tag_exports,
  types_exports,
  LOG_SINK_DEGRADED_CODE,
  logSinkDegradedWarning,
  loggerOf,
  logger_exports,
  LIST_MAX_PAGES,
  requireToken,
  client_exports,
  silentProgressReporter,
  formatBytes,
  progress_exports,
  socket_exports,
  attach_exports,
  ffmpegLookup,
  cwebpLookup,
  resolveFfmpegToolchain,
  resolveCwebpToolchain,
  ffmpeg_exports,
  readWebpContainer,
  webp_exports,
  SIGNAGE_PRESETS,
  video_profile_exports,
  video_inspection_exports,
  classifySource,
  transcodeForUpload,
  transcode_exports,
  isPlainContactEmail,
  transportFor,
  oauthSessions,
  sessionRuntime,
  oauthSessionFor,
  streamToken,
  credentialRetiredError,
  writeRecoveries,
  clientFor,
  jsonBody,
  createdJsonBody,
  reviewNoteFrom,
  pendingReviewResult,
  playlistWriteResult,
  humanLines,
  streamEnvelope,
  missingCredentialError,
  resolveProjectContext,
  commandHandler,
  handleVersion,
  requirePrivateNoStore,
  identityForCommand,
  accessibleProjects,
  adsListOption,
  uploadScopeFromArgs,
  requireInputFile,
  reportFileOf,
  simpleGet,
  showWithContext,
  simpleList,
  PLAYBACK_DAY_PATTERN,
  requireFlagValue,
  MEDIA_FOLDER_ID_PATTERN,
  libraryQuery,
  mediaFolderId,
  playbackFormat,
  uptimeDays,
  aggregateDays,
  transcodeOptionsFromArgs,
  progressReporterFor,
  readFeedbackBody,
  isScreenId,
  resolveDownloadOutput,
  FollowBackoff,
  followOutput,
  isAbortError,
  isHardFollowError,
  webhookRevisionHeaders,
  commands_exports
};
