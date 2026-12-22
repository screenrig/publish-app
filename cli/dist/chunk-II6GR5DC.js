import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  OAuthClient,
  SCOPE_IDENTITY,
  accessClaims,
  assertSignIn,
  isSessionJwt,
  newOAuthRequestId,
  plainText,
  projectConfigFor,
  readConfigFile,
  sameCredential,
  selectProject,
  signInKey,
  withConfigLock,
  withProjectConfig,
  writeConfigAtomic
} from "./chunk-JYE4NZ2S.js";
import {
  flagString,
  isResourceID,
  readAuthoringText
} from "./chunk-HYMSSQIB.js";
import {
  CliError,
  ExitCode,
  configError,
  makeProblem,
  usageError
} from "./chunk-TRWXKDRT.js";
import {
  __export
} from "./chunk-NZQ5YDS4.js";

// dist/object-context.js
var object_context_exports = {};
__export(object_context_exports, {
  CONTEXT_FIELD: () => CONTEXT_FIELD,
  CONTEXT_INPUT_MAX_BYTES: () => CONTEXT_INPUT_MAX_BYTES,
  CONTEXT_MISSING: () => CONTEXT_MISSING,
  CONTEXT_NOT_STORED: () => CONTEXT_NOT_STORED,
  CONTEXT_PATH: () => CONTEXT_PATH,
  CONTEXT_TYPES: () => CONTEXT_TYPES,
  CREATE_CONTEXT_FLAGS: () => CREATE_CONTEXT_FLAGS,
  ContextApi: () => ContextApi,
  SET_CONTEXT_FLAGS: () => SET_CONTEXT_FLAGS,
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
  isObjectID: () => isObjectID,
  liftContextWarnings: () => liftContextWarnings,
  printable: () => printable,
  readContextText: () => readContextText,
  selfContextField: () => selfContextField,
  selfContextLines: () => selfContextLines,
  withoutContextMembers: () => withoutContextMembers
});
var CONTEXT_PATH = "/api/context";
var CONTEXT_FIELD = "context";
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
function isObjectID(type, value) {
  return typeof value === "string" && ID_PATTERN[type].pattern.test(value);
}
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
  const { prefix } = ID_PATTERN[type];
  if (!isObjectID(type, id))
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
function liftContextWarnings(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { body, warnings: [] };
  const answer = body;
  if (!Array.isArray(answer.warnings))
    return { body, warnings: [] };
  const lifted = [];
  const kept = [];
  for (const item of answer.warnings) {
    const entry = item;
    if (entry && CONTEXT_WARNING_CODES.includes(entry.code) && typeof entry.message === "string")
      lifted.push({ code: entry.code, message: printable(entry.message) });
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
  const entries = (chain ?? []).filter((entry) => typeof entry.context === "string" && entry.context !== "");
  if (!entries.length)
    return [];
  return [
    "Also applies, from the objects above it:",
    ...entries.flatMap((entry) => [
      "  ".concat(entry.type).concat(entry.name ? " ".concat(printable(entry.name)) : "", " (").concat(entry.id, ")").concat(entry.revision ? ", revision ".concat(entry.revision) : ""),
      ...indent(entry.context, "    ")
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
  const pages = answer?.page_contexts && typeof answer.page_contexts === "object" && !Array.isArray(answer.page_contexts) ? Object.entries(answer.page_contexts).filter((entry) => typeof entry[1] === "string" && entry[1] !== "") : [];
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

// dist/memory-config.js
var memory_config_exports = {};
__export(memory_config_exports, {
  memoryConfigFs: () => memoryConfigFs
});
import path from "node:path";
function errno(code, target) {
  const err = new Error("".concat(code, ": ").concat(target));
  err.code = code;
  return err;
}
function memoryConfigFs(base, root) {
  const entries = /* @__PURE__ */ new Map([[root, { kind: "dir", data: "", mode: 448, mtimeMs: Date.now() }]]);
  const inside = (target) => {
    const resolved = path.resolve(String(target));
    return resolved === root || resolved.startsWith("".concat(root).concat(path.sep)) ? resolved : void 0;
  };
  const children = (dir) => [...entries.keys()].filter((key) => key.startsWith("".concat(dir).concat(path.sep)));
  const handle = (target, entry, writable) => ({
    readFile: async () => {
      if (!entry || entry.kind !== "file")
        throw errno("EISDIR", target);
      return entry.data;
    },
    writeFile: async (data) => {
      if (!writable || !entry)
        throw errno("EBADF", target);
      entry.data = typeof data === "string" ? data : Buffer.from(data).toString("utf8");
      entry.mtimeMs = Date.now();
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
      if (!entries.has(path.dirname(at)) && !options?.recursive)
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
        if (!entries.has(path.dirname(at)))
          throw errno("ENOENT", at);
        const entry = { kind: "file", data: "", mode: mode ?? 384, mtimeMs: Date.now() };
        entries.set(at, entry);
        return handle(at, entry, true);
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
      const entry = entries.get(source);
      if (!entry)
        throw errno("ENOENT", source);
      for (const child of children(source)) {
        entries.set(target + child.slice(source.length), entries.get(child));
        entries.delete(child);
      }
      entries.delete(source);
      entries.set(target, entry);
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
      const entry = entries.get(at);
      if (!entry)
        throw errno("ENOENT", at);
      entry.mode = mode;
    }),
    stat: (async (target) => {
      const at = inside(target);
      if (!at)
        return base.stat(target);
      const entry = entries.get(at);
      if (!entry)
        throw errno("ENOENT", at);
      return { mode: entry.mode, mtimeMs: entry.mtimeMs, isDirectory: () => entry.kind === "dir", isFile: () => entry.kind === "file", size: entry.data.length };
    })
  };
  return fs;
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
import { createHash } from "node:crypto";
var ACCESS_RENEW_MARGIN_S = 120;
var REFRESH_EXPIRY_WARNINGS_DAYS = [30, 7];
function digest(value) {
  return createHash("sha256").update("screenrig/cli-oauth/v1\0").update(value).digest("hex");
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
  expected;
  client;
  /** A service client's token lives only in memory; it is minted again rather than refreshed. */
  serviceAccess;
  constructor(configPath, apiUrl, transport, runtime, service, expected) {
    this.configPath = configPath;
    this.apiUrl = apiUrl;
    this.runtime = runtime;
    this.service = service;
    this.expected = expected;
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
    if (accessClaims(tokens.accessToken)?.clientId !== this.service?.clientId || this.serviceAccess && !sameCredential(this.serviceAccess, tokens.accessToken)) {
      throw configError("The issued token does not match this service client and project.");
    }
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
  /** Never adopt another process's replacement sign-in on a retry or reconnect. */
  async read() {
    const file = await readConfigFile(this.configPath, this.runtime.fs);
    if (!this.service) {
      this.expected ??= signInKey(file);
      assertSignIn(file, this.expected);
    }
    return file;
  }
  /** Called only after this invocation has installed its own credential. */
  installed(file) {
    this.expected = signInKey(file);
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
    if (!invalidToken)
      return void 0;
    const renewed = await this.accessFor(void 0, token);
    if (renewed && !sameCredential(token, renewed, claims.prj && !claims.projects ? "project" : "identity")) {
      throw configError("The sign-in or project changed. Check screenrig agent status before continuing.");
    }
    return renewed;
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
      const selected2 = projects ?? file.token_projects ?? (claims2?.projects ? Object.keys(claims2.projects) : claims2?.prj ? [claims2.prj] : void 0);
      pending = { request_id: newOAuthRequestId(), from, started_at: this.runtime.now().toISOString(), ...selected2 ? { projects: selected2 } : {} };
      await this.write({ ...file, oauth: { ...grant, refresh_request: pending } });
    }
    const currentRotation = async () => {
      const current2 = await readConfigFile(this.configPath, this.runtime.fs);
      if (current2?.oauth?.refresh_token !== grant.refresh_token || current2.oauth.refresh_request?.request_id !== pending.request_id) {
        throw configError("The stored sign-in changed during a refresh. Run the command again.");
      }
      assertSignIn(current2, this.expected);
      return current2;
    };
    let tokens;
    try {
      tokens = await this.client.refresh(grant.refresh_token, { requestId: pending.request_id, ...pending.projects ? { projects: pending.projects } : {} });
    } catch (err) {
      if (isSessionEnded(err)) {
        const current2 = await currentRotation();
        const login = current2.login;
        await this.write({
          ...withoutSession(current2),
          ...login && !login.extends_grant ? { login } : {},
          signed_out_at: this.runtime.now().toISOString()
        });
      }
      if (err instanceof CliError && !isSessionEnded(err) && err.problem.status >= 400 && err.problem.status < 500 && ![408, 429].includes(err.problem.status) && !["unexpected_response", "oauth_error"].includes(err.problem.code)) {
        const { refresh_request: _refused, ...kept } = grant;
        const settled2 = { ...await currentRotation(), oauth: kept };
        await this.write(settled2);
        if (err.problem.code === "project_selection_inactive" && grant.identity && (projects === void 0 || grant.refresh_request?.from === from) && pending.projects?.length) {
          return this.refreshLocked(settled2, kept, [], recoveredExpiredAccess);
        }
      }
      throw err;
    }
    const current = await currentRotation();
    const previous = current.token ?? current.identity_token;
    if (accessClaims(previous)?.sid && !sameCredential(previous, tokens.accessToken, "identity")) {
      throw configError("The server returned a different sign-in during renewal. The stored grant was preserved.");
    }
    const { refresh_request: _done, ...settled } = grant;
    let next = placeAccessToken(current, tokens.accessToken, tokens.scope);
    const selected = projects?.length === 1 ? projects[0] : void 0;
    if (selected && next.project_id !== selected && next.token_projects?.length === 1 && next.token_projects[0] === selected) {
      next = selectProject(next, selected);
    }
    const updated = {
      ...next,
      oauth: {
        ...settled,
        refresh_token: tokens.refreshToken,
        ...tokens.refreshExpiresAt !== void 0 ? { refresh_expires_at: tokens.refreshExpiresAt } : {},
        identity: Boolean(grant.identity || tokens.scope.includes(SCOPE_IDENTITY))
      }
    };
    await this.write(updated);
    this.installed(updated);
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
        const token = await this.refreshLocked(file, file.oauth, projects);
        const claims = accessClaims(token);
        const issued = claims?.projects ? Object.keys(claims.projects) : claims?.prj ? [claims.prj] : [];
        if (issued.length === projects.length && projects.every((id) => issued.includes(id)))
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
  async logout(resolved) {
    const file = await this.read();
    const loginId = resolved ? resolved.login?.id : file?.login?.id;
    const grant = file?.oauth;
    if (!grant) {
      if (file?.login)
        await this.locked(async () => {
          const current = await this.read();
          if (current?.login && current.login.id === loginId) {
            const { login: _pending, ...rest } = current;
            await this.write(rest);
          }
        });
      return { revoked: false };
    }
    await this.client.revoke(grant.refresh_token);
    await this.locked(async () => {
      const current = await readConfigFile(this.configPath, this.runtime.fs);
      const active = current?.oauth;
      if (!active || active.issuer !== grant.issuer || active.client_id !== grant.client_id)
        return;
      const token = file.token ?? file.identity_token;
      if (active.refresh_token !== grant.refresh_token && !(accessClaims(token)?.sid && sameCredential(token, current.token ?? current.identity_token, "identity")))
        return;
      const replacement = current.login?.id !== loginId && !current.login?.extends_grant ? current.login : void 0;
      await this.write({ ...withoutSession(current), ...replacement ? { login: replacement } : {}, signed_out_at: this.runtime.now().toISOString() });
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

export {
  CONTEXT_TYPES,
  isObjectID,
  contextType,
  contextTarget,
  contextRevision,
  ContextApi,
  CREATE_CONTEXT_FLAGS,
  SET_CONTEXT_FLAGS,
  readContextText,
  contextBody,
  liftContextWarnings,
  contextSectionLines,
  withoutContextMembers,
  contextAnswerLines,
  contextListLines,
  contextHistoryLines,
  selfContextField,
  selfContextLines,
  object_context_exports,
  resultContext,
  clearResultContext,
  formatResultContext,
  setResultContext,
  projectName,
  validateProjectContext,
  contextFromProject,
  cacheProjectContexts,
  project_context_exports,
  playlistWarningItems,
  playlistWarnings,
  playlistAnswerWarnings,
  withoutAnswerWarnings,
  hasFramingRefusal,
  playlist_warnings_exports,
  memoryConfigFs,
  memory_config_exports,
  placeAccessToken,
  OAuthSession,
  refreshExpiryDays,
  oauth_session_exports
};
