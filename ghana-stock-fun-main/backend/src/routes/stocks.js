import express from 'express';
import {
  getAllStocks,
  getStockById,
  getStockByTicker,
  createStock,
  updateStock,
  deleteStock,
  getSectors,
  getStockPriceHistory,
  getTopPerformers
} from '../controllers/stockController.js';
import { authenticateToken, requireAdmin, optionalAuth } from '../middleware/auth.js';
import {
  validateStockId,
  validateStockCreation,
  validatePagination,
  validateDateRange
} from '../middleware/validation.js';

const router = express.Router();

// Public routes (with optional auth for personalized data)
router.get('/', optionalAuth, validatePagination, getAllStocks);
router.get('/sectors', getSectors);
router.get('/top-performers', getTopPerformers);
router.get('/ticker/:ticker', getStockByTicker);
router.get('/:id', validateStockId, getStockById);
router.get('/:id/price-history', validateStockId, validateDateRange, getStockPriceHistory);

// Admin only routes
router.use(authenticateToken, requireAdmin);

router.post('/', validateStockCreation, createStock);
router.put('/:id', validateStockId, updateStock);
router.delete('/:id', validateStockId, deleteStock);

export default router;
