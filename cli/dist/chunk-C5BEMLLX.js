import { createRequire as screenrigCreateRequire } from "node:module";
const require = screenrigCreateRequire(import.meta.url);
import {
  requireOptionGroup
} from "./chunk-GLASR3K6.js";
import {
  clientFor,
  commandHandler,
  jsonBody,
  quotedRevision,
  requireToken
} from "./chunk-LCUDIAG3.js";
import {
  isObjectID
} from "./chunk-CFLEAXUZ.js";
import {
  accessClaims
} from "./chunk-FXGS5BGO.js";
import {
  flagBool,
  flagString
} from "./chunk-FHX5YTTO.js";
import {
  CliError,
  ExitCode,
  makeProblem,
  unexpectedResponseError,
  usageError
} from "./chunk-I3OHWFXH.js";

// dist/cli-commands/context-options.js
function addContextOptions(command, what, optional = false) {
  command.option("--context <TEXT>", "What the ".concat(what, " is for, where it is used and how it stays current (markdown)")).option("--context-file <FILE>", "Read the context from a file, or - for stdin");
  requireOptionGroup(command, optional ? "atMostOne" : "exactlyOne", ["--context", "--context-file"]);
  return command;
}

// dist/handlers/project-transfer.js
var handleProjectTransfer = commandHandler(projectTransfer);
async function projectTransfer(args, runtime, resolved) {
  const [group, action, id] = args.positionals;
  const kind = group === "app" ? "application" : group;
  if (args.positionals.length !== 3 || group !== "screen" && group !== "media" && group !== "app" && group !== "playlist" || !isObjectID(group, id)) {
    throw usageError("".concat(group, " ").concat(action, " --to-project requires exactly one ").concat(kind, " ID."));
  }
  const destination = flagString(args.flags, "to-project");
  if (destination === resolved.projectId)
    throw usageError("--to-project must name a different project.");
  const token = requireToken(resolved.token);
  const projects = accessClaims(token)?.projects;
  if (projects && !resolved.projectId)
    throw usageError("Select the source with --project-id ID.");
  if (projects && resolved.projectId && (!projects[resolved.projectId] || !projects[destination])) {
    throw new CliError(makeProblem("project_not_in_token", "Project outside token", 403, "This transfer needs both projects in the current token.", {
      next: { command: "screenrig project token --projects ".concat(resolved.projectId, ",").concat(destination), reason: "Request a token for both consented projects." }
    }), ExitCode.Auth);
  }
  const client = clientFor(runtime, args, resolved.apiUrl, token);
  const revision = flagString(args.flags, "expect-rev");
  const response = await client.call({
    method: "POST",
    path: "/api/project-transfers",
    idempotent: true,
    headers: revision ? { "if-match": quotedRevision(revision) } : void 0,
    body: { kind, action, id, destination_project_id: destination, ...flagBool(args.flags, "copy-content") ? { copy_content: true } : {} }
  });
  const result = response.body;
  if (!isObjectID(group, result?.id) || result?.source_id !== id || result.destination_project_id !== destination || result.kind !== kind || result.action !== action) {
    throw unexpectedResponseError("The project transfer response did not identify the requested transfer.", client.requestId);
  }
  return {
    envelope: jsonBody(response, client.requestId),
    exitCode: ExitCode.Success,
    human: "".concat(action === "move" ? "Moved" : "Copied", " ").concat(kind, " ").concat(id, " to project ").concat(destination).concat(result.id === id ? "" : " as ".concat(result.id), ".")
  };
}

// dist/apex-origin.js
var SUPPORTED_API_HOST = /^api\.((?:[a-z0-9-]+\.)*screenrig\.(?:ai|localhost)|(?:[a-z0-9-]+\.)+test)$/;
function apexHost(apiHostname) {
  const match = SUPPORTED_API_HOST.exec(apiHostname.toLowerCase());
  return match?.[1];
}

export {
  addContextOptions,
  handleProjectTransfer,
  projectTransfer,
  apexHost
};
