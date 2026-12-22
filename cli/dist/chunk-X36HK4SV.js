import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  canonicalJson
} from "./chunk-ZUODY7YG.js";
import {
  clientFor,
  commandHandler,
  jsonBody,
  pendingReviewResult,
  playlistWriteResult,
  quotedRevision,
  requireToken,
  reviewNoteFrom
} from "./chunk-NNMEICQN.js";
import {
  accessClaims,
  campaignTagAudience,
  isValidIdempotencyKey,
  pendingReviewOf,
  reviewNoteHeaders,
  successEnvelope,
  withoutTags
} from "./chunk-JYE4NZ2S.js";
import {
  assertPlaylistValid,
  editablePlaylist,
  wallSize
} from "./chunk-5GBF3FPO.js";
import {
  assertOutputAvailable,
  flagBool,
  flagNumber,
  flagString,
  isResourceID,
  readAuthoringJson,
  readInputBytes
} from "./chunk-HYMSSQIB.js";
import {
  CliError,
  ExitCode,
  makeProblem,
  unexpectedResponseError,
  usageError
} from "./chunk-TRWXKDRT.js";
import {
  __export
} from "./chunk-NZQ5YDS4.js";

// dist/playlist-release.js
var playlist_release_exports = {};
__export(playlist_release_exports, {
  replacePlaylistRelease: () => replacePlaylistRelease
});
import { createHash } from "node:crypto";
function playlistReferences(screen, playlistId2) {
  const entries = screen.playlist_schedule?.entries;
  if (screen.playlist_schedule != null && (!Array.isArray(entries) || entries.some((entry) => !entry || typeof entry.id !== "string" || typeof entry.playlist_id !== "string"))) {
    throw usageError("Cannot determine affected screens: invalid playlist schedule.");
  }
  if (screen.takeover != null && typeof screen.takeover.playlist_id !== "string") {
    throw usageError("Cannot determine affected screens: invalid takeover.");
  }
  if (screen.effective_playlist != null && typeof screen.effective_playlist.id !== "string") {
    throw usageError("Cannot determine affected screens: invalid effective playlist.");
  }
  const scheduled = entries?.filter((entry) => entry.playlist_id === playlistId2) ?? [];
  return {
    default_assignment: screen.playlist_id === playlistId2 ? playlistId2 : void 0,
    schedule_entries: scheduled.length ? scheduled : void 0,
    takeover: screen.takeover?.playlist_id === playlistId2 ? screen.takeover : void 0,
    effective_playlist: screen.effective_playlist?.id === playlistId2 ? screen.effective_playlist : void 0
  };
}
async function replacePlaylistRelease(options) {
  const { client, playlistId: playlistId2, pageId, primitiveId, releaseId } = options;
  if (!options.apply && (options.revision || options.impact)) {
    throw usageError("Preview without write flags first. Use --apply to write; revision and impact guards are optional.");
  }
  const response = await client.call({ method: "GET", path: "/api/playlists/".concat(playlistId2) });
  const resource = response.body;
  if (resource?.id !== playlistId2 || !Number.isSafeInteger(resource.revision) || resource.revision < 1)
    throw usageError("Playlist response has invalid identity or revision.");
  if (options.apply && options.revision !== void 0 && options.revision !== String(resource.revision)) {
    throw new CliError(makeProblem("revision_conflict", "Playlist changed", 412, "Preview the replacement again before applying.", { current_revision: resource.revision }));
  }
  const document = editablePlaylist(response.body);
  const pages = document.pages.filter((page) => page.id === pageId);
  if (pages.length !== 1)
    throw usageError("Page ID must identify exactly one page in this playlist.");
  const primitives = pages[0].primitives.filter((primitive2) => primitive2.id === primitiveId);
  if (primitives.length !== 1 || primitives[0].primitive !== "application")
    throw usageError("Primitive ID must identify exactly one application on the selected page.");
  const primitive = primitives[0];
  const previousRelease = primitive.release_id;
  const unchanged = previousRelease === releaseId;
  primitive.release_id = releaseId;
  assertPlaylistValid(document);
  const impactChecked = !options.apply || options.impact !== void 0;
  const screens = [];
  for (const query of !options.apply || options.impact ? [{ playlist: playlistId2 }, { playlist: playlistId2, state: "archived" }] : []) {
    const listed = await client.listAll("/api/screens", query, { uncapped: true });
    const items = listed.body?.items;
    if (!Array.isArray(items))
      throw usageError("Cannot determine affected screens: invalid screen list.");
    for (const screen of items) {
      if (!screen || typeof screen !== "object")
        throw usageError("Cannot determine affected screens: invalid screen.");
      const references = playlistReferences(screen, playlistId2);
      if (Object.values(references).every((value) => value === void 0))
        continue;
      if (typeof screen.id !== "string" || !Number.isSafeInteger(screen.revision) || screen.revision < 1 || !["active", "pairing_pending", "archived"].includes(screen.state))
        throw usageError("Cannot determine affected screens: invalid screen identity, state or revision.");
      if (screens.some((item) => item.id === screen.id))
        throw usageError("Screen state changed while listing impact. Preview again.");
      screens.push({ id: screen.id, label: screen.label, state: screen.state, revision: screen.revision, references });
    }
  }
  screens.sort((a, b) => a.id.localeCompare(b.id));
  const review = {
    playlist_id: playlistId2,
    playlist_name: document.name,
    revision: resource.revision,
    page_id: pageId,
    primitive_id: primitiveId,
    previous_release_id: previousRelease,
    release_id: releaseId,
    affected_screens: impactChecked ? screens.map(({ references, ...screen }) => screen) : void 0,
    consequence: "Lists screens whose default assignment, stored schedule entries, takeover or current effective playlist references this shared playlist. Archived screens retain the new pin for later use. References are a snapshot; a supplied playlist revision is checked atomically. Release availability and ownership are checked by the server on apply."
  };
  const impact = createHash("sha256").update(canonicalJson(JSON.stringify({
    api_url: options.apiUrl,
    review,
    document,
    references: screens.map(({ id, references }) => ({ id, references }))
  }))).digest("hex");
  if (!options.apply)
    return { ...review, impact, applied: false };
  if (options.impact !== void 0 && options.impact !== impact) {
    throw new CliError(makeProblem("resource_conflict", "Replacement impact changed", 409, "Replacement or affected screens changed since the preview. Preview again and review the new impact before applying.", { current_revision: resource.revision }));
  }
  if (unchanged)
    return { ...review, impact, applied: true, unchanged: true, playlist: response.body };
  const updated = await client.call({
    method: "PUT",
    path: "/api/playlists/".concat(playlistId2),
    idempotent: true,
    headers: { ...reviewNoteHeaders(options.note), ...options.revision ? { "if-match": quotedRevision(options.revision) } : {} },
    body: document
  });
  const pending = pendingReviewOf(updated);
  if (pending)
    return {
      ...review,
      impact,
      applied: false,
      status: "pending_review",
      review: pending.review,
      playlist: pending.playlist,
      ...pending.warnings ? { warnings: pending.warnings } : {}
    };
  const written = updated.body?.revision;
  return { ...review, ...Number.isSafeInteger(written) ? { revision: written, previous_revision: review.revision } : {}, impact, applied: true, playlist: updated.body };
}

// dist/selector-tokens.js
var selector_tokens_exports = {};
__export(selector_tokens_exports, {
  selectorHasScreenTokens: () => selectorHasScreenTokens
});
function asRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
}
function selectorHasScreenTokens(selector) {
  const record = asRecord(selector);
  const tags = [record.tag];
  const groups = asRecord(record.tags);
  for (const key of ["all", "any", "none"]) {
    if (Array.isArray(groups[key]))
      tags.push(...groups[key]);
  }
  return tags.some((tag) => typeof tag === "string" && tag.includes("{screen."));
}

// dist/playlist-page.js
var playlist_page_exports = {};
__export(playlist_page_exports, {
  PAGE_ID_PATTERN: () => PAGE_ID_PATTERN,
  SOUND_CUE_MESSAGE: () => SOUND_CUE_MESSAGE,
  authoringPage: () => authoringPage,
  buildMediaPage: () => buildMediaPage,
  civilTime: () => civilTime,
  formatCanvas: () => formatCanvas,
  handlePlaylistPageAdd: () => handlePlaylistPageAdd,
  handlePlaylistPageRemove: () => handlePlaylistPageRemove,
  handlePlaylistPageReplace: () => handlePlaylistPageReplace,
  newPageId: () => newPageId,
  pageCanvas: () => pageCanvas,
  pageTransition: () => pageTransition,
  putPage: () => putPage,
  replaceMedia: () => replaceMedia,
  screenRule: () => screenRule,
  stingerLogo: () => stingerLogo,
  storedPageOf: () => storedPageOf,
  visibilityOf: () => visibilityOf,
  withoutDates: () => withoutDates
});
import { randomBytes } from "node:crypto";
var PAGE_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
var ID_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
var DEFAULT_CANVAS = { width: 1920, height: 1080, background: "#000000FF" };
var DEFAULT_TRANSITION = { type: "crossfade", duration_ms: 600 };
var DEFAULT_SECONDS = 10;
var isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function newPageId(random = randomBytes) {
  const bytes = random(8);
  let id = "up-";
  for (let index = 0; index < 8; index += 1)
    id += ID_ALPHABET[bytes[index] % ID_ALPHABET.length];
  return id;
}
function civilTime(value, edge, flag) {
  const text = value.trim();
  const full = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(text);
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const match = full ?? day;
  if (!match)
    throw usageError("".concat(flag, " takes YYYY-MM-DDTHH:MM or YYYY-MM-DD, a time in each screen's timezone."));
  const [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const hours = full ? Number(match[4]) : 0, minutes = full ? Number(match[5]) : 0;
  const check = new Date(Date.UTC(year, month - 1, date, hours, minutes));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== date || hours > 23 || minutes > 59) {
    throw usageError("".concat(flag, " ").concat(text, " is not a real date and time."));
  }
  if (full || edge === "from")
    return "".concat(match[1], "-").concat(match[2], "-").concat(match[3], "T").concat(String(hours).padStart(2, "0"), ":").concat(String(minutes).padStart(2, "0"));
  const next = new Date(Date.UTC(year, month - 1, date + 1));
  return "".concat(next.getUTCFullYear(), "-").concat(String(next.getUTCMonth() + 1).padStart(2, "0"), "-").concat(String(next.getUTCDate()).padStart(2, "0"), "T00:00");
}
function formatCanvas(format) {
  if (!isObject(format))
    return void 0;
  const displays = Number(format.displays);
  if (!Number.isInteger(displays) || displays < 2)
    return void 0;
  const columns = Number(format.columns);
  if (format.arrangement === "grid" && !(Number.isInteger(columns) && columns > 0 && displays % columns === 0))
    return void 0;
  return wallSize(displays, format.arrangement, format.orientation === "portrait", columns);
}
function firstOrdinaryPage(playlist) {
  const pages = isObject(playlist) && Array.isArray(playlist.pages) ? playlist.pages : [];
  return pages.find((page) => isObject(page) && page.type === void 0 && isObject(page.canvas));
}
function pageCanvas(playlist) {
  const first = firstOrdinaryPage(playlist);
  const fromFormat = formatCanvas(isObject(playlist) ? playlist.format : void 0);
  const canvas = isObject(first?.canvas) ? first.canvas : void 0;
  const background = canvas?.background ?? DEFAULT_CANVAS.background;
  if (fromFormat)
    return { ...fromFormat, background };
  if (canvas && Number.isFinite(Number(canvas.width)) && Number.isFinite(Number(canvas.height))) {
    return { width: Number(canvas.width), height: Number(canvas.height), background };
  }
  return { ...DEFAULT_CANVAS };
}
function pageTransition(playlist) {
  const first = firstOrdinaryPage(playlist);
  return isObject(first?.transition) ? first.transition : { ...DEFAULT_TRANSITION };
}
function stingerLogo(transition) {
  const stinger = isObject(transition) && transition.type === "stinger" && isObject(transition.stinger) ? transition.stinger : void 0;
  const logo = stinger?.logo;
  return typeof logo === "string" && logo.startsWith("media:") ? logo.slice("media:".length) : void 0;
}
async function transitionFor(client, playlist) {
  const transition = pageTransition(playlist);
  const logo = stingerLogo(transition);
  if (logo === void 0)
    return transition;
  try {
    await client.call({ method: "GET", path: "/api/media/".concat(encodeURIComponent(logo)) });
    return transition;
  } catch (error) {
    const code = error instanceof CliError ? error.problem.code : void 0;
    if (code === "outside_upload_scope" || code === "not_found")
      return { ...DEFAULT_TRANSITION };
    if (code === "forbidden" || code === "insufficient_access")
      return transition;
    throw error;
  }
}
var SOUND_CUE_MESSAGE = "a page with sound cannot cue the soundtrack";
function buildMediaPage(input) {
  const canvas = pageCanvas(input.playlist);
  const primitive = {
    id: "media",
    primitive: input.kind,
    selector: { by: "id", media_id: input.mediaId },
    rect: { x: 0, y: 0, width: canvas.width, height: canvas.height },
    layer: 0,
    content_fit: input.fit
  };
  if (input.sound === true && input.kind !== "video")
    throw usageError("--sound plays a video's audio; this media is an image.");
  if (input.kind === "video")
    primitive.muted = input.sound !== true;
  const page = {
    id: input.id,
    canvas,
    transition: input.transition ?? pageTransition(input.playlist),
    advance: input.kind === "image" ? { mode: "duration", after_ms: Math.round(input.seconds * 1e3) } : { mode: "media_end" },
    primitives: [primitive]
  };
  const visibility = visibilityOf(void 0, input.from, input.until, input.screens);
  if (visibility)
    page.visibility = visibility;
  return page;
}
var PAGE_BOUNDS = ["from", "until", "windows", "data", "screens"];
function limiting(visibility) {
  return PAGE_BOUNDS.some((key) => visibility[key] !== void 0) || visibility.enabled === false ? visibility : void 0;
}
function visibilityOf(existing, from, until, screens) {
  const base = isObject(existing) ? { ...existing } : { enabled: true };
  if (from !== void 0)
    base.from = from;
  if (until !== void 0)
    base.until = until;
  if (screens === null)
    delete base.screens;
  else if (screens !== void 0)
    base.screens = screens;
  return limiting(base);
}
function withoutDates(existing) {
  if (!isObject(existing))
    return void 0;
  const { from: _from, until: _until, ...rest } = existing;
  return limiting(rest);
}
function withVisibility(page, visibility) {
  if (visibility)
    page.visibility = visibility;
  else
    delete page.visibility;
  return page;
}
var CARD_INSTANCE = /^(?:(?:stage|qa|development)_)?crd_[A-Za-z0-9_-]+$/;
function authoringMembers(primitive) {
  const { resolved_media: _resolved, ...rest } = primitive;
  if (rest.primitive === "card") {
    delete rest.feed;
    delete rest.type;
    if (typeof rest.card === "string" && CARD_INSTANCE.test(rest.card)) {
      delete rest.major;
      delete rest.params;
    }
  }
  if (rest.primitive === "container" && Array.isArray(rest.items))
    rest.items = rest.items.map((item) => isObject(item) ? authoringMembers(item) : item);
  return rest;
}
function authoringPage(stored) {
  const page = {};
  for (const [key, value] of Object.entries(stored)) {
    if (key === "comments")
      continue;
    page[key] = key === "primitives" && Array.isArray(value) ? value.map((primitive) => isObject(primitive) ? authoringMembers(primitive) : primitive) : value;
  }
  return page;
}
function replaceMedia(input) {
  const page = authoringPage(input.stored);
  let result = page;
  if (input.mediaId !== void 0 || input.fit !== void 0 || input.seconds !== void 0 || input.sound === true) {
    const primitives = Array.isArray(page.primitives) ? page.primitives : [];
    const only = primitives.length === 1 && isObject(primitives[0]) ? primitives[0] : void 0;
    if (!only) {
      throw usageError("Page ".concat(String(input.stored.id), " holds ").concat(primitives.length, " primitives, so its media cannot be swapped by itself. Send the whole page with --file."));
    }
    if (input.mediaId === void 0 || input.kind === void 0 || only.primitive === input.kind) {
      const primitive = { ...only };
      if (input.mediaId !== void 0)
        primitive.selector = { by: "id", media_id: input.mediaId };
      if (input.fit)
        primitive.content_fit = input.fit;
      if (input.sound === true) {
        if (only.primitive !== "video")
          throw usageError("--sound plays a video's audio; page ".concat(String(input.stored.id), " shows ").concat(only.primitive === "image" ? "an image" : "a ".concat(String(only.primitive)), "."));
        primitive.muted = false;
      }
      result = { ...page, primitives: [primitive] };
      if (only.primitive === "image" && input.seconds !== void 0)
        result.advance = { mode: "duration", after_ms: Math.round(input.seconds * 1e3) };
    } else {
      const rebuilt = buildMediaPage({ id: String(input.stored.id), mediaId: input.mediaId, kind: input.kind, fit: input.fit ?? "contain", seconds: input.seconds ?? DEFAULT_SECONDS, playlist: input.playlist, ...input.sound ? { sound: true } : {} });
      result = { ...page, canvas: rebuilt.canvas, advance: rebuilt.advance, primitives: rebuilt.primitives };
    }
  }
  if (input.sound === true && result.audio_cue !== void 0) {
    throw usageError("Page ".concat(String(input.stored.id), " has an audio_cue, and ").concat(SOUND_CUE_MESSAGE, ". Replace it with --file, without the cue, to give it sound."));
  }
  if (!input.always && input.from === void 0 && input.until === void 0 && input.screens === void 0)
    return result;
  return withVisibility(result, pageVisibility(page.visibility, input));
}
function pageVisibility(existing, change) {
  return visibilityOf(change.always ? withoutDates(existing) : existing, change.from, change.until, change.screens);
}
function playlistId(args, command) {
  const id = args.positionals[3];
  if (!id || !isResourceID(id, "playlist"))
    throw usageError("playlist page ".concat(command, " requires the playlist ID (pl_...)."));
  return id;
}
function pageIdArg(args, command) {
  const id = args.positionals[4];
  if (!id || !PAGE_ID_PATTERN.test(id))
    throw usageError("playlist page ".concat(command, " requires the page ID (a letter, then letters, digits, - or _)."));
  return id;
}
function seconds(args) {
  const value = flagNumber(args.flags, "seconds");
  if (value === void 0)
    return void 0;
  if (!Number.isFinite(value) || value < 1 || value > 86400)
    throw usageError("--seconds takes 1 to 86400.");
  return value;
}
function fit(args) {
  const value = flagString(args.flags, "fit");
  if (value === void 0)
    return void 0;
  if (value !== "contain" && value !== "cover")
    throw usageError("--fit takes contain or cover.");
  return value;
}
function sound(args) {
  return flagBool(args.flags, "sound");
}
function screenRule(args) {
  const only = flagString(args.flags, "screen-tag"), not = flagString(args.flags, "not-screen-tag");
  if (flagBool(args.flags, "every-screen")) {
    if (only !== void 0 || not !== void 0)
      throw usageError("--every-screen removes the page's screen rule; it cannot be used with --screen-tag or --not-screen-tag.");
    return null;
  }
  const rule = only !== void 0 ? campaignTagAudience(only.split(",")) : void 0;
  return not !== void 0 ? withoutTags(rule, not.split(",")) : rule;
}
function dates(args) {
  const from = flagString(args.flags, "from"), until = flagString(args.flags, "until");
  const always = flagBool(args.flags, "always");
  if (always && (from !== void 0 || until !== void 0))
    throw usageError("--always removes the dates; it cannot be used with --from or --until.");
  return {
    ...from !== void 0 ? { from: civilTime(from, "from", "--from") } : {},
    ...until !== void 0 ? { until: civilTime(until, "until", "--until") } : {},
    always
  };
}
async function pageFromFile(file, runtime) {
  let parsed;
  try {
    parsed = await readAuthoringJson(file, runtime);
  } catch (error) {
    throw usageError("Cannot read the page JSON: ".concat(error instanceof Error ? error.message : "invalid JSON"));
  }
  if (!isObject(parsed))
    throw usageError("The page file must hold one page object.");
  return parsed;
}
async function mediaOf(client, mediaId) {
  if (!isResourceID(mediaId, "media"))
    throw usageError("--media takes a media ID (med_...); media list shows them.");
  const media = (await client.call({ method: "GET", path: "/api/media/".concat(encodeURIComponent(mediaId)) })).body;
  const kind = isObject(media) ? media.primitive : void 0;
  if (kind !== "image" && kind !== "video")
    throw usageError("Media ".concat(mediaId, " is ").concat(typeof kind === "string" ? "a ".concat(kind, " file") : "not a file a page can show", "; a page shows an image or a video."));
  return kind;
}
async function playlistOf(client, id) {
  const response = await client.call({ method: "GET", path: "/api/playlists/".concat(encodeURIComponent(id)) });
  const playlist = response.body;
  if (!isObject(playlist) || !Number.isSafeInteger(playlist.revision))
    throw usageError("The playlist answer does not match the generated contract.");
  return { playlist, revision: playlist.revision };
}
async function playlistAsProposed(client, id, playlist, token) {
  const claims = accessClaims(token);
  if (!claims?.clientId && !claims?.sub)
    return playlist;
  const response = await client.listAll("/api/reviews", { state: "pending", kind: "playlist_change", limit: "100" }, { cursorParam: "cursor", uncapped: true });
  const list = response.body;
  if (!Array.isArray(list?.items))
    throw unexpectedResponseError("The review list answer does not match the generated contract.", client.requestId);
  const review = list.items.find((candidate) => {
    const change = candidate.playlist_change;
    const own = claims.clientId ? candidate.proposer.kind === "client" && candidate.proposer.client_id === claims.clientId : candidate.proposer.kind === "agent" && candidate.proposer.agent_id === claims.sub;
    return own && candidate.kind === "playlist_change" && candidate.state === "pending" && candidate.subject.type === "playlist" && candidate.subject.id === id && change?.operation === "update" && change.base_revision === playlist.revision && Array.isArray(change.proposed.page_edits) && change.proposed.page_edits.length > 0;
  });
  if (!review)
    return playlist;
  const pages = review.playlist_change.proposed.pages;
  if (!Array.isArray(pages))
    throw unexpectedResponseError("The proposed playlist answer does not match the generated contract.", client.requestId);
  return { ...playlist, pages };
}
function pageWrite(client, args, request) {
  const expected = request.revision ?? flagString(args.flags, "expect-rev");
  return client.call({
    method: request.method,
    path: request.path,
    idempotent: true,
    ...request.body === void 0 ? {} : { body: request.body },
    headers: { ...reviewNoteFrom(args), ...expected !== void 0 ? { "if-match": quotedRevision(expected) } : {} }
  });
}
function pageResult(response, requestId, title) {
  const pending = pendingReviewOf(response);
  return pending ? pendingReviewResult(response, pending, requestId) : playlistWriteResult(response, requestId, title);
}
var pagesPath = (id) => "/api/playlists/".concat(encodeURIComponent(id), "/pages");
async function storedPageOf(client, id, pageId, token) {
  const { playlist: live, revision } = await playlistOf(client, id);
  const playlist = await playlistAsProposed(client, id, live, token);
  const stored = (Array.isArray(playlist.pages) ? playlist.pages : []).find((candidate) => isObject(candidate) && candidate.id === pageId);
  if (!stored)
    throw usageError("Playlist ".concat(id, " has no page ").concat(pageId, "; playlist show ").concat(id, " lists its pages."));
  return { stored, playlist, revision: String(revision) };
}
async function putPage(client, args, id, pageId, page, revision, title) {
  const response = await pageWrite(client, args, { method: "PUT", path: "".concat(pagesPath(id), "/").concat(encodeURIComponent(pageId)), body: page, ...revision && flagString(args.flags, "expect-rev") === void 0 ? { revision } : {} });
  return pageResult(response, client.requestId, title);
}
var handlePlaylistPageAdd = commandHandler(async (args, runtime, resolved) => {
  const id = playlistId(args, "add");
  const file = flagString(args.flags, "file"), media = flagString(args.flags, "media");
  if (file === void 0 === (media === void 0))
    throw usageError("playlist page add requires exactly one of --file PAGE.json or --media MED_ID.");
  const when = dates(args);
  if (when.always)
    throw usageError("--always belongs to playlist page replace: a new page is always shown unless --from or --until bound it.");
  const screens = screenRule(args) ?? void 0;
  const before = flagString(args.flags, "before");
  if (before !== void 0 && !PAGE_ID_PATTERN.test(before))
    throw usageError("--before takes a page ID.");
  const requestedId = flagString(args.flags, "page-id");
  if (requestedId !== void 0 && !PAGE_ID_PATTERN.test(requestedId))
    throw usageError("--page-id takes a letter, then letters, digits, - or _ (at most 64).");
  const client = clientFor(runtime, args, resolved.apiUrl, requireToken(resolved.token));
  let page;
  if (file !== void 0) {
    if (seconds(args) !== void 0 || fit(args) !== void 0 || sound(args))
      throw usageError("--seconds, --fit and --sound shape a page built from --media; a --file page is sent as written.");
    page = await pageFromFile(file, runtime);
    if (requestedId !== void 0)
      page.id = requestedId;
    if (when.from !== void 0 || when.until !== void 0 || screens !== void 0)
      withVisibility(page, visibilityOf(page.visibility, when.from, when.until, screens));
  } else {
    const kind = await mediaOf(client, media);
    const { playlist } = await playlistOf(client, id);
    const transition = await transitionFor(client, playlist);
    page = buildMediaPage({ id: requestedId ?? newPageId(), mediaId: media, kind, fit: fit(args) ?? "contain", seconds: seconds(args) ?? DEFAULT_SECONDS, playlist, transition, ...sound(args) ? { sound: true } : {}, ...when.from ? { from: when.from } : {}, ...when.until ? { until: when.until } : {}, ...screens ? { screens } : {} });
  }
  const response = await pageWrite(client, args, { method: "POST", path: pagesPath(id), body: { page, ...before !== void 0 ? { before } : {} } });
  return pageResult(response, client.requestId, "Page ".concat(String(page.id), " added to ").concat(id, "."));
}, true);
var handlePlaylistPageReplace = commandHandler(async (args, runtime, resolved) => {
  const id = playlistId(args, "replace");
  const pageId = pageIdArg(args, "replace");
  const file = flagString(args.flags, "file"), media = flagString(args.flags, "media");
  if (file !== void 0 && media !== void 0)
    throw usageError("playlist page replace takes --file PAGE.json or --media MED_ID, not both.");
  const when = dates(args);
  const screens = screenRule(args);
  if (file === void 0 && media === void 0 && when.from === void 0 && when.until === void 0 && !when.always && screens === void 0 && !sound(args)) {
    throw usageError("playlist page replace requires --file PAGE.json, --media MED_ID, a date change (--from, --until or --always), a screen change (--screen-tag, --not-screen-tag or --every-screen), or --sound.");
  }
  const client = clientFor(runtime, args, resolved.apiUrl, requireToken(resolved.token));
  let page;
  let revision;
  if (file !== void 0) {
    if (seconds(args) !== void 0 || fit(args) !== void 0 || sound(args))
      throw usageError("--seconds, --fit and --sound shape a page built from --media; a --file page is sent as written.");
    page = await pageFromFile(file, runtime);
    if (page.id !== void 0 && page.id !== pageId)
      throw usageError("The page file's id ".concat(String(page.id), " is not ").concat(pageId, "; a replace keeps the page's id."));
    page.id = pageId;
    if (when.always || when.from !== void 0 || when.until !== void 0 || screens !== void 0)
      withVisibility(page, pageVisibility(page.visibility, { ...when, screens }));
  } else {
    const { stored, playlist, revision: current } = await storedPageOf(client, id, pageId, resolved.token);
    const kind = media !== void 0 ? await mediaOf(client, media) : void 0;
    page = replaceMedia({ stored, ...media !== void 0 ? { mediaId: media, kind } : {}, ...fit(args) ? { fit: fit(args) } : {}, ...seconds(args) !== void 0 ? { seconds: seconds(args) } : {}, ...sound(args) ? { sound: true } : {}, playlist, ...when.from ? { from: when.from } : {}, ...when.until ? { until: when.until } : {}, always: when.always, ...screens !== void 0 ? { screens } : {} });
    revision = current;
  }
  return putPage(client, args, id, pageId, page, revision, "Page ".concat(pageId, " of ").concat(id, " replaced."));
}, true);
var handlePlaylistPageRemove = commandHandler(async (args, runtime, resolved) => {
  const id = playlistId(args, "remove");
  const pageId = pageIdArg(args, "remove");
  const client = clientFor(runtime, args, resolved.apiUrl, requireToken(resolved.token));
  const response = await pageWrite(client, args, { method: "DELETE", path: "".concat(pagesPath(id), "/").concat(encodeURIComponent(pageId)) });
  return pageResult(response, client.requestId, "Page ".concat(pageId, " removed from ").concat(id, "."));
}, true);

// dist/schedule-sheet.js
var schedule_sheet_exports = {};
__export(schedule_sheet_exports, {
  MAX_SHEET_BYTES: () => MAX_SHEET_BYTES,
  MAX_SHEET_ROWS: () => MAX_SHEET_ROWS,
  SCHEDULE_IMPORT_TEMPLATE: () => SCHEDULE_IMPORT_TEMPLATE,
  SheetParseError: () => SheetParseError,
  XLSX_MAX_ARCHIVE_PARTS: () => XLSX_MAX_ARCHIVE_PARTS,
  XLSX_MAX_CELLS: () => XLSX_MAX_CELLS,
  XLSX_MAX_SHARED_STRINGS: () => XLSX_MAX_SHARED_STRINGS,
  XLSX_MAX_UNZIP_BYTES: () => XLSX_MAX_UNZIP_BYTES,
  XLSX_MAX_XML_BYTES: () => XLSX_MAX_XML_BYTES,
  buildTemplateCsv: () => buildTemplateCsv,
  buildTemplateXlsx: () => buildTemplateXlsx,
  formatNumericIdentifier: () => formatNumericIdentifier,
  parseScheduleCsv: () => parseScheduleCsv,
  parseScheduleXlsx: () => parseScheduleXlsx,
  xlsxFormatHasClock: () => xlsxFormatHasClock
});
var MAX_SHEET_BYTES = 8 * 1024 * 1024;
var MAX_SHEET_ROWS = 5e3;
var XLSX_MAX_UNZIP_BYTES = 32 * 1024 * 1024;
var XLSX_MAX_XML_BYTES = 8 * 1024 * 1024;
var XLSX_MAX_CELLS = 1e5;
var XLSX_MAX_SHARED_STRINGS = 1e5;
var XLSX_MAX_ARCHIVE_PARTS = 1024;
var ERROR_MESSAGES = {
  too_large: "The sheet is larger than 8 MiB; split it.",
  not_utf8: "The file is not UTF-8 text; save the sheet as CSV UTF-8 or XLSX.",
  empty: "The file is empty; the first row names the columns.",
  no_rows: "The sheet has no schedule rows under its header.",
  missing_target: "The first row needs a target column.",
  missing_content: "The first row needs a content column.",
  too_many_rows: "An import holds at most 5,000 rows; split the sheet.",
  too_many_cells: "The workbook expands beyond 100,000 cells; remove unused columns or split the sheet.",
  too_many_parts: "The workbook holds more than 1,024 archive parts; split the sheet or save it as CSV.",
  too_many_shared_strings: "The workbook holds more than 100,000 shared strings; remove unused sheets or save it as CSV.",
  unreadable_csv: "The CSV could not be read; check its quoting or save it as CSV UTF-8.",
  unreadable_xlsx: "The workbook could not be read; save it as .xlsx or CSV.",
  no_sheets: "The workbook has no sheets.",
  encrypted_xlsx: "The workbook is encrypted or locked; remove protection or save it as CSV.",
  unsupported_compression: "The workbook uses an unsupported compression method; save it as .xlsx or CSV.",
  expanded_too_large: "The workbook expands beyond 32 MiB; split the sheet or save it as CSV."
};
var SheetParseError = class extends Error {
  code;
  constructor(code) {
    super(ERROR_MESSAGES[code]);
    this.name = "SheetParseError";
    this.code = code;
  }
};
var SCHEDULE_IMPORT_TEMPLATE = {
  columns: ["Screen", "File", "Start", "End", "Timezone", "Days", "Daily start", "Daily end", "Priority", "Name", "Display"],
  rows: [
    ["LOBBY-01", "welcome-spring.jpg", "2026-11-05 18:00", "2026-11-08 02:00", "America/Los_Angeles", "", "", "", "0", "", ""],
    ["folder:Casino Floor", "happy-hour.mp4", "2026-11-05", "2026-11-30", "", "Mon-Fri", "16:00", "19:00", "5", "Happy hour", ""],
    ["tag:elevators", "playlist:Holiday loop", "2026-12-01 09:00", "2026-12-26", "", "", "", "", "0", "", ""]
  ]
};
var COLUMN_ALIASES = {
  target: ["target", "screen", "screen_code", "screen_name", "screen_id", "code", "room", "room_id", "folder", "tag"],
  content: ["content", "file", "file_name", "filename", "media", "asset", "playlist"],
  start: ["start", "start_at", "starts", "start_date", "start_date_time", "start_datetime", "from", "begin"],
  end: ["end", "end_at", "ends", "end_date", "end_date_time", "end_datetime", "until", "stop"],
  timezone: ["timezone", "time_zone", "tz"],
  days: ["days", "weekdays", "day"],
  daily_start: ["daily_start", "window_start", "time_from", "from_time", "daily_from", "day_start"],
  daily_end: ["daily_end", "window_end", "time_to", "to_time", "daily_until", "day_end"],
  priority: ["priority"],
  name: ["name", "level", "level_name", "label"],
  display: ["display", "displays", "output", "outputs"],
  region: ["region", "covers", "zone"]
};
var CANONICAL_COLUMNS = Object.keys(COLUMN_ALIASES);
function headerSlug(header) {
  return header.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}
function canonicalColumn(header) {
  const slug = headerSlug(header);
  for (const column of CANONICAL_COLUMNS) {
    if (COLUMN_ALIASES[column]?.includes(slug))
      return column;
  }
  return void 0;
}
function mapHeaders(headers) {
  const seen = /* @__PURE__ */ new Set();
  const mapped = [];
  for (let index = 0; index < headers.length; index += 1) {
    const raw = (headers[index] ?? "").trim();
    if (raw === "")
      continue;
    const canonical = canonicalColumn(raw);
    if (canonical !== void 0) {
      if (seen.has(canonical))
        continue;
      seen.add(canonical);
      mapped.push({ index, name: canonical, canonical });
    } else {
      const slug = headerSlug(raw);
      if (slug === "row" || slug === "row_number")
        continue;
      mapped.push({ index, name: raw, canonical: void 0 });
    }
  }
  if (!seen.has("target"))
    throw new SheetParseError("missing_target");
  if (!seen.has("content"))
    throw new SheetParseError("missing_content");
  return mapped;
}
function isBlankRow(cells) {
  for (const cell of cells) {
    if (cell.trim() !== "")
      return false;
  }
  return true;
}
function parseScheduleCsv(bytes) {
  if (bytes.byteLength > MAX_SHEET_BYTES)
    throw new SheetParseError("too_large");
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new SheetParseError("not_utf8");
  }
  if (text.startsWith("\uFEFF"))
    text = text.slice(1);
  if (text.trim() === "")
    throw new SheetParseError("empty");
  const firstBreak = text.search(/[\r\n]/);
  const firstLine = firstBreak < 0 ? text : text.slice(0, firstBreak);
  let commas = 0;
  let semicolons = 0;
  for (let i = 0; i < firstLine.length; i += 1) {
    if (firstLine[i] === ",")
      commas += 1;
    else if (firstLine[i] === ";")
      semicolons += 1;
  }
  const delimiter = semicolons > commas ? ";" : ",";
  const records = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  let atFieldStart = true;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        const next = text[i + 1];
        if (next === '"') {
          field += '"';
          i += 1;
        } else if (next === void 0 || next === delimiter || next === "\r" || next === "\n") {
          inQuotes = false;
        } else {
          field += '"';
        }
      } else if (ch === "\r") {
        if (text[i + 1] === "\n")
          i += 1;
        field += "\n";
      } else {
        field += ch;
      }
      continue;
    }
    if (atFieldStart && ch === '"') {
      inQuotes = true;
      atFieldStart = false;
    } else if (ch === delimiter) {
      row.push(field);
      field = "";
      atFieldStart = true;
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n")
        i += 1;
      row.push(field);
      records.push(row);
      if (records.length > MAX_SHEET_ROWS + 1)
        throw new SheetParseError("too_many_rows");
      row = [];
      field = "";
      atFieldStart = true;
    } else {
      field += ch;
      atFieldStart = false;
    }
  }
  if (inQuotes)
    throw new SheetParseError("unreadable_csv");
  if (!atFieldStart || row.length > 0) {
    row.push(field);
    records.push(row);
    if (records.length > MAX_SHEET_ROWS + 1)
      throw new SheetParseError("too_many_rows");
  }
  let headerAt = -1;
  for (let i = 0; i < records.length; i += 1) {
    if (!isBlankRow(records[i])) {
      headerAt = i;
      break;
    }
  }
  if (headerAt < 0)
    throw new SheetParseError("empty");
  const columns = mapHeaders(records[headerAt]);
  const rows = [];
  for (let i = headerAt + 1; i < records.length; i += 1) {
    const record = records[i];
    if (isBlankRow(record))
      continue;
    const rowNumber = i + 1;
    if (rowNumber > MAX_SHEET_ROWS + 1 || rows.length >= MAX_SHEET_ROWS)
      throw new SheetParseError("too_many_rows");
    const item = { row: rowNumber };
    for (const column of columns) {
      item[column.name] = (record[column.index] ?? "").trim();
    }
    rows.push(item);
  }
  if (rows.length === 0)
    throw new SheetParseError("no_rows");
  return rows;
}
var CRC_TABLE = (() => {
  const table2 = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) !== 0 ? value >>> 1 ^ 3988292384 : value >>> 1;
    }
    table2[i] = value >>> 0;
  }
  return table2;
})();
function crc32(bytes) {
  let crc = 4294967295;
  for (let i = 0; i < bytes.byteLength; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ crc >>> 8;
  }
  return (crc ^ 4294967295) >>> 0;
}
function normalizeZipPath(raw) {
  return raw.replaceAll("\\", "/").replace(/^\/+/, "");
}
function readUint64(view, offset) {
  return view.getUint32(offset + 4, true) * 4294967296 + view.getUint32(offset, true);
}
function readZipCentralDirectory(bytes) {
  const len = bytes.byteLength;
  if (len < 22)
    throw new SheetParseError("unreadable_xlsx");
  const view = new DataView(bytes.buffer, bytes.byteOffset, len);
  let eocdOffset = -1;
  const minOffset = Math.max(0, len - 22 - 65535);
  for (let pos = len - 22; pos >= minOffset; pos -= 1) {
    if (view.getUint32(pos, true) === 101010256) {
      const commentLen = view.getUint16(pos + 20, true);
      if (pos + 22 + commentLen === len) {
        eocdOffset = pos;
        break;
      }
    }
  }
  if (eocdOffset < 0)
    throw new SheetParseError("unreadable_xlsx");
  let totalEntries = view.getUint16(eocdOffset + 10, true);
  let cdSize = view.getUint32(eocdOffset + 12, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  if (totalEntries === 65535 || cdSize === 4294967295 || cdOffset === 4294967295) {
    if (eocdOffset < 20 || view.getUint32(eocdOffset - 20, true) !== 117853008) {
      throw new SheetParseError("unreadable_xlsx");
    }
    const zip64EocdOffset = readUint64(view, eocdOffset - 12);
    if (zip64EocdOffset + 56 > len || view.getUint32(zip64EocdOffset, true) !== 101075792) {
      throw new SheetParseError("unreadable_xlsx");
    }
    totalEntries = readUint64(view, zip64EocdOffset + 32);
    cdSize = readUint64(view, zip64EocdOffset + 40);
    cdOffset = readUint64(view, zip64EocdOffset + 48);
  }
  if (totalEntries > XLSX_MAX_ARCHIVE_PARTS)
    throw new SheetParseError("too_many_parts");
  if (cdOffset + cdSize > eocdOffset)
    throw new SheetParseError("unreadable_xlsx");
  const decoder = new TextDecoder("utf-8");
  const entries = /* @__PURE__ */ new Map();
  let offset = cdOffset;
  let declaredUncompressed = 0;
  for (let i = 0; i < totalEntries; i += 1) {
    if (offset + 46 > cdOffset + cdSize || view.getUint32(offset, true) !== 33639248) {
      throw new SheetParseError("unreadable_xlsx");
    }
    const flags = view.getUint16(offset + 8, true);
    if ((flags & 1) !== 0)
      throw new SheetParseError("encrypted_xlsx");
    const method = view.getUint16(offset + 10, true);
    if (method !== 0 && method !== 8)
      throw new SheetParseError("unsupported_compression");
    const crc = view.getUint32(offset + 16, true);
    let compressedSize = view.getUint32(offset + 20, true);
    let uncompressedSize = view.getUint32(offset + 24, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    let localHeaderOffset = view.getUint32(offset + 42, true);
    const recordEnd = offset + 46 + nameLen + extraLen + commentLen;
    if (recordEnd > cdOffset + cdSize)
      throw new SheetParseError("unreadable_xlsx");
    const name = normalizeZipPath(decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen)));
    if (uncompressedSize === 4294967295 || compressedSize === 4294967295 || localHeaderOffset === 4294967295) {
      let extraPos = offset + 46 + nameLen;
      const extraEnd = extraPos + extraLen;
      while (extraPos + 4 <= extraEnd) {
        const headerId = view.getUint16(extraPos, true);
        const dataSize = view.getUint16(extraPos + 2, true);
        extraPos += 4;
        if (extraPos + dataSize > extraEnd)
          throw new SheetParseError("unreadable_xlsx");
        if (headerId === 1) {
          let cursor = extraPos;
          if (uncompressedSize === 4294967295) {
            if (cursor + 8 > extraPos + dataSize)
              throw new SheetParseError("unreadable_xlsx");
            uncompressedSize = readUint64(view, cursor);
            cursor += 8;
          }
          if (compressedSize === 4294967295) {
            if (cursor + 8 > extraPos + dataSize)
              throw new SheetParseError("unreadable_xlsx");
            compressedSize = readUint64(view, cursor);
            cursor += 8;
          }
          if (localHeaderOffset === 4294967295) {
            if (cursor + 8 > extraPos + dataSize)
              throw new SheetParseError("unreadable_xlsx");
            localHeaderOffset = readUint64(view, cursor);
          }
          break;
        }
        extraPos += dataSize;
      }
    }
    declaredUncompressed += uncompressedSize;
    if (declaredUncompressed > XLSX_MAX_UNZIP_BYTES)
      throw new SheetParseError("expanded_too_large");
    entries.set(name.toLowerCase(), { name, method, crc, compressedSize, uncompressedSize, localHeaderOffset });
    offset = recordEnd;
  }
  return entries;
}
async function inflateRawBounded(compressed, maxBytes) {
  const stream = new DecompressionStream("deflate-raw");
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();
  let aborted = false;
  const CHUNK_SIZE = 65536;
  const writeDone = (async () => {
    for (let pos = 0; pos < compressed.byteLength; pos += CHUNK_SIZE) {
      if (aborted)
        return;
      const slice = compressed.slice(pos, Math.min(pos + CHUNK_SIZE, compressed.byteLength));
      await writer.write(slice);
    }
    if (!aborted)
      await writer.close();
  })().catch(() => void 0);
  const chunks = [];
  let total = 0;
  try {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done)
        break;
      total += value.byteLength;
      if (total > maxBytes) {
        aborted = true;
        await reader.cancel().catch(() => void 0);
        await writer.abort().catch(() => void 0);
        throw new SheetParseError("expanded_too_large");
      }
      chunks.push(value);
    }
  } catch (error) {
    aborted = true;
    await reader.cancel().catch(() => void 0);
    await writer.abort().catch(() => void 0);
    if (error instanceof SheetParseError)
      throw error;
    throw new SheetParseError("unreadable_xlsx");
  } finally {
    await writeDone;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}
async function extractZipEntry(bytes, entry, maxBytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const local = entry.localHeaderOffset;
  if (local + 30 > bytes.byteLength || view.getUint32(local, true) !== 67324752) {
    throw new SheetParseError("unreadable_xlsx");
  }
  const nameLen = view.getUint16(local + 26, true);
  const extraLen = view.getUint16(local + 28, true);
  const dataStart = local + 30 + nameLen + extraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > bytes.byteLength)
    throw new SheetParseError("unreadable_xlsx");
  const compressed = bytes.subarray(dataStart, dataEnd);
  let out;
  if (entry.method === 0) {
    if (compressed.byteLength > maxBytes)
      throw new SheetParseError("expanded_too_large");
    out = compressed;
  } else {
    out = await inflateRawBounded(compressed, maxBytes);
  }
  if (crc32(out) !== entry.crc)
    throw new SheetParseError("unreadable_xlsx");
  return out;
}
function decodeXmlEntities(text) {
  if (!text.includes("&"))
    return text;
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g, (whole, body) => {
    switch (body) {
      case "amp":
        return "&";
      case "lt":
        return "<";
      case "gt":
        return ">";
      case "quot":
        return '"';
      case "apos":
        return "'";
      default: {
        const codePoint = body.startsWith("#x") ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10);
        if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 1114111)
          return whole;
        return String.fromCodePoint(codePoint);
      }
    }
  });
}
function decodeOoxmlEscapes(text) {
  if (!text.includes("_x"))
    return text;
  return text.replace(/_x(0009|000[aAdD]|005[fF])_/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)));
}
function localXmlName(name) {
  const colon = name.indexOf(":");
  return colon < 0 ? name : name.slice(colon + 1);
}
function parseXmlAttributes(source) {
  const attrs = /* @__PURE__ */ new Map();
  const pattern = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for (const match of source.matchAll(pattern)) {
    const rawName = match[1];
    const value = decodeXmlEntities(match[2] ?? match[3] ?? "");
    attrs.set(rawName, value);
    const local = localXmlName(rawName);
    if (local !== rawName && !attrs.has(local))
      attrs.set(local, value);
  }
  return attrs;
}
function walkXml(xml, handlers) {
  const len = xml.length;
  let pos = 0;
  while (pos < len) {
    const lt = xml.indexOf("<", pos);
    if (lt < 0) {
      if (pos < len)
        handlers.onText?.(decodeXmlEntities(xml.slice(pos)));
      break;
    }
    if (lt > pos)
      handlers.onText?.(decodeXmlEntities(xml.slice(pos, lt)));
    if (xml.startsWith("<!--", lt)) {
      const end = xml.indexOf("-->", lt + 4);
      if (end < 0)
        throw new SheetParseError("unreadable_xlsx");
      pos = end + 3;
      continue;
    }
    if (xml.startsWith("<![CDATA[", lt)) {
      const end = xml.indexOf("]]>", lt + 9);
      if (end < 0)
        throw new SheetParseError("unreadable_xlsx");
      handlers.onText?.(xml.slice(lt + 9, end));
      pos = end + 3;
      continue;
    }
    if (xml.startsWith("<?", lt)) {
      const end = xml.indexOf("?>", lt + 2);
      if (end < 0)
        throw new SheetParseError("unreadable_xlsx");
      pos = end + 2;
      continue;
    }
    if (xml.startsWith("<!", lt)) {
      throw new SheetParseError("unreadable_xlsx");
    }
    let quote;
    let gt = -1;
    for (let i = lt + 1; i < len; i += 1) {
      const ch = xml[i];
      if (quote !== void 0) {
        if (ch === quote)
          quote = void 0;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ">") {
        gt = i;
        break;
      }
    }
    if (gt < 0)
      throw new SheetParseError("unreadable_xlsx");
    const inside = xml.slice(lt + 1, gt).trim();
    pos = gt + 1;
    if (inside === "")
      throw new SheetParseError("unreadable_xlsx");
    if (inside.startsWith("/")) {
      handlers.onClose?.(localXmlName(inside.slice(1).trim()));
      continue;
    }
    const selfClosing = inside.endsWith("/");
    const body = selfClosing ? inside.slice(0, -1).trimEnd() : inside;
    const spaceAt = body.search(/[\s]/);
    const rawTag = spaceAt < 0 ? body : body.slice(0, spaceAt);
    const tag = localXmlName(rawTag);
    const attrs = spaceAt < 0 ? /* @__PURE__ */ new Map() : parseXmlAttributes(body.slice(spaceAt + 1));
    handlers.onOpen?.(tag, attrs);
    if (selfClosing)
      handlers.onClose?.(tag);
  }
}
function splitFormatSections(format) {
  const sections = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < format.length; i += 1) {
    const ch = format[i];
    if (inQuotes) {
      current += ch;
      if (ch === '"')
        inQuotes = false;
    } else if (ch === "\\" && i + 1 < format.length) {
      current += ch + format[i + 1];
      i += 1;
    } else if (ch === '"') {
      inQuotes = true;
      current += ch;
    } else if (ch === ";") {
      sections.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  sections.push(current);
  return sections;
}
function evalCondition(op, limit, value) {
  switch (op) {
    case "<":
      return value < limit;
    case "<=":
      return value <= limit;
    case ">":
      return value > limit;
    case ">=":
      return value >= limit;
    case "=":
      return value === limit;
    case "<>":
      return value !== limit;
    default:
      return false;
  }
}
function matchSectionConditions(section, value) {
  let hasCondition = false;
  let matches = true;
  let inQuotes = false;
  for (let i = 0; i < section.length; i += 1) {
    const ch = section[i];
    if (inQuotes) {
      if (ch === '"')
        inQuotes = false;
      continue;
    }
    if (ch === "\\") {
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === "[") {
      const close = section.indexOf("]", i + 1);
      if (close < 0)
        break;
      const inner = section.slice(i + 1, close).trim();
      const match = /^(<=|>=|<>|<|>|=)\s*(-?\d+(?:\.\d+)?)$/.exec(inner);
      if (match !== null) {
        hasCondition = true;
        const limit = Number.parseFloat(match[2]);
        if (!Number.isFinite(limit) || !evalCondition(match[1], limit, value))
          matches = false;
      }
      i = close;
    }
  }
  return { hasCondition, matches };
}
function xlsxFormatHasClock(numFmtId, customFormat, value) {
  if (customFormat === void 0) {
    return numFmtId >= 18 && numFmtId <= 22 || numFmtId >= 45 && numFmtId <= 47;
  }
  for (const section of splitFormatSections(customFormat)) {
    const cond = matchSectionConditions(section, value);
    if (!cond.matches)
      continue;
    let unquoted = "";
    let inQuotes = false;
    for (let i = 0; i < section.length; i += 1) {
      const ch = section[i];
      if (inQuotes) {
        if (ch === '"')
          inQuotes = false;
        continue;
      }
      if (ch === "\\" || ch === "_" || ch === "*") {
        i += 1;
        continue;
      }
      if (ch === '"') {
        inQuotes = true;
        continue;
      }
      if (ch === "[") {
        const close = section.indexOf("]", i + 1);
        if (close < 0)
          break;
        const inner = section.slice(i + 1, close).trim();
        if (/^(?:h+|m+|s+)$/i.test(inner))
          return true;
        i = close;
        continue;
      }
      unquoted += ch;
    }
    if (unquoted.includes("@") && !/[0#?yYdDmMhHsS]/.test(unquoted))
      return false;
    if (/[hs]/i.test(unquoted) || /am\/pm/i.test(unquoted) || /a\/p/i.test(unquoted))
      return true;
    return false;
  }
  return false;
}
var BUILTIN_NUMERIC_FORMATS = {
  1: "0",
  2: "0.00",
  3: "#,##0",
  4: "#,##0.00",
  49: "@"
};
function formatNumericIdentifier(value, rawText, numFmtId, customFormat) {
  const format = customFormat ?? BUILTIN_NUMERIC_FORMATS[numFmtId];
  if (format === void 0 || format === "" || format === "@" || format.toLowerCase() === "general") {
    return rawText;
  }
  const sections = splitFormatSections(format);
  const anyCond = sections.some((section) => matchSectionConditions(section, value).hasCondition);
  let selected;
  let prependMinus = false;
  if (anyCond) {
    for (const section of sections) {
      const cond = matchSectionConditions(section, value);
      if (cond.hasCondition && cond.matches) {
        selected = section;
        break;
      }
    }
    if (selected === void 0) {
      selected = sections.find((section) => !matchSectionConditions(section, value).hasCondition);
    }
    if (selected === void 0)
      return rawText;
  } else if (sections.length === 1) {
    selected = sections[0];
    prependMinus = value < 0;
  } else if (sections.length === 2) {
    selected = value >= 0 ? sections[0] : sections[1];
  } else {
    selected = value > 0 ? sections[0] : value < 0 ? sections[1] : sections[2];
  }
  const tokens = [];
  let inQuotes = false;
  let literalBuf = "";
  const flushLiteral = () => {
    if (literalBuf !== "") {
      tokens.push({ kind: "literal", text: literalBuf });
      literalBuf = "";
    }
  };
  for (let i = 0; i < selected.length; i += 1) {
    const ch = selected[i];
    if (inQuotes) {
      if (ch === '"')
        inQuotes = false;
      else
        literalBuf += ch;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === "\\" && i + 1 < selected.length) {
      literalBuf += selected[i + 1];
      i += 1;
      continue;
    }
    if (ch === "_" && i + 1 < selected.length) {
      literalBuf += " ";
      i += 1;
      continue;
    }
    if (ch === "*" && i + 1 < selected.length) {
      i += 1;
      continue;
    }
    if (ch === "[") {
      const close = selected.indexOf("]", i + 1);
      if (close >= 0) {
        i = close;
        continue;
      }
    }
    if (ch === "@")
      return rawText;
    if (ch === "0" || ch === "#" || ch === "?") {
      flushLiteral();
      tokens.push({ kind: "digit", ch });
    } else if (ch === ".") {
      flushLiteral();
      tokens.push({ kind: "dot" });
    } else if (ch === ",") {
      flushLiteral();
      tokens.push({ kind: "comma" });
    } else {
      literalBuf += ch;
    }
  }
  flushLiteral();
  const firstDigit = tokens.findIndex((token) => token.kind === "digit");
  if (firstDigit < 0)
    return rawText;
  const dotAt = tokens.findIndex((token) => token.kind === "dot");
  const intTokens = dotAt < 0 ? tokens : tokens.slice(0, dotAt);
  const fracTokens = dotAt < 0 ? [] : tokens.slice(dotAt + 1);
  const intDigitIndices = [];
  for (let i = 0; i < intTokens.length; i += 1) {
    if (intTokens[i].kind === "digit")
      intDigitIndices.push(i);
  }
  const lastIntDigit = intDigitIndices.at(-1) ?? -1;
  let trailingCommas = 0;
  let useGrouping = false;
  for (let i = 0; i < intTokens.length; i += 1) {
    if (intTokens[i].kind !== "comma")
      continue;
    if (i > lastIntDigit)
      trailingCommas += 1;
    else if (i > (intDigitIndices[0] ?? intTokens.length))
      useGrouping = true;
  }
  let minIntDigits = 0;
  for (const idx of intDigitIndices) {
    const token = intTokens[idx];
    if (token.kind === "digit" && token.ch === "0")
      minIntDigits += 1;
  }
  let maxFracDigits = 0;
  let minFracDigits = 0;
  for (const token of fracTokens) {
    if (token.kind === "digit") {
      maxFracDigits += 1;
      if (token.ch === "0")
        minFracDigits += 1;
    }
  }
  const scaled = Math.abs(value) / 1e3 ** trailingCommas;
  const fixed = scaled.toFixed(maxFracDigits);
  const [rawInt = "0", rawFrac = ""] = fixed.split(".");
  let intStr = rawInt === "0" && minIntDigits === 0 ? "" : rawInt.padStart(minIntDigits, "0");
  let fracStr = rawFrac;
  while (fracStr.length > minFracDigits && fracStr.endsWith("0")) {
    fracStr = fracStr.slice(0, -1);
  }
  let intRendered = "";
  if (intDigitIndices.length === 0) {
    intRendered = intTokens.filter((token) => token.kind === "literal").map((token) => token.text).join("");
  } else {
    const firstIntDigit = intDigitIndices[0];
    const hasInterleavedLiterals = intTokens.slice(firstIntDigit, lastIntDigit + 1).some((token) => token.kind === "literal");
    if (hasInterleavedLiterals && !useGrouping) {
      const slotOut = new Array(intDigitIndices.length).fill("");
      let digitCursor = intStr.length - 1;
      for (let slot = intDigitIndices.length - 1; slot >= 0; slot -= 1) {
        if (digitCursor >= 0) {
          slotOut[slot] = intStr[digitCursor];
          digitCursor -= 1;
        }
      }
      const overflow = digitCursor >= 0 ? intStr.slice(0, digitCursor + 1) : "";
      let slotIndex = 0;
      for (let i = 0; i < intTokens.length; i += 1) {
        const token = intTokens[i];
        if (token.kind === "literal")
          intRendered += token.text;
        else if (token.kind === "digit") {
          if (slotIndex === 0)
            intRendered += overflow;
          intRendered += slotOut[slotIndex];
          slotIndex += 1;
        }
      }
    } else {
      if (useGrouping && intStr.length > 3) {
        intStr = intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      }
      const prefix = intTokens.slice(0, firstIntDigit).filter((token) => token.kind === "literal").map((token) => token.text).join("");
      const suffix = intTokens.slice(lastIntDigit + 1).filter((token) => token.kind === "literal").map((token) => token.text).join("");
      intRendered = "".concat(prefix).concat(intStr).concat(suffix);
    }
  }
  let fracRendered = "";
  if (dotAt >= 0) {
    const fracSuffix = fracTokens.filter((token) => token.kind === "literal").map((token) => token.text).join("");
    fracRendered = fracStr !== "" ? ".".concat(fracStr).concat(fracSuffix) : fracSuffix;
  }
  return "".concat(prependMinus ? "-" : "").concat(intRendered).concat(fracRendered);
}
function pad2(n) {
  return String(n).padStart(2, "0");
}
function formatSerialDate(day) {
  const ms = Date.UTC(1899, 11, 30) + day * 864e5;
  const d = new Date(ms);
  return "".concat(d.getUTCFullYear(), "-").concat(pad2(d.getUTCMonth() + 1), "-").concat(pad2(d.getUTCDate()));
}
function formatXlsxTimestamp(rawText, date1904, numFmtId, customFormat) {
  const number = Number(rawText);
  if (!Number.isFinite(number))
    return rawText;
  const serial1900 = date1904 ? number + 1462 : number;
  if (serial1900 < 2e4 || serial1900 > 8e4)
    return rawText;
  const totalMinutes = Math.round(serial1900 * 1440);
  const day = Math.floor(totalMinutes / 1440);
  const minutes = totalMinutes % 1440;
  const date = formatSerialDate(day);
  const hasClock = minutes !== 0 || rawText.includes(".") || xlsxFormatHasClock(numFmtId, customFormat, number);
  if (hasClock) {
    return "".concat(date, "T").concat(pad2(Math.floor(minutes / 60)), ":").concat(pad2(minutes % 60));
  }
  return date;
}
function resolveOoxmlTarget(basePart, target) {
  const normalized = target.replaceAll("\\", "/");
  if (normalized.startsWith("/"))
    return normalized.slice(1);
  const slash = basePart.lastIndexOf("/");
  const dirParts = slash < 0 ? [] : basePart.slice(0, slash).split("/").filter(Boolean);
  for (const segment of normalized.split("/")) {
    if (segment === "" || segment === ".")
      continue;
    if (segment === "..")
      dirParts.pop();
    else
      dirParts.push(segment);
  }
  return dirParts.join("/");
}
function relsPathFor(partPath) {
  const slash = partPath.lastIndexOf("/");
  if (slash < 0)
    return "_rels/".concat(partPath, ".rels");
  return "".concat(partPath.slice(0, slash), "/_rels/").concat(partPath.slice(slash + 1), ".rels");
}
function parseRelationships(xml) {
  const byId = /* @__PURE__ */ new Map();
  const byType = /* @__PURE__ */ new Map();
  walkXml(xml, {
    onOpen: (tag, attrs) => {
      if (tag !== "Relationship")
        return;
      const id = attrs.get("Id");
      const target = attrs.get("Target");
      const type = attrs.get("Type");
      if (id !== void 0 && target !== void 0)
        byId.set(id, target);
      if (type !== void 0 && target !== void 0) {
        const suffix = type.slice(type.lastIndexOf("/") + 1).toLowerCase();
        if (!byType.has(suffix))
          byType.set(suffix, target);
      }
    }
  });
  return { byId, byType };
}
function parseCellRef(ref) {
  const match = /^([A-Za-z]{1,3})(\d+)$/.exec(ref.trim());
  if (match === null)
    return void 0;
  const letters = match[1].toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i += 1) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  const row = Number.parseInt(match[2], 10);
  if (!Number.isSafeInteger(row) || row < 1 || col < 1)
    return void 0;
  return { col, row };
}
function parseSharedStrings(xml) {
  const strings = [];
  let depth = 0;
  let inSi = false;
  let phoneticDepth = 0;
  let inT = false;
  let current = "";
  walkXml(xml, {
    onOpen: (tag) => {
      depth += 1;
      if (depth === 2 && tag === "si") {
        if (strings.length >= XLSX_MAX_SHARED_STRINGS)
          throw new SheetParseError("too_many_shared_strings");
        inSi = true;
        current = "";
      } else if (inSi && tag === "rPh") {
        phoneticDepth += 1;
      } else if (inSi && phoneticDepth === 0 && tag === "t") {
        inT = true;
      }
    },
    onText: (text) => {
      if (inT)
        current += text;
    },
    onClose: (tag) => {
      if (inSi && tag === "t")
        inT = false;
      else if (inSi && tag === "rPh" && phoneticDepth > 0)
        phoneticDepth -= 1;
      else if (depth === 2 && tag === "si") {
        strings.push(decodeOoxmlEscapes(current));
        inSi = false;
      }
      depth -= 1;
    }
  });
  return strings;
}
function parseStyles(xml) {
  const customNumFmts = /* @__PURE__ */ new Map();
  const cellXfNumFmtIds = [];
  let inCellXfs = false;
  let cellXfsDepth = 0;
  let depth = 0;
  walkXml(xml, {
    onOpen: (tag, attrs) => {
      depth += 1;
      if (tag === "numFmt") {
        const id = Number.parseInt(attrs.get("numFmtId") ?? "", 10);
        const code = attrs.get("formatCode");
        if (Number.isInteger(id) && code !== void 0)
          customNumFmts.set(id, code);
      } else if (tag === "cellXfs") {
        inCellXfs = true;
        cellXfsDepth = depth;
      } else if (inCellXfs && depth === cellXfsDepth + 1 && tag === "xf") {
        const numFmtId = Number.parseInt(attrs.get("numFmtId") ?? "0", 10);
        cellXfNumFmtIds.push(Number.isInteger(numFmtId) ? numFmtId : 0);
      }
    },
    onClose: (tag) => {
      if (inCellXfs && depth === cellXfsDepth && tag === "cellXfs")
        inCellXfs = false;
      depth -= 1;
    }
  });
  return { customNumFmts, cellXfNumFmtIds };
}
function parseWorksheet(xml, sharedStrings) {
  const rows = [];
  let seenRoot = false;
  let inSheetData = false;
  let inRow = false;
  let inCell = false;
  let inV = false;
  let inIs = false;
  let inT = false;
  let phoneticDepth = 0;
  let rowNum = 0;
  let physicalRows = 0;
  let col = 0;
  let totalCells = 0;
  let totalTextBytes = 0;
  let currentRowCells = /* @__PURE__ */ new Map();
  let currentRowMaxCol = -1;
  let cellCol = 0;
  let cellType = "";
  let cellStyle = 0;
  let vText = "";
  let inlineText = "";
  walkXml(xml, {
    onOpen: (tag, attrs) => {
      if (!seenRoot) {
        if (tag !== "worksheet")
          throw new SheetParseError("unreadable_xlsx");
        seenRoot = true;
      }
      if (tag === "sheetData") {
        inSheetData = true;
        return;
      }
      if (!inSheetData)
        return;
      if (tag === "row") {
        if (inRow || inCell)
          throw new SheetParseError("unreadable_xlsx");
        inRow = true;
        physicalRows += 1;
        const explicit = attrs.get("r");
        if (explicit !== void 0) {
          const parsed = Number.parseInt(explicit, 10);
          if (!Number.isSafeInteger(parsed) || parsed < 1)
            throw new SheetParseError("unreadable_xlsx");
          rowNum = parsed;
        } else {
          rowNum += 1;
        }
        if (rowNum > MAX_SHEET_ROWS + 1 || physicalRows > MAX_SHEET_ROWS + 1) {
          throw new SheetParseError("too_many_rows");
        }
        col = 0;
        currentRowCells = /* @__PURE__ */ new Map();
        currentRowMaxCol = -1;
      } else if (tag === "c") {
        if (!inRow || inCell)
          throw new SheetParseError("unreadable_xlsx");
        inCell = true;
        let nextCol = col + 1;
        const ref = attrs.get("r");
        if (ref !== void 0) {
          const parsed = parseCellRef(ref);
          if (parsed === void 0 || parsed.row !== rowNum)
            throw new SheetParseError("unreadable_xlsx");
          nextCol = Math.max(nextCol, parsed.col);
        }
        totalCells += nextCol - col;
        col = nextCol;
        if (totalCells > XLSX_MAX_CELLS)
          throw new SheetParseError("too_many_cells");
        cellCol = col - 1;
        cellType = attrs.get("t") ?? "";
        const styleAttr = attrs.get("s");
        cellStyle = styleAttr === void 0 ? 0 : Number.parseInt(styleAttr, 10) || 0;
        vText = "";
        inlineText = "";
      } else if (inCell && tag === "v") {
        inV = true;
      } else if (inCell && tag === "is") {
        inIs = true;
      } else if (inIs && tag === "rPh") {
        phoneticDepth += 1;
      } else if (inIs && phoneticDepth === 0 && tag === "t") {
        inT = true;
      }
    },
    onText: (text) => {
      if (inV)
        vText += text;
      else if (inT)
        inlineText += text;
    },
    onClose: (tag) => {
      if (tag === "sheetData") {
        inSheetData = false;
        return;
      }
      if (!inSheetData)
        return;
      if (tag === "t")
        inT = false;
      else if (tag === "rPh" && phoneticDepth > 0)
        phoneticDepth -= 1;
      else if (tag === "is")
        inIs = false;
      else if (tag === "v")
        inV = false;
      else if (tag === "c") {
        inCell = false;
        let text = "";
        let isNumeric = false;
        if (cellType === "s") {
          const trimmed = vText.trim();
          if (trimmed !== "") {
            const idx = Number.parseInt(trimmed, 10);
            if (!Number.isInteger(idx) || idx < 0 || idx >= sharedStrings.length) {
              throw new SheetParseError("unreadable_xlsx");
            }
            text = sharedStrings[idx];
          }
        } else if (cellType === "inlineStr") {
          text = decodeOoxmlEscapes(inlineText);
        } else if (cellType === "str" || cellType === "e" || cellType === "d") {
          text = vText;
        } else if (cellType === "b") {
          const trimmed = vText.trim();
          text = trimmed === "1" ? "TRUE" : trimmed === "0" ? "FALSE" : trimmed;
        } else {
          text = vText.trim();
          isNumeric = text !== "";
        }
        totalTextBytes += text.length;
        if (totalTextBytes > XLSX_MAX_UNZIP_BYTES)
          throw new SheetParseError("expanded_too_large");
        if (text !== "") {
          currentRowCells.set(cellCol, { text, isNumeric, styleIndex: cellStyle });
          if (cellCol > currentRowMaxCol)
            currentRowMaxCol = cellCol;
        }
      } else if (tag === "row") {
        inRow = false;
        if (currentRowCells.size > 0) {
          rows.push({ rowNumber: rowNum, cells: currentRowCells, maxCol: currentRowMaxCol });
        }
      }
    }
  });
  rows.sort((a, b) => a.rowNumber - b.rowNumber);
  return rows;
}
async function parseScheduleXlsx(bytes) {
  if (bytes.byteLength > MAX_SHEET_BYTES)
    throw new SheetParseError("too_large");
  const entries = readZipCentralDirectory(bytes);
  const decoder = new TextDecoder("utf-8");
  let remainingBudget = XLSX_MAX_UNZIP_BYTES;
  const readXmlPart = async (partPath) => {
    const entry = entries.get(normalizeZipPath(partPath).toLowerCase());
    if (entry === void 0)
      return void 0;
    const maxBytes = Math.min(XLSX_MAX_XML_BYTES, remainingBudget);
    const extracted = await extractZipEntry(bytes, entry, maxBytes);
    remainingBudget -= extracted.byteLength;
    const decoded = decoder.decode(extracted);
    return decoded.startsWith("\uFEFF") ? decoded.slice(1) : decoded;
  };
  let workbookPath = "xl/workbook.xml";
  const rootRelsXml = await readXmlPart("_rels/.rels");
  if (rootRelsXml !== void 0) {
    const officeDoc = parseRelationships(rootRelsXml).byType.get("officedocument");
    if (officeDoc !== void 0)
      workbookPath = resolveOoxmlTarget("", officeDoc);
  }
  const workbookXml = await readXmlPart(workbookPath);
  if (workbookXml === void 0)
    throw new SheetParseError("unreadable_xlsx");
  let date1904 = false;
  let firstSheetRelId;
  walkXml(workbookXml, {
    onOpen: (tag, attrs) => {
      if (tag === "workbookPr") {
        const flag = (attrs.get("date1904") ?? "").toLowerCase();
        date1904 = flag === "1" || flag === "true";
      } else if (tag === "sheet" && firstSheetRelId === void 0) {
        firstSheetRelId = attrs.get("r:id") ?? attrs.get("id");
      }
    }
  });
  if (firstSheetRelId === void 0)
    throw new SheetParseError("no_sheets");
  const wbRelsXml = await readXmlPart(relsPathFor(workbookPath));
  if (wbRelsXml === void 0)
    throw new SheetParseError("unreadable_xlsx");
  const wbRels = parseRelationships(wbRelsXml);
  const sheetTarget = wbRels.byId.get(firstSheetRelId);
  if (sheetTarget === void 0)
    throw new SheetParseError("unreadable_xlsx");
  const sheetPath = resolveOoxmlTarget(workbookPath, sheetTarget);
  const sharedStringsTarget = wbRels.byType.get("sharedstrings");
  const sharedStringsPath = sharedStringsTarget === void 0 ? "xl/sharedStrings.xml" : resolveOoxmlTarget(workbookPath, sharedStringsTarget);
  const sharedStringsXml = await readXmlPart(sharedStringsPath);
  const sharedStrings = sharedStringsXml === void 0 ? [] : parseSharedStrings(sharedStringsXml);
  const stylesTarget = wbRels.byType.get("styles");
  const stylesPath = stylesTarget === void 0 ? "xl/styles.xml" : resolveOoxmlTarget(workbookPath, stylesTarget);
  const stylesXml = await readXmlPart(stylesPath);
  const styles = stylesXml === void 0 ? { customNumFmts: /* @__PURE__ */ new Map(), cellXfNumFmtIds: [] } : parseStyles(stylesXml);
  const sheetXml = await readXmlPart(sheetPath);
  if (sheetXml === void 0)
    throw new SheetParseError("unreadable_xlsx");
  const rawRows = parseWorksheet(sheetXml, sharedStrings);
  let headerIndex = -1;
  for (let i = 0; i < rawRows.length; i += 1) {
    const candidate = rawRows[i];
    const texts = [];
    for (let c = 0; c <= candidate.maxCol; c += 1)
      texts.push(candidate.cells.get(c)?.text ?? "");
    if (!isBlankRow(texts)) {
      headerIndex = i;
      break;
    }
  }
  if (headerIndex < 0)
    throw new SheetParseError("empty");
  const headerRow = rawRows[headerIndex];
  const headers = [];
  for (let c = 0; c <= headerRow.maxCol; c += 1)
    headers.push(headerRow.cells.get(c)?.text ?? "");
  const columns = mapHeaders(headers);
  const rows = [];
  for (let i = headerIndex + 1; i < rawRows.length; i += 1) {
    const raw = rawRows[i];
    const item = { row: raw.rowNumber };
    let hasValue = false;
    for (const column of columns) {
      const cell = raw.cells.get(column.index);
      let value = "";
      if (cell !== void 0) {
        if (cell.isNumeric) {
          const numFmtId = styles.cellXfNumFmtIds[cell.styleIndex] ?? 0;
          const customFmt = styles.customNumFmts.get(numFmtId);
          if (column.canonical === "target" || column.canonical === "content") {
            const num = Number(cell.text);
            value = Number.isFinite(num) ? formatNumericIdentifier(num, cell.text, numFmtId, customFmt) : cell.text;
          } else if (column.canonical === "start" || column.canonical === "end") {
            value = formatXlsxTimestamp(cell.text, date1904, numFmtId, customFmt);
          } else {
            value = cell.text;
          }
        } else {
          value = cell.text;
        }
      }
      const trimmed = value.trim();
      if (trimmed !== "")
        hasValue = true;
      item[column.name] = trimmed;
    }
    if (!hasValue)
      continue;
    if (rows.length >= MAX_SHEET_ROWS)
      throw new SheetParseError("too_many_rows");
    rows.push(item);
  }
  if (rows.length === 0)
    throw new SheetParseError("no_rows");
  return rows;
}
function csvEscapeCell(value) {
  return /[",\r\n]/.test(value) ? '"'.concat(value.replaceAll('"', '""'), '"') : value;
}
function buildTemplateCsv(template = SCHEDULE_IMPORT_TEMPLATE) {
  const lines = [
    template.columns.map(csvEscapeCell).join(","),
    ...template.rows.map((row) => row.map(csvEscapeCell).join(","))
  ];
  return "".concat(lines.join("\n"), "\n");
}
function xmlEscape(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
function columnLetters(index) {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}
function writeStoreZip(files) {
  const encoder = new TextEncoder();
  const prepared = files.map((file) => ({
    nameBytes: encoder.encode(file.name),
    data: file.data,
    crc: crc32(file.data),
    offset: 0
  }));
  let localSize = 0;
  let centralSize = 0;
  for (const item of prepared) {
    item.offset = localSize;
    localSize += 30 + item.nameBytes.byteLength + item.data.byteLength;
    centralSize += 46 + item.nameBytes.byteLength;
  }
  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  let pos = 0;
  for (const item of prepared) {
    view.setUint32(pos, 67324752, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 2048, true);
    view.setUint16(pos + 8, 0, true);
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, 33, true);
    view.setUint32(pos + 14, item.crc, true);
    view.setUint32(pos + 18, item.data.byteLength, true);
    view.setUint32(pos + 22, item.data.byteLength, true);
    view.setUint16(pos + 26, item.nameBytes.byteLength, true);
    view.setUint16(pos + 28, 0, true);
    out.set(item.nameBytes, pos + 30);
    pos += 30 + item.nameBytes.byteLength;
    out.set(item.data, pos);
    pos += item.data.byteLength;
  }
  const cdStart = pos;
  for (const item of prepared) {
    view.setUint32(pos, 33639248, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 20, true);
    view.setUint16(pos + 8, 2048, true);
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, 0, true);
    view.setUint16(pos + 14, 33, true);
    view.setUint32(pos + 16, item.crc, true);
    view.setUint32(pos + 20, item.data.byteLength, true);
    view.setUint32(pos + 24, item.data.byteLength, true);
    view.setUint16(pos + 28, item.nameBytes.byteLength, true);
    view.setUint16(pos + 30, 0, true);
    view.setUint16(pos + 32, 0, true);
    view.setUint16(pos + 34, 0, true);
    view.setUint16(pos + 36, 0, true);
    view.setUint32(pos + 38, 0, true);
    view.setUint32(pos + 42, item.offset, true);
    out.set(item.nameBytes, pos + 46);
    pos += 46 + item.nameBytes.byteLength;
  }
  view.setUint32(pos, 101010256, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, prepared.length, true);
  view.setUint16(pos + 10, prepared.length, true);
  view.setUint32(pos + 12, centralSize, true);
  view.setUint32(pos + 16, cdStart, true);
  view.setUint16(pos + 20, 0, true);
  return out;
}
function buildTemplateXlsx(template = SCHEDULE_IMPORT_TEMPLATE) {
  const allRows = [template.columns, ...template.rows];
  const rowXml = allRows.map((cells, rowIdx) => {
    const rowNum = rowIdx + 1;
    const cellXml = cells.map((value, colIdx) => {
      if (value === "")
        return "";
      const ref = "".concat(columnLetters(colIdx)).concat(rowNum);
      const space = value !== value.trim() ? ' xml:space="preserve"' : "";
      return '<c r="'.concat(ref, '" t="inlineStr"><is><t').concat(space, ">").concat(xmlEscape(value), "</t></is></c>");
    }).join("");
    return '<row r="'.concat(rowNum, '">').concat(cellXml, "</row>");
  }).join("");
  const encoder = new TextEncoder();
  const xmlDecl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const parts = [
    {
      name: "[Content_Types].xml",
      xml: "".concat(xmlDecl, '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">') + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'
    },
    {
      name: "_rels/.rels",
      xml: "".concat(xmlDecl, '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">') + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    },
    {
      name: "xl/workbook.xml",
      xml: "".concat(xmlDecl, '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">') + '<sheets><sheet name="Schedule" sheetId="1" r:id="rId1"/></sheets></workbook>'
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      xml: "".concat(xmlDecl, '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">') + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'
    },
    {
      name: "xl/styles.xml",
      xml: "".concat(xmlDecl, '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">') + '<fonts count="1"><font/></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>'
    },
    {
      name: "xl/worksheets/sheet1.xml",
      xml: "".concat(xmlDecl, '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>').concat(rowXml, "</sheetData></worksheet>")
    }
  ];
  return writeStoreZip(parts.map((part) => ({ name: part.name, data: encoder.encode(part.xml) })));
}

// dist/schedule-import.js
var schedule_import_exports = {};
__export(schedule_import_exports, {
  SCHEDULE_IMPORT_MAX_BYTES: () => SCHEDULE_IMPORT_MAX_BYTES,
  SCHEDULE_IMPORT_MAX_ROWS: () => SCHEDULE_IMPORT_MAX_ROWS,
  SCHEDULE_IMPORT_NAME_MAX: () => SCHEDULE_IMPORT_NAME_MAX,
  SCHEDULE_IMPORT_NEEDS_CORRECTIONS: () => SCHEDULE_IMPORT_NEEDS_CORRECTIONS,
  appliedLine: () => appliedLine,
  handleScheduleImport: () => handleScheduleImport,
  handleScheduleTemplate: () => handleScheduleTemplate,
  importCommand: () => importCommand,
  importIdempotencyKey: () => importIdempotencyKey,
  importRequest: () => importRequest,
  importRowsFromJson: () => importRowsFromJson,
  previewLines: () => previewLines,
  readImportSheet: () => readImportSheet,
  rowProblemLine: () => rowProblemLine,
  scheduleImportCodeField: () => scheduleImportCodeField,
  scheduleImportName: () => scheduleImportName,
  scheduleImportProblem: () => scheduleImportProblem,
  scheduleImportTimezone: () => scheduleImportTimezone
});
import { createHash as createHash2 } from "node:crypto";
import { mkdir, open, rename, rm } from "node:fs/promises";
import path from "node:path";
var SCHEDULE_IMPORT_MAX_BYTES = 8 * 1024 * 1024;
var SCHEDULE_IMPORT_MAX_ROWS = 5e3;
var SCHEDULE_IMPORT_NAME_MAX = 80;
var SOURCE_MAX = 200;
var PREVIEW_PATH = "/api/schedule/imports/preview";
var COMMIT_PATH = "/api/schedule/imports";
var IMPORT_TIMEOUT_MS = 12e4;
var SCHEDULE_IMPORT_NEEDS_CORRECTIONS = ExitCode.Client;
function scheduleImportName(value) {
  const trimmed = value.trim();
  if (!trimmed || [...trimmed].length > SCHEDULE_IMPORT_NAME_MAX || new RegExp("\\p{Cc}", "u").test(trimmed)) {
    throw usageError("--name must contain 1 to ".concat(SCHEDULE_IMPORT_NAME_MAX, " characters without controls."));
  }
  return trimmed;
}
function scheduleImportTimezone(value) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
  } catch {
    throw usageError("--timezone takes an IANA time zone name such as America/New_York, Europe/London or UTC.");
  }
  return value;
}
function scheduleImportCodeField(value) {
  const trimmed = value.trim();
  if (!trimmed || [...trimmed].length > 64 || new RegExp("\\p{Cc}", "u").test(trimmed)) {
    throw usageError("--code-field takes the name of a screen field, such as code or room_id.");
  }
  return trimmed;
}
function fileReadError(file, error) {
  if (error instanceof CliError)
    return error;
  const code = error.code;
  if (code === "ENOENT")
    return usageError("".concat(file, " does not exist."));
  if (code === "EISDIR")
    return usageError("".concat(file, " is a directory; name a .csv, .xlsx or .json file."));
  if (code === "EACCES")
    return usageError("".concat(file, " cannot be read (permission denied)."));
  return usageError("Cannot read ".concat(file, "; provide a readable file within the 8 MiB limit."));
}
function importRowsFromJson(text) {
  let document;
  try {
    document = JSON.parse(text);
  } catch {
    throw usageError('The JSON sheet is not valid JSON. Give an array of row objects or {"rows": [...]}.');
  }
  const rows = Array.isArray(document) ? document : document && typeof document === "object" ? document.rows : void 0;
  if (!Array.isArray(rows))
    throw usageError('The JSON sheet must be an array of row objects or {"rows": [...]}.');
  if (!rows.length)
    throw usageError("The JSON sheet lists no rows.");
  if (rows.length > SCHEDULE_IMPORT_MAX_ROWS)
    throw usageError("A sheet holds at most ".concat(SCHEDULE_IMPORT_MAX_ROWS, " rows; split it."));
  rows.forEach((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row))
      throw usageError("JSON row ".concat(index + 1, " must be an object keyed by column name."));
    for (const [column, cell] of Object.entries(row)) {
      if (cell !== null && !["string", "number", "boolean"].includes(typeof cell)) {
        throw usageError("JSON row ".concat(index + 1, ", column ").concat(column, ": a cell is text, a number, true, false or null."));
      }
    }
  });
  return rows;
}
async function readImportSheet(file, runtime) {
  if (!file)
    throw usageError("schedule import requires <file>: a .csv, .xlsx or .json sheet, or - to read one from stdin.");
  let bytes;
  try {
    bytes = await readInputBytes(file, runtime.cwd(), runtime, SCHEDULE_IMPORT_MAX_BYTES);
  } catch (error) {
    throw file === "-" ? error instanceof CliError ? error : usageError("Cannot read stdin; pipe a sheet within the 8 MiB limit.") : fileReadError(file, error);
  }
  if (!bytes.length)
    throw usageError(file === "-" ? "Stdin held no sheet." : "".concat(file, " is empty."));
  let kind;
  if (file === "-") {
    if (bytes.subarray(0, 4).equals(Buffer.from("PK", "latin1")))
      kind = "xlsx";
    else {
      const first = bytes.toString("utf8", 0, Math.min(bytes.length, 64)).replace(/^\uFEFF/, "").trimStart()[0];
      kind = first === "[" || first === "{" ? "json" : "csv";
    }
  } else {
    const extension = path.extname(file).toLowerCase();
    if (extension === ".csv")
      kind = "csv";
    else if (extension === ".xlsx")
      kind = "xlsx";
    else if (extension === ".json")
      kind = "json";
    else
      throw usageError("".concat(file, " is not a .csv, .xlsx or .json file. Save the sheet as CSV UTF-8 or XLSX, or pipe it in with -."));
  }
  const base = file === "-" ? void 0 : path.basename(file);
  const source = base ? [...base].slice(0, SOURCE_MAX).join("") : void 0;
  const defaultName = base ? path.basename(base, path.extname(base)) : void 0;
  if (kind === "json")
    return { kind, source, defaultName, rows: importRowsFromJson(bytes.toString("utf8").replace(/^\uFEFF/, "")) };
  try {
    const rows = kind === "xlsx" ? await parseScheduleXlsx(bytes) : parseScheduleCsv(bytes);
    return { kind, source, defaultName, rows };
  } catch (error) {
    if (error instanceof SheetParseError)
      throw usageError(error.message);
    throw error;
  }
}
function importRequest(sheet, parameters, fingerprint) {
  return {
    headers: { "content-type": "application/json" },
    body: {
      ...parameters.name ? { name: parameters.name } : {},
      ...sheet.source ? { source: sheet.source } : {},
      ...parameters.timezone ? { timezone: parameters.timezone } : {},
      ...parameters.codeField ? { code_field: parameters.codeField } : {},
      ...fingerprint ? { fingerprint } : {},
      rows: sheet.rows
    }
  };
}
var COLUMN_TITLES = {
  target: "Screen",
  content: "File",
  start: "Start",
  end: "End",
  timezone: "Timezone",
  days: "Days",
  daily_start: "Daily start",
  daily_end: "Daily end",
  priority: "Priority",
  name: "Name",
  display: "Display",
  region: "Region"
};
function columnTitle(column) {
  return COLUMN_TITLES[column] ?? column.charAt(0).toUpperCase() + column.slice(1).replaceAll("_", " ");
}
function rowProblemLine(row, problem, warning = false) {
  const parts = [row ? "row ".concat(row) : "file", ...problem.column ? [columnTitle(problem.column)] : [], "".concat(warning ? "warning: " : "").concat(problem.message)];
  return parts.join(" \xB7 ");
}
function plural(count, noun) {
  return "".concat(count, " ").concat(noun).concat(count === 1 ? "" : "s");
}
function table(header, rows) {
  const widths = header.map((cell, index) => Math.max(cell.length, ...rows.map((row) => [...row[index] ?? ""].length)));
  const render = (row) => row.map((cell, index) => cell.padEnd(widths[index])).join("  ").trimEnd();
  return [render(header), ...rows.map(render)];
}
function clip(text, width) {
  const characters = [...text];
  return characters.length <= width ? text : "".concat(characters.slice(0, width - 1).join(""), "\u2026");
}
function capped(lines, limit, noun) {
  return lines.length <= limit ? lines : [...lines.slice(0, limit), "\u2026 and ".concat(lines.length - limit, " more ").concat(noun, "; --json lists every one.")];
}
function whenText(level) {
  const civil = (value) => value.replace("T", " ");
  if (!level.from && !level.until)
    return "always";
  return "".concat(level.from ? civil(level.from) : "\u2026", " \u2192 ").concat(level.until ? civil(level.until) : "\u2026");
}
function screenNames(preview) {
  const names = /* @__PURE__ */ new Map();
  for (const row of preview.rows) {
    if (row.level && row.target?.kind === "screen" && !names.has(row.level))
      names.set(row.level, row.target.name);
  }
  return names;
}
function removalText(removal) {
  if (removal.home === "screen")
    return "screen ".concat(removal.screen_id ?? "").concat(removal.entry_id ? " (entry ".concat(removal.entry_id, ")") : "").trimEnd();
  return "shared ".concat(removal.name ? '"'.concat(removal.name, '"') : removal.campaign_id ?? "").trimEnd();
}
function clockText(instant, timezone) {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime()))
    return instant;
  const zone = timezone || "UTC";
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date).map((part) => [part.type, part.value]));
    return "".concat(parts.year, "-").concat(parts.month, "-").concat(parts.day, " ").concat(parts.hour, ":").concat(parts.minute).concat(timezone ? "" : " UTC");
  } catch {
    return instant;
  }
}
function calendarLines(preview) {
  const groups = preview.calendar?.groups ?? [];
  if (!groups.length)
    return [];
  const made = /* @__PURE__ */ new Map();
  for (const level of preview.levels) {
    if (level.entry_id)
      made.set(level.entry_id, level);
    if (level.campaign_id)
      made.set(level.campaign_id, level);
    made.set("import_".concat(level.key), level);
  }
  const lines = groups.map((group) => {
    const record = new Map((group.levels ?? []).map((level2) => [level2.id, level2.record_id ?? ""]));
    const first = [...group.spans ?? []].filter((span) => (span.state === "plays" || span.state === "partial") && made.has(record.get(span.level_id) ?? "")).sort((a, b) => a.from.localeCompare(b.from))[0];
    const conflicts = group.conflicts?.length ? "; ".concat(plural(group.conflicts.length, "conflict")) : "";
    const where = "".concat(plural(group.screens, "screen")).concat(group.timezone ? " (".concat(group.timezone, ")") : "");
    if (!first)
      return "  ".concat(where, ": no imported level plays in the window").concat(conflicts);
    const level = made.get(record.get(first.level_id) ?? "");
    return "  ".concat(where, ": ").concat(level ? "".concat(clip(level.content.name, 40), " ") : "", "plays ").concat(clockText(first.from, group.timezone), " \u2192 ").concat(clockText(first.to, group.timezone)).concat(conflicts);
  });
  return ["Calendar (the first span an imported level plays, per group of screens)", ...capped(lines, 12, "groups"), ...preview.calendar?.truncated ? ["  More groups exist than the calendar lists."] : []];
}
function shellWord(value) {
  return /^[A-Za-z0-9_@%+=:,./-]+$/.test(value) ? value : "'".concat(value.replaceAll("'", "'\\''"), "'");
}
function importCommand(context, flags, commit) {
  return [
    "screenrig schedule import",
    shellWord(context.file),
    "--name",
    shellWord(context.name),
    ...flags.timezone ? ["--timezone", shellWord(flags.timezone)] : [],
    ...flags.codeField ? ["--code-field", shellWord(flags.codeField)] : [],
    ...commit ? ["--commit"] : []
  ].join(" ");
}
function previewLines(preview, next) {
  const summary = preview.summary;
  const counts = [
    summary.creates ? "".concat(summary.creates, " create") : "",
    summary.updates ? "".concat(summary.updates, " update") : "",
    summary.unchanged ? "".concat(summary.unchanged, " unchanged") : "",
    summary.removes ? "".concat(summary.removes, " remove") : ""
  ].filter(Boolean).join(", ");
  const lines = [
    'Import "'.concat(preview.name, '": ').concat(plural(summary.rows, "row"), ", ").concat(plural(summary.levels, "level")).concat(counts ? " (".concat(counts, ")") : "", ", ").concat(plural(summary.screens, "screen")).concat(summary.playlists ? ", ".concat(plural(summary.playlists, "playlist"), " made") : "").concat(summary.rows_with_errors ? ", ".concat(plural(summary.rows_with_errors, "row"), " with errors") : "")
  ];
  const problems = [
    ...(preview.errors ?? []).map((problem) => rowProblemLine(void 0, problem)),
    ...[...preview.rows].sort((a, b) => a.row - b.row).flatMap((row) => [
      ...(row.errors ?? []).map((problem) => rowProblemLine(row.row, problem)),
      ...(row.warnings ?? []).map((problem) => rowProblemLine(row.row, problem, true))
    ])
  ];
  if (problems.length)
    lines.push("", ...capped(problems, 200, "problems"));
  if (preview.levels.length) {
    const names = screenNames(preview);
    lines.push("", ...capped(table(["ACTION", "WHERE", "CONTENT", "WHEN", "PRIORITY"], preview.levels.map((level) => [
      level.action,
      level.home === "screen" ? "screen ".concat(clip(names.get(level.key) ?? level.screen_id ?? "", 40)) : "shared (".concat(plural(level.screens, "screen"), ")"),
      clip(level.content.name, 40),
      whenText(level),
      String(level.priority)
    ])), 101, "levels"));
  }
  if (preview.removals.length) {
    lines.push("", "Removed because the sheet no longer has them:", ...capped(preview.removals.map((removal) => "  ".concat(removalText(removal))), 50, "removals"));
  }
  const calendar = calendarLines(preview);
  if (calendar.length)
    lines.push("", ...calendar);
  lines.push("", next);
  return lines;
}
function appliedLine(name, applied) {
  if (!applied.creates && !applied.updates && !applied.removes) {
    return 'Import "'.concat(name, '" applied: nothing changed, every level already matches the sheet.');
  }
  return 'Import "'.concat(name, '" applied: ').concat(applied.creates, " created, ").concat(applied.updates, " updated, ").concat(applied.unchanged, " unchanged, ").concat(applied.removes, " removed; ").concat(plural(applied.screens, "screen"), " written").concat(applied.playlists ? ", ".concat(plural(applied.playlists, "playlist"), " made") : "", ". Screens switch within a minute.");
}
function importIdempotencyKey(name, fingerprint) {
  return "sch-imp-".concat(createHash2("sha256").update("schedule-import\0".concat(name, "\0").concat(fingerprint)).digest("hex").slice(0, 48));
}
function scheduleImportProblem(error, rerun, stdin) {
  if (!(error instanceof CliError))
    return error;
  const problem = error.problem;
  if (problem.next)
    return error;
  if (problem.code === "schedule_import_stale") {
    return new CliError({
      ...problem,
      next: {
        command: rerun,
        reason: stdin ? "The screens, media or levels changed since the preview, so nothing was written. Pipe the same sheet again with --commit: the run previews again first." : "The screens, media or levels changed since the preview, so nothing was written. Run it again: the run previews again before it commits."
      }
    }, error.exitCode, error.warnings);
  }
  if (problem.code === "schedule_import_invalid") {
    return new CliError({
      ...problem,
      next: { command: rerun.replace(/ --commit$/, ""), reason: "Some rows have errors, so nothing was written. Run it without --commit to list the rows to correct." }
    }, error.exitCode, error.warnings);
  }
  if (problem.code === "invalid_request") {
    return new CliError({
      ...problem,
      next: { command: "screenrig schedule template --output schedule.csv", reason: "The sheet could not be read. Start from the template: one row per screen and file, with a header row." }
    }, error.exitCode, error.warnings);
  }
  return error;
}
async function importCall(client, request, rerun, stdin) {
  try {
    return await client.call(request);
  } catch (error) {
    throw scheduleImportProblem(error, rerun, stdin);
  }
}
var handleScheduleImport = commandHandler(async (args, runtime, resolved) => {
  const file = args.positionals[2] ?? "";
  const commit = flagBool(args.flags, "commit");
  const flagName = flagString(args.flags, "name");
  const timezone = flagString(args.flags, "timezone");
  const codeField = flagString(args.flags, "code-field");
  if (flagName !== void 0)
    scheduleImportName(flagName);
  const sheet = await readImportSheet(file, runtime);
  let name = flagName?.trim();
  if (name === void 0 && sheet.defaultName) {
    try {
      name = scheduleImportName(sheet.defaultName);
    } catch {
      throw usageError("The file name ".concat(sheet.defaultName, " cannot be the import's name (1 to ").concat(SCHEDULE_IMPORT_NAME_MAX, " characters). Add --name NAME."));
    }
  }
  const stdin = file === "-";
  const client = clientFor(runtime, args, resolved.apiUrl, requireToken(resolved.token));
  const parameters = { name, timezone, codeField };
  const label = name ?? "import";
  const rerun = importCommand({ file, name: label }, { timezone, codeField }, true);
  const timeout_ms = (typeof args.flags.timeout === "string" ? Number(args.flags.timeout) : 0) || IMPORT_TIMEOUT_MS;
  runtime.stderr.write("Checking ".concat(file === "-" ? "the sheet from stdin" : file, " against the project...\n"));
  const previewRequest = importRequest(sheet, parameters);
  const previewResponse = await importCall(client, { method: "POST", path: PREVIEW_PATH, timeout_ms, ...previewRequest }, rerun, stdin);
  const preview = previewResponse.body;
  const importName = preview.name || label;
  const context = { file, name: importName };
  const flags = { timezone, codeField };
  if (!preview.valid) {
    return {
      envelope: jsonBody(previewResponse, client.requestId, {
        ...commit ? { committed: false } : {},
        next: { command: importCommand(context, flags, commit), reason: "Correct the rows listed in rows[].errors and errors, then run it again." }
      }),
      exitCode: SCHEDULE_IMPORT_NEEDS_CORRECTIONS,
      human: [...previewLines(preview, "Fix the rows above and run again.".concat(commit ? " Nothing was committed." : ""))].join("\n")
    };
  }
  const commitCommand = importCommand(context, flags, true);
  if (!commit) {
    return {
      envelope: jsonBody(previewResponse, client.requestId, { next: { command: commitCommand, reason: "The sheet is valid. Commit applies every level in one step, or none." } }),
      exitCode: ExitCode.Success,
      human: previewLines(preview, "Valid. Commit with: ".concat(commitCommand)).join("\n")
    };
  }
  runtime.stderr.write("The sheet is valid; committing import ".concat(importName, "...\n"));
  const request = importRequest(sheet, parameters, preview.fingerprint);
  const key = flagString(args.flags, "idempotency-key");
  const idempotencyKey = key && isValidIdempotencyKey(key) ? key : importIdempotencyKey(importName, preview.fingerprint);
  const response = await importCall(client, { method: "POST", path: COMMIT_PATH, timeout_ms, idempotent: true, idempotencyKey, ...request }, commitCommand, stdin);
  const committed = response.body;
  return {
    envelope: jsonBody(response, client.requestId, { committed: true }),
    exitCode: ExitCode.Success,
    human: [...previewLines(preview, appliedLine(importName, committed.applied))].join("\n")
  };
});
async function writeOutputBytes(output, bytes, overwrite) {
  await mkdir(path.dirname(output), { recursive: true });
  await assertOutputAvailable(output, overwrite);
  const temporary = "".concat(output, ".").concat(crypto.randomUUID(), ".tmp");
  try {
    const handle = await open(temporary, "wx", 384);
    try {
      await handle.writeFile(bytes);
    } finally {
      await handle.close();
    }
    await rename(temporary, output);
  } catch {
    throw usageError("Cannot create output; check that the directory is writable.");
  } finally {
    await rm(temporary, { force: true });
  }
}
var handleScheduleTemplate = commandHandler(async (args, runtime) => {
  const format = flagString(args.flags, "format") ?? "csv";
  const outputFlag = flagString(args.flags, "output");
  const overwrite = flagBool(args.flags, "overwrite");
  if (format === "xlsx" && !outputFlag)
    throw usageError("--format xlsx writes a workbook: give --output FILE.");
  const output = outputFlag ? path.resolve(runtime.cwd(), outputFlag) : void 0;
  if (output)
    await assertOutputAvailable(output, overwrite);
  if (format === "csv") {
    const content = buildTemplateCsv(SCHEDULE_IMPORT_TEMPLATE);
    if (!output) {
      return {
        envelope: successEnvelope({ format, content }),
        exitCode: ExitCode.Success,
        human: content.trimEnd()
      };
    }
    const bytes2 = new TextEncoder().encode(content);
    await writeOutputBytes(output, bytes2, overwrite);
    return {
      envelope: successEnvelope({ format, output, bytes: bytes2.length, next: { command: "screenrig schedule import ".concat(shellWord(output)), reason: "Fill one row per screen and file, then preview the sheet." } }),
      exitCode: ExitCode.Success,
      human: "Wrote the CSV template to ".concat(output, ". Fill one row per screen and file, then run: screenrig schedule import ").concat(shellWord(output))
    };
  }
  const bytes = buildTemplateXlsx(SCHEDULE_IMPORT_TEMPLATE);
  await writeOutputBytes(output, bytes, overwrite);
  return {
    envelope: successEnvelope({ format, output, bytes: bytes.length, next: { command: "screenrig schedule import ".concat(shellWord(output)), reason: "Fill one row per screen and file, then preview the sheet." } }),
    exitCode: ExitCode.Success,
    human: "Wrote the XLSX template to ".concat(output, ". Fill one row per screen and file, then run: screenrig schedule import ").concat(shellWord(output))
  };
}, false);

export {
  replacePlaylistRelease,
  playlist_release_exports,
  selectorHasScreenTokens,
  selector_tokens_exports,
  PAGE_ID_PATTERN,
  authoringPage,
  storedPageOf,
  putPage,
  handlePlaylistPageAdd,
  handlePlaylistPageReplace,
  handlePlaylistPageRemove,
  playlist_page_exports,
  schedule_sheet_exports,
  scheduleImportName,
  scheduleImportTimezone,
  scheduleImportCodeField,
  handleScheduleImport,
  handleScheduleTemplate,
  schedule_import_exports
};
