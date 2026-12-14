# Sample Project Fixture (`sample-project/`)

Source of truth for parser, import resolution, and blast radius unit tests.

## Files and Imports

| File | Raw Imports | Resolved Internal Dependencies | External Packages | Notes |
| --- | --- | --- | --- | --- |
| `a.js` | `./b`, `./c.js`, `./utils` | `b.js`, `c.js`, `utils/index.js` | — | Entry of chain & diamond; imports without/with `.js` and by folder name |
| `b.js` | `express`, `./d` | `d.js` | `express` | Chain middle (`a -> b -> d`); external package should not become an internal node |
| `c.js` | `./d.js` | `d.js` | — | Completes diamond (`a -> b -> d` and `a -> c -> d`) |
| `d.js` | — | — | — | Leaf node of chain & diamond |
| `utils/index.js` | `./helper.js` | `utils/helper.js` | — | Folder `index.js` re-export (`export { format } from './helper.js'`) |
| `utils/helper.js` | — | — | — | Leaf node behind `utils/index.js` |
| `x.js` | `./y.js` | `y.js` | — | Circular dependency (`x <-> y`) |
| `y.js` | `./x` | `x.js` | — | Circular dependency (`x <-> y`) |
| `isolated.js` | — | — | — | Completely isolated (no imports, no dependents) |
| `broken.js` | — | — | — | Intentional syntax error (`export const broken = (`); parser should record an error without crashing |

## Reverse Dependency Map (Direct Dependents)

For each file, these files **directly import** it:

- `a.js`: `[]`
- `b.js`: `['a.js']`
- `c.js`: `['a.js']`
- `d.js`: `['b.js', 'c.js']`
- `utils/index.js`: `['a.js']`
- `utils/helper.js`: `['utils/index.js']`
- `x.js`: `['y.js']`
- `y.js`: `['x.js']`
- `isolated.js`: `[]`
- `broken.js`: `[]`

## Expected Blast Radius (Direct + Transitive Dependents)

Blast radius of file $F$ = all files that directly or transitively depend on $F$ (excluding $F$ itself).

1. **`d.js`**
   - Direct dependents (depth 1): `b.js`, `c.js`
   - Transitive dependents (depth 2): `a.js`
   - **Total blast radius:** `['a.js', 'b.js', 'c.js']` (3 files)

2. **`utils/helper.js`**
   - Direct dependents (depth 1): `utils/index.js`
   - Transitive dependents (depth 2): `a.js`
   - **Total blast radius:** `['a.js', 'utils/index.js']` (2 files)

3. **`x.js`**
   - Direct dependents (depth 1): `y.js`
   - Cycle note: `y.js` is imported by `x.js`, so BFS must mark `x.js` as visited to avoid an infinite loop.
   - **Total blast radius:** `['y.js']` (1 file)

4. **`isolated.js`**
   - **Total blast radius:** `[]` (0 files)

5. **`a.js`**
   - **Total blast radius:** `[]` (0 files — nothing imports `a.js`)
