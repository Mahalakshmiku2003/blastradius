# Code0 Development Log

I used the Code0 VS Code extension for debugging, integrating the frontend and backend, and checking edge cases. I treated its output as a draft: I read it, ran it, checked it against tests or by hand, and corrected what was wrong.


## Tasks where I used Code0

1. **Fixing ESLint errors across server and client**
   - **What I asked:** Find why `npm run lint` failed on `broken.js` in test fixtures and on `FormData` and JSX imports in the client.
   - **What it produced:** Updated `server/eslint.config.js` to ignore `tests/fixtures/**`, and updated `client/eslint.config.js` to add `FormData` as a global and `varsIgnorePattern: '^[A-Z]'` for JSX components.
   - **What I verified myself:** Ran `npm run lint:all` from the repo root.
   - **Outcome:** Both server and client linters passed with 0 errors.

2. **Debugging TypeScript cast parsing in `parser.service.js`**
   - **What I asked:** Why could a plain `.ts` file with `<string>raw` fail to parse when `['jsx', 'typescript']` is enabled?
   - **What it produced:** A helper `getPluginsForFile(filePath)` that picks `['typescript']` for `.ts/.mts/.cts`, `['typescript', 'jsx']` for `.tsx`, and `['jsx']` for `.js/.jsx/.mjs/.cjs`.
   - **What I verified myself:** Added unit tests in `parser.test.js` for `<string>raw` casts, generic arrows, `.tsx`, and `.js` with JSX, and ran `vitest`.
   - **Outcome:** All 11 parser tests passed without misreading TypeScript casts as JSX.

3. **Fixing `express-rate-limit` deprecation warning**
   - **What I asked:** Why did Vitest print `[WRN_ERL_DEPRECATED_DEFAULT_EXPORT]` after adding rate limiting to `POST /api/scans/:id/analyses`?
   - **What it produced:** Changed `import rateLimit from 'express-rate-limit'` to `import { rateLimit } from 'express-rate-limit'` in `server/src/middleware/rateLimit.js`.
   - **What I verified myself:** Re-ran `vitest` and `eslint` in `server/`.
   - **Outcome:** All 49 unit and health tests passed with no deprecation warnings.

4. **Integrating UploadPage and ScanPage with the backend API**
   - **What I asked:** Wire `UploadPage` (`POST /api/scans`, `GET /api/scans`, `DELETE /api/scans/:id`) and `ScanPage` (`GET /api/scans/:id`, `GET /api/scans/:id/impact`, `POST /api/scans/:id/analyses`) using Axios hooks.
   - **What it produced:** `useScans.js` and `useScanDetail.js` hooks with loading/error states, `FormData` upload with stripped `webkitRelativePath`s, and React Flow graph highlighting.
   - **What I verified myself:** Ran `npm run lint` and `npm run build` in `client/`, and checked the health banner and upload flow against `sample-project/`.
   - **Outcome:** Client linted cleanly and built with Vite; frontend and backend connected and exchanged scan/impact data as expected.
