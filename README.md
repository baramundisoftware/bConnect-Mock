# bConnect-Mock

[![tests](https://img.shields.io/badge/tests-passing-brightgreen)](tests/README.md)

A mock server for the **baramundi bConnect REST API**. Use it to develop and test integrations with baramundi Management Suite (bMS) without needing a real bMS server.

> **This is a development and testing tool — not for production use.**
>
> **Not an official baramundi product** and not covered by baramundi Support — see [Support](#support).

---

## What You Need

- **Node.js 22.23.4 or later** ([download](https://nodejs.org/)) — or use Docker
- No baramundi server required — that's the point of a mock

---

## Getting Started

### Step 1: Install

The quickest way is the npm package (Node.js 22.23.4 or later). Nothing to clone or build:

```bash
npx @baramundi/bconnect-mock                 # start without installing
npm install -g @baramundi/bconnect-mock      # or install the command `bconnect-mock`
```

To work on the mock itself, or to run it from source:

```bash
git clone https://github.com/baramundisoftware/bConnect-Mock.git
cd bConnect-Mock
npm ci
npm run build
```

The npm package is published from version 0.13.0 on and carries an npm provenance statement that links it to the GitHub Actions build of its release tag.

> **Releases & images**: tagged versions and notes are on the [Releases page](https://github.com/baramundisoftware/bConnect-Mock/releases); prebuilt multi-arch Docker images are in [Packages](https://github.com/orgs/baramundisoftware/packages?repo_name=bConnect-Mock) (see [Docker](#docker) below).

### Step 2: Start the Mock Server

```bash
# Start with realistic test data (10-20 endpoints per type)
BCONNECT_PROFILE=standard-readonly npx @baramundi/bconnect-mock

# the same from a clone
BCONNECT_PROFILE=standard-readonly npm start
```

You should see:

```text
[bconnect-mock] Server started
[bconnect-mock]   Profile:     standard-readonly
[bconnect-mock]   BMS version: 25r2
[bconnect-mock]   Listening:   http://0.0.0.0:3433
```

All settings are environment variables (see [Configuration](#configuration)); they work the same for `npx`, `bconnect-mock`, `npm start` and Docker. The examples below use `npm start`; with the npm package, write `npx @baramundi/bconnect-mock` instead.

### Step 3: Verify It Works

```bash
curl http://localhost:3433/health
# {"status":"ok", ...}

curl http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints
# Returns a JSON array of mock Windows endpoints
```

### Step 4: Explore the API

Open the interactive API explorer in your browser:

**http://localhost:3433/api-docs**

This shows all available endpoints with try-it-out functionality.

---

## When to Use Which Profile

| Profile | What's in it | Use case |
|---------|-------------|----------|
| `minimal-readonly` | 2 endpoints, read-only | Fast unit tests, CI pipelines |
| `minimal-readwrite` | 2 endpoints, full CRUD | Testing create/update/delete operations |
| `standard-readonly` | 10-20 endpoints per type, read-only | Integration tests, demos |
| `standard-readwrite` | 10-20 endpoints per type, full CRUD | Full integration testing with writes |
| `largescale-readonly` | 70,000+ endpoints, read-only | Performance and load testing |
| `largescale-readwrite` | 70,000+ endpoints, full CRUD | Performance and load testing with writes |

Set the profile via environment variable:

```bash
BCONNECT_PROFILE=standard-readwrite npm start
```

---

## Docker

Prebuilt multi-arch (`linux/amd64` + `linux/arm64`) images are published to the
GitHub Container Registry — browse them on the
[Packages page](https://github.com/orgs/baramundisoftware/packages?repo_name=bConnect-Mock).
Image tags mirror the [Releases](https://github.com/baramundisoftware/bConnect-Mock/releases)
(`0.13.0`, `0.13`, `0`, `latest`).

The image is **public**. `docker pull` works without logging in to `ghcr.io`.

```bash
# Run the published image
docker run -p 3433:3433 -e BCONNECT_PROFILE=standard-readonly \
  ghcr.io/baramundisoftware/bconnect-mock:latest

# Quick start from a clone (docker compose)
docker compose up

# Custom profile and bMS version
PROFILE=standard-readwrite BMS_VERSION=26r1 docker compose up

# Or build locally
docker build -t bconnect-mock .
docker run -p 3433:3433 -e BCONNECT_PROFILE=standard-readonly bconnect-mock
```

Verify: `curl http://localhost:3433/health`

---

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `BCONNECT_PROFILE` | `standard-readonly` | Data profile (see table above) |
| `PORT` | `3433` | HTTP port |
| `BCONNECT_BMS_VERSION` | `25r2` | bMS version to simulate: `25r2`, `26r1` or `26r2` |
| `LOG_LEVEL` | `info` | Logging: `debug` or `info` |
| `RATE_LIMIT_ENABLED` | `true` | Rate limiting (100 req/min per IP) |
| `RATE_LIMIT_MAX` | `100` | Max requests per window |
| `ALLOWED_ORIGINS` | `*` | CORS allowed origins |
| `REQUIRE_API_KEY` | — | If set, write operations require `X-Api-Key` header |
| `BCONNECT_MODULE_ROUTING` | `strict` | `strict`: like a real bMS, each route answers only under its module prefix; `lenient`: any prefix or none (pre-0.4 behaviour). See [Module prefixes](#module-prefixes) |
| `BCONNECT_PATCH_CONTENT_TYPE` | `strict` | `strict`: like a real bMS, PATCH accepts only `Content-Type: application/json-patch+json` and answers anything else with 415; `lenient`: `application/json` is accepted too (behaviour up to 0.12). See [Error answers](#error-answers) |
| `BCONNECT_MANAGEMENT_SERVER_VERSION` | — | Overrides the `version` of `GET …/ManagementServer` (default: `25.2.0.0` for 25R2, `26.1.161.0` for 26R1, `26.2.147.11` for 26R2), to test clients with an unknown version |

### bMS Version Support

- **25R2 mode** (default): 172 routes covering all standard bConnect V2.0 endpoints
- **26R1 mode**: 264 routes — adds Compliance, Universal Dynamic Groups, Bundles, and more
- **26R2 mode**: everything since 26R1, answered with the 26R2 spec's fields and values (e.g. network endpoints with `deviceInfo` instead of the inventory fields 26R2 removed, AD object types `ADUser`/`ADGroup`, no `CloudConnectors`), plus the routes 26R2 added: thresholds of universal dynamic groups, API key management (`POST`/`GET`/`PATCH`/`DELETE …/ApiKeys`, the secret answered once) and the Intune remote actions on co-managed Windows endpoints

```bash
# 25R2 (default)
npx @baramundi/bconnect-mock

# 26R1
BCONNECT_BMS_VERSION=26r1 npx @baramundi/bconnect-mock

# 26R2
BCONNECT_BMS_VERSION=26r2 npx @baramundi/bconnect-mock
```

---

## API Usage Examples

### List Endpoints

```bash
curl http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints
curl http://localhost:3433/bconnect/endpoints/v2.0/LinuxEndpoints
curl http://localhost:3433/bconnect/endpoints/v2.0/AndroidEndpoints
```

### Search and Filter

```bash
# Search by name
curl "http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints?SearchQuery=NYC"

# Sort
curl "http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints?OrderBy=DisplayName%20asc"

# Paginate
curl "http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints?PageSize=5&Page=0"

# Combine
curl "http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints?SearchQuery=NYC&OrderBy=DisplayName%20asc&PageSize=5&Page=0"
```

### Create, Update, Delete (readwrite profiles only)

```bash
# Create
curl -X POST http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints \
  -H "Content-Type: application/json" \
  -d '{"displayName": "NEW-ENDPOINT", "primaryUser": "jdoe"}'

# Update
curl -X PATCH http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints/<guid> \
  -H "Content-Type: application/json" \
  -d '{"displayName": "UPDATED-NAME"}'

# Delete
curl -X DELETE http://localhost:3433/bconnect/endpoints/v2.0/WindowsEndpoints/<guid>

# Reset all data back to initial state
curl -X POST http://localhost:3433/api/reset
```

### Module prefixes

Like a real bMS, the mock answers each route only under the module that owns it in the
bConnect spec of the selected version: `/bconnect/<module>/v2.0/...`, for example
`/bconnect/endpoints/v2.0/WindowsEndpoints` or `/bconnect/compliance/v2.0/Rules`
(`/bconnect` itself is optional).

Rejected requests get the same status, content type and body as from a live bMS (26R1,
checked 2026-10-07):

| Request | Result |
|---|---|
| `/bconnect/endpoints/v2.0/WindowsEndpoints` | 200 |
| `/v2.0/WindowsEndpoints` or `/bconnect/v2.0/WindowsEndpoints` (no module) | 404 `application/json`: `{"Message":"No HTTP resource was found that matches the request URI '…'."}` |
| `/bconnect/nonsense/v2.0/Endpoints` (unknown module) | 400 `text/plain`: "The request URI is invalid. Route data could not be determined. …" |
| `/bconnect/jobs/v2.0/WindowsEndpoints` (module doesn't own the route), or a route the spec doesn't declare | 404 `application/problem+json`: `{"type":"https://httpstatuses.io/404","title":"Not Found","status":404,"traceId":"…"}` |
| A method the spec doesn't declare | 405 `application/problem+json`, with `Allow` |

### Error answers

Other errors also come in the live bMS's shape (checked on 26R1, 2026-10-07):

| Case | Result |
|---|---|
| Unknown ID | 404 `application/problem+json`, title `Object [<id>] not found or not visible due to missing rights.` |
| ID that isn't a GUID | 400 `application/json` `{"title":"One or more validation errors occurred.","errors":{"id":["The value 'x' is not valid."]},…}`, with the spec's parameter name |
| Invalid JSON, or a required field missing | 400 with `errors` per field (`$`, and the body parameter, e.g. `logicalGroup`) |
| No login (with `REQUIRE_API_KEY` / `REQUIRE_BASIC_AUTH`) | 401 `application/problem+json`, no `WWW-Authenticate` header |
| PATCH whose `Content-Type` isn't `application/json-patch+json` (e.g. `application/json`, or none; a `charset` parameter is fine) | 415 `application/problem+json`, title `Unsupported Media Type`; checked after login, before the ID lookup |
| PATCH on the built-in root folder of a folder tree (`[Job Management]`, `[operating systems]`, `[Asset Stock]`, `[AssetTypes]`, `Software bundles`) | 400 `application/problem+json`, title `Root <kind> folder can not be edited.` |
| PATCH on the top logical group (the one below `[environment]`) | 500 `application/problem+json`, title `Internal Server Error`, as a live bMS answers it |
| Other errors (403 read-only, 500, …) | problem details: `type`, `title`, `status`, `traceId` |

A live bMS explains none of these. The mock puts its explanation in the
`X-BConnect-Mock-Reason` response header and in its request log, e.g.
`unknown module "nonsense" for bMS 26r1` or `Job definition not found`.

Set `BCONNECT_MODULE_ROUTING=lenient` to accept any module prefix, or none, as in 0.3.x.
Set `BCONNECT_PATCH_CONTENT_TYPE=lenient` to accept `application/json` on PATCH, as up to 0.12.

### Query Parameters

| Parameter | Description | Example |
|-----------|-------------|---------|
| `SearchQuery` | Filter by name (substring match) | `?SearchQuery=NYC` |
| `OrderBy` | Sort results | `?OrderBy=DisplayName asc` |
| `PageSize` | Items per page: 20 by default, at most 1000 (larger values are capped, as on a live bMS) | `?PageSize=50` |
| `Page` | Page number (zero-based) | `?Page=2` |

Lists answer with the spec's paged envelope, as a live bMS does:

```json
{ "currentPage": 0, "pageSize": 5, "totalPages": 2, "totalItems": 10,
  "hasPreviousPage": false, "hasNextPage": true, "data": [ … ] }
```

---

## Using with Other Projects

bConnect-Mock is designed as a test backend for:

| Consumer | Recommended Profile | Default Port |
|----------|-------------------|--------------|
| [bConnect-MCP](https://github.com/baramundisoftware/bConnect-MCP) | `standard-readwrite` | 3433 |
| [n8n-bConnect-connector](https://github.com/baramundisoftware/n8n-bConnect-connector) | `standard-readwrite` | 8765 |

Point your consumer's `BCONNECT_BASE_URL` at the mock instead of a real bMS:

```env
BCONNECT_BASE_URL=http://localhost:3433/bconnect
```

See [docs/INTEGRATION-GUIDE.md](docs/INTEGRATION-GUIDE.md) for detailed setup per consumer.

---

## Programmatic Usage

```typescript
import { createApp } from 'bconnect-mock';
import { ProfileMode, BmsVersion } from 'bconnect-mock';

const app = createApp(ProfileMode.STANDARD_READONLY, BmsVersion.BMS_25R2);
const server = app.listen(3433);
```

---

## Development

```bash
npm install      # Install dependencies
npm run dev      # Start in watch mode
npm run build    # Compile TypeScript
npm test         # Run tests
npm run lint     # Lint
npm run format   # Format code
```

---

## Security & Limitations

> **This is a testing tool. Do not expose it to the public internet.**

| What it does NOT provide | Why |
|--------------------------|-----|
| Authentication | The real bConnect uses Windows Auth (Kerberos/NTLM) — cannot be meaningfully mocked |
| HTTPS / TLS | Test data only — no real credentials in transit |
| Persistent storage | All data is in-memory, resets on restart |

What it DOES provide:
- Rate limiting (configurable, on by default)
- CORS configuration
- HTTP security headers
- Input validation (Zod schemas)
- Error sanitization (no stack traces or internal paths in responses)

---

## Documentation

- [Integration Guide](docs/INTEGRATION-GUIDE.md) — setup for bConnect-MCP, n8n connector
- [Troubleshooting](docs/TROUBLESHOOTING.md) — common issues and solutions
- [Changelog](CHANGELOG.md) — version history
- **API Reference** — start the server and open http://localhost:3433/api-docs (Swagger UI)

---

## License

MIT — see [LICENSE](LICENSE).

## Support

> **Not an official baramundi product.** This is a testing/mock tool provided
> **as-is** under the MIT license (see [LICENSE](LICENSE)). It is **not covered by
> baramundi support, maintenance, or SLAs**. It aims to match the bConnect API but
> is not guaranteed to behave exactly like a real bMS. Please do **not** contact
> baramundi Support for this tool — use the GitHub issues below.

- **Issues & questions (this tool)**: https://github.com/baramundisoftware/bConnect-Mock/issues
- **bConnect API reference** (official baramundi docs, for the real API): https://docs.baramundi.com/api/bconnect/
