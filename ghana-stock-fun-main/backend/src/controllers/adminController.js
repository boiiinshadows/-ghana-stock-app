import pool from '../database/simple-connection.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

// Get all users (Admin only)
export const getAllUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, role, search } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT user_id, name, email, role, created_at, updated_at
    FROM users
    WHERE 1=1
  `;
  
  const queryParams = [];
  let paramCount = 1;

  if (role) {
    query += ` AND role = $${paramCount++}`;
    queryParams.push(role);
  }

  if (search) {
    query += ` AND (name ILIKE $${paramCount++} OR email ILIKE $${paramCount++})`;
    queryParams.push(`%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY created_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
  queryParams.push(limit, offset);

  const result = await pool.query(query, queryParams);

  // Get total count for pagination
  let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1';
  const countParams = [];
  let countParamCount = 1;

  if (role) {
    countQuery += ` AND role = $${countParamCount++}`;
    countParams.push(role);
  }

  if (search) {
    countQuery += ` AND (name ILIKE $${countParamCount++} OR email ILIKE $${countParamCount++})`;
    countParams.push(`%${search}%`, `%${search}%`);
  }

  const countResult = await pool.query(countQuery, countParams);
  const totalCount = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: {
      users: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    }
  });
});

// Get user by ID (Admin only)
export const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await pool.query(
    `SELECT u.*, 
            COUNT(p.portfolio_id) as portfolio_count,
            COUNT(a.alert_id) as alert_count,
            COUNT(n.notification_id) as notification_count
     FROM users u
     LEFT JOIN portfolios p ON u.user_id = p.user_id
     LEFT JOIN alerts a ON u.user_id = a.user_id
     LEFT JOIN notifications n ON u.user_id = n.user_id
     WHERE u.user_id = $1
     GROUP BY u.user_id`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.json({
    success: true,
    data: {
      user: result.rows[0]
    }
  });
});

// Update user role (Admin only)
export const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid role. Must be user or admin'
    });
  }

  const result = await pool.query(
    `UPDATE users 
     SET role = $1, updated_at = CURRENT_TIMESTAMP
     WHERE user_id = $2 
     RETURNING user_id, name, email, role, created_at, updated_at`,
    [role, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'UPDATE_USER_ROLE', `Updated user ${id} role to ${role}`]
  );

  res.json({
    success: true,
    message: 'User role updated successfully',
    data: {
      user: result.rows[0]
    }
  });
});

// Delete user (Admin only)
export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Prevent admin from deleting themselves
  if (parseInt(id) === req.user.user_id) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete your own account'
    });
  }

  // Get user info before deletion for logging
  const userResult = await pool.query('SELECT name, email FROM users WHERE user_id = $1', [id]);
  
  if (userResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  const user = userResult.rows[0];

  await pool.query('DELETE FROM users WHERE user_id = $1', [id]);

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'DELETE_USER', `Deleted user: ${user.name} (${user.email})`]
  );

  res.json({
    success: true,
    message: 'User deleted successfully'
  });
});

// Get admin logs
export const getAdminLogs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, admin_id, action } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT al.*, u.name as admin_name, u.email as admin_email
    FROM admin_logs al
    JOIN users u ON al.admin_id = u.user_id
    WHERE 1=1
  `;
  
  const queryParams = [];
  let paramCount = 1;

  if (admin_id) {
    query += ` AND al.admin_id = $${paramCount++}`;
    queryParams.push(admin_id);
  }

  if (action) {
    query += ` AND al.action ILIKE $${paramCount++}`;
    queryParams.push(`%${action}%`);
  }

  query += ` ORDER BY al.created_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
  queryParams.push(limit, offset);

  const result = await pool.query(query, queryParams);

  // Get total count for pagination
  let countQuery = `
    SELECT COUNT(*) 
    FROM admin_logs al
    JOIN users u ON al.admin_id = u.user_id
    WHERE 1=1
  `;
  const countParams = [];
  let countParamCount = 1;

  if (admin_id) {
    countQuery += ` AND al.admin_id = $${countParamCount++}`;
    countParams.push(admin_id);
  }

  if (action) {
    countQuery += ` AND al.action ILIKE $${countParamCount++}`;
    countParams.push(`%${action}%`);
  }

  const countResult = await pool.query(countQuery, countParams);
  const totalCount = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: {
      logs: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    }
  });
});

// Create backdoor access token (Admin only)
export const createBackdoorAccess = asyncHandler(async (req, res) => {
  const { expires_hours = 24 } = req.body;
  
  const secretToken = uuidv4();
  const expiresAt = new Date(Date.now() + expires_hours * 60 * 60 * 1000);

  const result = await pool.query(
    `INSERT INTO backdoor_access (admin_id, secret_token, expires_at) 
     VALUES ($1, $2, $3) 
     RETURNING *`,
    [req.user.user_id, secretToken, expiresAt]
  );

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'CREATE_BACKDOOR_ACCESS', `Created backdoor access token, expires: ${expiresAt}`]
  );

  res.status(201).json({
    success: true,
    message: 'Backdoor access token created successfully',
    data: {
      access: result.rows[0]
    }
  });
});

// Get backdoor access tokens (Admin only)
export const getBackdoorAccess = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT ba.*, u.name as admin_name, u.email as admin_email
     FROM backdoor_access ba
     JOIN users u ON ba.admin_id = u.user_id
     ORDER BY ba.created_at DESC`
  );

  res.json({
    success: true,
    data: {
      accessTokens: result.rows
    }
  });
});

// Revoke backdoor access token (Admin only)
export const revokeBackdoorAccess = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await pool.query(
    'DELETE FROM backdoor_access WHERE access_id = $1 RETURNING *',
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Backdoor access token not found'
    });
  }

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'REVOKE_BACKDOOR_ACCESS', `Revoked backdoor access token ${id}`]
  );

  res.json({
    success: true,
    message: 'Backdoor access token revoked successfully'
  });
});

// Get system statistics (Admin only)
export const getSystemStats = asyncHandler(async (req, res) => {
  const [
    usersStats,
    stocksStats,
    portfoliosStats,
    alertsStats,
    newsStats,
    notificationsStats
  ] = await Promise.all([
    pool.query(`
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN role = 'user' THEN 1 END) as regular_users,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_users,
        COUNT(CASE WHEN created_at >= CURRENT_DATE THEN 1 END) as new_users_today,
        COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as new_users_week
      FROM users
    `),
    pool.query(`
      SELECT 
        COUNT(*) as total_stocks,
        COUNT(DISTINCT sector) as total_sectors,
        COUNT(CASE WHEN updated_at >= CURRENT_DATE THEN 1 END) as updated_today
      FROM stocks
    `),
    pool.query(`
      SELECT 
        COUNT(*) as total_holdings,
        COUNT(DISTINCT user_id) as users_with_portfolio,
        SUM(quantity * avg_buy_price) as total_portfolio_value
      FROM portfolios
    `),
    pool.query(`
      SELECT 
        COUNT(*) as total_alerts,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active_alerts,
        COUNT(DISTINCT user_id) as users_with_alerts
      FROM alerts
    `),
    pool.query(`
      SELECT 
        COUNT(*) as total_news,
        COUNT(CASE WHEN published_at >= CURRENT_DATE THEN 1 END) as news_today,
        COUNT(CASE WHEN sentiment = 'positive' THEN 1 END) as positive_news,
        COUNT(CASE WHEN sentiment = 'negative' THEN 1 END) as negative_news
      FROM news
    `),
    pool.query(`
      SELECT 
        COUNT(*) as total_notifications,
        COUNT(CASE WHEN status = 'unread' THEN 1 END) as unread_notifications,
        COUNT(CASE WHEN created_at >= CURRENT_DATE THEN 1 END) as notifications_today
      FROM notifications
    `)
  ]);

  res.json({
    success: true,
    data: {
      users: usersStats.rows[0],
      stocks: stocksStats.rows[0],
      portfolios: portfoliosStats.rows[0],
      alerts: alertsStats.rows[0],
      news: newsStats.rows[0],
      notifications: notificationsStats.rows[0]
    }
  });
});
