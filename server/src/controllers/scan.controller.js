import {
  createAnalysisBodySchema,
  createScanSchema,
  impactQuerySchema,
  scanIdParamSchema,
} from '../validators/scan.validator.js';
import * as scanService from '../services/scan.service.js';

export async function createScan(req, res, next) {
  try {
    const { name } = createScanSchema.parse(req.body);
    const files = req.files.map((file, index) => ({
      path: req.parsedPaths[index],
      content: file.buffer.toString('utf8'),
    }));

    const scan = await scanService.createScan({ name, files });
    return res.status(201).json(scan);
  } catch (err) {
    return next(err);
  }
}

export async function createDemoScan(_req, res, next) {
  try {
    const { scan, created } = await scanService.createDemoScan();
    return res.status(created ? 201 : 200).json(scan);
  } catch (err) {
    return next(err);
  }
}

export async function listScans(_req, res, next) {
  try {
    const scans = await scanService.listScans();
    return res.status(200).json(scans);
  } catch (err) {
    return next(err);
  }
}

export async function getScanById(req, res, next) {
  try {
    const { id } = scanIdParamSchema.parse(req.params);
    const scan = await scanService.getScanById(id);
    return res.status(200).json(scan);
  } catch (err) {
    return next(err);
  }
}

export async function deleteScanById(req, res, next) {
  try {
    const { id } = scanIdParamSchema.parse(req.params);
    await scanService.deleteScanById(id);
    return res.status(200).json({ message: 'Scan deleted' });
  } catch (err) {
    return next(err);
  }
}

export async function getScanImpact(req, res, next) {
  try {
    const { id } = scanIdParamSchema.parse(req.params);
    const { file } = impactQuerySchema.parse(req.query);
    const impact = await scanService.getScanImpact(id, file);
    return res.status(200).json(impact);
  } catch (err) {
    return next(err);
  }
}

export async function createAnalysis(req, res, next) {
  try {
    const { id } = scanIdParamSchema.parse(req.params);
    const { file } = createAnalysisBodySchema.parse(req.body);
    const analysis = await scanService.createAnalysis(id, file);
    return res.status(201).json(analysis);
  } catch (err) {
    return next(err);
  }
}

export async function listAnalyses(req, res, next) {
  try {
    const { id } = scanIdParamSchema.parse(req.params);
    const analyses = await scanService.listAnalyses(id);
    return res.status(200).json(analyses);
  } catch (err) {
    return next(err);
  }
}
