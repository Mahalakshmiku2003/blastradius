import { z } from 'zod';
import { env } from '../config/env.js';
import { buildImpactPrompt } from '../prompts/impactPrompt.js';

const GEMINI_TIMEOUT_MS = 15_000;

const aiResponseSchema = z.object({
  summary: z.string().min(1),
  affectedAreas: z.array(
    z.object({
      file: z.string().min(1),
      reason: z.string().min(1),
    })
  ),
  testsToRun: z.array(z.string()),
  suggestions: z.array(z.string()),
});

/**
 * Strip optional ```json ... ``` or ``` ... ``` markdown fences around LLM output.
 */
function stripCodeFences(text) {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

/**
 * Isolated provider call to the Google Gemini REST API using plain fetch.
 * Swap this function to change LLM providers without touching the rest of the service.
 */
async function callGeminiProvider({ prompt, apiKey, model }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Gemini API returned status ${response.status}`);
    }

    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string' || rawText.trim().length === 0) {
      throw new Error('Gemini API returned an empty response');
    }

    return rawText;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Deterministic rule-based fallback summary used whenever the LLM is unavailable,
 * times out, or returns invalid/unparseable output.
 */
function buildFallbackSummary({ targetFile, blastRadius, risk }) {
  const totalAffected = blastRadius.transitive.length;
  const directCount = blastRadius.direct.length;
  const maxDepth = blastRadius.transitive.reduce(
    (max, item) => (item.depth > max ? item.depth : max),
    0
  );

  if (totalAffected === 0) {
    return {
      summary: `Changing "${targetFile}" has ${risk} risk because no other files in this scan depend on it.`,
      affectedAreas: [],
      testsToRun: [`Run unit tests covering ${targetFile}.`],
      suggestions: ['Safe to refactor locally; no downstream dependents were detected.'],
      source: 'fallback',
    };
  }

  const directList = blastRadius.direct.join(', ');
  const summary = `Changing "${targetFile}" carries ${risk} risk: ${totalAffected} file(s) depend on it (${directCount} directly, max depth ${maxDepth}). Direct dependents: ${directList}.`;

  const affectedAreas = blastRadius.transitive.map((item) => ({
    file: item.file,
    reason:
      item.depth === 1
        ? `Directly imports ${targetFile}.`
        : `Transitively depends on ${targetFile} at depth ${item.depth}.`,
  }));

  const testsToRun = blastRadius.direct.map(
    (file) => `Test ${file} (direct dependent of ${targetFile}).`
  );

  const suggestions = [
    `Review public exports of ${targetFile} before editing.`,
    ...(risk === 'high'
      ? ['Consider splitting changes into smaller backwards-compatible steps.']
      : []),
  ];

  return {
    summary,
    affectedAreas,
    testsToRun,
    suggestions,
    source: 'fallback',
  };
}

/**
 * Generate a plain-language impact summary using the configured LLM,
 * with strict Zod validation, a hallucination guard, and a deterministic fallback.
 * Never throws due to LLM failures.
 *
 * @param {{
 *   targetFile: string,
 *   blastRadius: { direct: string[], transitive: Array<{ file: string, depth: number }> },
 *   risk: 'low' | 'medium' | 'high',
 *   importSnippets?: Array<{ file: string, lines: string[] }>
 * }} params
 * @returns {Promise<{
 *   summary: string,
 *   affectedAreas: Array<{ file: string, reason: string }>,
 *   testsToRun: string[],
 *   suggestions: string[],
 *   source: 'llm' | 'fallback'
 * }>}
 */
export async function generateImpactSummary({
  targetFile,
  blastRadius,
  risk,
  importSnippets = [],
}) {
  const apiKey = process.env.LLM_API_KEY ?? env.LLM_API_KEY;
  const model = process.env.LLM_MODEL || env.LLM_MODEL;

  if (!apiKey) {
    return buildFallbackSummary({ targetFile, blastRadius, risk });
  }

  const prompt = buildImpactPrompt({ targetFile, blastRadius, risk, importSnippets });

  try {
    const rawText = await callGeminiProvider({ prompt, apiKey, model });
    const cleaned = stripCodeFences(rawText);
    const parsedJson = JSON.parse(cleaned);
    const validated = aiResponseSchema.parse(parsedJson);

    // Hallucination guard: only keep affectedAreas whose file is actually in the blast radius.
    const validBlastFiles = new Set([
      ...blastRadius.direct,
      ...blastRadius.transitive.map((item) => item.file),
    ]);

    const filteredAreas = validated.affectedAreas.filter((area) =>
      validBlastFiles.has(area.file)
    );
    const droppedCount = validated.affectedAreas.length - filteredAreas.length;

    if (droppedCount > 0) {
      console.warn(
        `AI hallucination guard dropped ${droppedCount} affectedAreas entry(ies) not in blast radius`
      );
    }

    return {
      summary: validated.summary,
      affectedAreas: filteredAreas,
      testsToRun: validated.testsToRun,
      suggestions: validated.suggestions,
      source: 'llm',
    };
  } catch (err) {
    console.warn(`AI summary fallback triggered: ${err.message}`);
    return buildFallbackSummary({ targetFile, blastRadius, risk });
  }
}
