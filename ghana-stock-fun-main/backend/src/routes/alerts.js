import express from 'express';
import {
  getUserAlerts,
  createAlert,
  updateAlert,
  deleteAlert,
  toggleAlert,
  checkAlerts,
  getAlertStats
} from '../controllers/alertController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import {
  validateAlert,
  validateStockId
} from '../middleware/validation.js';

const router = express.Router();

// User routes
router.use(authenticateToken);

router.get('/', getUserAlerts);
router.get('/stats', getAlertStats);
router.post('/', validateAlert, createAlert);
router.put('/:id', updateAlert);
router.delete('/:id', deleteAlert);
router.patch('/:id/toggle', toggleAlert);

// Admin route for checking alerts
router.post('/check', requireAdmin, checkAlerts);

export default router;
