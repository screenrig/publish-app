# Publish to screenRIG

A GitHub Action that publishes a new release of a [screenRIG](https://screenrig.ai) web app from your workflow.

It signs in with a **GitHub trust**, so there is no secret to store. It uploads the built app and waits until the release is ready. With `promote: true`, it moves playlists to that release or sends the moves for review, depending on the trust's access.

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
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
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

If a playlist refuses the move, the step fails and names the playlist. The published release and any moves that succeeded stay in place.

## What the trust may do

A GitHub trust accepts each GitHub token once, from the connected repository and branch, tag or environment. The CLI reads the project and upload limits. The trust can read the connected app and its releases, publish new releases, follow its uploads, request playlist moves and read reviews it proposed.

The trust is bound to the repository's id the first time it is used, so a repository deleted and recreated under the same name is not trusted.

An organization with an IP allowlist accepts the job only from an allowed address. Run the job on a self-hosted runner in your network.

## Runners and versions

The action runs on Linux and macOS runners, x64 or arm64. Each release includes the screenRIG CLI. [`cli/RELEASE`](cli/RELEASE) records its version, source and archive checksum.

The action uses the runner's Node.js 22.24.0+, 24.24.0+ or 26.15.0+ (excluding 23.x and 25.x). Otherwise it downloads Node.js 24.24.0 into the job's temporary directory and verifies its checksum. The job's `PATH` stays unchanged.

## License

Apache-2.0. See [LICENSE](LICENSE).
