import express from 'express'

import { MetricsController } from '../controller/MetricsController.js';
import { GroqController } from '../controller/GroqController.js';
import { authMiddleware } from '../middleware/AuthMiddleware.js';
const router = express.Router();
const metricsController  = new MetricsController();
const groqController = new GroqController();
router.use(authMiddleware);
router.get('', metricsController.findMetrics.bind(metricsController));
router.get('/analyze', groqController.analyzeMetrics.bind(groqController));



export default router;