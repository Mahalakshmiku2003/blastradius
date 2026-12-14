const MAX_SNIPPET_LINES = 20;

/**
 * Format per-file import lines, capped at 20 lines per file to keep prompts concise.
 */
function formatImportSnippets(importSnippets = []) {
  if (!importSnippets.length) {
    return 'No import snippets available.';
  }

  return importSnippets
    .map(({ file, lines }) => {
      const cappedLines = (lines || []).slice(0, MAX_SNIPPET_LINES);
      const body = cappedLines.length > 0 ? cappedLines.join('\n') : '(no imports)';
      return `File: ${file}\n${body}`;
    })
    .join('\n\n');
}

/**
 * Build the structured prompt sent to the LLM for blast radius explanation.
 * Restricts the model to only mention files from the provided blast radius data
 * and requires strict JSON output matching the Analysis.ai schema.
 *
 * @param {{
 *   targetFile: string,
 *   blastRadius: { direct: string[], transitive: Array<{ file: string, depth: number }> },
 *   risk: string,
 *   importSnippets: Array<{ file: string, lines: string[] }>
 * }} params
 * @returns {string}
 */
export function buildImpactPrompt({ targetFile, blastRadius, risk, importSnippets }) {
  const directList =
    blastRadius.direct.length > 0 ? blastRadius.direct.join(', ') : 'none';

  const transitiveList =
    blastRadius.transitive.length > 0
      ? blastRadius.transitive.map((item) => `${item.file} (depth ${item.depth})`).join(', ')
      : 'none';

  const allowedFiles = Array.from(
    new Set([targetFile, ...blastRadius.direct, ...blastRadius.transitive.map((t) => t.file)])
  );

  const snippetsBlock = formatImportSnippets(importSnippets);

  return `You are a senior software engineer explaining the impact of changing a file in a JavaScript/TypeScript codebase.

Target file being modified: ${targetFile}
Computed risk level: ${risk}
Direct dependents (depth 1): ${directList}
All affected files with depth: ${transitiveList}

Allowed file paths (you may ONLY mention files from this exact list):
${allowedFiles.join('\n')}

Import lines for each affected file (max 20 lines per file):
${snippetsBlock}

Instructions:
- Explain in plain, accurate language what could break if "${targetFile}" changes, using ONLY the data above.
- You may ONLY mention file paths from the "Allowed file paths" list above. Do not invent or guess any other file names.
- Return ONLY valid JSON (no markdown fences, no extra prose) matching this exact schema:
{
  "summary": "2-3 sentence plain-language summary of the impact",
  "affectedAreas": [
    { "file": "exact/path/from/allowed/list.js", "reason": "why this file is affected" }
  ],
  "testsToRun": ["suggested test or verification step"],
  "suggestions": ["practical refactoring or safety suggestion"]
}`;
}
