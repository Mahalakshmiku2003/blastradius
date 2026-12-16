import { Router } from 'express';
import { uploadFiles } from '../middleware/upload.js';
import { analysisRateLimiter } from '../middleware/rateLimit.js';
import * as scanController from '../controllers/scan.controller.js';

const router = Router();

router.post('/', uploadFiles, scanController.createScan);
router.post('/demo', analysisRateLimiter, scanController.createDemoScan);
router.get('/', scanController.listScans);
router.get('/:id/impact', scanController.getScanImpact);
router.post('/:id/analyses', analysisRateLimiter, scanController.createAnalysis);
router.get('/:id/analyses', scanController.listAnalyses);
router.get('/:id', scanController.getScanById);
router.delete('/:id', scanController.deleteScanById);

export default router;
