import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);

// dist/screen-health.js
var HEALTH_HOT_C = 80;
var HEALTH_CRASHING_24H = 3;
function duration(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds % 86400 / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  if (days > 0)
    return "".concat(days, "d ").concat(hours, "h");
  if (hours > 0)
    return "".concat(hours, "h ").concat(minutes, "m");
  return "".concat(minutes, "m");
}
var number = (value) => typeof value === "number" && Number.isFinite(value);
function healthIssues(health) {
  if (!health || typeof health !== "object")
    return [];
  const issues = [];
  if (health.stale === true)
    issues.push("stale");
  if (health.display?.connected === false)
    issues.push("display disconnected");
  if (health.display?.in_front === false)
    issues.push("not in front");
  if (number(health.temperature_c) && health.temperature_c >= HEALTH_HOT_C)
    issues.push("hot ".concat(Math.round(health.temperature_c), "\xB0C"));
  if (health.battery?.source === "none")
    issues.push(number(health.battery.level_percent) ? "on battery ".concat(Math.round(health.battery.level_percent), "%") : "on battery");
  if (number(health.crashes_24h) && health.crashes_24h >= HEALTH_CRASHING_24H)
    issues.push("crashing ".concat(health.crashes_24h, "/24h"));
  return issues;
}
function screenHealthIssues(screen) {
  return healthIssues(screen?.health);
}
function networkLines(network) {
  if (!network)
    return [];
  const lines = [];
  const add = (key, value) => {
    if (value)
      lines.push("".concat(key, ": ").concat(value));
  };
  add("network", [network.kind, number(network.wifi_rssi_dbm) ? "".concat(network.wifi_rssi_dbm, " dBm") : void 0].filter(Boolean).join(", "));
  if (typeof network.hostname === "string")
    add("hostname", network.hostname);
  for (const entry of Array.isArray(network.interfaces) ? network.interfaces : []) {
    if (typeof entry?.name !== "string" || !Array.isArray(entry.addresses))
      continue;
    const kind = typeof entry.kind === "string" && entry.kind !== "unknown" ? " (".concat(entry.kind, ")") : "";
    add("address ".concat(entry.name).concat(kind), entry.addresses.filter((address) => typeof address === "string").join(", "));
  }
  return lines;
}
function platformLines(platform) {
  if (!platform || typeof platform !== "object")
    return ["platform: unknown"];
  const lines = [];
  const add = (key, value) => {
    if (value)
      lines.push("".concat(key, ": ").concat(value));
  };
  const text = (value) => typeof value === "string" && value !== "" ? value : void 0;
  const os = [text(platform.os_name), text(platform.os_version)].filter(Boolean).join(" ");
  add("os", os === "" ? void 0 : number(platform.sdk_int) ? "".concat(os, " (API ").concat(platform.sdk_int, ")") : os);
  add("build", text(platform.os_build));
  const patch = text(platform.security_patch);
  add("security_patch", patch === void 0 ? void 0 : "".concat(patch, " (reported by the device)"));
  add("chip", [text(platform.soc_manufacturer), text(platform.soc_model)].filter(Boolean).join(" "));
  const engine = platform.web_engine;
  if (engine && typeof engine === "object") {
    add("web_engine", [text(engine.name), text(engine.version), text(engine.package) && "(".concat(engine.package, ")")].filter(Boolean).join(" "));
  }
  add("build_fingerprint", text(platform.build_fingerprint));
  return lines.length === 0 ? ["platform: unknown"] : lines;
}
function healthLines(health) {
  if (!health || typeof health !== "object" || typeof health.reported_at !== "string")
    return [];
  const lines = [health.stale ? "Health (stale: no report for over 35 minutes)" : "Health"];
  const add = (key, value) => {
    if (value)
      lines.push("".concat(key, ": ").concat(value));
  };
  add("reported_at", health.reported_at);
  const uptime = [
    number(health.uptime_s) ? "device ".concat(duration(health.uptime_s)) : void 0,
    number(health.app_uptime_s) ? "player ".concat(duration(health.app_uptime_s)) : void 0
  ].filter(Boolean).join(", ");
  add("uptime", uptime);
  const memory = health.memory;
  if (number(memory?.used_bytes) && number(memory?.total_bytes) && memory.total_bytes > 0) {
    add("memory", "".concat(Math.round(memory.used_bytes / memory.total_bytes * 100), "% of ").concat((memory.total_bytes / 1024 ** 3).toFixed(1), " GiB"));
  }
  const cpu = health.cpu;
  add("cpu", [
    number(cpu?.load_1m) ? "load ".concat(cpu.load_1m.toFixed(2)) : void 0,
    number(cpu?.cores) ? "".concat(cpu.cores, " cores") : void 0,
    number(cpu?.utilization_percent) ? "".concat(Math.round(cpu.utilization_percent), "% busy") : void 0,
    number(cpu?.app_percent) ? "player ".concat(Math.round(cpu.app_percent), "%") : void 0
  ].filter(Boolean).join(", "));
  if (number(health.temperature_c))
    add("temperature", "".concat(health.temperature_c.toFixed(1), " \xB0C").concat(health.temperature_c >= HEALTH_HOT_C ? " (hot)" : ""));
  const display = health.display;
  if (display) {
    add("display", [
      display.connected === true ? "connected" : display.connected === false ? "disconnected" : void 0,
      display.power ? "power ".concat(display.power) : void 0,
      display.in_front === true ? "in front" : display.in_front === false ? "not in front" : void 0
    ].filter(Boolean).join(", "));
  }
  lines.push(...networkLines(health.network));
  lines.push(...platformLines(health.platform));
  const battery = health.battery;
  if (battery) {
    add("battery", [
      number(battery.level_percent) ? "".concat(Math.round(battery.level_percent), "%") : void 0,
      battery.source === "none" ? "on battery" : battery.source ? "powered by ".concat(battery.source) : void 0,
      battery.charging === true ? "charging" : battery.charging === false ? "not charging" : void 0,
      number(battery.temperature_c) ? "".concat(battery.temperature_c.toFixed(1), " \xB0C") : void 0
    ].filter(Boolean).join(", "));
  }
  const crashes = [
    number(health.crashes_24h) ? "".concat(health.crashes_24h, " crashes") : void 0,
    number(health.renderer_restarts_24h) ? "".concat(health.renderer_restarts_24h, " renderer restarts") : void 0
  ].filter(Boolean).join(", ");
  add("last 24h", crashes);
  const issues = healthIssues(health).filter((issue) => issue !== "stale");
  add("attention", issues.join(", "));
  return lines;
}
var CHANGE_NAME = /^[a-z][a-z0-9_]{0,63}$/;
var SAFE_VALUE = /^[A-Za-z0-9_.:+-]{1,64}$/;
function healthChangesText(changes) {
  if (!Array.isArray(changes) || changes.length === 0)
    return void 0;
  const parts = [];
  for (const item of changes) {
    if (!item || typeof item !== "object")
      continue;
    const record = item;
    if (typeof record.change !== "string" || !CHANGE_NAME.test(record.change))
      continue;
    const fields = Object.keys(record).filter((key) => key !== "change" && CHANGE_NAME.test(key)).sort().filter((key) => number(record[key]) || typeof record[key] === "string" && SAFE_VALUE.test(record[key])).map((key) => "".concat(key, "=").concat(String(record[key])));
    parts.push([record.change, ...fields].join(" "));
  }
  return parts.length ? parts.join(",") : void 0;
}

export {
  screenHealthIssues,
  networkLines,
  healthLines,
  healthChangesText
};
