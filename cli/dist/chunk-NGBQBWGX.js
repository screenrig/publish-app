import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  LIST_MAX_PAGES,
  classifySource,
  quotedRevision,
  readWebpContainer,
  transcodeForUpload
} from "./chunk-NNMEICQN.js";
import {
  contextBody,
  liftContextWarnings
} from "./chunk-II6GR5DC.js";
import {
  SIGNED_PUT_ANSWER_MS,
  SIGNED_PUT_IDLE_MS,
  fetchSignedRawPut
} from "./chunk-SLVROXKO.js";
import {
  isValidIdempotencyKey,
  newIdempotencyKey
} from "./chunk-JYE4NZ2S.js";
import {
  assertDeclaredTypeMatchesBytes,
  sniffMediaContainer
} from "./chunk-SIBANFMZ.js";
import {
  isResourceID
} from "./chunk-HYMSSQIB.js";
import {
  CliError,
  ExitCode,
  makeProblem,
  unexpectedResponseError,
  usageError
} from "./chunk-TRWXKDRT.js";

// dist/media-upload.js
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open, rm, stat } from "node:fs/promises";
import path2 from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// dist/media-filename.js
import path from "node:path";
var GENERIC_STEMS = [
  "video",
  "movie",
  "clip",
  "output",
  "out",
  "untitled",
  "unnamed",
  "new",
  "temp",
  "tmp",
  "final",
  "export",
  "render",
  "download",
  "downloaded",
  "file",
  "media",
  "image",
  "img",
  "photo",
  "pic",
  "picture",
  "asset",
  "content",
  "sample",
  "test",
  "demo",
  "copy",
  "document",
  "recording",
  "screenshot",
  "screencast",
  "capture",
  "upload"
];
var NOISE_SUFFIXES = [
  "copy",
  "final",
  "finished",
  "new",
  "edit",
  "edited",
  "export",
  "exported",
  "render",
  "rendered",
  "draft",
  "fixed",
  "updated",
  "revised",
  "compressed",
  "converted",
  "orig",
  "original",
  "backup",
  "bak"
];
var DEVICE_PREFIXES = [
  "screen recording",
  "screen capture",
  "whatsapp video",
  "whatsapp image",
  "new project",
  "my movie",
  "screen shot",
  "screenshot",
  "screencast",
  "recording",
  "untitled",
  "document",
  "snapshot",
  "sequence",
  "capture",
  "signal",
  "record",
  "takes",
  "photo",
  "video",
  "movie",
  "clip",
  "frame",
  "scene",
  "take",
  "dscn",
  "dscf",
  "gopr",
  "img",
  "dsc",
  "vid",
  "mvi",
  "mov",
  "pxl",
  "dji",
  "wa",
  "gh",
  "gx"
];
var P_PREFIX_MIN_DIGITS = 7;
var REMAINDER_TIME_WORDS = ["at"];
function separators() {
  return /[-_.+\s]+/gu;
}
var GENERIC_STEM_SET = new Set(GENERIC_STEMS);
var NOISE_SUFFIX_SET = new Set(NOISE_SUFFIXES);
var REMAINDER_TIME_WORD_SET = new Set(REMAINDER_TIME_WORDS);
var DEVICE_PREFIXES_LONGEST_FIRST = [...DEVICE_PREFIXES].sort((a, b) => b.length - a.length);
var COUNTER_PATTERN = /(?:\(\d+\)|\[\d+\])$/u;
var VERSION_TOKEN_PATTERN = /(?:^|[-_.+\s])v\d+$/iu;
var TRAILING_VERSION_PATTERN = /v\d+$/iu;
var TRAILING_DIGITS_PATTERN = /\d+$/u;
var TRAILING_SEPARATORS_PATTERN = /[-_.+\s]+$/u;
var LETTER_PATTERN = new RegExp("\\p{L}", "u");
var NON_ALNUM_PATTERN = /[^\p{L}\p{N}]/gu;
var PURE_DIGITS_PATTERN = /^\d+$/u;
var BARE_DATE_OR_TIMESTAMP_PATTERN = /^(?:\d{4}|\d{8}|\d{4}[-_]\d{2}[-_]\d{2})(?:[-_.+\s]+(?:\d{6}|\d{2}[-_.]\d{2}[-_.]\d{2}))?$/u;
var CAMEL_LOWER_TO_UPPER = new RegExp("(\\p{Ll})(\\p{Lu})", "gu");
var CAMEL_ACRONYM_TO_WORD = new RegExp("(\\p{Lu})(\\p{Lu}\\p{Ll})", "gu");
var WARNING_SUFFIX = " carries little information. The filename is how people identify this media in listings, playlists, and playback reports, so ask for a distinctive name and upload again if that matters.";
function stemOf(filename) {
  const base = path.basename(filename);
  const ext = path.extname(base);
  return ext ? base.slice(0, -ext.length) : base;
}
function collapseSeparators(value) {
  return value.replace(separators(), (run) => run[0] ?? "");
}
function canonicalizeSeparators(value) {
  return value.replace(separators(), " ").trim();
}
function stripTrailingNoiseOnce(value) {
  let next = value;
  if (COUNTER_PATTERN.test(next)) {
    next = next.replace(COUNTER_PATTERN, "");
  } else if (VERSION_TOKEN_PATTERN.test(next)) {
    next = next.replace(TRAILING_VERSION_PATTERN, "");
  } else if (TRAILING_DIGITS_PATTERN.test(next)) {
    next = next.replace(TRAILING_DIGITS_PATTERN, "");
  } else {
    for (const suffix of NOISE_SUFFIXES) {
      const noise = new RegExp("(?:^|[-_.+\\s])".concat(suffix, "$"), "iu");
      if (noise.test(next)) {
        next = next.slice(0, next.length - suffix.length);
        break;
      }
    }
  }
  return next.replace(TRAILING_SEPARATORS_PATTERN, "");
}
function stripTrailingNoise(value) {
  let current = value;
  for (; ; ) {
    const next = stripTrailingNoiseOnce(current);
    if (next === current)
      return current;
    current = next;
  }
}
function isBareDateOrDigits(core) {
  if (LETTER_PATTERN.test(core))
    return false;
  if (PURE_DIGITS_PATTERN.test(core))
    return true;
  return BARE_DATE_OR_TIMESTAMP_PATTERN.test(core);
}
function alphanumericLength(core) {
  return core.replace(NON_ALNUM_PATTERN, "").length;
}
function tokensOf(value) {
  const withCamelBreaks = value.replace(CAMEL_LOWER_TO_UPPER, "$1\0$2").replace(CAMEL_ACRONYM_TO_WORD, "$1\0$2");
  return withCamelBreaks.split(separators()).flatMap((part) => part.split("\0")).map((token) => token.toLowerCase()).filter((token) => token.length > 0);
}
function isUninformativeToken(token) {
  return GENERIC_STEM_SET.has(token) || NOISE_SUFFIX_SET.has(token) || isBareDateOrDigits(token);
}
function remainderIsDigitsDatesTimes(remainder) {
  const tokens = canonicalizeSeparators(remainder).split(" ").filter((token) => token.length > 0);
  if (tokens.length === 0)
    return true;
  return tokens.every((token) => PURE_DIGITS_PATTERN.test(token) || REMAINDER_TIME_WORD_SET.has(token));
}
function remainderAfterPrefix(canonical, prefix) {
  if (canonical === prefix)
    return "";
  if (canonical.startsWith("".concat(prefix, " ")))
    return canonical.slice(prefix.length + 1);
  if (canonical.startsWith(prefix) && PURE_DIGITS_PATTERN.test(canonical.slice(prefix.length, prefix.length + 1))) {
    return canonical.slice(prefix.length);
  }
  return null;
}
function matchesDevicePrefix(core) {
  const canonical = canonicalizeSeparators(core);
  for (const prefix of DEVICE_PREFIXES_LONGEST_FIRST) {
    const remainder = remainderAfterPrefix(canonical, prefix);
    if (remainder !== null && remainderIsDigitsDatesTimes(remainder))
      return true;
  }
  const pRemainder = remainderAfterPrefix(canonical, "p");
  if (pRemainder !== null && remainderIsDigitsDatesTimes(pRemainder)) {
    const digits = pRemainder.replace(/\D/gu, "");
    if (digits.length >= P_PREFIX_MIN_DIGITS)
      return true;
  }
  return false;
}
function lowInformationFilenameWarning(filename) {
  const collapsed = collapseSeparators(stemOf(filename).trim());
  const stripped = stripTrailingNoise(collapsed);
  const core = stripped.toLowerCase();
  const warning = 'Filename "'.concat(filename, '"').concat(WARNING_SUFFIX);
  if (core.length === 0)
    return warning;
  if (GENERIC_STEM_SET.has(core))
    return warning;
  if (isBareDateOrDigits(core))
    return warning;
  if (alphanumericLength(core) <= 2)
    return warning;
  if (matchesDevicePrefix(core))
    return warning;
  const tokens = tokensOf(stripped);
  if (tokens.length > 0 && tokens.every(isUninformativeToken))
    return warning;
  return null;
}

// dist/media/video-limit.js
var limits = /* @__PURE__ */ new WeakMap();
function projectVideoBytes(client) {
  let limit = limits.get(client);
  if (limit === void 0) {
    limit = readVideoBytes(client);
    limits.set(client, limit);
    limit.catch(() => limits.delete(client));
  }
  return limit;
}
async function readVideoBytes(client) {
  const response = await client.call({ method: "GET", path: "/api/project/capabilities" });
  const bytes = response.body?.media_video_bytes;
  if (typeof bytes !== "number" || !Number.isSafeInteger(bytes) || bytes < 1) {
    throw usageError("The project capabilities response does not state media_video_bytes, the video size limit of this project's plan.");
  }
  return bytes;
}
function videoLimitText(bytes) {
  const size = bytes % 1e9 === 0 ? "".concat(bytes / 1e9, " GB") : "".concat(Math.round(bytes / 1e6), " MB");
  return "".concat(bytes.toLocaleString("en-US"), "-byte (").concat(size, ")");
}

// dist/media-upload.js
var PUT_ATTEMPTS = 4;
var PUT_STALLS = {
  UPLOAD_STALLED: "the transfer stalled: no bytes moved for ".concat(SIGNED_PUT_IDLE_MS / 6e4, " minutes"),
  UPLOAD_UNANSWERED: "storage did not answer within ".concat(SIGNED_PUT_ANSWER_MS / 6e4, " minutes of the last byte")
};
var PUT_FAILURES = {
  ECONNRESET: "the connection was reset",
  EPIPE: "the connection was closed",
  UND_ERR_SOCKET: "the connection was closed",
  ECONNREFUSED: "the connection was refused",
  ETIMEDOUT: "the connection timed out",
  UND_ERR_CONNECT_TIMEOUT: "the connection timed out",
  UND_ERR_HEADERS_TIMEOUT: "storage did not answer in time",
  ENOTFOUND: "the storage host was not found",
  EAI_AGAIN: "the storage host was not found",
  ENETUNREACH: "the network is unreachable",
  EHOSTUNREACH: "the network is unreachable"
};
function putFailure(error) {
  for (let current = error, depth = 0; current && typeof current === "object" && depth < 8; depth += 1) {
    const code = current.code;
    const stall = typeof code === "string" ? PUT_STALLS[code] : void 0;
    if (stall)
      return stall;
    if (typeof code === "string" && /^[A-Z][A-Z0-9_]{1,40}$/.test(code))
      return "".concat(PUT_FAILURES[code] ?? "the connection failed", " (").concat(code, ")");
    if (current.name === "AbortError")
      return "the transfer was stopped";
    current = current.cause;
  }
  return "the connection failed";
}
function retryablePutStatus(status) {
  return status >= 500 || status === 408 || status === 429;
}
function storageAnswer(response) {
  return "HTTP ".concat(response.status).concat(response.errorCode ? " ".concat(response.errorCode) : "").concat(response.errorMessage ? ": ".concat(response.errorMessage) : "");
}
var StoragePutError = class extends CliError {
  renewable;
  constructor(detail, operationId, response) {
    const status = response?.status ?? 503;
    super(makeProblem("transport_error", "Upload to storage failed", status, detail, {
      operation_id: operationId,
      retry_after_seconds: response?.retryAfterSeconds,
      hint: "Run the same command again to upload it again."
    }), ExitCode.Network);
    this.renewable = retryablePutStatus(status) || status === 403 && !response?.errorCode || (status === 400 || status === 403) && ["ExpiredRequest", "RequestExpired", "ExpiredToken"].includes(response?.errorCode ?? "");
  }
};
var SUPPORTED_MEDIA_CONTENT_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "audio/mpeg"
];
var MAX_TRANSPORT_BYTES = 1073741824;
var TRANSPORT_CEILING = {
  bytes: MAX_TRANSPORT_BYTES,
  message: "Media file exceeds the 1 GiB per-upload transport ceiling. Run screenrig project show to inspect used_bytes and any content_limit_bytes ceiling."
};
function uploadCeiling(contentType, videoBytes) {
  if (!contentType.startsWith("video/"))
    return TRANSPORT_CEILING;
  if (videoBytes === void 0)
    throw new Error("A video upload needs the project's video limit.");
  return {
    bytes: videoBytes,
    message: "Video exceeds the ".concat(videoLimitText(videoBytes), " limit for one video upload on this project's plan. Trim the video to a shorter clip, then run the upload again.")
  };
}
var EXTENSIONS = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg"
};
function supported(value) {
  return SUPPORTED_MEDIA_CONTENT_TYPES.includes(value);
}
function mediaExtension(contentType) {
  return Object.keys(EXTENSIONS).find((extension) => EXTENSIONS[extension] === contentType);
}
function mediaUploadNames(source, contentType) {
  const ext = path2.extname(source);
  if (EXTENSIONS[ext.toLowerCase()] === contentType)
    return { filename: source, storedFilename: source };
  const suffix = mediaExtension(contentType);
  if (!suffix)
    throw usageError("Unsupported media type: ".concat(contentType, "."));
  const name = path2.basename(source, ext) + suffix;
  const filename = Buffer.byteLength(name, "utf8") <= 255 ? name : "media" + suffix;
  return { filename, storedFilename: source + suffix };
}
async function prepareMediaUpload(filePath, explicitContentType, expectedSha256, videoBytes) {
  const filename = path2.basename(filePath);
  if (!filename || Buffer.byteLength(filename, "utf8") > 255)
    throw usageError("Media filename must be 1 to 255 bytes.");
  const declared = explicitContentType ?? EXTENSIONS[path2.extname(filename).toLowerCase()];
  if (!declared || !supported(declared)) {
    throw usageError("Unsupported media type; use one of: ".concat(SUPPORTED_MEDIA_CONTENT_TYPES.join(", "), "."));
  }
  const bytes = await readMediaSnapshot(filePath, uploadCeiling(declared, videoBytes));
  let contentType = declared;
  if (!explicitContentType) {
    const detected = sniffMediaContainer(bytes);
    if (detected && contentType.startsWith(detected.kind + "/") && supported(detected.contentType)) {
      contentType = detected.contentType;
    }
  }
  if (contentType === "image/webp" && readWebpContainer(bytes)?.lossless) {
    throw usageError("Lossless WebP (VP8L) is not accepted. Encode lossy WebP that keeps alpha, then upload with --no-transcode.");
  }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (expectedSha256 !== void 0 && sha256 !== expectedSha256) {
    throw usageError("Media bytes changed after delivery verification; retry the upload. No upload was started.");
  }
  const commit = { content_type: contentType, bytes: bytes.length, sha256 };
  return { bytes, commit, declaration: { filename: mediaUploadNames(filename, contentType).filename, ...commit } };
}
function sameSource(a, b) {
  return a.dev === b.dev && a.ino === b.ino && a.size === b.size && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
}
async function assertMediaSourceUnchanged(filePath, source) {
  const current = await stat(filePath, { bigint: true }).catch(() => void 0);
  if (!current || !sameSource(source.sourceStat, current))
    throw usageError("Media file changed after hashing. Retry the upload.");
}
async function readMediaSnapshot(filePath, ceiling, hashOnly = false) {
  let handle;
  try {
    handle = await open(filePath, constants.O_RDONLY | constants.O_NONBLOCK);
  } catch {
    throw usageError("Cannot open media file for reading.");
  }
  try {
    const before = await handle.stat({ bigint: true });
    if (!before.isFile())
      throw usageError("Media input must be a regular file.");
    if (before.size < 1)
      throw usageError("Media file must not be empty.");
    if (before.size > ceiling.bytes)
      throw usageError(ceiling.message);
    const chunk = 256 * 1024;
    const hash = hashOnly ? createHash("sha256") : void 0;
    const size = Number(before.size);
    const bytes = Buffer.allocUnsafe(hash ? Math.min(size, chunk) : size);
    let offset = 0;
    while (offset < size) {
      const { bytesRead } = await handle.read(bytes, hash ? 0 : offset, Math.min(chunk, size - offset), offset);
      if (bytesRead === 0)
        throw usageError("Media file changed while reading; retry the upload.");
      hash?.update(bytes.subarray(0, bytesRead));
      offset += bytesRead;
    }
    if (!sameSource(before, await handle.stat({ bigint: true }))) {
      throw usageError("Media file changed while reading; retry the upload.");
    }
    return hash ? { sha256: hash.digest("hex"), sourceStat: before } : bytes;
  } catch (error) {
    if (error instanceof CliError)
      throw error;
    throw usageError("Cannot read media file.");
  } finally {
    await handle.close();
  }
}
function validateMediaUploadSession(input, nowMs = Date.now(), label = "Media upload") {
  if (!input || typeof input !== "object" || typeof input.id !== "string" || input.id.length === 0 || !input.operation || typeof input.operation.id !== "string" || input.operation.id.length === 0) {
    throw usageError("".concat(label, " declaration returned an invalid binding."));
  }
  if (input.method !== "PUT")
    throw usageError("".concat(label, " declaration returned an unsupported method."));
  let parsed;
  try {
    parsed = new URL(input.upload_url);
  } catch {
    throw usageError("".concat(label, " declaration returned an invalid URL."));
  }
  if (!/^(https?:)$/.test(parsed.protocol) || !parsed.host || parsed.username || parsed.password) {
    throw usageError("".concat(label, " declaration returned an unsafe URL."));
  }
  if (!input.headers || typeof input.headers !== "object" || Array.isArray(input.headers)) {
    throw usageError("".concat(label, " declaration returned invalid signed headers."));
  }
  const headers = {};
  for (const [name, value] of Object.entries(input.headers)) {
    if (!name || typeof value !== "string" || !value || /[\r\n]/.test(name) || /[\r\n]/.test(value)) {
      throw usageError("".concat(label, " declaration returned invalid signed headers."));
    }
    headers[name] = value;
  }
  const expiresAt = Date.parse(input.expires_at);
  if (!Number.isFinite(expiresAt) || expiresAt <= nowMs)
    throw usageError("".concat(label, " declaration is expired or invalid."));
  return { id: input.id, operationId: input.operation.id, uploadUrl: input.upload_url, headers, expiresAt };
}
async function performSignedMediaPut(prepared, session, signedRawPut, options = {}) {
  return performSignedBodyPut(prepared.bytes, session, signedRawPut, options);
}
async function performSignedMediaStreamPut(body, session, signedRawPut) {
  return performSignedBodyPut(body, session, signedRawPut);
}
async function performSignedBodyPut(body, session, signedRawPut, options = {}) {
  const label = options.label ?? "Private media upload";
  const sleep = options.sleep ?? ((ms) => delay(ms));
  const maxAttempts = body instanceof Uint8Array ? PUT_ATTEMPTS : 1;
  const failed = (reason2, attempts) => "".concat(label, " to storage was interrupted: ").concat(reason2, ".").concat(attempts > 1 ? " It did not finish after ".concat(attempts, " attempts.") : "");
  let reason;
  for (let attempt = 1; ; attempt += 1) {
    if (Date.now() >= session.expiresAt) {
      throw new StoragePutError(reason === void 0 ? "".concat(label, " could not start: its upload URL had expired.") : "".concat(failed(reason, attempt - 1), " Its upload URL expired before it could be sent again."), session.operationId);
    }
    let response;
    try {
      response = await signedRawPut({
        url: session.uploadUrl,
        method: "PUT",
        headers: session.headers,
        body,
        credentials: "omit",
        redirect: "error",
        expiresAt: session.expiresAt
      });
    } catch (error) {
      reason = putFailure(error);
    }
    if (response) {
      if (response.status >= 200 && response.status < 300)
        return;
      if (!retryablePutStatus(response.status) || options.deferRateLimit && response.status === 429) {
        throw new StoragePutError("".concat(label, " was refused by storage: ").concat(storageAnswer(response), "."), session.operationId, response);
      }
      reason = "storage answered ".concat(storageAnswer(response));
    }
    const why = reason ?? "the connection failed";
    if (attempt >= maxAttempts)
      throw new StoragePutError(failed(why, attempt), session.operationId, response);
    const waitMs = response?.retryAfterSeconds !== void 0 ? response.retryAfterSeconds * 1e3 : Math.ceil(1e3 * 2 ** (attempt - 1) * (0.5 + Math.random() * 0.5));
    if (Date.now() + waitMs >= session.expiresAt) {
      throw new StoragePutError("".concat(failed(why, attempt), " Its upload URL expired before it could be sent again."), session.operationId, response);
    }
    await sleep(waitMs);
  }
}
async function cancelInterruptedUpload(client, error) {
  const id = error.problem.operation_id;
  if (!id)
    return error;
  let hint;
  let next = error.problem.next;
  try {
    await client.call({ method: "POST", path: "/api/operations/".concat(encodeURIComponent(id), "/cancel"), idempotent: true, idempotencyKey: newIdempotencyKey() });
    hint = "Upload ".concat(id, " was cancelled, so it holds no storage. Run the same command again to upload it again.");
  } catch (cancelError) {
    if (cancelError instanceof CliError && cancelError.problem.status === 409) {
      hint = "Upload ".concat(id, " had already ended, so it holds no storage. Run the same command again to upload it again.");
    } else {
      const code = cancelError instanceof CliError ? cancelError.problem.code : "unexpected_error";
      hint = "Run the same command again to upload it again. Upload ".concat(id, " could not be cancelled (").concat(code, "), so it keeps its storage reserved until it is cancelled or the server releases it after 24 hours.");
      next = { command: "screenrig operations cancel ".concat(id), argv: ["operations", "cancel", id], reason: "Releases the storage the interrupted upload still holds." };
    }
  }
  return new CliError({ ...error.problem, hint, ...next ? { next } : {} }, error.exitCode, error.warnings);
}
function deriveCommitIdempotencyKey(base) {
  return deriveStepIdempotencyKey(base, "commit");
}
function deriveStepIdempotencyKey(base, step) {
  if (!isValidIdempotencyKey(base))
    throw usageError("Invalid base idempotency key for media ".concat(step, "."));
  const derived = createHash("sha256").update("screenrig.media.".concat(step, "\0")).update(base).digest("base64url");
  if (derived === base || !isValidIdempotencyKey(derived))
    throw usageError("Could not derive media ".concat(step, " idempotency key."));
  return derived;
}
function mediaPrimitiveOf(contentType) {
  const kind = contentType.split("/")[0];
  return kind === "image" || kind === "video" || kind === "audio" ? kind : void 0;
}
function replaceKindError(mediaId, primitive, file) {
  return usageError("".concat(file, " is not ").concat(primitive === "image" ? "an" : "a", " ").concat(primitive, " file, and ").concat(mediaId, " is ").concat(primitive === "image" ? "an" : "a", " ").concat(primitive, ": a replacement must be the same kind of file as the media it replaces. Nothing was uploaded."), { command: "screenrig media upload FILE", reason: "Add a file of another kind as new media instead; then point the playlist at it." });
}
function mediaPrimitiveOfFile(filePath, explicitContentType) {
  const contentType = explicitContentType ?? EXTENSIONS[path2.extname(filePath).toLowerCase()];
  return contentType && supported(contentType) ? mediaPrimitiveOf(contentType) : void 0;
}
async function hashLocalMediaFile(filePath) {
  return readMediaSnapshot(filePath, TRANSPORT_CEILING, true);
}
function readyMediaId(operation) {
  const mediaId = operation.result?.media_id;
  return typeof mediaId === "string" && mediaId.length > 0 ? mediaId : void 0;
}
async function prepareMediaFileForUpload(input, videoLimit = projectVideoBytes) {
  await assertDeclaredTypeMatchesBytes(input.sourcePath, input.explicitContentType);
  const sourceFilename = path2.basename(input.sourcePath);
  if (!sourceFilename || Buffer.byteLength(sourceFilename, "utf8") > 255) {
    throw usageError("Media filename must be 1 to 255 bytes.");
  }
  const sourceType = input.explicitContentType ?? EXTENSIONS[path2.extname(sourceFilename).toLowerCase()];
  const isVideo = input.noTranscode ? sourceType?.startsWith("video/") === true : classifySource(input.sourcePath, input.explicitContentType) === "video";
  const videoBytes = isVideo ? await videoLimit(input.client) : void 0;
  let transcode;
  if (!input.noTranscode) {
    transcode = await transcodeForUpload({
      runtime: input.runtime,
      filePath: input.sourcePath,
      explicitContentType: input.explicitContentType,
      options: input.transcodeOptions,
      reporter: input.reporter,
      videoBytes
    });
  }
  try {
    const prepared = transcode ? await prepareMediaUpload(transcode.filePath, transcode.contentType, transcode.verifiedSha256, videoBytes) : await prepareMediaUpload(input.sourcePath, input.explicitContentType, void 0, videoBytes);
    prepared.declaration.source_filename = sourceFilename;
    if (input.tag !== void 0) {
      prepared.declaration.tag = input.tag;
    }
    if (input.folderId !== void 0) {
      prepared.declaration.folder_id = input.folderId;
    }
    return { prepared, transcode };
  } catch (error) {
    if (transcode?.cleanupDir) {
      await rm(transcode.cleanupDir, { recursive: true, force: true });
    }
    throw error;
  }
}
async function cleanupPreparedMediaFile(prepared) {
  if (prepared?.transcode?.cleanupDir) {
    await rm(prepared.transcode.cleanupDir, { recursive: true, force: true });
  }
}
function transcodeEnvelope(transcode) {
  if (!transcode) {
    return { applied: false, reason: "--no-transcode uploaded the source bytes unchanged" };
  }
  return {
    applied: !transcode.passthrough,
    stage: transcode.stage,
    reason: transcode.reason,
    source_bytes: transcode.sourceBytes,
    output_bytes: transcode.outputBytes,
    width: transcode.width,
    height: transcode.height,
    source_width: transcode.sourceWidth,
    source_height: transcode.sourceHeight,
    dimensions_measured: transcode.dimensionsMeasured,
    duration_ms: transcode.durationMs,
    ...transcode.video ? { video: transcode.video } : {}
  };
}
function uploadWarnings(prepared, transcode) {
  const warnings = (transcode?.warnings ?? []).map((message) => ({ code: "transcode_warning", message }));
  if (transcode?.resized) {
    const { sourceWidth, sourceHeight, width, height, maxEdge } = transcode.resized;
    warnings.push({
      code: "image_resized",
      message: "".concat(prepared.declaration.source_filename ?? prepared.declaration.filename, " was ").concat(sourceWidth, "x").concat(sourceHeight, " and was ") + "scaled down to ".concat(width, "x").concat(height, " to fit the ").concat(maxEdge, " px bound on each edge. The stored still is smaller ") + "than the source; add --max-edge to tighten the bound further, or supply a smaller source to keep control of the result."
    });
  }
  const filenameWarning = lowInformationFilenameWarning(prepared.declaration.source_filename ?? prepared.declaration.filename);
  if (filenameWarning)
    warnings.push({ code: "generic_filename", message: filenameWarning });
  return warnings;
}
function mediaCommitRequested(operation) {
  return operation.kind === "media.upload" && operation.stage === "commit_requested" && (operation.state === "queued" || operation.state === "running");
}
async function transferPreparedMedia(input, prepared, declareKey) {
  const { runtime, client } = input;
  if (input.replace?.primitive && mediaPrimitiveOf(prepared.declaration.content_type) !== input.replace.primitive) {
    throw replaceKindError(input.replace.mediaId, input.replace.primitive, prepared.declaration.source_filename ?? prepared.declaration.filename);
  }
  let mark = runtime.now().getTime();
  const lap = () => {
    const now = runtime.now().getTime();
    const elapsed = now - mark;
    mark = now;
    return elapsed;
  };
  const declarationResponse = await client.call({
    method: "POST",
    path: "/api/media/uploads",
    idempotent: true,
    idempotencyKey: declareKey,
    ...input.beforeDeclare ? { beforeSend: input.beforeDeclare } : {},
    body: input.replace ? prepared.declaration : { ...prepared.declaration, ...contextBody(input.context) }
  });
  if (declarationResponse.headers["cache-control"] !== "private, no-store") {
    throw usageError("Media upload declaration did not return the required private, no-store cache policy.");
  }
  const declared = liftContextWarnings(declarationResponse.body);
  const body = declared.body;
  const session = validateMediaUploadSession(body, runtime.now().getTime());
  const declare_ms = lap();
  const committing = input.resumable && mediaCommitRequested(body.operation);
  const previous = await input.onDeclared?.(session, body.operation);
  lap();
  if (!committing && previous !== "uploaded") {
    try {
      await performSignedMediaPut(prepared, session, runtime.signedRawPut ?? fetchSignedRawPut(), {
        sleep: runtime.sleep,
        deferRateLimit: input.deferRateLimit
      });
    } catch (error) {
      if (input.resumable || !(error instanceof CliError))
        throw error;
      throw await cancelInterruptedUpload(client, error);
    }
  }
  return {
    id: session.id,
    operationId: session.operationId,
    warnings: declared.warnings,
    declare_ms,
    transfer_ms: lap(),
    transferred: !committing
  };
}
async function waitForMediaOperation(input, operationId) {
  const operation = await input.client.waitForOperation(operationId, {
    timeoutMs: input.timeoutMs ?? 12e4,
    pollMs: input.pollMs ?? 1e3,
    sleep: input.runtime.sleep
  });
  if (operation.id !== operationId)
    throw usageError("Media upload operation did not match the requested operation.");
  return operation;
}
function createMediaSubmission(input, preparedFile) {
  const { runtime, client } = input;
  const declareKey = input.idempotencyKey ?? client.idempotencyKey;
  let uploaded;
  let committed;
  const timing = {};
  return {
    get operationId() {
      return uploaded?.operationId;
    },
    get uploadedId() {
      return uploaded?.transferred ? uploaded.id : void 0;
    },
    get commitAccepted() {
      return committed !== void 0;
    },
    async submit() {
      uploaded ??= await transferPreparedMedia(input, preparedFile.prepared, declareKey);
      timing.declare_ms = uploaded.declare_ms;
      timing.transfer_ms = uploaded.transfer_ms;
      if (!committed) {
        const start = runtime.now().getTime();
        const response = input.replace ? await requestReplace(input, input.replace, uploaded, declareKey) : await client.call({
          method: "POST",
          path: "/api/media/uploads/".concat(uploaded.id, "/commit"),
          idempotent: true,
          idempotencyKey: deriveCommitIdempotencyKey(declareKey),
          body: preparedFile.prepared.commit
        });
        const operation2 = response.body;
        if (typeof operation2?.id !== "string" || !operation2.id)
          throw usageError("Media commit did not return an operation id.");
        committed = operation2;
        timing.commit_ms = runtime.now().getTime() - start;
      }
      let operation = committed;
      if (!input.noWait) {
        const start = runtime.now().getTime();
        operation = await waitForMediaOperation(input, operation.id);
        timing.processing_ms = runtime.now().getTime() - start;
      }
      return { mediaId: readyMediaId(operation) ?? input.replace?.mediaId, operation, timing, warnings: uploaded.warnings };
    }
  };
}
async function requestReplace(input, target, session, declareKey) {
  try {
    return await input.client.call({
      method: "POST",
      path: "/api/media/".concat(encodeURIComponent(target.mediaId), "/replace"),
      idempotent: true,
      idempotencyKey: deriveStepIdempotencyKey(declareKey, "replace"),
      ...target.ifMatch !== void 0 ? { headers: { "if-match": quotedRevision(target.ifMatch) } } : {},
      body: { upload_id: session.id, ...target.note !== void 0 ? { note: target.note } : {} }
    });
  } catch (error) {
    const status = error instanceof CliError ? error.problem.status : void 0;
    if (input.resumable || !(error instanceof CliError) || typeof status !== "number" || status >= 500 || status === 408 || status === 429)
      throw error;
    throw await releaseRefusedUpload(input.client, session.operationId, error);
  }
}
async function releaseRefusedUpload(client, operationId, error) {
  try {
    await client.call({ method: "POST", path: "/api/operations/".concat(encodeURIComponent(operationId), "/cancel"), idempotent: true, idempotencyKey: newIdempotencyKey() });
  } catch {
    return error;
  }
  return error.problem.hint ? error : new CliError({ ...error.problem, hint: "Upload ".concat(operationId, " was cancelled, so it holds no storage.") }, error.exitCode, error.warnings);
}
function asRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return void 0;
  return value;
}
async function readMedia(client, mediaId) {
  const response = await client.call({ method: "GET", path: "/api/media/".concat(encodeURIComponent(mediaId)) });
  return asRecord(response.body);
}
async function storedMedia(client, mediaId, required) {
  try {
    const media = await readMedia(client, mediaId);
    if (!required || media?.id && media.state === "ready" && media.primitive)
      return media;
  } catch (error) {
    if (!required)
      return void 0;
    if (error instanceof CliError && [401, 403, 429].includes(error.problem.status))
      throw error;
  }
  return readMedia(client, mediaId);
}
var REUSE_LOOKUP_ROWS = "128";
function isUploadCandidate(row) {
  const item = asRecord(row);
  return item?.state === "ready" && typeof item.id === "string" && typeof item.operation_id === "string";
}
function uploadPage(client, declaration, pages) {
  const query = {
    limit: REUSE_LOOKUP_ROWS,
    primitive: declaration.content_type.split("/")[0],
    ...declaration.tag === void 0 ? {} : { tag: declaration.tag },
    ...declaration.folder_id === void 0 ? {} : { folder: declaration.folder_id }
  };
  const key = JSON.stringify(query);
  const pending = pages?.get(key);
  if (pending)
    return pending;
  const page = client.call({ method: "GET", path: "/api/media", query }).then(({ body }) => {
    const items = asRecord(body)?.items;
    if (Array.isArray(items))
      return items.filter(isUploadCandidate);
    pages?.delete(key);
    return [];
  }, (error) => {
    if (error instanceof CliError && error.problem.status === 429)
      throw error;
    pages?.delete(key);
    return [];
  });
  pages?.set(key, page);
  return page;
}
function matchesUpload(item, declaration) {
  const source = asRecord(item.upload_source) ?? item;
  return source.sha256 === declaration.sha256 && source.bytes === declaration.bytes && source.content_type === declaration.content_type && source.source_filename === declaration.source_filename && item.tag === declaration.tag && (declaration.folder_id === void 0 || item.folder_id === declaration.folder_id);
}
async function existingUpload(input, declaration, items) {
  const match = items.find((item) => matchesUpload(item, declaration));
  if (!match)
    return void 0;
  let operation;
  try {
    operation = await input.client.getOperation(match.operation_id);
    if (operation.state !== "succeeded" || readyMediaId(operation) !== match.id)
      return void 0;
  } catch (error) {
    if (error instanceof CliError && error.problem.status === 429)
      throw error;
    return void 0;
  }
  if (!input.requireMedia)
    return { mediaId: match.id, operation, media: match };
  const media = await readMedia(input.client, match.id);
  if (media?.id !== match.id)
    throw usageError("Media response identity did not match.");
  if (media.state === "ready" && (media.operation_id !== match.operation_id || !matchesUpload(media, declaration)))
    return void 0;
  return { mediaId: match.id, operation, media };
}
async function uploadMediaFile(input) {
  const started = input.runtime.now().getTime();
  if (input.replace?.primitive) {
    const local = mediaPrimitiveOfFile(input.sourcePath, input.explicitContentType);
    if (local !== void 0 && local !== input.replace.primitive) {
      throw replaceKindError(input.replace.mediaId, input.replace.primitive, path2.basename(input.sourcePath));
    }
  }
  const preparedFile = await prepareMediaFileForUpload(input);
  const prepare_ms = input.runtime.now().getTime() - started;
  try {
    const { declaration } = preparedFile.prepared;
    const candidates = input.replace ? void 0 : await uploadPage(input.client, declaration, input.reusePages);
    const existing = candidates && await existingUpload(input, declaration, candidates);
    const submitted = existing ? { mediaId: existing.mediaId, operation: existing.operation, reused: true, timing: { prepare_ms }, warnings: [] } : await createMediaSubmission(input, preparedFile).submit().then(({ timing, ...rest }) => ({ ...rest, reused: false, timing: { prepare_ms, ...timing } }));
    const media = existing?.media ?? (submitted.mediaId && !input.replace ? await storedMedia(input.client, submitted.mediaId, input.requireMedia === true) : void 0);
    if (input.reusePages && !existing && isUploadCandidate(media) && media.id === submitted.mediaId && media.operation_id === submitted.operation.id) {
      candidates?.unshift(media);
    }
    const filename = typeof media?.filename === "string" && media.filename.length > 0 ? media.filename : void 0;
    const sourceFilename = typeof media?.source_filename === "string" && media.source_filename.length > 0 ? media.source_filename : declaration.source_filename;
    return {
      ...submitted,
      media,
      upload: {
        filename: filename ?? declaration.filename,
        declared_filename: declaration.filename,
        filename_source: filename ? "server" : "declared",
        ...sourceFilename ? { source_filename: sourceFilename } : {},
        content_type: declaration.content_type,
        bytes: declaration.bytes,
        sha256: declaration.sha256,
        ...declaration.tag ? { tag: declaration.tag } : {},
        ...declaration.folder_id ? { folder_id: declaration.folder_id } : {}
      },
      transcode: transcodeEnvelope(preparedFile.transcode),
      warnings: [...uploadWarnings(preparedFile.prepared, preparedFile.transcode), ...submitted.warnings]
    };
  } finally {
    await cleanupPreparedMediaFile(preparedFile);
  }
}

// dist/media-upload-recovery.js
function record(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : void 0;
}
function checkpointMismatch() {
  return new CliError(makeProblem("idempotency_mismatch", "Upload request changed", 409, "The saved upload could not be matched to this file, its settings and its context. Resume with the original request or check the existing media before starting another upload."));
}
function isTerminalOperationConflict(error) {
  return error instanceof CliError && error.exitCode !== ExitCode.OperationFailed && error.problem.code === "resource_conflict" && error.problem.status === 409 && /^(?:operation is terminal|(?:this |the )?upload already finished)(?:[.,;:]|$)/i.test(error.problem.detail);
}
function acceptedFromOperation(operation) {
  if (operation?.state !== "succeeded")
    return void 0;
  if (operation.kind !== "media.upload" || operation.result?.version !== void 0)
    throw checkpointMismatch();
  const mediaId = readyMediaId(operation);
  if (!isResourceID(mediaId, "media"))
    return void 0;
  const revision = operation.result?.revision;
  return { mediaId, ...typeof revision === "number" && Number.isInteger(revision) ? { revision } : {} };
}
async function readUploadOperation(client, id, projectId) {
  if (!id.trim() || id === "." || id === "..")
    throw checkpointMismatch();
  try {
    const operation = await client.getOperation(encodeURIComponent(id));
    if (operation?.id !== id || operation.kind !== "media.upload" || !["receiving", "queued", "running", "succeeded", "failed", "cancelled"].includes(operation.state) || projectId && operation.project_id !== void 0 && operation.project_id !== projectId) {
      throw usageError("Media upload operation did not match the saved upload.");
    }
    return operation;
  } catch (error) {
    if (error instanceof CliError && error.problem.status === 404)
      return void 0;
    throw error;
  }
}
var UPLOAD_REPLAY_WINDOW_MS = 24 * 60 * 60 * 1e3;
function uploadReplayDeadline(operation) {
  const created = Date.parse(operation.created_at);
  return Number.isFinite(created) ? created + UPLOAD_REPLAY_WINDOW_MS : 0;
}
function unsafeUploadReplay() {
  return usageError("The previous upload is still active and cannot be replayed safely. Run the same command again after it finishes or expires.");
}
function assertReplayableUpload(operation, now) {
  if (operation.kind !== "media.upload" || operation.state !== "queued" || operation.stage !== void 0 && operation.stage !== "accepted" || !(now.getTime() < uploadReplayDeadline(operation))) {
    throw unsafeUploadReplay();
  }
}
function uploadSource(row) {
  return row.upload_source === void 0 ? row : record(row.upload_source);
}
function sameSource2(row, declaration) {
  const source = uploadSource(row);
  return source?.sha256 === declaration.sha256 && source.bytes === declaration.bytes && source.content_type === declaration.content_type && (source.source_filename ?? source.filename) === declaration.source_filename;
}
function matches(row, request, projectId) {
  const { declaration, operationId, destination } = request;
  return row.state === "ready" && row.library !== true && typeof row.operation_id === "string" && row.operation_id.length > 0 && (row.project_id === void 0 || row.project_id === projectId) && (!operationId || row.operation_id === operationId) && sameSource2(row, declaration) && (row.folder_id === declaration.folder_id || destination !== void 0 && row.folder_id === destination) && row.tag === declaration.tag;
}
var RecoveryPages = class {
  client;
  uncapped;
  byDigest = /* @__PURE__ */ new Map();
  owners = /* @__PURE__ */ new Set();
  cursors = /* @__PURE__ */ new Set();
  after;
  loading;
  invalid;
  total;
  received = 0;
  done = false;
  constructor(client, uncapped) {
    this.client = client;
    this.uncapped = uncapped;
  }
  next() {
    if (this.invalid)
      return Promise.reject(this.invalid);
    return this.loading ??= this.readPage().finally(() => {
      this.loading = void 0;
    });
  }
  async readPage() {
    if (!this.uncapped && this.cursors.size >= LIST_MAX_PAGES) {
      throw this.incomplete("Media recovery still had results after ".concat(LIST_MAX_PAGES, " pages."));
    }
    const response = await this.client.call({
      method: "GET",
      path: "/api/media",
      ...this.after ? { query: { after: this.after } } : {}
    });
    const body = record(response.body);
    if (!Array.isArray(body?.items))
      throw unexpectedResponseError("Media recovery did not receive a list of items.", this.client.requestId);
    const next = body.next_cursor;
    if (next != null && (typeof next !== "string" || !next || this.cursors.has(next))) {
      throw this.incomplete("Media recovery received an invalid or repeated list cursor.");
    }
    if (!this.after && typeof body.total === "number")
      this.total = body.total;
    if (next == null && this.total !== void 0 && this.received + body.items.length < this.total) {
      throw this.incomplete("The media list ended before all its items were returned.");
    }
    const entries = [];
    for (const item of body.items) {
      const row = record(item);
      const digest = row && uploadSource(row)?.sha256;
      if (!row || typeof digest !== "string" || !/^[a-f0-9]{64}$/.test(digest)) {
        throw this.incomplete("Media recovery received an incomplete upload identity.");
      }
      entries.push([digest, row]);
    }
    for (const [digest, row] of entries) {
      if (typeof row.operation_id === "string")
        this.owners.add(row.operation_id);
      const rows = this.byDigest.get(digest);
      if (rows)
        rows.push(row);
      else
        this.byDigest.set(digest, [row]);
    }
    this.received += entries.length;
    if (next == null)
      this.done = true;
    else {
      this.cursors.add(next);
      this.after = next;
    }
  }
  incomplete(detail) {
    const error = unexpectedResponseError(detail, this.client.requestId);
    error.problem.retryable = false;
    this.invalid = error;
    return error;
  }
};
var UploadRecovery = class {
  client;
  projectId;
  pages;
  constructor(client, projectId) {
    this.client = client;
    this.projectId = projectId;
  }
  async verify(mediaId, request) {
    const response = await this.client.call({ method: "GET", path: "/api/media/".concat(encodeURIComponent(mediaId)) });
    const row = record(response.body);
    if (!row || row.id !== mediaId || !matches(row, request, this.projectId) || request.context !== void 0 && record(row.context)?.text !== request.context) {
      throw checkpointMismatch();
    }
    return {
      mediaId,
      ...typeof row.operation_id === "string" ? { operationId: row.operation_id } : {},
      ...typeof row.revision === "number" && Number.isInteger(row.revision) ? { revision: row.revision } : {},
      ...typeof row.folder_id === "string" ? { folderId: row.folder_id } : {},
      ...typeof row.duration_ms === "number" ? { durationMs: row.duration_ms } : {}
    };
  }
  /** Retry only the outstanding read. The problem may identify the owner
   * directly. Never infer it from the message or a similarly named file. */
  start(conflict, request) {
    const owner = conflict.problem.operation_id;
    if (owner && request.operationId && owner !== request.operationId)
      throw checkpointMismatch();
    const expected = { ...request, operationId: owner ?? request.operationId };
    return this.lookup(expected, !!expected.operationId, false);
  }
  /** The saved owner was already read. Its declaration key can expire before
   * the operation or media disappears, so resolve it before declaring again. */
  resumeMissing(request, options = {}) {
    if (!request.operationId.trim())
      throw checkpointMismatch();
    return this.lookup({ ...request }, false, options.requireAbsence === true);
  }
  lookup(expected, checkOperation, requireAbsence) {
    const { operationId } = expected;
    let previous = this.pages;
    let fromOperation = false;
    let mediaId;
    return async () => {
      if (checkOperation && operationId) {
        const operation = await readUploadOperation(this.client, operationId, this.projectId);
        mediaId = acceptedFromOperation(operation)?.mediaId;
        if (operation?.state === "succeeded" && !mediaId)
          throw checkpointMismatch();
        requireAbsence = operation?.state === "failed" || operation?.state === "cancelled";
        fromOperation = !!mediaId;
        checkOperation = false;
      }
      if (fromOperation && mediaId) {
        try {
          return await this.verify(mediaId, expected);
        } catch (error) {
          if (!(error instanceof CliError) || error.problem.status !== 404)
            throw error;
          previous = this.pages;
          mediaId = void 0;
          requireAbsence = true;
          fromOperation = false;
        }
      }
      if (!mediaId) {
        const row = await this.find(expected, previous);
        if (!row)
          return void 0;
        if (requireAbsence)
          throw checkpointMismatch();
        mediaId = row.id;
        if (typeof row.operation_id === "string")
          expected.operationId = row.operation_id;
        if (expected.destination !== void 0) {
          expected.declaration = { ...expected.declaration, folder_id: row.folder_id };
          expected.destination = void 0;
        }
      }
      return this.verify(mediaId, expected);
    };
  }
  async find(request, previous) {
    for (; ; ) {
      const pages = this.pages ??= new RecoveryPages(this.client, !!request.destination);
      const rows = pages.byDigest.get(request.declaration.sha256);
      if (request.destination && !request.operationId && rows && rows.length > 1 && rows.filter((row) => sameSource2(row, request.declaration)).length > 1)
        throw checkpointMismatch();
      const candidates = rows?.filter((row) => matches(row, request, this.projectId)) ?? [];
      if (candidates.length > 1)
        throw checkpointMismatch();
      const match = candidates[0];
      if (match && (!request.destination || request.operationId || pages.done)) {
        if (request.destination && !request.operationId && match.folder_id !== request.destination)
          throw checkpointMismatch();
        if (!isResourceID(match.id, "media"))
          throw checkpointMismatch();
        return { ...match, id: match.id };
      }
      if (!pages.done) {
        await pages.next();
        continue;
      }
      if (pages === previous) {
        this.pages = void 0;
        continue;
      }
      if (rows || request.operationId && pages.owners.has(request.operationId))
        throw checkpointMismatch();
      return void 0;
    }
  }
};

export {
  projectVideoBytes,
  StoragePutError,
  SUPPORTED_MEDIA_CONTENT_TYPES,
  mediaExtension,
  mediaUploadNames,
  assertMediaSourceUnchanged,
  validateMediaUploadSession,
  performSignedMediaStreamPut,
  performSignedBodyPut,
  hashLocalMediaFile,
  prepareMediaFileForUpload,
  cleanupPreparedMediaFile,
  mediaCommitRequested,
  waitForMediaOperation,
  createMediaSubmission,
  uploadMediaFile,
  checkpointMismatch,
  isTerminalOperationConflict,
  acceptedFromOperation,
  readUploadOperation,
  UPLOAD_REPLAY_WINDOW_MS,
  uploadReplayDeadline,
  unsafeUploadReplay,
  assertReplayableUpload,
  UploadRecovery
};
