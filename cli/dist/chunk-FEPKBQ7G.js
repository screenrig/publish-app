import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  readWithRetryAfter
} from "./chunk-PFCDOCEH.js";
import {
  unexpectedResponseError,
  usageError
} from "./chunk-I3OHWFXH.js";

// dist/media-id-groups.js
function mediaIdGroups(ids) {
  const groups = [];
  let group = [], length = 0;
  for (const id of ids) {
    if (group.length && (group.length >= 200 || length + id.length > 4096)) {
      groups.push(group);
      group = [];
      length = 0;
    }
    group.push(id);
    length += id.length + 1;
  }
  if (group.length)
    groups.push(group);
  return groups;
}
function mediaReader(client, ids, timing = {}) {
  const records = /* @__PURE__ */ new Map();
  const groups = client.singleProjectScope ? mediaIdGroups(new Set(ids)) : [];
  let next = 0, library = [];
  const collect = async (ids2, fromLibrary) => {
    const response = await readWithRetryAfter(timing, () => client.listAll("/api/media", {
      ids: ids2.join(","),
      ...fromLibrary ? { library: "true" } : {}
    }));
    const items = response.body?.items;
    if (!Array.isArray(items))
      throw unexpectedResponseError("The project did not return its media list.", client.requestId);
    const requested = new Set(ids2);
    for (const row of items) {
      if (!requested.has(row?.id) || row.state !== "ready" || row.library === true !== fromLibrary)
        continue;
      if (["image", "video", "audio"].includes(row.primitive))
        records.set(row.id, row);
    }
  };
  return async (id) => {
    const cached = records.get(id);
    if (cached)
      return cached;
    const group = groups[next];
    if (group?.[0] === id) {
      next++;
      if (group.length > 1) {
        await collect(group, false);
        library = group.filter((item2) => !records.has(item2));
      }
    }
    if (library.length > 1 && library[0] === id)
      await collect(library, true);
    const item = records.get(id);
    if (item)
      return item;
    const response = await readWithRetryAfter(timing, () => client.call({ method: "GET", path: "/api/media/".concat(id) }));
    const record = response.body;
    if (record?.id !== id)
      throw usageError("Media response identity did not match.");
    records.set(id, record);
    return record;
  };
}

export {
  mediaIdGroups,
  mediaReader
};
