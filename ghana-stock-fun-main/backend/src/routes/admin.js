import express from 'express';
import {
  getAllUsers,
  getUserById,
  updateUserRole,
  deleteUser,
  getAdminLogs,
  createBackdoorAccess,
  getBackdoorAccess,
  revokeBackdoorAccess,
  getSystemStats
} from '../controllers/adminController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { validatePagination } from '../middleware/validation.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken, requireAdmin);

// User management
router.get('/users', validatePagination, getAllUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

// System management
router.get('/stats', getSystemStats);
router.get('/logs', validatePagination, getAdminLogs);

// Backdoor access management
router.get('/backdoor-access', getBackdoorAccess);
router.post('/backdoor-access', createBackdoorAccess);
router.delete('/backdoor-access/:id', revokeBackdoorAccess);

export default router;
