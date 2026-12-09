import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  requireOptionGroup
} from "./chunk-KIOLDMXA.js";

// dist/cli-commands/context-options.js
function addContextOptions(command, what, optional = false) {
  command.option("--context <TEXT>", "What the ".concat(what, " is for, where it is used and how it stays current (markdown)")).option("--context-file <FILE>", "Read the context from a file, or - for stdin");
  requireOptionGroup(command, optional ? "atMostOne" : "exactlyOne", ["--context", "--context-file"]);
  return command;
}

// dist/apex-origin.js
var SUPPORTED_API_HOST = /^api\.((?:[a-z0-9-]+\.)*screenrig\.(?:ai|localhost)|(?:[a-z0-9-]+\.)+test)$/;
function apexHost(apiHostname) {
  const match = SUPPORTED_API_HOST.exec(apiHostname.toLowerCase());
  return match?.[1];
}

export {
  addContextOptions,
  apexHost
};
