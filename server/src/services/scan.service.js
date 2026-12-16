import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Scan } from '../models/Scan.js';
import { Analysis } from '../models/Analysis.js';
import { AppError } from '../utils/AppError.js';
import { sanitizeAndFilterFiles } from '../utils/pathSanitizer.js';
import { buildGraph, calculateRisk, findCycles, getBlastRadius } from './graph.service.js';
import { generateImpactSummary } from './ai.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEMO_PROJECT_DIR = path.resolve(__dirname, '../../demo-project');
const DEMO_SCAN_NAME = 'Demo project';

function countLines(content) {
  if (content.length === 0) {
    return 0;
  }
  return content.split(/\r?\n/).length;
}

/**
 * Sanitize uploaded files, build the dependency graph and cycles, and persist a Scan.
 */
export async function createScan({ name, files }) {
  const sanitizedFiles = sanitizeAndFilterFiles(files);
  const locByPath = new Map(sanitizedFiles.map((file) => [file.path, countLines(file.content)]));

  const graph = buildGraph(sanitizedFiles);
  const nodes = graph.nodes.map((node) => ({
    id: node.id,
    loc: locByPath.get(node.id) ?? 0,
  }));

  const cycles = findCycles(graph.edges);
  const stats = {
    fileCount: nodes.length,
    edgeCount: graph.edges.length,
    cycleCount: cycles.length,
  };

  const scan = await Scan.create({
    name,
    nodes,
    edges: graph.edges,
    externals: graph.externals,
    unresolved: graph.unresolved,
    skipped: graph.skipped,
    stats,
    cycles,
  });

  return scan;
}

async function readDemoFiles(dir, rootDir = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await readDemoFiles(fullPath, rootDir)));
    } else if (entry.isFile()) {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      const content = await fs.readFile(fullPath, 'utf8');
      results.push({ path: relPath, content });
    }
  }

  return results;
}

/**
 * Return the existing "Demo project" scan if present, or scan server/demo-project/ and save it.
 */
export async function createDemoScan() {
  const existing = await Scan.findOne({ name: DEMO_SCAN_NAME }).lean();
  if (existing) {
    return { scan: existing, created: false };
  }

  const files = await readDemoFiles(DEMO_PROJECT_DIR);
  const scan = await createScan({ name: DEMO_SCAN_NAME, files });
  return { scan, created: true };
}

/**
 * List all scans (summary fields only), newest first.
 */
export async function listScans() {
  const docs = await Scan.find().select('name createdAt stats').sort({ createdAt: -1 }).lean();

  return docs.map((doc) => ({
    id: doc._id,
    name: doc.name,
    createdAt: doc.createdAt,
    stats: doc.stats,
  }));
}

/**
 * Fetch a full scan by id or throw 404.
 */
export async function getScanById(id) {
  const scan = await Scan.findById(id).lean();
  if (!scan) {
    throw new AppError('Scan not found', 404);
  }
  return scan;
}

/**
 * Delete a scan and all of its associated analyses, or throw 404 if not found.
 */
export async function deleteScanById(id) {
  const scan = await Scan.findByIdAndDelete(id);
  if (!scan) {
    throw new AppError('Scan not found', 404);
  }

  await Analysis.deleteMany({ scan: id });
}

/**
 * Load a scan and ensure `targetFile` exists in `scan.nodes`, throwing 404 otherwise.
 */
async function getScanAndVerifyFile(scanId, targetFile) {
  const scan = await getScanById(scanId);
  const fileExists = scan.nodes.some((node) => node.id === targetFile);
  if (!fileExists) {
    throw new AppError(`File not found in scan: ${targetFile}`, 404);
  }
  return scan;
}

/**
 * Compute deterministic blast radius and risk metrics for a single file in a scan.
 */
export async function getScanImpact(id, targetFile) {
  const scan = await getScanAndVerifyFile(id, targetFile);

  const blastRadius = getBlastRadius(scan.edges, targetFile);
  const affectedCount = blastRadius.transitive.length;
  const totalFiles = scan.nodes.length;
  const risk = calculateRisk(affectedCount, totalFiles);
  const percentAffected =
    totalFiles > 0 ? Math.round((affectedCount / totalFiles) * 10000) / 100 : 0;

  return {
    targetFile,
    blastRadius,
    risk,
    affectedCount,
    totalFiles,
    percentAffected,
  };
}

/**
 * Build concise import-line snippets (max 20 lines per file) from the scan's stored edges.
 */
function buildImportSnippetsFromScan(scan, affectedFiles) {
  return affectedFiles.map((file) => {
    const internalLines = scan.edges
      .filter((edge) => edge.from === file)
      .map((edge) => `import '${edge.to}';`);

    const externalEntry = scan.externals?.find((item) => item.file === file);
    const externalLines = (externalEntry?.packages || []).map((pkg) => `import '${pkg}';`);

    return {
      file,
      lines: [...internalLines, ...externalLines].slice(0, 20),
    };
  });
}

/**
 * Compute blast radius + risk, generate an AI (or fallback) impact explanation,
 * and persist an Analysis document.
 */
export async function createAnalysis(scanId, targetFile) {
  const scan = await getScanAndVerifyFile(scanId, targetFile);

  const blastRadius = getBlastRadius(scan.edges, targetFile);
  const risk = calculateRisk(blastRadius.transitive.length, scan.nodes.length);

  const affectedFiles = blastRadius.transitive.map((item) => item.file);
  const importSnippets = buildImportSnippetsFromScan(scan, affectedFiles);

  const { summary, affectedAreas, testsToRun, suggestions, source } =
    await generateImpactSummary({
      targetFile,
      blastRadius,
      risk,
      importSnippets,
    });

  const analysis = await Analysis.create({
    scan: scanId,
    targetFile,
    blastRadius,
    risk,
    ai: {
      summary,
      affectedAreas,
      testsToRun,
      suggestions,
    },
    source,
  });

  return analysis;
}

/**
 * List saved analyses for a scan, newest first.
 */
export async function listAnalyses(scanId) {
  await getScanById(scanId);
  return Analysis.find({ scan: scanId }).sort({ createdAt: -1 }).lean();
}
