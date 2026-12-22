import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  SUPPORTED_MEDIA_CONTENT_TYPES,
  StoragePutError,
  UPLOAD_REPLAY_WINDOW_MS,
  UploadRecovery,
  acceptedFromOperation,
  assertMediaSourceUnchanged,
  assertReplayableUpload,
  checkpointMismatch,
  cleanupPreparedMediaFile,
  createMediaSubmission,
  hashLocalMediaFile,
  isTerminalOperationConflict,
  mediaCommitRequested,
  prepareMediaFileForUpload,
  projectVideoBytes,
  readUploadOperation,
  unsafeUploadReplay,
  uploadReplayDeadline,
  waitForMediaOperation
} from "./chunk-NGBQBWGX.js";
import {
  loggerOf,
  silentProgressReporter
} from "./chunk-NNMEICQN.js";
import {
  withDirectoryLock
} from "./chunk-JYE4NZ2S.js";
import {
  isResourceID
} from "./chunk-HYMSSQIB.js";
import {
  CliError,
  ExitCode,
  usageError,
  withDefaultHint
} from "./chunk-TRWXKDRT.js";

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
function deriveBatchIdempotencyKey(contentSha256, attempt = 0, context) {
  const hash = createHash("sha256").update(IDEMPOTENCY_NAMESPACE).update(contentSha256);
  if (context !== void 0)
    hash.update("\0context\0").update(JSON.stringify(context));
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
function uploadRetryPolicy() {
  let renewed = false;
  return (error) => {
    if (error instanceof StoragePutError) {
      if (!error.renewable || renewed)
        return false;
      renewed = true;
      return true;
    }
    if (!(error instanceof CliError) || error.exitCode === ExitCode.OperationFailed)
      return false;
    return error.problem.retryable !== false && (error.problem.status === 429 || error.problem.status >= 500);
  };
}
async function backoff(input, data, attemptIndex, error) {
  const waitMs = computeBackoffMs({ attemptIndex, retryAfterSeconds: error.problem.retry_after_seconds, random: input.random });
  data.wait_ms += waitMs;
  if (waitMs > 0)
    await input.runtime.sleep(waitMs);
}
function batchVideoLimit(input, data) {
  let limit;
  return () => limit ??= read();
  async function read() {
    const shouldRetry = uploadRetryPolicy();
    for (let loop = 0; ; loop += 1) {
      try {
        return await projectVideoBytes(input.client);
      } catch (error) {
        if (error instanceof CliError && error.problem.status === 429)
          data.rate_limited += 1;
        if (!shouldRetry(error) || loop + 1 >= UPLOAD_BATCH_MAX_ATTEMPTS)
          throw error;
        await backoff(input, data, loop, error);
      }
    }
  }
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
  if (rec.declaration_sha256 !== void 0) {
    if (!record.idempotency_key || typeof rec.declaration_sha256 !== "string" || !SHA256_PATTERN.test(rec.declaration_sha256))
      return void 0;
    record.declaration_sha256 = rec.declaration_sha256;
  }
  if (rec.pending_hash !== void 0) {
    if (record.media_id || !record.operation_id || !record.declaration_sha256 || typeof rec.pending_hash !== "string" || !/^[\w-]{43}$/.test(rec.pending_hash))
      return void 0;
    record.pending_hash = rec.pending_hash;
  }
  if (rec.transferred !== void 0) {
    if (!record.operation_id || !record.idempotency_key || typeof rec.transferred !== "string" || !SHA256_PATTERN.test(rec.transferred))
      return void 0;
    record.transferred = rec.transferred;
  }
  if (record.media_id) {
    if (!record.completed_at || !isResourceID(record.media_id, "media"))
      return void 0;
    if (rec.request_hash !== void 0) {
      if (typeof rec.request_hash !== "string" || !/^[\w-]{43}$/.test(rec.request_hash))
        return void 0;
      record.request_hash = rec.request_hash;
    }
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
function historyDigest(statePath, body) {
  return createHash("sha256").update(path.basename(statePath)).update("\0").update(body).digest("hex");
}
function historyPath(statePath, digest) {
  return path.join(path.dirname(statePath), ".screenrig-upload-".concat(digest, ".json"));
}
async function readStateFile(statePath, fsLike, digest) {
  let handle;
  try {
    handle = await fsLike.open(digest ? historyPath(statePath, digest) : statePath, "r");
  } catch (error) {
    if (!digest && error.code === "ENOENT") {
      return void 0;
    }
    throw usageError(digest ? "Cannot read media upload-batch receipt history." : "Cannot read media upload-batch state file.");
  }
  try {
    const body = await handle.readFile("utf8");
    if (digest && historyDigest(statePath, body) !== digest) {
      throw usageError("Media upload-batch receipt history does not match its checkpoint.");
    }
    if (!digest && body.trim().length === 0) {
      return void 0;
    }
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      throw usageError("media upload-batch state file is not valid JSON.");
    }
    const envelope = asRecord(parsed);
    const history = envelope?.history;
    if (history !== void 0 && (digest || !Array.isArray(history) || history.length === 0 || history.some((hash) => typeof hash !== "string" || !SHA256_PATTERN.test(hash)) || new Set(history).size !== history.length)) {
      throw usageError("Invalid media upload-batch receipt history.");
    }
    const state = parseUploadBatchState(history === void 0 ? parsed : envelope?.checkpoint);
    return { state, history: history ?? [], privateMode: ((await handle.stat()).mode & 511) === 384 };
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
async function writeUploadBatchStateAtomic(statePath, state, fsLike, nowMs, onSnapshot) {
  await writeSnapshot(statePath, () => {
    onSnapshot?.();
    return "".concat(JSON.stringify(state), "\n");
  }, fsLike, nowMs);
}
async function writeSnapshot(statePath, snapshot, fsLike, nowMs) {
  const dir = path.dirname(statePath);
  const tmp = "".concat(statePath, ".").concat(process.pid, ".").concat(nowMs, ".tmp");
  try {
    await fsLike.mkdir(dir, { recursive: true });
    const handle = await fsLike.open(tmp, "w", 384);
    try {
      await handle.writeFile(snapshot(), "utf8");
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
async function consolidate(input, state, history) {
  await writeUploadBatchStateAtomic(input.statePath, state, input.runtime.fs, input.runtime.now().getTime());
  for (const hash of history) {
    await input.runtime.fs.rm(historyPath(input.statePath, hash), { force: true });
  }
}
async function loadState(input, projectId) {
  const existing = await readStateFile(input.statePath, input.runtime.fs);
  const apiUrl = input.apiUrl.replace(/\/+$/, "");
  const state = existing?.state ?? emptyState(apiUrl, projectId);
  if (state.api_url !== apiUrl || state.project_id !== projectId) {
    throw usageError("media upload-batch state file belongs to a different project or API URL. Use a separate --state file; do not share one across projects.");
  }
  const history = existing?.history ?? [];
  for (const hash of history) {
    const group = await readStateFile(input.statePath, input.runtime.fs, hash);
    if (!group || group.state.api_url !== apiUrl || group.state.project_id !== projectId || Object.keys(group.state.items).some((key) => key in state.items)) {
      throw usageError("Media upload-batch receipt history conflicts with its checkpoint.");
    }
    Object.assign(state.items, group.state.items);
  }
  if (!existing?.privateMode || history.length)
    await consolidate(input, state, history);
  return state;
}
function batchWriter(input, state, pending) {
  const checkpoint = { ...state, items: {} };
  const history = [];
  const settled = /* @__PURE__ */ new Set();
  if (pending.size) {
    for (const [key, record] of Object.entries(state.items)) {
      checkpoint.items[key] = record;
      if (!pending.has(key))
        settled.add(key);
    }
  }
  let tail = Promise.resolve();
  let queued;
  const flush = async () => {
    if (settled.size >= 128) {
      const items = {};
      for (const key of settled)
        items[key] = state.items[key];
      const body = "".concat(JSON.stringify({ ...state, items }), "\n");
      const hash = historyDigest(input.statePath, body);
      await writeSnapshot(historyPath(input.statePath, hash), () => body, input.runtime.fs, input.runtime.now().getTime());
      history.push(hash);
      for (const key of Object.keys(items)) {
        delete checkpoint.items[key];
        settled.delete(key);
      }
    }
    await writeUploadBatchStateAtomic(input.statePath, history.length ? { checkpoint, history } : checkpoint, input.runtime.fs, input.runtime.now().getTime(), () => {
      queued = void 0;
    });
  };
  const save = (sha256, record) => {
    state.items[sha256] = record;
    checkpoint.items[sha256] = record;
    if (record.media_id)
      settled.add(sha256);
    if (!queued) {
      const write = tail.then(flush);
      queued = write;
      tail = write.catch(() => {
        if (queued === write)
          queued = void 0;
      });
    }
    return queued;
  };
  return {
    save,
    async finish() {
      if (history.length)
        await consolidate(input, state, history);
    }
  };
}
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
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => run());
  try {
    await Promise.all(workers);
  } catch (error) {
    next = items.length;
    await Promise.allSettled(workers);
    throw error;
  }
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
    lines.push("item: ".concat(item.source_filename, " ").concat(item.media_id, " ").concat(item.outcome));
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
function requestInputs(input, item) {
  const { codec, maxFps, webpQuality, maxEdge, preset, noAudio } = input.transcodeOptions;
  return [
    item.sha256,
    path.basename(item.sourcePath),
    item.tag,
    item.content_type,
    input.folderId,
    input.context,
    input.noTranscode ? null : [codec, maxFps, webpQuality, maxEdge, preset, !!noAudio]
  ];
}
function completedRequest(input, item, mediaId, operationId, revision) {
  return createHash("sha256").update(JSON.stringify([...requestInputs(input, item), mediaId, operationId, revision])).digest("base64url");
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
    await input.runtime.fs.mkdir(path.dirname(input.statePath), { recursive: true, mode: 448 });
    return withDirectoryLock("".concat(input.statePath, ".lock"), input.runtime.fs, { sleep: input.runtime.sleep, now: () => input.runtime.now().getTime(), maxWaitMs: 0 }, () => usageError("Another process is already using this upload-batch state file. Retry after it finishes."), () => upload(manifestItems, projectId));
  });
  async function upload(manifestItems, projectId) {
    const boundInput = { ...input, projectId };
    const recovery = new UploadRecovery(input.client, projectId);
    const state = await loadState(input, projectId);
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
    const ordered = [];
    const pending = /* @__PURE__ */ new Map();
    const total = manifestItems.length;
    const warnings = [];
    const resume = async (index, sha256, mediaId, revision) => {
      const item = manifestItems[index];
      data.resumed += 1;
      ordered[index] = {
        path: item.displayPath,
        source_filename: path.basename(item.path),
        sha256,
        outcome: "resumed",
        media_id: mediaId,
        ...revision !== void 0 ? { revision } : {}
      };
      await logger.withLocal({ op: "media.upload.batch.item", message: path.basename(item.path), quiet: true, id: mediaId }, async (span) => {
        span.finish({ id: mediaId, params: { outcome: "resumed" } });
      });
    };
    for (const [index, item] of manifestItems.entries()) {
      let hashed;
      try {
        hashed = await hashLocalMediaFile(item.path);
      } catch (error) {
        const problem = toCliError(error);
        data.failed.push({ path: item.displayPath, problem: compactProblem(problem) });
        await logger.withLocal({ op: "media.upload.batch.item", message: path.basename(item.path), quiet: true }, async (span) => {
          span.error(problem);
        });
        continue;
      }
      const { sha256 } = hashed;
      const record = state.items[sha256];
      const first = pending.get(sha256);
      if (first) {
        if (first.tag !== (item.tag ?? input.defaultTag) || first.content_type !== item.content_type || path.extname(first.sourcePath).toLowerCase() !== path.extname(item.path).toLowerCase()) {
          data.failed.push({ path: item.displayPath, sha256, problem: compactProblem(checkpointMismatch()) });
        } else {
          first.duplicates.push(index);
        }
        continue;
      }
      pending.set(sha256, {
        index,
        duplicates: [],
        sourcePath: item.path,
        displayPath: item.displayPath,
        ...hashed,
        tag: item.tag ?? input.defaultTag,
        content_type: item.content_type,
        ...record?.operation_id ? { operationId: record.operation_id } : {},
        ...record?.idempotency_key ? { idempotencyKey: record.idempotency_key } : {},
        ...record?.attempt !== void 0 ? { attempt: record.attempt } : {},
        ...record?.declaration_sha256 ? { declarationSha256: record.declaration_sha256 } : {},
        ...record?.pending_hash ? { pendingHash: record.pending_hash } : {},
        ...record?.transferred ? { transferred: record.transferred } : {}
      });
    }
    for (const item of pending.values()) {
      const record = state.items[item.sha256];
      if (!record?.media_id)
        continue;
      const matches = !record.request_hash || record.request_hash === completedRequest(input, item, record.media_id, record.operation_id, record.revision);
      for (const index of [item.index, ...item.duplicates]) {
        if (matches)
          await resume(index, item.sha256, record.media_id, record.revision);
        else
          data.failed.push({ path: manifestItems[index].displayPath, sha256: item.sha256, problem: compactProblem(checkpointMismatch()) });
      }
      pending.delete(item.sha256);
    }
    writeBatchProgress(input, data, total);
    const { save, finish } = batchWriter(input, state, pending);
    const videoLimit = batchVideoLimit(boundInput, data);
    await mapPool([...pending.values()], input.concurrency, async (item) => {
      await logger.withLocal({ op: "media.upload.batch.item", message: path.basename(item.sourcePath), quiet: true }, async (span) => {
        const outcome = await uploadPendingItem(boundInput, item, data, save, recovery, videoLimit);
        if (outcome.kind === "accepted") {
          await save(item.sha256, {
            media_id: outcome.mediaId,
            request_hash: completedRequest(input, item, outcome.mediaId, outcome.operationId, outcome.revision),
            completed_at: state.items[item.sha256]?.completed_at ?? input.runtime.now().toISOString(),
            ...outcome.revision !== void 0 ? { revision: outcome.revision } : {},
            ...outcome.operationId ? { operation_id: outcome.operationId } : {}
          });
          data.accepted += 1;
          ordered[item.index] = {
            path: item.displayPath,
            source_filename: path.basename(item.sourcePath),
            sha256: item.sha256,
            outcome: "accepted",
            media_id: outcome.mediaId,
            ...outcome.revision !== void 0 ? { revision: outcome.revision } : {}
          };
          for (const index of item.duplicates)
            await resume(index, item.sha256, outcome.mediaId, outcome.revision);
          span.finish({ id: outcome.mediaId, params: { outcome: "accepted" } });
          for (const warning of outcome.warnings) {
            warnings.push({ code: warning.code, message: "".concat(path.basename(item.sourcePath), ": ").concat(warning.message) });
          }
        } else {
          const problem = compactProblem(outcome.error);
          for (const index of [item.index, ...item.duplicates]) {
            data.failed.push({ path: manifestItems[index].displayPath, sha256: item.sha256, problem });
          }
          span.error(outcome.error);
        }
        writeBatchProgress(input, data, total);
      });
    });
    await finish();
    data.items = ordered.filter(Boolean);
    return {
      data,
      warnings,
      exitCode: exitCodeForFailures(data.failed),
      human: humanReport(data)
    };
  }
}
async function readManifestFile(manifestPath) {
  try {
    return await readFile(manifestPath, "utf8");
  } catch {
    throw usageError("Cannot read media upload-batch manifest.");
  }
}
async function uploadPendingItem(input, item, data, save, recovery, videoLimit) {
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
    resumable: true,
    deferRateLimit: true
  };
  let prepared;
  let attempt = item.attempt ?? 0;
  const shouldRetry = uploadRetryPolicy();
  let idempotencyKey = item.idempotencyKey ?? deriveBatchIdempotencyKey(item.sha256, attempt, item.operationId ? void 0 : input.context);
  let operationId = item.operationId;
  let transferred = item.transferred;
  let replayBefore;
  const replayExpired = () => replayBefore !== void 0 && !(input.runtime.now().getTime() < replayBefore);
  let unbound = !item.declarationSha256 && !!(item.operationId || item.idempotencyKey);
  const warnings = [];
  const accepted = (media) => ({ kind: "accepted", ...media, operationId, warnings });
  const fingerprint = (file, uploadId) => createHash("sha256").update(JSON.stringify([idempotencyKey, operationId, uploadId, file.prepared.declaration, uploadInput.context])).digest("hex");
  const pendingHash = (declaration) => createHash("sha256").update(JSON.stringify([
    ...requestInputs(input, item),
    input.apiUrl.replace(/\/+$/, ""),
    input.projectId,
    idempotencyKey,
    operationId,
    attempt,
    declaration
  ])).digest("base64url");
  const checkpoint = (file) => {
    const declaration = unbound ? void 0 : fingerprint(file);
    return save(item.sha256, {
      idempotency_key: idempotencyKey,
      attempt,
      ...operationId ? { operation_id: operationId } : {},
      ...declaration ? { declaration_sha256: declaration } : {},
      ...declaration && operationId ? { pending_hash: pendingHash(declaration) } : {},
      ...transferred ? { transferred } : {}
    });
  };
  const begin = (file) => createMediaSubmission({
    ...uploadInput,
    idempotencyKey,
    beforeDeclare: () => {
      if (replayExpired())
        throw unsafeUploadReplay();
    },
    onDeclared: async (session, operation) => {
      const sameOperation = operationId === session.operationId;
      if (mediaCommitRequested(operation)) {
        if (operationId && !sameOperation)
          throw checkpointMismatch();
        return;
      }
      if (operationId && !sameOperation && replayExpired())
        throw checkpointMismatch();
      replayBefore = uploadReplayDeadline(operation);
      operationId = session.operationId;
      if (transferred && transferred === fingerprint(file, session.id))
        return "uploaded";
      if (transferred && sameOperation && unbound)
        throw checkpointMismatch();
      transferred = void 0;
      await checkpoint(file);
    }
  }, file);
  let step = operationId ? { kind: "resume", operationId } : { kind: "submit" };
  const verify = async (mediaId) => {
    step = { kind: "verify", mediaId };
    return accepted(await recovery.verify(mediaId, { declaration: prepared.prepared.declaration, operationId, context: input.context }));
  };
  const prepare = async () => {
    if (!input.noTranscode)
      await assertMediaSourceUnchanged(item.sourcePath, item);
    prepared = await prepareMediaFileForUpload(uploadInput, videoLimit);
    if (prepared.transcode && !prepared.transcode.passthrough) {
      await assertMediaSourceUnchanged(item.sourcePath, item);
    } else if (prepared.prepared.declaration.sha256 !== item.sha256) {
      throw usageError("Media file changed after hashing. Retry the upload.");
    }
    if (item.declarationSha256 && item.declarationSha256 !== fingerprint(prepared))
      throw checkpointMismatch();
    warnings.push(...transcodeWarnings(prepared.transcode?.warnings));
    return prepared;
  };
  try {
    if (item.pendingHash) {
      if (!item.declarationSha256 || item.pendingHash !== pendingHash(item.declarationSha256)) {
        return { kind: "failed", error: checkpointMismatch() };
      }
    } else {
      try {
        await prepare();
      } catch (error) {
        return { kind: "failed", error: toCliError(error) };
      }
    }
    for (let loop = 0; ; loop += 1) {
      let started = input.runtime.now().getTime();
      let countAttempt = true;
      let failure;
      try {
        if (step.kind === "resume") {
          const saved = await readUploadOperation(input.client, step.operationId, input.projectId);
          const media = acceptedFromOperation(saved);
          if (saved?.state === "succeeded" && !media)
            throw checkpointMismatch();
          if (media) {
            if (unbound)
              return await verify(media.mediaId);
            countAttempt = loop !== 0;
            return accepted(media);
          }
          if (saved && mediaCommitRequested(saved)) {
            step = { kind: "wait", operationId: saved.id };
          } else {
            const active = saved && saved.state !== "failed" && saved.state !== "cancelled";
            if (active) {
              assertReplayableUpload(saved, input.runtime.now());
              replayBefore = uploadReplayDeadline(saved);
            }
            if (!prepared) {
              const preparing = input.runtime.now().getTime();
              try {
                prepared = await prepare();
              } catch (error) {
                return { kind: "failed", error: toCliError(error) };
              } finally {
                started += Math.max(0, input.runtime.now().getTime() - preparing);
              }
            }
            step = active ? { kind: "submit" } : { kind: "recover", lookup: recovery.resumeMissing({
              declaration: prepared.prepared.declaration,
              operationId: step.operationId,
              context: input.context
            }, { requireAbsence: !!saved }) };
          }
        }
        if (step.kind === "wait") {
          const finished = await waitForMediaOperation(uploadInput, step.operationId);
          if (finished.project_id !== void 0 && finished.project_id !== input.projectId)
            throw checkpointMismatch();
          const media = acceptedFromOperation(finished);
          if (!media)
            throw usageError("Media upload-batch item completed without a media id.");
          if (unbound)
            return await verify(media.mediaId);
          return accepted(media);
        }
        if (step.kind === "submit") {
          if (!prepared)
            throw checkpointMismatch();
          if (!step.submission?.operationId) {
            if (replayExpired()) {
              if (!operationId || loop + 1 >= UPLOAD_BATCH_MAX_ATTEMPTS)
                throw unsafeUploadReplay();
              step = { kind: "resume", operationId };
              continue;
            }
            replayBefore ??= input.runtime.now().getTime() + UPLOAD_REPLAY_WINDOW_MS;
          }
          const submission = step.submission ??= begin(prepared);
          try {
            const submitted = await submission.submit();
            if (submitted.operation.id !== submission.operationId)
              throw checkpointMismatch();
            const media = acceptedFromOperation(submitted.operation);
            if (!media)
              throw usageError("Media upload-batch item completed without a media id.");
            operationId = submitted.operation.id;
            warnings.push(...submitted.warnings);
            if (!unbound)
              return accepted(media);
            step = { kind: "verify", mediaId: media.mediaId };
          } catch (error) {
            if (!isTerminalOperationConflict(error))
              throw error;
            step = { kind: "recover", conflict: error, lookup: recovery.start(error, {
              declaration: prepared.prepared.declaration,
              operationId: submission.operationId ?? operationId,
              context: input.context
            }) };
          }
        }
        if (step.kind === "verify")
          return await verify(step.mediaId);
        const recovered = await step.lookup();
        if (recovered) {
          operationId = recovered.operationId ?? operationId;
          return accepted(recovered);
        }
        if (loop + 1 >= UPLOAD_BATCH_MAX_ATTEMPTS)
          return {
            kind: "failed",
            error: step.conflict ?? usageError("The saved upload expired. Retry the batch to upload this file again.")
          };
        attempt += 1;
        idempotencyKey = deriveBatchIdempotencyKey(item.sha256, attempt, input.context);
        operationId = void 0;
        replayBefore = void 0;
        transferred = void 0;
        unbound = false;
        await checkpoint(prepared);
        step = { kind: "submit" };
        continue;
      } catch (error) {
        failure = toCliError(error);
      } finally {
        if (countAttempt) {
          data.attempts += 1;
          data.transfer_ms += Math.max(0, input.runtime.now().getTime() - started);
        }
      }
      if (failure.problem.status === 429)
        data.rate_limited += 1;
      const retry = shouldRetry(failure);
      if (step.kind === "submit" && step.submission?.uploadedId && !transferred && (retry || !step.submission.commitAccepted)) {
        transferred = fingerprint(prepared, step.submission.uploadedId);
        await checkpoint(prepared);
      }
      if (!retry || loop + 1 >= UPLOAD_BATCH_MAX_ATTEMPTS)
        return { kind: "failed", error: failure };
      await backoff(input, data, loop, failure);
      if (step.kind === "submit" && !step.submission?.operationId && replayExpired()) {
        if (!operationId)
          return { kind: "failed", error: failure };
        step = { kind: "resume", operationId };
      }
    }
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
  uploadRetryPolicy,
  runMediaUploadBatch
};
