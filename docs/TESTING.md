# Manual Test Checklist

Use `server/tests/fixtures/sample-project/` as the test folder unless noted otherwise.

## 1. Upload Workflow
- [ ] Open `http://localhost:5173` and verify the green **"Backend connected"** banner appears.
- [ ] Select `server/tests/fixtures/sample-project` via **Project Folder**.
- [ ] **Expected:** Scan Name auto-fills with `sample-project`, preview shows **10 valid JS/TS files selected**, and **Analyze Project** is enabled.
- [ ] Click **Analyze Project**.
- [ ] **Expected:** Loading spinner appears while uploading, then navigates to `/scans/<id>`.

## 2. View Dependency Graph
- [ ] On `/scans/<id>`, inspect the summary bar and React Flow graph.
- [ ] **Expected:** Summary shows **10** files, **8** edges, **1** cycle, **1** skipped (`broken.js`), and **0** unresolved.
- [ ] Hover over a node (e.g. `helper.js`).
- [ ] **Expected:** Tooltip shows full relative path `utils/helper.js`.
- [ ] Expand **Circular dependencies** and click `x.js → y.js → x.js`.
- [ ] **Expected:** `x.js` and `y.js` highlight in purple and their connecting edges animate.

## 3. Blast Radius & Impact
- [ ] Click node **`d.js`**.
- [ ] **Expected:** `d.js` is blue, `b.js` and `c.js` are amber (direct), `a.js` is red (transitive), and all other nodes are dimmed.
- [ ] **Expected:** Side panel shows **medium risk**, **3 / 10 files (30%)**, direct dependents `b.js` and `c.js`, and transitive list with depths (`b.js` depth 1, `c.js` depth 1, `a.js` depth 2).
- [ ] Click **`isolated.js`**.
- [ ] **Expected:** **low risk**, **0 / 10 files (0%)**, and `None` under direct/transitive dependents.

## 4. AI Explain (With `LLM_API_KEY`)
- [ ] Set a valid `LLM_API_KEY` in `server/.env` and restart the server.
- [ ] Select `d.js` and click **Explain impact**.
- [ ] **Expected:** Button disables and shows spinner while loading, then renders an analysis card labeled **AI generated** with summary, affected areas, tests to run, and suggestions.
- [ ] Reload the page and verify the analysis appears under **Past Analyses** (newest first).

## 5. Fallback Mode (No `LLM_API_KEY`)
- [ ] Clear `LLM_API_KEY=` in `server/.env` and restart the server.
- [ ] Select `d.js` and click **Explain impact**.
- [ ] **Expected:** Request still succeeds (HTTP 201) and renders a rule-based card labeled **Fallback (rule-based)** mentioning `3 file(s)` and direct dependents `b.js, c.js`.

## 6. Delete Scan
- [ ] Return to `/` via the **BlastRadius** header link.
- [ ] Click **Delete** on a scan and confirm the browser prompt.
- [ ] **Expected:** Scan disappears from **Previous Scans** and its `Analysis` documents are removed.

## 7. Error Cases
- [ ] Select a folder with only `.txt` or `.md` files on `/`.
- [ ] **Expected:** Upload is blocked with `"No valid JS/TS files found..."`.
- [ ] Visit `/scans/not-a-valid-id`.
- [ ] **Expected:** Friendly error banner (`Invalid id: not-a-valid-id`) and **Back to Upload** button.
- [ ] Visit `/scans/507f1f77bcf86cd799439011` (non-existent valid ObjectId).
- [ ] **Expected:** Friendly error banner (`Scan not found`) and **Back to Upload** button.
