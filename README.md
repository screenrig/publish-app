# Publish to screenRIG

A GitHub Action that publishes a new release of a [screenRIG](https://screenrig.ai) web app from your workflow.

It signs in with a **GitHub trust**, so there is no secret to store. It uploads the built app as a new release and waits until the release is ready. With `promote: true`, it also moves every playlist that shows the app to the new release.

## Set up once

1. Create the web app once with the screenRIG CLI (`screenrig app upload ./dist --name "Lobby board"`) and keep its `app_…` id.
2. In the screenRIG dashboard, open the web app, choose the **GitHub** tab and **Connect a repository**. Enter `owner/repo` and the branch (or a GitHub deployment environment) that publishes. Copy the trust's `scl_…` id.

## Workflow

```yaml
name: Publish to screenRIG
on:
  push:
    branches: [main]

jobs:
  publish:
    runs-on: ubuntu-24.04
    permissions:
      id-token: write   # the GitHub trust signs in with this job's OIDC token
      contents: read
    steps:
      - uses: actions/checkout@<sha>
      - run: npm ci && npm run build
      - uses: screenrig/publish-app@v1
        with:
          client-id: scl_…
          app: app_…
          path: dist
          promote: true
```

## Inputs

| Input | Required | Default | |
| --- | --- | --- | --- |
| `client-id` | yes | | The GitHub trust's id (`scl_…`) from the web app's **GitHub** tab. |
| `app` | yes | | The web app's id (`app_…`). |
| `path` | yes | | The built static directory. |
| `promote` | no | `false` | `true` moves every playlist that shows the app to the new release. If the trust is at Propose, each move is sent to Reviews instead, where a person approves it. |
| `client-secret` | no | | A service client's secret, from a repository secret, to sign in without a GitHub trust. |
| `api-url` | no | `https://api.screenrig.ai` | The screenRIG API origin. |

## Outputs

| Output | |
| --- | --- |
| `release-id` | The new release (`rel_…`). |
| `operation-state` | `succeeded` once the release is ready. |
| `playlists-moved` | With `promote`, the playlists moved to the release. |
| `playlists-proposed` | With `promote` at Propose, the moves sent to Reviews. |

## What the trust may do

A GitHub trust accepts tokens only from its own repository and branch or environment. Each token is accepted once. It can read its app, publish releases of it, and move playlists onto those releases. Every other request is refused.

The trust is bound to the repository's id the first time it is used, so a repository deleted and recreated under the same name is not trusted.

An organization with an IP allowlist accepts the job only from an allowed address. Run the job on a self-hosted runner in your network.

## Runners and versions

The action runs on Linux and macOS runners, x64 or arm64. It runs the screenRIG CLI in `cli/`, which is pinned with each release of this action. It uses the runner's Node when that is 22.24.0+, 24.24.0+ or 26.15.0+ (excluding 23.x and 25.x), the releases with Node's December 2026 security fixes. Otherwise it downloads Node 24.24.0 into the job's temporary directory and checks it against a pinned checksum, so the job's own `PATH` is left as it was.

## License

Apache-2.0. See [LICENSE](LICENSE).
