import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  SUPPORTED_MEDIA_CONTENT_TYPES,
  cleanupPreparedMediaFile,
  hashLocalMediaFile,
  prepareMediaFileForUpload,
  readyMediaId,
  submitPreparedMedia
} from "./chunk-KBOABCPC.js";
import {
  loggerOf,
  silentProgressReporter
} from "./chunk-7EKGWIWB.js";
import {
  isResourceID
} from "./chunk-6UCO7CX2.js";
import {
  CliError,
  ExitCode,
  usageError,
  withDefaultHint
} from "./chunk-JARQYDMP.js";

// dist/media-upload-batch.js
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
var UPLOAD_BATCH_MIN_ITEMS = 1;
var UPLOAD_BATCH_MAX_ITEMS = 1e3;
var UPLOAD_BATCH_MAX_ATTEMPTS = 8;
var UPLOAD_BATCH_BACKOFF_START_MS = 1e3;
var UPLOAD_BATCH_BACKOFF_CAP_MS = 3e4;
var UPLOAD_BATCH_DEFAULT_CONCURRENCY = 4;
var UPLOAD_BATCH_MIN_CONCURRENCY = 1;
var UPLOAD_BATCH_MAX_CONCURRENCY = 8;
var MEDIA_TAG_PATTERN = /^[A-Za-z0-9]{1,32}$/;
var SHA256_PATTERN = /^[a-f0-9]{64}$/;
var IDEMPOTENCY_NAMESPACE = "screenrig.media.upload-batch.v1\0";
function asRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return void 0;
  }
  return value;
}
function deriveBatchIdempotencyKey(contentSha256, attempt = 0) {
  const hash = createHash("sha256").update(IDEMPOTENCY_NAMESPACE).update(contentSha256);
  if (attempt > 0) {
    hash.update("\0").update(String(attempt));
  }
  return hash.digest("base64url");
}
function computeBackoffMs(options) {
  if (options.retryAfterSeconds !== void 0) {
    return Math.max(0, Math.ceil(options.retryAfterSeconds * 1e3));
  }
  const exp = Math.min(UPLOAD_BATCH_BACKOFF_CAP_MS, UPLOAD_BATCH_BACKOFF_START_MS * 2 ** Math.max(0, options.attemptIndex));
  const unit = options.random?.() ?? Math.random();
  const clamped = Number.isFinite(unit) ? Math.min(1, Math.max(0, unit)) : 0;
  return Math.floor(exp * (0.5 + 0.5 * clamped));
}
function isRetryableUploadError(error) {
  if (!(error instanceof CliError)) {
    return false;
  }
  const status = error.problem.status;
  return status === 429 || status >= 500;
}
function compactProblem(error) {
  const problem = withDefaultHint(error.problem);
  return {
    code: problem.code,
    status: problem.status,
    title: problem.title,
    detail: problem.detail,
    ...problem.hint ? { hint: problem.hint } : {},
    ...problem.request_id ? { request_id: problem.request_id } : {},
    ...problem.next ? { next: problem.next } : {},
    ...typeof error.problem.retry_after_seconds === "number" ? { retry_after_seconds: error.problem.retry_after_seconds } : {}
  };
}
function toCliError(error) {
  if (error instanceof CliError) {
    return error;
  }
  return usageError(error instanceof Error ? error.message : "Media upload-batch item failed.");
}
function parseUploadBatchManifest(input, manifestDir) {
  const rec = asRecord(input);
  if (!rec || !Array.isArray(rec.items) || Object.keys(rec).some((key) => key !== "items")) {
    throw usageError('media upload-batch manifest must be { "items": [ { "path": "./a.png" } ] }.');
  }
  if (rec.items.length < UPLOAD_BATCH_MIN_ITEMS || rec.items.length > UPLOAD_BATCH_MAX_ITEMS) {
    throw usageError("media upload-batch manifest must contain ".concat(UPLOAD_BATCH_MIN_ITEMS, " to ").concat(UPLOAD_BATCH_MAX_ITEMS, " items."));
  }
  const items = [];
  for (const [index, raw] of rec.items.entries()) {
    const item = asRecord(raw);
    if (!item || typeof item.path !== "string" || item.path.trim().length === 0) {
      throw usageError("media upload-batch item ".concat(index + 1, " requires a non-empty path."));
    }
    for (const key of Object.keys(item)) {
      if (key !== "path" && key !== "tag" && key !== "content_type") {
        throw usageError("media upload-batch item ".concat(index + 1, " has an unsupported field."));
      }
    }
    let tag;
    if (item.tag !== void 0) {
      if (typeof item.tag !== "string" || !MEDIA_TAG_PATTERN.test(item.tag)) {
        throw usageError("media upload-batch item ".concat(index + 1, " tag must be 1 to 32 letters or digits."));
      }
      tag = item.tag;
    }
    let contentType;
    if (item.content_type !== void 0) {
      if (typeof item.content_type !== "string" || !SUPPORTED_MEDIA_CONTENT_TYPES.includes(item.content_type)) {
        throw usageError("media upload-batch item ".concat(index + 1, " content_type is not a supported media type."));
      }
      contentType = item.content_type;
    }
    const resolved = path.resolve(manifestDir, item.path);
    items.push({
      path: resolved,
      displayPath: item.path,
      ...tag ? { tag } : {},
      ...contentType ? { content_type: contentType } : {}
    });
  }
  return items;
}
function parseStateRecord(value) {
  const rec = asRecord(value);
  if (!rec) {
    return void 0;
  }
  const record = {};
  if (typeof rec.media_id === "string" && rec.media_id.length > 0) {
    record.media_id = rec.media_id;
  }
  if (typeof rec.completed_at === "string" && rec.completed_at.length > 0) {
    record.completed_at = rec.completed_at;
  }
  if (typeof rec.revision === "number" && Number.isInteger(rec.revision)) {
    record.revision = rec.revision;
  }
  if (typeof rec.operation_id === "string" && rec.operation_id.length > 0) {
    record.operation_id = rec.operation_id;
  }
  if (typeof rec.idempotency_key === "string" && rec.idempotency_key.length > 0) {
    record.idempotency_key = rec.idempotency_key;
  }
  if (typeof rec.attempt === "number" && Number.isInteger(rec.attempt) && rec.attempt >= 0) {
    record.attempt = rec.attempt;
  }
  if (record.media_id && record.completed_at) {
    return record;
  }
  if (record.operation_id || record.idempotency_key) {
    return record;
  }
  return void 0;
}
function parseUploadBatchState(input) {
  const rec = asRecord(input);
  if (!rec || typeof rec.api_url !== "string" || rec.api_url.length === 0) {
    throw usageError("media upload-batch state file is missing api_url.");
  }
  if (typeof rec.project_id !== "string" || rec.project_id.length === 0) {
    throw usageError("media upload-batch state file is missing project_id.");
  }
  const itemsRec = asRecord(rec.items);
  if (!itemsRec) {
    throw usageError("media upload-batch state file must map content SHA-256 digests under items.");
  }
  const items = {};
  for (const [digest, raw] of Object.entries(itemsRec)) {
    if (!SHA256_PATTERN.test(digest)) {
      throw usageError("media upload-batch state file has a key that is not a SHA-256 digest.");
    }
    const record = parseStateRecord(raw);
    if (!record) {
      throw usageError("media upload-batch state file has an incomplete item record.");
    }
    items[digest] = record;
  }
  return { api_url: rec.api_url.replace(/\/+$/, ""), project_id: rec.project_id, items };
}
function emptyState(apiUrl, projectId) {
  return { api_url: apiUrl.replace(/\/+$/, ""), project_id: projectId, items: {} };
}
async function readStateFile(statePath, fsLike) {
  let handle;
  try {
    handle = await fsLike.open(statePath, "r");
  } catch (error) {
    if (error.code === "ENOENT") {
      return void 0;
    }
    throw usageError("Cannot read media upload-batch state file.");
  }
  try {
    const body = await handle.readFile("utf8");
    if (body.trim().length === 0) {
      return void 0;
    }
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      throw usageError("media upload-batch state file is not valid JSON.");
    }
    return parseUploadBatchState(parsed);
  } finally {
    await handle.close();
  }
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
async function writeUploadBatchStateAtomic(statePath, state, fsLike, nowMs) {
  const dir = path.dirname(statePath);
  await fsLike.mkdir(dir, { recursive: true });
  const tmp = "".concat(statePath, ".").concat(process.pid, ".").concat(nowMs, ".tmp");
  const body = "".concat(JSON.stringify(state, null, 2), "\n");
  try {
    const handle = await fsLike.open(tmp, "w", 384);
    try {
      await handle.writeFile(body, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fsLike.chmod(tmp, 384);
    await fsLike.rename(tmp, statePath);
    await fsLike.chmod(statePath, 384);
    await fsyncDir(dir, fsLike);
  } catch (error) {
    await fsLike.rm(tmp, { force: true }).catch(() => void 0);
    if (error instanceof CliError) {
      throw error;
    }
    throw usageError("Cannot write media upload-batch state file.");
  }
}
var WriteMutex = class {
  tail = Promise.resolve();
  run(work) {
    const next = this.tail.then(work, work);
    this.tail = next.then(() => void 0, () => void 0);
    return next;
  }
};
async function resolveProjectId(client, configured) {
  if (typeof configured === "string" && configured.length > 0) {
    return configured;
  }
  const response = await client.call({ method: "GET", path: "/api/project" });
  const id = response.body?.id;
  if (typeof id !== "string" || id.length === 0) {
    throw usageError("Cannot bind the upload-batch state file because the project id is unavailable.");
  }
  return id;
}
async function mapPool(items, concurrency, worker) {
  if (items.length === 0) {
    return;
  }
  let next = 0;
  const run = async () => {
    for (; ; ) {
      const index = next;
      next += 1;
      if (index >= items.length) {
        return;
      }
      await worker(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => run()));
}
function writeBatchProgress(input, data, total) {
  if (input.noProgress) {
    return;
  }
  if (input.json) {
    input.runtime.stderr.write("".concat(JSON.stringify({
      event: "upload_batch_progress",
      accepted: data.accepted,
      resumed: data.resumed,
      failed: data.failed.length,
      total,
      attempts: data.attempts,
      rate_limited: data.rate_limited
    }), "\n"));
    return;
  }
  input.runtime.stderr.write("screenrig: media upload-batch accepted ".concat(data.accepted, "/").concat(total, " resumed ").concat(data.resumed, " failed ").concat(data.failed.length, "\n"));
}
function humanReport(data) {
  const lines = [
    "Media upload-batch",
    "accepted: ".concat(data.accepted),
    "resumed: ".concat(data.resumed),
    "failed: ".concat(data.failed.length),
    "attempts: ".concat(data.attempts),
    "rate_limited: ".concat(data.rate_limited),
    "wait_ms: ".concat(data.wait_ms),
    "transfer_ms: ".concat(data.transfer_ms)
  ];
  for (const item of data.items) {
    lines.push("item: ".concat(item.source_filename, " ").concat(item.media_id ?? "(no id)", " ").concat(item.outcome));
  }
  for (const item of data.failed) {
    lines.push("failed_item: ".concat(path.basename(item.path), " ").concat(item.problem.code, "/").concat(item.problem.status));
  }
  return lines.join("\n");
}
function exitCodeForFailures(failed) {
  if (failed.length === 0) {
    return ExitCode.Success;
  }
  const last = failed[failed.length - 1];
  if (!last) {
    return ExitCode.Unexpected;
  }
  if (last.problem.status === 429) {
    return ExitCode.RateLimited;
  }
  if (last.problem.status >= 500) {
    return ExitCode.Server;
  }
  if (last.problem.code === "usage_error") {
    return ExitCode.Usage;
  }
  return ExitCode.Client;
}
function isTerminalOperationConflict(error) {
  return error.problem.code === "resource_conflict" && error.problem.status === 409 && /terminal|upload already finished/i.test(error.problem.detail);
}
function mediaMatchFromList(body, sha256) {
  const rec = asRecord(body);
  if (!rec || !Array.isArray(rec.items)) {
    return void 0;
  }
  for (const item of rec.items) {
    const row = asRecord(item);
    if (!row || row.sha256 !== sha256 || typeof row.id !== "string" || !isResourceID(row.id, "media")) {
      continue;
    }
    const revision = typeof row.revision === "number" && Number.isInteger(row.revision) ? row.revision : void 0;
    return { mediaId: row.id, ...revision !== void 0 ? { revision } : {} };
  }
  return void 0;
}
function acceptedFromOperation(operation) {
  if (!operation) {
    return void 0;
  }
  const mediaId = readyMediaId(operation);
  if (!mediaId) {
    return void 0;
  }
  const revisionRaw = operation.result?.revision;
  const revision = typeof revisionRaw === "number" && Number.isInteger(revisionRaw) ? revisionRaw : void 0;
  return { mediaId, ...revision !== void 0 ? { revision } : {} };
}
async function recoverMediaId(client, options) {
  if (options.operationId) {
    try {
      const operation = await client.getOperation(options.operationId);
      const accepted = acceptedFromOperation(operation);
      if (accepted) {
        return accepted;
      }
    } catch {
    }
  }
  if (options.sha256) {
    try {
      const response = await client.listAll("/api/media");
      return mediaMatchFromList(response.body, options.sha256);
    } catch {
      return void 0;
    }
  }
  return void 0;
}
async function runMediaUploadBatch(input) {
  const logger = loggerOf(input.runtime);
  return logger.withLocal({ op: "media.upload.batch", message: "media upload-batch" }, async () => {
    const manifestText = await readManifestFile(input.manifestPath);
    let parsed;
    try {
      parsed = JSON.parse(manifestText);
    } catch {
      throw usageError("Cannot parse media upload-batch manifest JSON.");
    }
    const manifestDir = path.dirname(input.manifestPath);
    const manifestItems = parseUploadBatchManifest(parsed, manifestDir);
    const projectId = await resolveProjectId(input.client, input.projectId);
    const apiUrl = input.apiUrl.replace(/\/+$/, "");
    const existing = await readStateFile(input.statePath, input.runtime.fs);
    if (existing && (existing.api_url !== apiUrl || existing.project_id !== projectId)) {
      throw usageError("media upload-batch state file belongs to a different project or API URL. Use a separate --state file; do not share one across projects.");
    }
    const state = existing ?? emptyState(apiUrl, projectId);
    const mutex = new WriteMutex();
    await mutex.run(() => writeUploadBatchStateAtomic(input.statePath, state, input.runtime.fs, input.runtime.now().getTime()));
    const data = {
      attempts: 0,
      rate_limited: 0,
      wait_ms: 0,
      transfer_ms: 0,
      accepted: 0,
      resumed: 0,
      items: [],
      failed: []
    };
    const itemsByPath = /* @__PURE__ */ new Map();
    const manifestOrder = [];
    const pending = [];
    const seen = /* @__PURE__ */ new Set();
    const total = manifestItems.length;
    const warnings = [];
    for (const item of manifestItems) {
      let sha256;
      try {
        sha256 = await hashLocalMediaFile(item.path);
      } catch (error) {
        const problem = toCliError(error);
        data.failed.push({ path: item.displayPath, problem: compactProblem(problem) });
        await logger.withLocal({ op: "media.upload.batch.item", message: path.basename(item.path), quiet: true }, async (span) => {
          span.error(problem);
        });
        continue;
      }
      const record = state.items[sha256];
      manifestOrder.push(item.displayPath);
      if (record?.media_id || seen.has(sha256)) {
        data.resumed += 1;
        itemsByPath.set(item.displayPath, {
          path: item.displayPath,
          source_filename: path.basename(item.path),
          sha256,
          outcome: "resumed",
          ...record?.media_id ? { media_id: record.media_id } : {},
          ...record?.revision !== void 0 ? { revision: record.revision } : {}
        });
        await logger.withLocal({
          op: "media.upload.batch.item",
          message: path.basename(item.path),
          quiet: true,
          ...record?.media_id ? { id: record.media_id } : {}
        }, async (span) => {
          span.finish({
            ...record?.media_id ? { id: record.media_id } : {},
            params: { outcome: "resumed" }
          });
        });
        continue;
      }
      seen.add(sha256);
      pending.push({
        sourcePath: item.path,
        displayPath: item.displayPath,
        sha256,
        tag: item.tag ?? input.defaultTag,
        content_type: item.content_type,
        ...record?.operation_id ? { operationId: record.operation_id } : {},
        ...record?.idempotency_key ? { idempotencyKey: record.idempotency_key } : {},
        ...record?.attempt !== void 0 ? { attempt: record.attempt } : {}
      });
    }
    writeBatchProgress(input, data, total);
    await mapPool(pending, input.concurrency, async (item) => {
      await logger.withLocal({ op: "media.upload.batch.item", message: path.basename(item.sourcePath), quiet: true }, async (span) => {
        const outcome = await uploadPendingItem(input, item, data, state, mutex);
        if (outcome.kind === "accepted") {
          const completedAt = input.runtime.now().toISOString();
          await mutex.run(async () => {
            state.items[item.sha256] = {
              media_id: outcome.mediaId,
              completed_at: completedAt,
              ...outcome.revision !== void 0 ? { revision: outcome.revision } : {},
              ...outcome.operationId ? { operation_id: outcome.operationId } : {}
            };
            await writeUploadBatchStateAtomic(input.statePath, state, input.runtime.fs, input.runtime.now().getTime());
          });
          data.accepted += 1;
          itemsByPath.set(item.displayPath, {
            path: item.displayPath,
            source_filename: path.basename(item.sourcePath),
            sha256: item.sha256,
            outcome: "accepted",
            media_id: outcome.mediaId,
            ...outcome.revision !== void 0 ? { revision: outcome.revision } : {}
          });
          span.finish({ id: outcome.mediaId, params: { outcome: "accepted" } });
          for (const warning of outcome.warnings) {
            warnings.push({ code: warning.code, message: "".concat(path.basename(item.sourcePath), ": ").concat(warning.message) });
          }
        } else {
          data.failed.push({
            path: item.displayPath,
            sha256: item.sha256,
            problem: compactProblem(outcome.error)
          });
          span.error(outcome.error);
        }
        writeBatchProgress(input, data, total);
      });
    });
    for (const displayPath of manifestOrder) {
      const row = itemsByPath.get(displayPath);
      if (row)
        data.items.push(row);
    }
    return {
      data,
      warnings,
      exitCode: exitCodeForFailures(data.failed),
      human: humanReport(data)
    };
  });
}
async function readManifestFile(manifestPath) {
  try {
    return await readFile(manifestPath, "utf8");
  } catch {
    throw usageError("Cannot read media upload-batch manifest.");
  }
}
async function persistInFlight(input, state, mutex, sha256, patch) {
  await mutex.run(async () => {
    const current = state.items[sha256] ?? {};
    state.items[sha256] = { ...current, ...patch };
    await writeUploadBatchStateAtomic(input.statePath, state, input.runtime.fs, input.runtime.now().getTime());
  });
}
async function uploadPendingItem(input, item, data, state, mutex) {
  const transcodeWarnings = (messages) => (messages ?? []).map((message) => ({ code: "transcode_warning", message }));
  const uploadInput = {
    runtime: input.runtime,
    client: input.client,
    sourcePath: item.sourcePath,
    explicitContentType: item.content_type,
    tag: item.tag,
    ...input.folderId ? { folderId: input.folderId } : {},
    ...input.context !== void 0 ? { context: input.context } : {},
    transcodeOptions: input.transcodeOptions,
    noTranscode: input.noTranscode,
    reporter: input.noProgress ? silentProgressReporter() : input.reporter,
    noWait: false,
    timeoutMs: input.timeoutMs,
    pollMs: input.pollMs,
    // The state file keeps each item's keys, so a retry resumes its declared upload.
    resumable: true
  };
  let prepared;
  try {
    prepared = await prepareMediaFileForUpload(uploadInput);
  } catch (error) {
    return { kind: "failed", error: toCliError(error) };
  }
  if (!prepared) {
    return { kind: "failed", error: usageError("Media upload-batch item produced no prepared bytes.") };
  }
  let attempt = item.attempt ?? 0;
  let idempotencyKey = item.idempotencyKey ?? deriveBatchIdempotencyKey(item.sha256, attempt);
  let operationId = item.operationId;
  try {
    if (operationId) {
      const recoveredEarly = await recoverMediaId(input.client, { operationId });
      if (recoveredEarly) {
        return {
          kind: "accepted",
          mediaId: recoveredEarly.mediaId,
          revision: recoveredEarly.revision,
          operationId,
          warnings: transcodeWarnings(prepared.transcode?.warnings)
        };
      }
    }
    let lastError;
    for (let loop = 0; loop < UPLOAD_BATCH_MAX_ATTEMPTS; loop += 1) {
      data.attempts += 1;
      const started = input.runtime.now().getTime();
      try {
        const submitted = await submitPreparedMedia({
          ...uploadInput,
          idempotencyKey,
          onDeclared: async (session) => {
            operationId = session.operationId;
            await persistInFlight(input, state, mutex, item.sha256, {
              operation_id: session.operationId,
              idempotency_key: idempotencyKey,
              attempt
            });
          }
        }, prepared);
        data.transfer_ms += Math.max(0, input.runtime.now().getTime() - started);
        if (!submitted.mediaId) {
          return { kind: "failed", error: usageError("Media upload-batch item completed without a media id.") };
        }
        const revisionRaw = submitted.operation.result?.revision;
        const revision = typeof revisionRaw === "number" && Number.isInteger(revisionRaw) ? revisionRaw : void 0;
        return {
          kind: "accepted",
          mediaId: submitted.mediaId,
          revision,
          operationId: submitted.operation.id,
          warnings: [...transcodeWarnings(prepared.transcode?.warnings), ...submitted.warnings]
        };
      } catch (error) {
        data.transfer_ms += Math.max(0, input.runtime.now().getTime() - started);
        const wrapped = toCliError(error);
        lastError = wrapped;
        if (isTerminalOperationConflict(wrapped)) {
          const recovered = await recoverMediaId(input.client, {
            operationId,
            sha256: prepared.prepared.declaration.sha256
          });
          if (recovered) {
            return {
              kind: "accepted",
              mediaId: recovered.mediaId,
              revision: recovered.revision,
              operationId,
              warnings: transcodeWarnings(prepared.transcode?.warnings)
            };
          }
          if (loop + 1 >= UPLOAD_BATCH_MAX_ATTEMPTS) {
            return { kind: "failed", error: wrapped };
          }
          attempt += 1;
          idempotencyKey = deriveBatchIdempotencyKey(item.sha256, attempt);
          await persistInFlight(input, state, mutex, item.sha256, {
            idempotency_key: idempotencyKey,
            attempt,
            ...operationId ? { operation_id: operationId } : {}
          });
          continue;
        }
        if (wrapped.problem.status === 429) {
          data.rate_limited += 1;
        }
        const retryable = isRetryableUploadError(wrapped) && loop + 1 < UPLOAD_BATCH_MAX_ATTEMPTS;
        if (!retryable) {
          return { kind: "failed", error: wrapped };
        }
        const waitMs = computeBackoffMs({
          attemptIndex: loop,
          retryAfterSeconds: wrapped.problem.retry_after_seconds,
          random: input.random
        });
        data.wait_ms += waitMs;
        if (waitMs > 0) {
          await input.runtime.sleep(waitMs);
        }
      }
    }
    return { kind: "failed", error: lastError ?? usageError("Media upload-batch item exhausted retry attempts.") };
  } finally {
    await cleanupPreparedMediaFile(prepared);
  }
}

export {
  UPLOAD_BATCH_MAX_ATTEMPTS,
  UPLOAD_BATCH_DEFAULT_CONCURRENCY,
  UPLOAD_BATCH_MIN_CONCURRENCY,
  UPLOAD_BATCH_MAX_CONCURRENCY,
  computeBackoffMs,
  runMediaUploadBatch
};
