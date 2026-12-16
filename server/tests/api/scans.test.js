import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../../src/app.js';
import { Scan } from '../../src/models/Scan.js';
import { Analysis } from '../../src/models/Analysis.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_DIR = path.resolve(__dirname, '../fixtures/sample-project');

function collectFixtureFiles(dir, rootDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFixtureFiles(fullPath, rootDir));
    } else {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      results.push({
        relPath,
        fullPath,
      });
    }
  }

  return results;
}

describe('Scans API (/api/scans)', () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }, 180000);

  afterEach(async () => {
    await Promise.all([Scan.deleteMany({}), Analysis.deleteMany({})]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('POST /api/scans uploads fixture project and returns 201 with graph stats', async () => {
    const fixtures = collectFixtureFiles(FIXTURE_DIR);
    const req = request(app)
      .post('/api/scans')
      .field('name', 'sample-project')
      .field('paths', JSON.stringify(fixtures.map((f) => f.relPath)));

    for (const file of fixtures) {
      req.attach('files', file.fullPath);
    }

    const res = await req;

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('sample-project');
    expect(res.body.stats).toEqual({
      fileCount: 10,
      edgeCount: 8,
      cycleCount: 1,
    });
    expect(res.body.cycles).toEqual([['x.js', 'y.js']]);
    expect(res.body.skipped).toHaveLength(1);
    expect(res.body.skipped[0].file).toBe('broken.js');
    expect(res.body.nodes.every((n) => typeof n.loc === 'number')).toBe(true);
  });

  it('POST /api/scans returns 400 when files are missing', async () => {
    const res = await request(app)
      .post('/api/scans')
      .field('name', 'empty-upload')
      .field('paths', JSON.stringify([]));

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
  });

  it('POST /api/scans returns 400 when files and paths counts do not match', async () => {
    const res = await request(app)
      .post('/api/scans')
      .field('name', 'mismatch')
      .field('paths', JSON.stringify(['a.js', 'b.js']))
      .attach('files', Buffer.from('export const a = 1;'), 'a.js');

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('does not match');
  });

  it('POST /api/scans returns 400 when only disallowed extensions are uploaded', async () => {
    const res = await request(app)
      .post('/api/scans')
      .field('name', 'text-only')
      .field('paths', JSON.stringify(['notes.txt']))
      .attach('files', Buffer.from('just plain text'), 'notes.txt');

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('No valid JS/TS files');
  });

  it('GET /api/scans/:id returns 400 for an invalid ObjectId', async () => {
    const res = await request(app).get('/api/scans/not-a-valid-id');

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
  });

  it('GET /api/scans/:id returns 404 when the scan does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const res = await request(app).get(`/api/scans/${missingId}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Scan not found');
  });

  it('GET /api/scans lists scans newest first and DELETE /api/scans/:id removes scan and analyses', async () => {
    const first = await request(app)
      .post('/api/scans')
      .field('name', 'first-scan')
      .field('paths', JSON.stringify(['a.js']))
      .attach('files', Buffer.from('export const a = 1;'), 'a.js');

    const second = await request(app)
      .post('/api/scans')
      .field('name', 'second-scan')
      .field('paths', JSON.stringify(['b.js']))
      .attach('files', Buffer.from('export const b = 2;'), 'b.js');

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const listRes = await request(app).get('/api/scans');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(2);
    expect(listRes.body[0].name).toBe('second-scan');
    expect(listRes.body[1].name).toBe('first-scan');
    expect(listRes.body[0].nodes).toBeUndefined();

    // Attach an Analysis document to verify cascade deletion.
    await Analysis.create({
      scan: second.body._id,
      targetFile: 'b.js',
      blastRadius: { direct: [], transitive: [] },
      risk: 'low',
      ai: { summary: 'No dependents', affectedAreas: [], testsToRun: [], suggestions: [] },
      source: 'fallback',
    });

    const delRes = await request(app).delete(`/api/scans/${second.body._id}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.message).toBe('Scan deleted');

    const getDeleted = await request(app).get(`/api/scans/${second.body._id}`);
    expect(getDeleted.status).toBe(404);

    const remainingAnalyses = await Analysis.find({ scan: second.body._id });
    expect(remainingAnalyses).toHaveLength(0);
  });

  describe('GET /api/scans/:id/impact', () => {
    async function uploadFixtureScan() {
      const fixtures = collectFixtureFiles(FIXTURE_DIR);
      const req = request(app)
        .post('/api/scans')
        .field('name', 'impact-fixture')
        .field('paths', JSON.stringify(fixtures.map((f) => f.relPath)));

      for (const file of fixtures) {
        req.attach('files', file.fullPath);
      }

      const res = await req;
      expect(res.status).toBe(201);
      return res.body._id;
    }

    it('returns deterministic blast radius and risk for a valid file', async () => {
      const scanId = await uploadFixtureScan();

      const res = await request(app).get(`/api/scans/${scanId}/impact`).query({ file: 'd.js' });

      expect(res.status).toBe(200);
      expect(res.body.targetFile).toBe('d.js');
      expect([...res.body.blastRadius.direct].sort()).toEqual(['b.js', 'c.js']);
      expect(res.body.affectedCount).toBe(3);
      expect(res.body.totalFiles).toBe(10);
      expect(res.body.percentAffected).toBe(30);
      expect(res.body.risk).toBe('medium');
    });

    it('returns 404 for an unknown file not in scan.nodes', async () => {
      const scanId = await uploadFixtureScan();

      const res = await request(app)
        .get(`/api/scans/${scanId}/impact`)
        .query({ file: 'does-not-exist.js' });

      expect(res.status).toBe(404);
      expect(res.body.message).toContain('File not found');
    });

    it('returns 400 when the "file" query parameter is missing', async () => {
      const scanId = await uploadFixtureScan();

      const res = await request(app).get(`/api/scans/${scanId}/impact`);

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
    });

    it('handles a file in a cycle safely', async () => {
      const scanId = await uploadFixtureScan();

      const res = await request(app).get(`/api/scans/${scanId}/impact`).query({ file: 'x.js' });

      expect(res.status).toBe(200);
      expect(res.body.blastRadius).toEqual({
        direct: ['y.js'],
        transitive: [{ file: 'y.js', depth: 1 }],
      });
      expect(res.body.affectedCount).toBe(1);
      expect(res.body.risk).toBe('medium');
    });

    it('returns empty blast radius and low risk for an isolated file', async () => {
      const scanId = await uploadFixtureScan();

      const res = await request(app)
        .get(`/api/scans/${scanId}/impact`)
        .query({ file: 'isolated.js' });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        targetFile: 'isolated.js',
        blastRadius: { direct: [], transitive: [] },
        risk: 'low',
        affectedCount: 0,
        totalFiles: 10,
        percentAffected: 0,
      });
    });
  });

  describe('POST & GET /api/scans/:id/analyses', () => {
    const originalFetch = globalThis.fetch;
    const originalKey = process.env.LLM_API_KEY;

    afterEach(() => {
      globalThis.fetch = originalFetch;
      if (originalKey === undefined) {
        delete process.env.LLM_API_KEY;
      } else {
        process.env.LLM_API_KEY = originalKey;
      }
      vi.restoreAllMocks();
    });

    async function uploadFixtureScan() {
      const fixtures = collectFixtureFiles(FIXTURE_DIR);
      const req = request(app)
        .post('/api/scans')
        .field('name', 'analyses-fixture')
        .field('paths', JSON.stringify(fixtures.map((f) => f.relPath)));

      for (const file of fixtures) {
        req.attach('files', file.fullPath);
      }

      const res = await req;
      expect(res.status).toBe(201);
      return res.body._id;
    }

    it('POST /api/scans/:id/analyses saves and returns 201 with source "llm" when mocked LLM succeeds', async () => {
      process.env.LLM_API_KEY = 'test-key';
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      summary: 'Changing d.js affects b.js, c.js, and a.js.',
                      affectedAreas: [
                        { file: 'b.js', reason: 'Direct import' },
                        { file: 'hallucinated.js', reason: 'Should be dropped' },
                      ],
                      testsToRun: ['Run b.js tests'],
                      suggestions: ['Keep valueD stable'],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      });

      const scanId = await uploadFixtureScan();
      const res = await request(app).post(`/api/scans/${scanId}/analyses`).send({ file: 'd.js' });

      expect(res.status).toBe(201);
      expect(res.body.source).toBe('llm');
      expect(res.body.targetFile).toBe('d.js');
      expect(res.body.ai.affectedAreas).toEqual([{ file: 'b.js', reason: 'Direct import' }]);

      const listRes = await request(app).get(`/api/scans/${scanId}/analyses`);
      expect(listRes.status).toBe(200);
      expect(listRes.body).toHaveLength(1);
      expect(listRes.body[0]._id).toBe(res.body._id);
    });

    it('POST /api/scans/:id/analyses returns 404 for an unknown file', async () => {
      const scanId = await uploadFixtureScan();
      const res = await request(app)
        .post(`/api/scans/${scanId}/analyses`)
        .send({ file: 'missing.js' });

      expect(res.status).toBe(404);
      expect(res.body.message).toContain('File not found');
    });
  });

  describe('POST /api/scans/demo', () => {
    it('creates the Demo project scan on first call (201) and returns existing scan on second call (200)', async () => {
      const firstRes = await request(app).post('/api/scans/demo');

      expect(firstRes.status).toBe(201);
      expect(firstRes.body.name).toBe('Demo project');
      expect(firstRes.body.stats).toEqual({
        fileCount: 12,
        edgeCount: 14,
        cycleCount: 1,
      });
      expect(firstRes.body.skipped).toEqual([]);
      expect(firstRes.body.cycles).toHaveLength(1);
      expect(firstRes.body.cycles[0]).toEqual(
        expect.arrayContaining([
          'src/services/paymentService.js',
          'src/services/billingService.js',
        ])
      );

      const nodeIds = firstRes.body.nodes.map((n) => n.id);
      expect(nodeIds).toContain('src/app.js');
      expect(nodeIds).toContain('src/scripts/seed.js');
      expect(nodeIds).toContain('src/utils/index.js');

      expect(firstRes.body.edges).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ from: 'src/app.js', to: 'src/routes/users.js' }),
          expect.objectContaining({ from: 'src/utils/index.js', to: 'src/utils/logger.js' }),
          expect.objectContaining({
            from: 'src/services/paymentService.js',
            to: 'src/services/billingService.js',
          }),
        ])
      );

      const secondRes = await request(app).post('/api/scans/demo');
      expect(secondRes.status).toBe(200);
      expect(secondRes.body._id).toBe(firstRes.body._id);
      expect(await Scan.countDocuments({ name: 'Demo project' })).toBe(1);
    });
  });
});
