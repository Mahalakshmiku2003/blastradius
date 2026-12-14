import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateImpactSummary } from '../../src/services/ai.service.js';

function makeGeminiResponse(text) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [
        {
          content: {
            parts: [{ text }],
          },
        },
      ],
    }),
  };
}

describe('ai.service (generateImpactSummary)', () => {
  const sampleInput = {
    targetFile: 'd.js',
    blastRadius: {
      direct: ['b.js', 'c.js'],
      transitive: [
        { file: 'b.js', depth: 1 },
        { file: 'c.js', depth: 1 },
        { file: 'a.js', depth: 2 },
      ],
    },
    risk: 'medium',
    importSnippets: [
      { file: 'b.js', lines: ["import './d.js';"] },
      { file: 'c.js', lines: ["import './d.js';"] },
    ],
  };

  const originalFetch = globalThis.fetch;
  const originalKey = process.env.LLM_API_KEY;

  beforeEach(() => {
    process.env.LLM_API_KEY = 'test-fake-key';
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) {
      delete process.env.LLM_API_KEY;
    } else {
      process.env.LLM_API_KEY = originalKey;
    }
    vi.restoreAllMocks();
  });

  it('returns validated LLM summary with source "llm" and strips markdown fences', async () => {
    const llmPayload = {
      summary: 'Editing d.js affects b.js and c.js directly, and a.js transitively.',
      affectedAreas: [
        { file: 'b.js', reason: 'Imports valueD from d.js' },
        { file: 'a.js', reason: 'Calls b.js and c.js' },
      ],
      testsToRun: ['tests/a.test.js'],
      suggestions: ['Keep valueD return signature stable.'],
    };

    globalThis.fetch = vi.fn().mockResolvedValue(
      makeGeminiResponse(`\`\`\`json\n${JSON.stringify(llmPayload)}\n\`\`\``)
    );

    const result = await generateImpactSummary(sampleInput);

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      ...llmPayload,
      source: 'llm',
    });
  });

  it('filters out hallucinated files from affectedAreas', async () => {
    const llmPayload = {
      summary: 'Impact summary.',
      affectedAreas: [
        { file: 'b.js', reason: 'Valid dependent' },
        { file: 'src/invented-ghost-file.js', reason: 'Hallucinated file' },
      ],
      testsToRun: [],
      suggestions: [],
    };

    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeGeminiResponse(JSON.stringify(llmPayload)));

    const result = await generateImpactSummary(sampleInput);

    expect(result.source).toBe('llm');
    expect(result.affectedAreas).toEqual([{ file: 'b.js', reason: 'Valid dependent' }]);
  });

  it('falls back when LLM returns invalid JSON', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeGeminiResponse('Here is the JSON: { invalid json'));

    const result = await generateImpactSummary(sampleInput);

    expect(result.source).toBe('fallback');
    expect(result.summary).toContain('d.js');
    expect(result.summary).toContain('medium');
    expect(result.affectedAreas.map((a) => a.file)).toEqual(['b.js', 'c.js', 'a.js']);
  });

  it('falls back when the LLM request times out / aborts', async () => {
    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';
    globalThis.fetch = vi.fn().mockRejectedValue(abortError);

    const result = await generateImpactSummary(sampleInput);

    expect(result.source).toBe('fallback');
    expect(result.testsToRun.length).toBeGreaterThan(0);
  });

  it('falls back immediately without calling fetch when LLM_API_KEY is missing', async () => {
    delete process.env.LLM_API_KEY;
    globalThis.fetch = vi.fn();

    const result = await generateImpactSummary(sampleInput);

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(result.source).toBe('fallback');
    expect(result.summary).toContain('3 file(s)');
  });
});
