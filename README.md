# BlastRadius

> Upload a JavaScript/TypeScript project, see its dependency graph, and find out what could break **before** you change a file.



---

## Table of Contents

1. [The Problem](#the-problem)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Architecture](#architecture)
5. [Setup](#setup)
6. [Running the App](#running-the-app)
7. [API Reference](#api-reference)
8. [Testing](#testing)
9. [Screenshots](#screenshots)
10. [AI Development Experience (Code0)](#ai-development-experience-code0)
11. [Known Limitations](#known-limitations)

---

## The Problem

Developers often change a file without knowing what depends on it. In a growing codebase, a single edit can quietly break many other modules, and the only way to find out is usually to run everything and hope.

**BlastRadius** reads a project's `import` statements, builds a dependency graph, and calculates the **blast radius** of any file: every file that directly or indirectly depends on it. An LLM then explains the impact in plain language, using only the facts the code computed.

## Features

- **Folder upload** for `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs` and `.cjs` files
- **AST-based import parsing**: ES imports, re-exports, `require()` and dynamic `import()`
- **Interactive dependency graph** built with React Flow
- **Blast radius on click**: direct and transitive dependents, with depth
- **Risk level** (low / medium / high) based on the share of files affected
- **Circular dependency detection**
- **AI impact explanation**: summary, affected areas, tests to run, suggestions
- **Rule-based fallback** when the AI is unavailable, so the feature never fails
- **Saved scans and analysis history**
- **Validation, rate limiting and centralized error handling** across the API

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), React Router, React Flow, Axios |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Parsing | `@babel/parser`, `@babel/traverse` |
| Validation | Zod |
| AI | [provider and model, e.g. Google Gemini] |
| Testing | Vitest, Supertest, mongodb-memory-server |
| Tooling | ESLint, Prettier, express-rate-limit |

## Architecture

```mermaid
flowchart LR
  U[User] --> C[React client]
  C -->|multipart upload| R[Express routes]
  R --> M[Middleware: upload, validation, rate limit]
  M --> CT[Controllers]
  CT --> S[Services]
  S --> P[Parser]
  S --> RS[Resolver]
  S --> G[Graph: BFS, cycles, risk]
  S --> AI[AI service]
  AI -->|HTTPS| LLM[LLM API]
  AI -.->|on failure| FB[Rule-based fallback]
  S --> DB[(MongoDB)]
```

**How a scan works**

1. The user uploads a folder. The server sanitizes every path and keeps only supported files.
2. Each file is parsed into an AST and its import specifiers are extracted.
3. Each specifier is resolved to a project file or an external package, or marked unresolved.
4. The nodes and edges form a graph, which is checked for cycles and saved.

**How an impact analysis works**

1. The user clicks a file. The server reverses the edges and runs a breadth-first search from that file, tracking depth and visited files.
2. The affected count gives the risk level.
3. The computed result goes to the LLM, which explains it. The response is validated, and any file the model mentions that is not in the computed result is discarded.
4. If the LLM fails, times out, or returns invalid output, a rule-based summary is returned instead.

**Design decisions**

- Layered backend: routes → controllers → services → models. Controllers stay thin.
- Core logic (parser, resolver, graph) is written as pure functions, so it is easy to unit test.
- The blast radius is computed by code, never by the LLM. The LLM only explains.
- The graph is stored inside the scan document because nodes and edges are always read together.

**Project structure**

```
blastradius/
├── server/
│   ├── src/
│   │   ├── config/        # env validation, DB connection
│   │   ├── models/        # Scan, Analysis
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/      # parser, resolver, graph, scan, ai
│   │   ├── middleware/    # upload, validation, rate limit, error handler
│   │   └── validators/    # Zod schemas
│   └── tests/             # unit, api, fixtures
├── client/
│   └── src/               # api, components, pages, hooks
└── docs/                  # screenshots
```

## Setup

**Prerequisites:** Node.js 18+, a MongoDB Atlas cluster (or a local MongoDB), and optionally an LLM API key.

```bash
git clone https://github.com/[your-username]/blastradius.git
cd blastradius

# Backend
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env

# Frontend
cd ../client
npm install
cp .env.example .env
```

**`server/.env`**

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/blastradius
CLIENT_URL=http://localhost:5173
LLM_API_KEY=          # optional: without it the app uses the fallback summary
LLM_MODEL=[model name]
```

**`client/.env`**

```env
VITE_API_URL=http://localhost:5000/api
```

> If you use MongoDB Atlas, add your IP address under **Network Access**, or the server cannot connect.

## Running the App

Use two terminals:

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev

# Terminal 2: client on http://localhost:5173
cd client
npm run dev
```

Open `http://localhost:5173`. To try it quickly, upload the bundled sample project at `server/tests/fixtures/sample-project`.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/scans` | Upload files, build and save a graph |
| `GET` | `/api/scans` | List saved scans |
| `GET` | `/api/scans/:id` | Get one scan with its graph |
| `DELETE` | `/api/scans/:id` | Delete a scan and its analyses |
| `GET` | `/api/scans/:id/impact?file=` | Deterministic blast radius and risk |
| `POST` | `/api/scans/:id/analyses` | AI (or fallback) impact explanation, rate limited |
| `GET` | `/api/scans/:id/analyses` | List saved analyses for a scan |

**Errors** use one consistent shape and appropriate status codes: `400` for validation, `404` for missing resources, `429` when rate limited, and `500` for unexpected errors with no stack trace exposed in production.

## Testing

```bash
# Backend tests and lint
cd server
npm test
npm run lint

# Client lint and production build
cd ../client
npm run lint
npm run build
```

**Automated tests** ([X] passing)

- **Unit:** import parser, import resolver, graph building, blast radius (chain, diamond, cycle, isolated file, unknown file), cycle detection, and risk thresholds including the exact boundaries
- **API (Supertest + in-memory MongoDB):** upload success and failure cases, invalid IDs, 404s, the impact endpoint, AI success, hallucinated-file filtering, and the fallback paths for timeout, invalid JSON and a missing API key (the LLM is mocked, so tests never hit the network)
- **Fixture project:** a small sample with a known expected result for every case (chain, diamond, cycle, `index.js` re-export, external import, isolated file, syntax error)

**Manual checklist**

| Workflow | Expected result |
|---|---|
| Upload the sample project | Graph appears, counts match the fixture |
| Click a file | Dependents are highlighted, risk badge and lists shown |
| Click **Explain impact** | AI summary appears, labelled "AI generated" or "Fallback" |
| Remove `LLM_API_KEY` and explain | Fallback summary returned, no error |
| Upload with no files, or only unsupported files | Clear error message |
| Upload a file with a syntax error | Scan succeeds, file listed as skipped |
| Delete a scan | Scan and its analyses are removed |

**Bugs found and fixed during development**

- **TypeScript casts misread as JSX:** in plain `.ts` files, `<string>value` casts failed to parse when the JSX plugin was always enabled. Fixed by choosing Babel plugins per file extension, with regression tests.
- **Rate-limit deprecation warning:** `express-rate-limit` printed a deprecation warning for its default export. Fixed by switching to the named `rateLimit` import.
- **Lint failures:** the intentionally broken fixture file and browser globals such as `FormData` failed ESLint. Fixed by ignoring the fixtures folder and configuring globals.

## Screenshots

| Upload | Dependency graph | Impact and AI explanation |
|---|---|---|
| ![Upload page](docs/upload.png) | ![Graph](docs/graph.png) | ![Impact panel](docs/impact.png) |

[Optional: add a short GIF or video link showing upload → click → explain.]

## AI Development Experience (Code0)

I used the **Code0** VS Code extension for debugging, integrating the frontend with the backend, and checking edge cases. I treated its output as a draft: I read it, ran it, checked it against tests or by hand, and corrected what was wrong. [If you also used another assistant such as Antigravity for parts of the build, say so here in one sentence, or delete this bracket.]

### Tasks where I used Code0

#### 1. Fixing ESLint errors across server and client

- **What I asked:** Why `npm run lint` failed on the intentionally broken `broken.js` fixture, and on `FormData` and JSX component imports in the client.
- **What it produced:** An ignore rule for `tests/fixtures/**` in `server/eslint.config.js`, plus `FormData` as a global and a `varsIgnorePattern: '^[A-Z]'` rule for JSX components in `client/eslint.config.js`.
- **What I verified myself:** Ran `npm run lint:all` from the repo root.
- **Outcome:** Both linters pass with 0 errors, and the broken fixture is still available for the parser's syntax-error tests.

#### 2. Debugging TypeScript cast parsing in the parser

- **What I asked:** Why a plain `.ts` file containing `<string>raw` can fail to parse when the `['jsx', 'typescript']` plugins are enabled.
- **What it produced:** A `getPluginsForFile(filePath)` helper that picks `['typescript']` for `.ts/.mts/.cts`, `['typescript', 'jsx']` for `.tsx`, and `['jsx']` for `.js/.jsx/.mjs/.cjs`.
- **What I verified myself:** Added unit tests for `<string>raw` casts, generic arrow functions, `.tsx` and `.js` with JSX, then ran Vitest.
- **Outcome:** All 11 parser tests pass, and TypeScript casts are no longer misread as JSX.

#### 3. Fixing the `express-rate-limit` deprecation warning

- **What I asked:** Why Vitest printed `WRN_ERL_DEPRECATED_DEFAULT_EXPORT` after I added rate limiting to `POST /api/scans/:id/analyses`.
- **What it produced:** A change from `import rateLimit from 'express-rate-limit'` to `import { rateLimit } from 'express-rate-limit'` in `server/src/middleware/rateLimit.js`.
- **What I verified myself:** Re-ran Vitest and ESLint in `server/`.
- **Outcome:** All 49 unit and health tests pass with no deprecation warnings.

#### 4. Integrating the upload and scan pages with the backend API

- **What I asked:** Connect `UploadPage` (`POST /api/scans`, `GET /api/scans`, `DELETE /api/scans/:id`) and `ScanPage` (`GET /api/scans/:id`, `GET /api/scans/:id/impact`, `POST /api/scans/:id/analyses`) using Axios hooks.
- **What it produced:** `useScans.js` and `useScanDetail.js` hooks with loading and error states, `FormData` upload with the top-level folder name stripped from each `webkitRelativePath`, and React Flow graph highlighting.
- **What I verified myself:** Ran `npm run lint` and `npm run build` in `client/`, then checked the health banner and the full upload flow using the `sample-project` fixture.
- **Outcome:** The client lints cleanly and builds with Vite, and the frontend and backend exchange scan and impact data correctly.

## Known Limitations

- **Path aliases are not resolved** (e.g. `@/utils`, webpack or `tsconfig` `paths`). They are treated as external packages.
- **Dynamic imports and requires with non-literal arguments** (e.g. `require(name)`) are ignored, because they cannot be known statically.
- **Only JS/TS source files** are analyzed. CSS, JSON and asset imports are not tracked.
- **Monorepos and workspaces** are not supported.
- **Limits:** up to 300 files per scan and 200 KB per file.
- **Files with syntax errors** stay in the graph with no outgoing edges and are listed as skipped.
- **The risk level is a heuristic** (share of files affected), not a measure of how dangerous a change is.
- **Large graphs** become hard to read, and the layout is intentionally simple.
- **AI output can be imperfect.** It is validated and filtered, but it only sees the graph structure and import lines, not full source code, and it does not run any tests.
- **No authentication:** scans are visible to anyone using the instance.
- [Add anything else you actually found while testing]