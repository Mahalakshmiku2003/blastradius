# Known Limitations

1. **Dynamic Imports & Computed `require()`**
   - Only static string literal specifiers (`import('./a')`, `require('./a')`) are extracted.
   - Computed expressions such as `require(name)` or template literals with variables (`import(\`./dir/\${file}\`)`) are intentionally ignored.

2. **Path Aliases & `tsconfig.json` `paths`**
   - The resolver only resolves relative paths (`./`, `../`) and treats non-relative specifiers as external npm packages.
   - Custom bundler aliases (`@/components/...`) and TypeScript `baseUrl` / `paths` mappings are not resolved as internal edges.

3. **Monorepos & Workspace Packages**
   - Cross-package imports within a monorepo (e.g. `@myorg/shared`) are classified as external packages rather than linked across workspace folders.

4. **Upload & File Limits**
   - Uploads are capped at **300 files** and **200 KB per file** in memory (`multer.memoryStorage()`). Larger repositories or generated bundle files must be excluded or split.

5. **No Authentication or Multi-Tenancy**
   - All scans and analyses are stored in a shared MongoDB database with no user accounts, login, or per-user access control.
   - Rate limiting (`express-rate-limit`, 30 requests / 15 min per IP) is applied to `POST /api/scans/:id/analyses` to protect LLM quota.
