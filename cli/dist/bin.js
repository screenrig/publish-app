#!/usr/bin/env node
import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import "./chunk-NZQ5YDS4.js";

// dist/bin.js
import * as nodeModule from "node:module";

// dist/node-runtime.js
var NODE_RUNTIME_REQUIREMENT = "Node.js 22.24.0+, 24.24.0+, or 26.15.0+ (excluding 23.x and 25.x)";
function nodeRuntimeSupported(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version))
    return false;
  const [major = 0, minor = 0, patch = 0] = version.split(".").map(Number);
  const minimum = { 22: [24, 0], 24: [24, 0], 26: [15, 0] }[major];
  return major > 26 || !!minimum && (minor > minimum[0] || minor === minimum[0] && patch >= minimum[1]);
}

// dist/bin.js
if (!nodeRuntimeSupported(process.versions.node)) {
  process.stderr.write("ScreenRig requires ".concat(NODE_RUNTIME_REQUIREMENT, "; upgrade the active node runtime, then retry.\n"));
  process.exitCode = 69;
} else {
  nodeModule.enableCompileCache?.();
  const { run } = await import("./main-7KGYNXMJ.js");
  process.exitCode = await run();
}
