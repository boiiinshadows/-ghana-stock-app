import express from 'express';
import {
  getAllNews,
  getNewsById,
  getStockNews,
  createNews,
  updateNews,
  deleteNews,
  getLatestNews,
  getNewsBySentiment,
  getNewsStats
} from '../controllers/newsController.js';
import { authenticateToken, requireAdmin, optionalAuth } from '../middleware/auth.js';
import {
  validatePagination,
  validateStockId
} from '../middleware/validation.js';

const router = express.Router();

// Public routes (with optional auth for personalized data)
router.get('/', optionalAuth, validatePagination, getAllNews);
router.get('/latest', getLatestNews);
router.get('/stats', getNewsStats);
router.get('/sentiment/:sentiment', getNewsBySentiment);
router.get('/stock/:stock_id', validateStockId, getStockNews);
router.get('/:id', getNewsById);

// Admin only routes
router.use(authenticateToken, requireAdmin);

router.post('/', createNews);
router.put('/:id', updateNews);
router.delete('/:id', deleteNews);

export default router;
