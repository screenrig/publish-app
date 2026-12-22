// Run the action and its real CLI against loopback. No GitHub or screenRIG account is involved.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { gunzipSync } from "node:zlib";

const app = "app_" + "A".repeat(24);
const client = "scl_" + "B".repeat(24);
const release = "rel_" + "C".repeat(24);
const op = "op_" + "D".repeat(24);
const project = { id: "prj_" + "P".repeat(24), name: "Lobby", organization_id: "org_" + "O".repeat(24), organization_name: "Example" };

test("the installed CLI reports the recorded release", async () => {
  const record = await readFile("cli/RELEASE", "utf8");
  const { data } = JSON.parse(execFileSync(process.execPath, ["cli/dist/bin.js", "--json", "version"]));
  assert.equal(record.split("\n")[0], "version " + data.version);
});

for (const mode of ["publish", "propose", "partly refused"]) {
  test("publish.sh with the bundled CLI: " + mode, async t => {
    const promote = mode !== "publish";
    const refused = mode === "partly refused";
    const root = await mkdtemp(join(tmpdir(), "action-test-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    const directory = join(root, "built app");
    await mkdir(directory);
    await writeFile(join(directory, "index.html"), "<!doctype html><html><head></head><body>Demo</body></html>");

    const part = data => Buffer.from(JSON.stringify(data)).toString("base64url");
    const claims = { sub: "client:" + client, client_id: client, prj: project.id, exp: Math.floor(Date.now() / 1000) + 900,
      scope: (mode === "propose" ? "access:propose" : "access:manage") + " content playlists" };
    const session = [part({ typ: "at+jwt" }), part(claims), "fixture"].join(".");
    const used = new Set();
    let issued = 0, declared, uploaded = false, committed = false, moved = false;
    const server = createServer(async (req, res) => {
      const url = new URL(req.url, origin);
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      function send(data, status = 200) {
        res.writeHead(status, { "content-type": "application/json", "cache-control": "private, no-store" });
        res.end(JSON.stringify(data));
      }
      try {
        switch (req.method + " " + url.pathname) {
          case "GET /oidc":
            assert.equal(url.searchParams.get("audience"), origin);
            return send({ value: "fixture-" + ++issued });
          case "GET /.well-known/oauth-authorization-server":
            return send({ issuer: origin, token_endpoint: origin + "/oauth/token" });
          case "POST /oauth/token": {
            const fields = new URLSearchParams(body.toString());
            assert.equal(fields.get("grant_type"), "client_credentials");
            if (promote) {
              assert.equal(fields.get("client_assertion"), "fixture-" + issued);
              assert.ok(!used.has(issued), "the job reused an assertion");
              used.add(issued);
            } else {
              assert.ok(req.headers.authorization?.startsWith("Basic "));
            }
            return send({ token_type: "Bearer", access_token: session, expires_in: 900 });
          }
          case "GET /api/project":
            return send(project);
          case "GET /api/capabilities":
            return send({ application_compressed_bytes: 104857600, application_expanded_bytes: 262144000,
              application_file_bytes: 33554432, application_file_count: 5000, application_path_bytes: 255, application_path_depth: 16 });
          case "POST /api/applications/" + app + "/uploads":
            declared = JSON.parse(body);
            return send({ application_id: app, release_id: release, id: op, operation: { id: op, state: "pending" },
              method: "PUT", headers: { "content-type": "application/gzip" }, upload_url: origin + "/archive",
              expires_at: new Date(Date.now() + 120_000).toISOString() }, 201);
          case "PUT /archive":
            assert.equal(createHash("sha256").update(body).digest("hex"), declared.sha256);
            assert.ok(gunzipSync(body).includes("_screenrig/runtime.js"));
            uploaded = true;
            return send({});
          case "POST /api/applications/uploads/" + op + "/commit":
            assert.ok(uploaded);
            assert.equal(JSON.parse(body).sha256, declared.sha256);
            committed = true;
            return send({ id: op, state: "pending" }, 202);
          case "GET /api/operations/" + op:
            assert.ok(committed);
            return send({ id: op, state: "succeeded" });
          case "POST /api/applications/" + app + "/releases/" + release + "/use":
            assert.equal(JSON.parse(body).dry_run, false);
            moved = true;
            return send({ release_id: release, dry_run: false, already: 0, screens: refused ? 2 : 1, playlists: refused ? [
              { playlist_id: "pl_one", playlist_name: "Lobby", placements: 1, screen_count: 1, outcome: "applied", revision: 2 },
              { playlist_id: "pl_two", playlist_name: "Cafe", placements: 1, screen_count: 1, outcome: "refused",
                problem: { code: "pending_review", detail: "The playlist is awaiting review." } },
            ] : [{ playlist_id: "pl_two", playlist_name: "Cafe", placements: 1, screen_count: 1, outcome: "proposed", review_id: "rev_one" }] });
          default:
            assert.fail("unexpected request " + req.method + " " + url.pathname);
        }
      } catch (error) {
        send({ code: "bad_request", detail: error.message }, 400);
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    const origin = "http://localhost:" + server.address().port;
    const output = join(root, "output");
    const child = spawn("bash", ["publish.sh"], { env: {
      PATH: process.env.PATH, HOME: root, RUNNER_TEMP: root, GITHUB_ACTION_PATH: process.cwd(),
      GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: join(root, "summary"),
      INPUT_API_URL: origin, INPUT_CLIENT_ID: client, INPUT_APP: app, INPUT_PATH: directory, INPUT_PROMOTE: String(promote),
      ...(promote ? { ACTIONS_ID_TOKEN_REQUEST_URL: origin + "/oidc?job=1", ACTIONS_ID_TOKEN_REQUEST_TOKEN: "fixture" }
        : { INPUT_CLIENT_SECRET: "fixture" }),
    } });
    let log = "";
    for (const stream of [child.stdout, child.stderr]) stream.on("data", chunk => { log += chunk; });
    const [status] = await once(child, "close");
    assert.equal(status, refused ? 1 : 0, log.replace(/^::add-mask::.*$/gm, ""));
    assert.ok(committed);
    assert.equal(moved, promote);
    assert.equal(used.size, promote ? 2 : 0);
    const outputs = Object.fromEntries((await readFile(output, "utf8")).trim().split("\n").map(line => line.split("=")));
    assert.deepEqual(outputs, { "release-id": release, "operation-state": "succeeded",
      ...(promote ? { "playlists-moved": refused ? "1" : "0", "playlists-proposed": refused ? "0" : "1" } : {}) });
    if (refused) assert.match(log, /pl_two: pending_review/);
    if (mode === "propose") assert.match(log, /pl_two \(review rev_one\)/);
    assert.ok(!(await readdir(root)).some(name => name.startsWith("screenrig.")));
  });
}
