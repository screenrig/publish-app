import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  accessClaims,
  assertProjectCredential,
  assertSignIn,
  defaultConfigDir,
  isValidIdempotencyKey,
  newIdempotencyKey,
  openExternalUrl,
  openTempFile,
  playsInstant,
  projectConfigFor,
  readConfigFile,
  sameCredential,
  successEnvelope,
  walkAggregatePages,
  withConfigLock,
  withProjectConfig,
  writeConfigAtomic
} from "./chunk-FXGS5BGO.js";
import {
  USER_AGENT
} from "./chunk-DI5RRCKV.js";
import {
  processSettings
} from "./chunk-RSXEZUCE.js";
import {
  flagString
} from "./chunk-FHX5YTTO.js";
import {
  CliError,
  ExitCode,
  configError,
  makeProblem,
  networkError,
  normalizeProblem,
  parseRetryAfter,
  redactTextForSurface,
  timeoutError,
  unexpectedResponseError,
  usageError,
  withRetryAfter
} from "./chunk-I3OHWFXH.js";
import {
  __export
} from "./chunk-3FYAGULW.js";

// dist/rate-limits.js
var rate_limits_exports = {};
__export(rate_limits_exports, {
  RateLimitError: () => RateLimitError,
  rateLimitWindow: () => rateLimitWindow,
  readWithRetryAfter: () => readWithRetryAfter
});
function rateLimitWindow(member) {
  const match = /^\s*"([a-z0-9-]+)";r=(\d+);t=(\d+)\s*$/.exec(member);
  if (!match)
    return void 0;
  const remaining = Number(match[2]), seconds = Number(match[3]);
  if (!Number.isSafeInteger(remaining) || !Number.isSafeInteger(seconds) || seconds <= 0)
    return void 0;
  return { scope: match[1], remaining, seconds };
}
var RateLimitError = class extends CliError {
  scope;
  constructor(problem, header) {
    super(problem);
    const windows = header?.split(",").map(rateLimitWindow);
    if (!windows || windows.some((window) => !window))
      return;
    const exhausted = windows.filter((window) => window?.remaining === 0);
    if (exhausted.length === 1)
      this.scope = exhausted[0]?.scope;
  }
};
async function readWithRetryAfter(timing, read) {
  const { runtime, timeoutMs } = timing;
  const deadline = runtime && timeoutMs ? runtime.now().getTime() + timeoutMs : Infinity;
  try {
    return await read();
  } catch (error) {
    const seconds = error instanceof CliError && error.problem.status === 429 ? error.problem.retry_after_seconds : void 0;
    if (!runtime || seconds === void 0 || !Number.isSafeInteger(seconds) || seconds < 0 || seconds > 60 || runtime.now().getTime() + seconds * 1e3 >= deadline)
      throw error;
    await runtime.sleep(seconds * 1e3);
    if (runtime.now().getTime() >= deadline)
      throw error;
    return read();
  }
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
  "project-transfers",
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

// dist/report-format.js
var report_format_exports = {};
__export(report_format_exports, {
  REPORT_MAX_ROWS: () => REPORT_MAX_ROWS,
  appendReportTable: () => appendReportTable,
  isReportTable: () => isReportTable,
  renderReportCsv: () => renderReportCsv,
  renderReportXlsx: () => renderReportXlsx,
  tableFromAudit: () => tableFromAudit,
  tableFromJson: () => tableFromJson
});
var REPORT_MAX_ROWS = 5e4;
var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
var FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function pad2(n) {
  return String(n).padStart(2, "0");
}
function formatUtcMinute(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()))
    return iso;
  return "".concat(date.getUTCFullYear(), "-").concat(pad2(date.getUTCMonth() + 1), "-").concat(pad2(date.getUTCDate()), " ").concat(pad2(date.getUTCHours()), ":").concat(pad2(date.getUTCMinutes()), " UTC");
}
function formatGeneratedUtc(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()))
    return iso;
  return "".concat(date.getUTCDate(), " ").concat(MONTHS[date.getUTCMonth()], " ").concat(date.getUTCFullYear(), " ").concat(pad2(date.getUTCHours()), ":").concat(pad2(date.getUTCMinutes()), " UTC");
}
function formatDecimal(value) {
  const fixed = value.toFixed(2);
  return fixed.includes(".") ? fixed.replace(/\.?0+$/, "") : fixed;
}
function cellText(column, value) {
  if (value === null || value === void 0)
    return "";
  if (typeof value === "string") {
    if (column.type === "date" && value.length >= 10 && DAY_RE.test(value.slice(0, 10)))
      return value.slice(0, 10);
    if (column.type === "datetime" && value.includes("T"))
      return formatUtcMinute(value);
    return value;
  }
  if (typeof value === "boolean")
    return value ? "yes" : "no";
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      return "";
    if (column.type === "percent" || column.type === "hours")
      return value.toFixed(2);
    if (column.type === "int")
      return String(Math.round(value));
    return formatDecimal(value);
  }
  return JSON.stringify(value);
}
function csvCellText(column, value) {
  const text = cellText(column, value);
  if (typeof value === "string" && text !== "" && FORMULA_PREFIX_RE.test(text)) {
    return "'".concat(text);
  }
  return text;
}
function csvQuote(text) {
  return /[",\r\n]/.test(text) ? '"'.concat(text.replaceAll('"', '""'), '"') : text;
}
function isReportTable(body) {
  if (!isRecord(body))
    return false;
  return typeof body.kind === "string" && typeof body.title === "string" && Array.isArray(body.columns) && Array.isArray(body.rows);
}
function renderReportCsv(table) {
  const lines = [table.columns.map((column) => csvQuote(column.label)).join(",")];
  for (const row of table.rows) {
    lines.push(table.columns.map((column) => csvQuote(csvCellText(column, row[column.key]))).join(","));
  }
  if (table.totals && Object.keys(table.totals).length > 0 && table.columns.length > 0) {
    const cells = table.columns.map((column) => csvCellText(column, table.totals?.[column.key]));
    if (cells[0] === "")
      cells[0] = "Total";
    lines.push(cells.map(csvQuote).join(","));
  }
  return new TextEncoder().encode("".concat(lines.join("\n"), "\n"));
}
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++)
      c = (c & 1) !== 0 ? 3988292384 ^ c >>> 1 : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let crc = 4294967295;
  for (let i = 0; i < bytes.length; i++)
    crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ crc >>> 8;
  return (crc ^ 4294967295) >>> 0;
}
function encodeStoreZip(entries) {
  const encoder = new TextEncoder();
  const names = entries.map((entry) => encoder.encode(entry.name));
  const offsets = [];
  let localSize = 0;
  let centralSize = 0;
  for (let i = 0; i < entries.length; i++) {
    offsets.push(localSize);
    localSize += 30 + names[i].length + entries[i].data.length;
    centralSize += 46 + names[i].length;
  }
  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  let pos = 0;
  for (let i = 0; i < entries.length; i++) {
    const name = names[i];
    const data = entries[i].data;
    const crc = crc32(data);
    view.setUint32(pos, 67324752, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 2048, true);
    view.setUint16(pos + 8, 0, true);
    view.setUint16(pos + 12, 33, true);
    view.setUint32(pos + 14, crc, true);
    view.setUint32(pos + 18, data.length, true);
    view.setUint32(pos + 22, data.length, true);
    view.setUint16(pos + 26, name.length, true);
    out.set(name, pos + 30);
    out.set(data, pos + 30 + name.length);
    pos += 30 + name.length + data.length;
  }
  const centralStart = pos;
  for (let i = 0; i < entries.length; i++) {
    const name = names[i];
    const data = entries[i].data;
    const crc = crc32(data);
    view.setUint32(pos, 33639248, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 20, true);
    view.setUint16(pos + 8, 2048, true);
    view.setUint16(pos + 14, 33, true);
    view.setUint32(pos + 16, crc, true);
    view.setUint32(pos + 20, data.length, true);
    view.setUint32(pos + 24, data.length, true);
    view.setUint16(pos + 28, name.length, true);
    view.setUint32(pos + 42, offsets[i], true);
    out.set(name, pos + 46);
    pos += 46 + name.length;
  }
  view.setUint32(pos, 101010256, true);
  view.setUint16(pos + 8, entries.length, true);
  view.setUint16(pos + 10, entries.length, true);
  view.setUint32(pos + 12, centralSize, true);
  view.setUint32(pos + 16, centralStart, true);
  return out;
}
function xmlEscape(text) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 32 && code !== 9 && code !== 10 && code !== 13)
      continue;
    if (code === 38)
      out += "&amp;";
    else if (code === 60)
      out += "&lt;";
    else if (code === 62)
      out += "&gt;";
    else if (code === 34)
      out += "&quot;";
    else
      out += text[i];
  }
  return out;
}
function columnLetters(index1Based) {
  let n = index1Based;
  let name = "";
  while (n > 0) {
    name = String.fromCharCode(65 + (n - 1) % 26) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}
var STYLE_TITLE = 1;
var STYLE_NOTE = 2;
var STYLE_HEADER = 3;
var STYLE_TOTAL_TEXT = 10;
var TYPE_STYLE = {
  int: { normal: 4, total: 11 },
  decimal: { normal: 5, total: 12 },
  percent: { normal: 6, total: 13 },
  hours: { normal: 7, total: 14 },
  date: { normal: 8, total: 15 },
  datetime: { normal: 9, total: 16 }
};
var STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">\n  <numFmts count="5">\n    <numFmt numFmtId="164" formatCode="#,##0"/>\n    <numFmt numFmtId="165" formatCode="#,##0.00"/>\n    <numFmt numFmtId="166" formatCode="0.00"/>\n    <numFmt numFmtId="167" formatCode="yyyy-mm-dd"/>\n    <numFmt numFmtId="168" formatCode="yyyy-mm-dd hh:mm"/>\n  </numFmts>\n  <fonts count="5">\n    <font><sz val="11"/><name val="Calibri"/></font>\n    <font><b/><sz val="14"/><name val="Calibri"/></font>\n    <font><sz val="11"/><color rgb="FF595959"/><name val="Calibri"/></font>\n    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>\n    <font><b/><sz val="11"/><name val="Calibri"/></font>\n  </fonts>\n  <fills count="3">\n    <fill><patternFill patternType="none"/></fill>\n    <fill><patternFill patternType="gray125"/></fill>\n    <fill><patternFill patternType="solid"><fgColor rgb="FF1F2937"/><bgColor indexed="64"/></patternFill></fill>\n  </fills>\n  <borders count="2">\n    <border><left/><right/><top/><bottom/><diagonal/></border>\n    <border><left/><right/><top style="thin"><color rgb="FF1F2937"/></top><bottom/><diagonal/></border>\n  </borders>\n  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>\n  <cellXfs count="17">\n    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>\n    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>\n    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>\n    <xf numFmtId="0" fontId="3" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>\n    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>\n    <xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>\n    <xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>\n    <xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>\n    <xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>\n    <xf numFmtId="168" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>\n    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>\n    <xf numFmtId="164" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>\n    <xf numFmtId="165" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>\n    <xf numFmtId="166" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>\n    <xf numFmtId="165" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>\n    <xf numFmtId="167" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>\n    <xf numFmtId="168" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>\n  </cellXfs>\n</styleSheet>';
var CONTENT_TYPES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n  <Default Extension="xml" ContentType="application/xml"/>\n  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>\n  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>\n  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>\n  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>\n</Types>';
var ROOT_RELS_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>\n</Relationships>';
var WORKBOOK_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">\n  <sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets>\n</workbook>';
var WORKBOOK_RELS_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>\n  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>\n  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>\n</Relationships>';
function excelSerialDate(iso, dateOnly) {
  const ms = dateOnly ? Date.parse("".concat(iso.slice(0, 10), "T00:00:00Z")) : Date.parse(iso);
  return Number.isFinite(ms) ? ms / 864e5 + 25569 : void 0;
}
function renderReportXlsx(table) {
  const strings = [];
  const stringIndex = /* @__PURE__ */ new Map();
  let stringRefs = 0;
  const intern = (raw) => {
    stringRefs++;
    const existing = stringIndex.get(raw);
    if (existing !== void 0)
      return existing;
    const idx = strings.length;
    strings.push(raw);
    stringIndex.set(raw, idx);
    return idx;
  };
  const rowXml = [];
  let line = 1;
  const pushTitleRow = (text, style) => {
    rowXml.push('<row r="'.concat(line, '"><c r="A').concat(line, '" s="').concat(style, '" t="s"><v>').concat(intern(text), "</v></c></row>"));
    line++;
  };
  pushTitleRow(table.title || "Report", STYLE_TITLE);
  const subtitle = table.subtitle || (table.from && table.to ? "".concat(table.from, " to ").concat(table.to) : "");
  if (subtitle)
    pushTitleRow(subtitle, STYLE_NOTE);
  pushTitleRow("Generated ".concat(formatGeneratedUtc(table.generated_at ?? (/* @__PURE__ */ new Date()).toISOString())), STYLE_NOTE);
  line++;
  const headerLine = line;
  const widths = table.columns.map((column) => [...column.label].length);
  if (table.columns.length > 0) {
    const headerCells = table.columns.map((column, i) => '<c r="'.concat(columnLetters(i + 1)).concat(line, '" s="').concat(STYLE_HEADER, '" t="s"><v>').concat(intern(column.label), "</v></c>"));
    rowXml.push('<row r="'.concat(line, '">').concat(headerCells.join(""), "</row>"));
  }
  line++;
  const writeDataRow = (row, total) => {
    const cells = [];
    for (let i = 0; i < table.columns.length; i++) {
      const column = table.columns[i];
      const value = row[column.key];
      const ref = "".concat(columnLetters(i + 1)).concat(line);
      const typeStyle = TYPE_STYLE[column.type];
      if (value === null || value === void 0) {
        if (total)
          cells.push('<c r="'.concat(ref, '" s="').concat(STYLE_TOTAL_TEXT, '"/>'));
        continue;
      }
      const display = cellText(column, value);
      widths[i] = Math.max(widths[i] ?? 0, [...display].length);
      if (typeof value === "number" && Number.isFinite(value)) {
        const style = total ? typeStyle?.total ?? STYLE_TOTAL_TEXT : typeStyle?.normal;
        cells.push(style !== void 0 ? '<c r="'.concat(ref, '" s="').concat(style, '"><v>').concat(value, "</v></c>") : '<c r="'.concat(ref, '"><v>').concat(value, "</v></c>"));
      } else if (typeof value === "string" && (column.type === "date" || column.type === "datetime")) {
        const serial = excelSerialDate(value, column.type === "date");
        if (serial !== void 0) {
          cells.push('<c r="'.concat(ref, '" s="').concat(total ? typeStyle.total : typeStyle.normal, '"><v>').concat(serial, "</v></c>"));
        } else {
          cells.push('<c r="'.concat(ref, '"').concat(total ? ' s="'.concat(STYLE_TOTAL_TEXT, '"') : "", ' t="s"><v>').concat(intern(display), "</v></c>"));
        }
      } else {
        cells.push('<c r="'.concat(ref, '"').concat(total ? ' s="'.concat(STYLE_TOTAL_TEXT, '"') : "", ' t="s"><v>').concat(intern(display), "</v></c>"));
      }
    }
    if (cells.length > 0)
      rowXml.push('<row r="'.concat(line, '">').concat(cells.join(""), "</row>"));
    line++;
  };
  for (const row of table.rows)
    writeDataRow(row, false);
  if (table.totals && Object.keys(table.totals).length > 0 && table.columns.length > 0) {
    const totals = { ...table.totals };
    const firstKey = table.columns[0].key;
    if (totals[firstKey] === null || totals[firstKey] === void 0 || totals[firstKey] === "")
      totals[firstKey] = "Total";
    writeDataRow(totals, true);
  }
  const colsXml = widths.length > 0 ? "<cols>".concat(widths.map((w, i) => '<col min="'.concat(i + 1, '" max="').concat(i + 1, '" width="').concat(Math.min(Math.max(w + 3, 10), 60), '" customWidth="1"/>')).join(""), "</cols>") : "";
  const paneXml = table.columns.length > 0 ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="'.concat(headerLine, '" topLeftCell="A').concat(headerLine + 1, '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>') : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  const filterXml = table.columns.length > 0 ? '<autoFilter ref="A'.concat(headerLine, ":").concat(columnLetters(table.columns.length)).concat(headerLine + table.rows.length, '"/>') : "";
  const sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">\n'.concat(paneXml, "\n").concat(colsXml, "\n<sheetData>").concat(rowXml.join(""), "</sheetData>\n").concat(filterXml, "\n</worksheet>");
  const sharedStringsItems = strings.map((text) => {
    const escaped = xmlEscape(text);
    const preserve = text.startsWith(" ") || text.endsWith(" ") || text.includes("\n") || text.includes("	") ? ' xml:space="preserve"' : "";
    return "<si><t".concat(preserve, ">").concat(escaped, "</t></si>");
  }).join("");
  const sharedStringsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="'.concat(stringRefs, '" uniqueCount="').concat(strings.length, '">').concat(sharedStringsItems, "</sst>");
  const encoder = new TextEncoder();
  return encodeStoreZip([
    { name: "[Content_Types].xml", data: encoder.encode(CONTENT_TYPES_XML) },
    { name: "_rels/.rels", data: encoder.encode(ROOT_RELS_XML) },
    { name: "xl/workbook.xml", data: encoder.encode(WORKBOOK_XML) },
    { name: "xl/_rels/workbook.xml.rels", data: encoder.encode(WORKBOOK_RELS_XML) },
    { name: "xl/styles.xml", data: encoder.encode(STYLES_XML) },
    { name: "xl/sharedStrings.xml", data: encoder.encode(sharedStringsXml) },
    { name: "xl/worksheets/sheet1.xml", data: encoder.encode(sheetXml) }
  ]);
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function humanizeKey(key) {
  const text = key.replace(/[_.]/g, " ");
  return text === "" ? key : text[0].toUpperCase() + text.slice(1);
}
function isInstant(text) {
  return text.length >= 20 && text[4] === "-" && text[10] === "T" && !Number.isNaN(Date.parse(text));
}
function flattenRecord(prefix, value, out, noteKey) {
  if (isRecord(value)) {
    for (const [k, v] of Object.entries(value))
      flattenRecord(prefix === "" ? k : "".concat(prefix, ".").concat(k), v, out, noteKey);
    return;
  }
  if (Array.isArray(value)) {
    const allScalars = value.every((item) => item === null || typeof item !== "object" && typeof item !== "function");
    out[prefix] = allScalars ? value.map((item) => item === null || item === void 0 ? "" : String(item)).join(", ") : JSON.stringify(value);
    noteKey(prefix);
    return;
  }
  if (prefix === "")
    return;
  out[prefix] = value;
  noteKey(prefix);
}
function inferColumnType(key, rows) {
  let kind = "";
  for (const row of rows) {
    const cell = row[key];
    if (cell === null || cell === void 0)
      continue;
    let seen;
    if (typeof cell === "number")
      seen = Number.isInteger(cell) ? "int" : "decimal";
    else if (typeof cell === "string")
      seen = DAY_RE.test(cell) ? "date" : isInstant(cell) ? "datetime" : "text";
    else
      return "text";
    if (seen === "text")
      return "text";
    if (kind === "")
      kind = seen;
    else if (kind === seen)
      continue;
    else if (kind === "int" && seen === "decimal" || kind === "decimal" && seen === "int")
      kind = "decimal";
    else
      return "text";
  }
  return kind || "text";
}
function tableFromJson(kind, title, body, now = /* @__PURE__ */ new Date()) {
  const table = { kind, title, generated_at: now.toISOString(), columns: [], rows: [], truncated: false };
  let records = [];
  if (Array.isArray(body)) {
    records = body.filter(isRecord);
  } else if (isRecord(body)) {
    let bestKey;
    let bestList;
    for (const [k, v] of Object.entries(body)) {
      if (!Array.isArray(v))
        continue;
      const objs = v.filter(isRecord);
      if (objs.length === 0 && v.length > 0)
        continue;
      if (bestList === void 0 || v.length > bestList.length) {
        bestKey = k;
        bestList = objs;
      }
    }
    if (bestList === void 0) {
      records = [body];
    } else {
      records = bestList;
      const notes = [];
      for (const [k, v] of Object.entries(body)) {
        if (k !== bestKey && v !== null && v !== void 0 && typeof v !== "object")
          notes.push("".concat(humanizeKey(k), ": ").concat(String(v)));
      }
      if (notes.length > 0)
        table.notes = notes;
    }
  }
  const order = [];
  const seen = /* @__PURE__ */ new Set();
  const flattened = [];
  for (const record of records) {
    if (flattened.length >= REPORT_MAX_ROWS) {
      table.truncated = true;
      break;
    }
    const cells = {};
    flattenRecord("", record, cells, (k) => {
      if (!seen.has(k)) {
        seen.add(k);
        order.push(k);
      }
    });
    flattened.push(cells);
  }
  table.columns = order.map((key) => ({ key, label: humanizeKey(key), type: inferColumnType(key, flattened) }));
  table.rows = flattened;
  return table;
}
function appendReportTable(target, other) {
  const known = new Set(target.columns.map((c) => c.key));
  for (const column of other.columns) {
    if (!known.has(column.key)) {
      target.columns.push(column);
      known.add(column.key);
    }
  }
  const room = Math.max(REPORT_MAX_ROWS - target.rows.length, 0);
  if (other.rows.length > room) {
    target.rows.push(...other.rows.slice(0, room));
    target.truncated = true;
  } else {
    target.rows.push(...other.rows);
  }
  target.truncated = Boolean(target.truncated || other.truncated);
}
function auditCellValue(raw) {
  if (raw === null || raw === void 0)
    return "";
  return typeof raw === "string" ? raw : JSON.stringify(raw);
}
function tableFromAudit(entries, head, options = {}) {
  const now = options.now ?? /* @__PURE__ */ new Date();
  const since = options.since ?? new Date(now.getTime() - 30 * 864e5).toISOString();
  const until = options.until ?? now.toISOString();
  const rows = [];
  for (let i = entries.length - 1; i >= 0 && rows.length < REPORT_MAX_ROWS; i--) {
    const entry = entries[i];
    const base = {
      entry: entry.id,
      at: entry.at,
      actor: entry.actor?.name || entry.actor?.id || "",
      actor_kind: entry.actor?.kind ?? "",
      source: entry.source,
      action: entry.action,
      resource_type: entry.resource?.type ?? "",
      resource_id: entry.resource?.id ?? "",
      resource_name: entry.resource?.name ?? "",
      request_id: entry.request_id ?? ""
    };
    if (typeof entry.seq === "number" && entry.seq > 0) {
      base.seq = entry.seq;
      base.hash = entry.hash ?? "";
    }
    const changes = entry.changes ?? [];
    if (changes.length === 0) {
      rows.push(base);
    } else {
      for (const change of changes) {
        if (rows.length >= REPORT_MAX_ROWS)
          break;
        rows.push({ ...base, field: change.path, before: auditCellValue(change.before), after: auditCellValue(change.after) });
      }
    }
  }
  const truncated = rows.length >= REPORT_MAX_ROWS;
  const notes = [];
  let totals;
  if (head) {
    totals = {
      entry: "Chain head",
      seq: head.seq ?? 0,
      hash: head.hash ?? "",
      field: "Retention floor ".concat(head.floor_seq ?? 0, " ").concat(head.floor_hash ?? "").trim()
    };
    notes.push("".concat(head.unsealed ?? 0, " entries are waiting to be chained; they carry no seq or hash."));
    notes.push("Verify the chain with GET /api/audit/verify or screenrig audit verify --anchor SEQ:HASH.");
  }
  if (truncated)
    notes.push("The file stops at the row limit; narrow the time range or continue from the last row's time.");
  return {
    kind: "audit_log",
    title: "Audit log",
    generated_at: now.toISOString(),
    from: since.slice(0, 10),
    to: until.slice(0, 10),
    columns: [
      { key: "entry", label: "Entry", type: "text" },
      { key: "at", label: "Time", type: "datetime" },
      { key: "actor", label: "Actor", type: "text" },
      { key: "actor_kind", label: "Actor kind", type: "text" },
      { key: "source", label: "Source", type: "text" },
      { key: "action", label: "Action", type: "text" },
      { key: "resource_type", label: "Resource type", type: "text" },
      { key: "resource_id", label: "Resource id", type: "text" },
      { key: "resource_name", label: "Resource name", type: "text" },
      { key: "field", label: "Field", type: "text" },
      { key: "before", label: "Before", type: "text" },
      { key: "after", label: "After", type: "text" },
      { key: "request_id", label: "Request", type: "text" },
      { key: "seq", label: "Chain seq", type: "int" },
      { key: "hash", label: "Entry hash", type: "text" }
    ],
    rows,
    ...totals ? { totals } : {},
    ...notes.length > 0 ? { notes } : {},
    truncated
  };
}

// dist/write-recovery.js
var write_recovery_exports = {};
__export(write_recovery_exports, {
  WriteRecovery: () => WriteRecovery,
  manageWriteRecovery: () => manageWriteRecovery
});
import { createHash } from "node:crypto";
import path from "node:path";
var SAFE_REPLAY_MS = 23 * 60 * 60 * 1e3;
var commandGroups = ["kv", "context", "feedback", "support", "operations", "app", "playlist", "media", "screen", "project", "invitations", "dashboard", "webhooks", "notifications", "alerts", "source", "connection"];
var commandActions = ["copy", "move", "create", "update", "delete", "upload", "set", "put", "assign", "pair", "unpair", "clear", "toast", "screenshot", "reload", "restart", "cancel", "submit", "set-timezone", "archive", "unarchive", "rotate-public-id", "tag", "bug", "feature", "rename", "revoke", "reset-sign-in", "rotate-secret", "test", "schedule", "takeover", "ack", "snooze", "mute", "unmute", "refresh", "promote", "restore", "version", "connect"];
function safeCommand(value) {
  if (typeof value !== "string")
    return null;
  const parts = value.split(" ");
  return parts.length === 2 && commandGroups.includes(parts[0]) && commandActions.includes(parts[1]) ? value : null;
}
function ledger(config) {
  const value = config.pending_writes === void 0 ? {} : config.pending_writes;
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.entries(value).some(([hash, entry]) => !/^[a-f0-9]{64}$/.test(hash) || !entry || typeof entry.idempotency_key !== "string" || !isValidIdempotencyKey(entry.idempotency_key) || typeof entry.created_at !== "string" || !Number.isFinite(Date.parse(entry.created_at)))) {
    throw configError("Pending write recovery state is invalid; no request was sent.");
  }
  return value;
}
function recoveryStore(resolved, fs) {
  const client = resolved.serviceClientId;
  const file = client ? path.join(defaultConfigDir(fs), "service-writes", createHash("sha256").update(JSON.stringify([path.resolve(resolved.configPath), resolved.apiUrl, client])).digest("hex") + ".json") : resolved.configPath;
  return {
    file,
    async read() {
      const current = await readConfigFile(resolved.configPath, fs);
      if (!client && !current?.service_client)
        return current;
      assertSignIn(current, resolved.signInKey);
      if (!client || client !== current?.service_client?.client_id)
        throw configError("The saved service client changed.");
      const saved = await readConfigFile(file, fs);
      return { api_url: resolved.apiUrl, pending_writes: saved?.pending_writes };
    }
  };
}
var WriteRecovery = class {
  resolved;
  runtime;
  command;
  originalToken;
  touched = /* @__PURE__ */ new Map();
  constructor(resolved, runtime, command, originalToken = resolved.token) {
    this.resolved = resolved;
    this.runtime = runtime;
    this.command = command;
    this.originalToken = originalToken;
  }
  async update(work) {
    const fs = { ...this.runtime.fs, settings: this.runtime.settings, homedir: this.runtime.homedir };
    const store = recoveryStore(this.resolved, fs);
    return withConfigLock(store.file, fs, { sleep: this.runtime.sleep, now: () => this.runtime.now().getTime() }, async () => {
      const stored = await store.read();
      const config = stored ? this.resolved.identityWriteScope ? { ...stored, token: stored.identity_token, pending_writes: stored.identity_writes } : projectConfigFor(stored, this.resolved) : void 0;
      if (!config) {
        throw configError("Agent credential changed during write recovery; retry with the current installation.");
      }
      if (this.resolved.serviceClientId) {
        const publicReset = this.command === "dashboard reset-sign-in" && !this.resolved.token;
        if (!publicReset && this.resolved.serviceClientId !== accessClaims(this.resolved.token)?.clientId)
          throw configError("The saved service client changed.");
      } else if (this.command === "project create") {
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
        await writeConfigAtomic(store.file, { ...global, ...Object.keys(pending).length ? { identity_writes: pending } : {} }, fs);
      } else {
        await writeConfigAtomic(store.file, withProjectConfig(stored, this.resolved, { ...rest, ...Object.keys(pending).length ? { pending_writes: pending } : {} }), fs);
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
      const hash = createHash("sha256").update(JSON.stringify([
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
    const claims = accessClaims(this.resolved.token);
    const holder = claims?.sid ? "grant:".concat(claims.sid) : claims?.clientId ? "client:".concat(claims.clientId) : this.resolved.token;
    const fingerprint = fingerprintFor(holder);
    const legacyFingerprint = fingerprintFor(this.originalToken);
    const scope = supersede === void 0 ? void 0 : createHash("sha256").update(JSON.stringify([this.resolved.apiUrl, holder, "supersede", supersede])).digest("hex");
    const pending = await this.update((_config, entries) => {
      if (scope) {
        for (const [other, entry] of Object.entries(entries)) {
          if (other !== fingerprint && other !== legacyFingerprint && entry.supersede === scope)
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
      return { fingerprint, key, reused: Boolean(reuse) };
    });
    this.touched.set(fingerprint, pending);
    return pending;
  }
  async clear(pending) {
    if (!pending.reused)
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
function recoveryId(fingerprint, entry) {
  return "wr_" + createHash("sha256").update(JSON.stringify([fingerprint, entry.idempotency_key, entry.created_at])).digest("hex");
}
function describeEntry(fingerprint, entry, now) {
  const expiry = Date.parse(entry.created_at) + SAFE_REPLAY_MS;
  return {
    id: recoveryId(fingerprint, entry),
    command: safeCommand(entry.command),
    created_at: entry.created_at,
    replay_expires_at: new Date(expiry).toISOString(),
    replay_status: now >= expiry ? "expired" : "within_window"
  };
}
async function manageWriteRecovery(resolved, runtime, action, id) {
  if (action !== "list" && (!id || !/^wr_[a-f0-9]{64}$/.test(id))) {
    throw usageError("Use a recovery ID returned by screenrig recovery list.");
  }
  const fs = { ...runtime.fs, settings: runtime.settings, homedir: runtime.homedir };
  if (resolved.serviceClientId)
    resolved = { ...resolved, projectId: void 0 };
  const store = recoveryStore(resolved, fs);
  return withConfigLock(store.file, fs, { sleep: runtime.sleep, now: () => runtime.now().getTime() }, async () => {
    const stored = await store.read();
    const config = stored ? projectConfigFor(stored, resolved) : void 0;
    const pending = ledger(config ?? { api_url: resolved.apiUrl });
    const globalPending = ledger({ api_url: resolved.apiUrl, pending_writes: stored?.identity_writes });
    const entries = Object.entries(pending).map(([fingerprint, entry2]) => describeEntry(fingerprint, entry2, runtime.now().getTime()));
    entries.push(...Object.entries(globalPending).map(([fingerprint, entry2]) => ({ ...describeEntry(fingerprint, entry2, runtime.now().getTime()), scope: "identity" })));
    entries.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
    if (action === "list")
      return entries;
    const entry = entries.find((entry2) => entry2.id === id);
    if (!entry)
      throw usageError("Recovery entry is no longer pending. Run screenrig recovery list for current IDs; nothing was changed.");
    if (action === "reconcile") {
      const globalFingerprint = Object.keys(globalPending).find((hash) => recoveryId(hash, globalPending[hash]) === id);
      if (globalFingerprint) {
        delete globalPending[globalFingerprint];
        const { identity_writes: _old2, ...rest2 } = stored;
        await writeConfigAtomic(store.file, { ...rest2, ...Object.keys(globalPending).length ? { identity_writes: globalPending } : {} }, fs);
        return [entry];
      }
      const fingerprint = Object.keys(pending).find((hash) => recoveryId(hash, pending[hash]) === id);
      delete pending[fingerprint];
      const { pending_writes: _old, ...rest } = config;
      await writeConfigAtomic(store.file, withProjectConfig(stored, resolved, { ...rest, ...Object.keys(pending).length ? { pending_writes: pending } : {} }), fs);
    }
    return [entry];
  });
}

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
import { spawn } from "node:child_process";
import { chmod, mkdir, open, rename, rm, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { Readable } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
var STDERR_TAIL_LIMIT = 8192;
function spawnRunProcess() {
  return (request) => new Promise((resolve) => {
    let child;
    try {
      child = spawn(request.command, request.args, {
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
      const text = previous + chunk;
      let start = 0;
      for (let end = text.indexOf("\n"); end >= 0; end = text.indexOf("\n", start)) {
        emit(text.slice(start, end), callback);
        start = end + 1;
        if (stoppedEarly)
          return "";
      }
      const rest = text.slice(start);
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
function storageError(text) {
  const field = (name) => new RegExp("<".concat(name, ">([^<]{1,2000})</").concat(name, ">")).exec(text)?.[1]?.replace(/&(lt|gt|amp|quot|apos);/g, (_entity, name2) => XML_ENTITIES[name2] ?? "").replace(/\s+/g, " ").trim();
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
      const retryAfterSeconds = parseRetryAfter(response.headers.get("retry-after") ?? void 0, Date.now());
      return { status: response.status, ...retryAfterSeconds !== void 0 ? { retryAfterSeconds } : {}, ...await readStorageError(response) };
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
    sleep: (ms, signal) => delay(ms, void 0, { signal }),
    homedir,
    cwd: () => process.cwd(),
    signedRawPut: fetchSignedRawPut(),
    openUrl: openExternalUrl,
    runProcess: spawnRunProcess(),
    isStderrTty: () => process.stderr.isTTY === true,
    fs: {
      mkdir,
      open,
      rename,
      rm,
      chmod,
      stat,
      homedir,
      settings
    }
  };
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
function decodeTextBody(text, contentType) {
  if (text && (contentType.includes("json") || text.startsWith("{") || text.startsWith("["))) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text || void 0;
}
function buildUrl(base, path3, query, repeated) {
  const url = new URL(path3, base.endsWith("/") ? base : "".concat(base, "/"));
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
          const text2 = new TextDecoder().decode(bytes);
          return { status: response.status, headers, body: decodeTextBody(text2, headers["content-type"] ?? ""), rawText: text2 };
        }
        return { status: response.status, headers, body: bytes };
      }
      const text = await response.text();
      return { status: response.status, headers, body: decodeTextBody(text, headers["content-type"] ?? ""), rawText: text };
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
      const text = await response.text();
      let body = text;
      try {
        body = JSON.parse(text);
      } catch {
      }
      const problem = normalizeProblem(body, {
        status: response.status,
        request_id: response.headers.get("x-request-id") ?? req.headers?.["x-request-id"],
        bodyText: text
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
        const text = await response.text();
        return {
          status: response.status,
          headers,
          problem: decodeTextBody(text, headers["content-type"] ?? ""),
          rawText: text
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

// dist/report-export.js
var report_export_exports = {};
__export(report_export_exports, {
  REPORT_FORMATS: () => REPORT_FORMATS,
  downloadReportFile: () => downloadReportFile,
  downloadToFile: () => downloadToFile,
  reportFileResult: () => reportFileResult,
  reportFormat: () => reportFormat,
  reportOutputPath: () => reportOutputPath,
  wantsReportFile: () => wantsReportFile,
  writeReportBytes: () => writeReportBytes
});
import { createHash as createHash2 } from "node:crypto";
import { rename as rename2, rm as rm2, stat as stat2 } from "node:fs/promises";
import path2 from "node:path";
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
  const target = path2.resolve(request.cwd, relative);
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
  const hash = createHash2("sha256");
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
var MAX_EXPORT_PAGES = 60;
var AUDIT_WINDOW_MS = 30 * 864e5;
function localExportSpec(pathName, query) {
  if (pathName === "/api/alerts")
    return { kind: "alerts_list", title: "Alerts", cursor: "before", limit: "200" };
  if (pathName === "/api/health/trend")
    return { kind: "health_trend", title: "Fleet health trend", cursor: "cursor", limit: "500" };
  if (/^\/api\/screens\/[^/]+\/health\/history$/.test(pathName))
    return { kind: "health_history", title: "Screen health history", cursor: "cursor", limit: "500" };
  if (pathName === "/api/playback/plays") {
    const cursor = query?.order === "desc" || Boolean(query?.before) ? "before" : "cursor";
    return { kind: "plays", title: "Plays", cursor, limit: "1000" };
  }
  if (pathName === "/api/uptime/daily")
    return { kind: "uptime_daily", title: "Daily uptime" };
  if (/^\/api\/screens\/[^/]+\/uptime$/.test(pathName))
    return { kind: "screen_uptime", title: "Screen uptime" };
  if (pathName === "/api/playback")
    return { kind: "play_aggregates", title: "Plays by day, screen and media" };
  if (pathName === "/api/playback/totals")
    return { kind: "play_totals", title: "Play totals" };
  if (pathName === "/api/playback/completeness")
    return { kind: "play_completeness", title: "Play completeness" };
  if (pathName === "/api/advertising/reports/delivery")
    return { kind: "ad_delivery", title: "Ad delivery" };
  if (pathName === "/api/advertising/reports/fill")
    return { kind: "ad_fill", title: "Ad fill" };
  if (pathName === "/api/advertising/reports/spend")
    return { kind: "ad_spend", title: "Ad spend" };
  if (/^\/api\/advertising\/direct-campaigns\/[^/]+\/report$/.test(pathName))
    return { kind: "direct_campaign", title: "Direct campaign delivery" };
  return { kind: "report", title: "Report" };
}
function nextCursorOf(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return void 0;
  const value = body.next_cursor;
  return typeof value === "string" && value !== "" ? value : void 0;
}
async function writeReportBytes(target, bytes, contentType, format, requestId) {
  const temp = await openTempFile(target);
  const hash = createHash2("sha256");
  try {
    let offset = 0;
    while (offset < bytes.byteLength) {
      const result = await temp.handle.write(bytes, offset, bytes.byteLength - offset);
      offset += result.bytesWritten;
    }
    hash.update(bytes);
    await temp.handle.sync();
    await temp.handle.close();
    await rename2(temp.path, target);
  } catch (error) {
    await temp.handle.close().catch(() => void 0);
    await rm2(temp.path, { force: true });
    throw error;
  } finally {
    temp.release();
  }
  return { path: target, bytes: bytes.byteLength, sha256: hash.digest("hex"), content_type: contentType, format, requestId };
}
async function fetchLocalTable(client, request) {
  const now = request.now ?? /* @__PURE__ */ new Date();
  const baseQuery = { ...request.query };
  delete baseQuery.format;
  if (request.path === "/api/audit") {
    const since = baseQuery.since ?? new Date(now.getTime() - AUDIT_WINDOW_MS).toISOString();
    const entries = [];
    let cursor = baseQuery.cursor;
    let requestId2;
    for (let page = 0; page < MAX_EXPORT_PAGES; page++) {
      const response = await client.call({
        method: "GET",
        path: request.path,
        query: { ...baseQuery, since, limit: baseQuery.limit ?? "200", ...cursor ? { cursor } : {} }
      });
      requestId2 = response.headers["x-request-id"] ?? requestId2;
      const items = response.body?.items ?? [];
      entries.push(...items);
      const next = nextCursorOf(response.body);
      if (!next || entries.length >= REPORT_MAX_ROWS)
        break;
      cursor = next;
    }
    const headResponse = await client.call({ method: "GET", path: "/api/audit/head" });
    requestId2 = headResponse.headers["x-request-id"] ?? requestId2;
    const head = headResponse.body;
    return { table: tableFromAudit(entries, head, { since, until: baseQuery.until, now }), requestId: requestId2 };
  }
  if (request.path === "/api/playback") {
    let requestId2;
    const fetchPage = async (dayQuery) => {
      const response = await client.call({
        method: "GET",
        path: "/api/playback",
        query: { screen_id: baseQuery.screen_id, media_id: baseQuery.media_id, ...dayQuery },
        omitResponseBody: true
      });
      requestId2 = response.headers["x-request-id"] ?? requestId2;
      const body = response.body;
      if (!body || typeof body !== "object" || !Array.isArray(body.items)) {
        throw unexpectedResponseError("The ".concat(request.what, " export returned an unexpected JSON response."), requestId2);
      }
      return body.items;
    };
    const bounds = { day: baseQuery.day, day_from: baseQuery.day_from, day_to: baseQuery.day_to };
    const firstItems = await fetchPage(bounds);
    const items = [];
    let truncated = false;
    for await (const batch of walkAggregatePages(bounds, firstItems, fetchPage)) {
      const room = REPORT_MAX_ROWS - items.length;
      if (batch.length > room) {
        items.push(...batch.slice(0, room));
        truncated = true;
        break;
      }
      items.push(...batch);
    }
    const table2 = tableFromJson("play_aggregates", "Plays by day, screen and media", { items }, now);
    if (truncated)
      table2.truncated = true;
    if (bounds.day) {
      table2.from = bounds.day;
      table2.to = bounds.day;
    } else {
      if (bounds.day_from)
        table2.from = bounds.day_from;
      if (bounds.day_to)
        table2.to = bounds.day_to;
    }
    return { table: table2, requestId: requestId2 };
  }
  if (request.path.startsWith("/api/reports/")) {
    const response = await client.call({ method: "GET", path: request.path, query: baseQuery });
    const table2 = isReportTable(response.body) ? response.body : tableFromJson(request.stem, request.what, response.body, now);
    return { table: table2, requestId: response.headers["x-request-id"] };
  }
  const spec = localExportSpec(request.path, baseQuery);
  const query = { ...baseQuery };
  if (spec.limit && !query.limit)
    query.limit = spec.limit;
  let table;
  let requestId;
  for (let page = 0; page < MAX_EXPORT_PAGES; page++) {
    const response = await client.call({ method: "GET", path: request.path, query });
    requestId = response.headers["x-request-id"] ?? requestId;
    const part = tableFromJson(spec.kind, spec.title, response.body, now);
    if (!table)
      table = part;
    else
      appendReportTable(table, part);
    const next = nextCursorOf(response.body);
    if (!next || !spec.cursor || table.rows.length >= REPORT_MAX_ROWS)
      break;
    query[spec.cursor] = next;
    if (page === MAX_EXPORT_PAGES - 1)
      table.truncated = true;
  }
  return { table: table ?? tableFromJson(spec.kind, spec.title, { items: [] }, now), requestId };
}
async function downloadReportFile(client, request) {
  const target = await reportOutputPath(request);
  if (request.format === "pdf") {
    const file = await downloadToFile(client, {
      path: request.path,
      query: { ...request.query, format: "pdf" },
      target,
      contentType: CONTENT_TYPES.pdf,
      what: request.what
    });
    return { ...file, format: "pdf" };
  }
  const { table, requestId } = await fetchLocalTable(client, request);
  const bytes = request.format === "xlsx" ? renderReportXlsx(table) : renderReportCsv(table);
  return writeReportBytes(target, bytes, CONTENT_TYPES[request.format], request.format, requestId);
}
function reportFileResult(file, extra = {}) {
  const data = { path: file.path, bytes: file.bytes, sha256: file.sha256, content_type: file.content_type, format: file.format, ...extra };
  return {
    envelope: successEnvelope(data, { request_id: file.requestId }),
    human: ["Report written: ".concat(file.path), "  format: ".concat(file.format), "  bytes: ".concat(file.bytes), "  sha256: ".concat(file.sha256)].join("\n")
  };
}

export {
  rateLimitWindow,
  RateLimitError,
  readWithRetryAfter,
  rate_limits_exports,
  projectRequest,
  projectStreamQuery,
  project_routing_exports,
  SERIES_PAGE_SIZE,
  HEALTH_DEFAULT_WINDOW_MS,
  PRESENCE_DEFAULT_WINDOW_MS,
  HEALTH_RAW_MAX_DAYS,
  HEALTH_HOURLY_MAX_DAYS,
  PRESENCE_MAX_DAYS,
  UPTIME_MAX_DAYS,
  seriesWindow,
  series_exports,
  REPORT_MAX_ROWS,
  isReportTable,
  renderReportCsv,
  tableFromJson,
  appendReportTable,
  report_format_exports,
  WriteRecovery,
  manageWriteRecovery,
  write_recovery_exports,
  SIGNED_PUT_IDLE_MS,
  SIGNED_PUT_ANSWER_MS,
  fetchSignedRawPut,
  processRuntime,
  runtime_exports,
  FetchTransport,
  http_exports,
  reportFormat,
  wantsReportFile,
  downloadReportFile,
  reportFileResult,
  report_export_exports
};
