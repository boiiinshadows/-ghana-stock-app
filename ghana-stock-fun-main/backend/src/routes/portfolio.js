import express from 'express';
import {
  getUserPortfolio,
  addToPortfolio,
  updatePortfolioHolding,
  removeFromPortfolio,
  getPortfolioPerformance,
  getPortfolioAllocation
} from '../controllers/portfolioController.js';
import { authenticateToken } from '../middleware/auth.js';
import {
  validatePortfolioEntry,
  validateStockId
} from '../middleware/validation.js';

const router = express.Router();

// All portfolio routes require authentication
router.use(authenticateToken);

router.get('/', getUserPortfolio);
router.get('/performance', getPortfolioPerformance);
router.get('/allocation', getPortfolioAllocation);
router.post('/', validatePortfolioEntry, addToPortfolio);
router.put('/:stock_id', validateStockId, updatePortfolioHolding);
router.delete('/:stock_id', validateStockId, removeFromPortfolio);

export default router;
