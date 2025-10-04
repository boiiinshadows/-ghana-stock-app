import pool from '../database/simple-connection.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// Get user's notifications
export const getUserNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT notification_id, message, status, created_at
    FROM notifications
    WHERE user_id = $1
  `;
  
  const queryParams = [userId];
  let paramCount = 2;

  if (status) {
    query += ` AND status = $${paramCount++}`;
    queryParams.push(status);
  }

  query += ` ORDER BY created_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
  queryParams.push(limit, offset);

  const result = await pool.query(query, queryParams);

  // Get total count for pagination
  let countQuery = 'SELECT COUNT(*) FROM notifications WHERE user_id = $1';
  const countParams = [userId];
  let countParamCount = 2;

  if (status) {
    countQuery += ` AND status = $${countParamCount++}`;
    countParams.push(status);
  }

  const countResult = await pool.query(countQuery, countParams);
  const totalCount = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: {
      notifications: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    }
  });
});

// Mark notification as read
export const markAsRead = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { id } = req.params;

  const result = await pool.query(
    `UPDATE notifications 
     SET status = 'read' 
     WHERE notification_id = $1 AND user_id = $2
     RETURNING *`,
    [id, userId]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }

  res.json({
    success: true,
    message: 'Notification marked as read',
    data: {
      notification: result.rows[0]
    }
  });
});

// Mark all notifications as read
export const markAllAsRead = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;

  const result = await pool.query(
    `UPDATE notifications 
     SET status = 'read' 
     WHERE user_id = $1 AND status = 'unread'
     RETURNING notification_id`,
    [userId]
  );

  res.json({
    success: true,
    message: `${result.rows.length} notifications marked as read`
  });
});

// Delete notification
export const deleteNotification = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { id } = req.params;

  const result = await pool.query(
    'DELETE FROM notifications WHERE notification_id = $1 AND user_id = $2 RETURNING *',
    [id, userId]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }

  res.json({
    success: true,
    message: 'Notification deleted successfully'
  });
});

// Delete all notifications
export const deleteAllNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { status } = req.query;

  let query = 'DELETE FROM notifications WHERE user_id = $1';
  const queryParams = [userId];
  let paramCount = 2;

  if (status) {
    query += ` AND status = $${paramCount++}`;
    queryParams.push(status);
  }

  query += ' RETURNING notification_id';

  const result = await pool.query(query, queryParams);

  res.json({
    success: true,
    message: `${result.rows.length} notifications deleted`
  });
});

// Get notification statistics
export const getNotificationStats = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;

  const result = await pool.query(
    `SELECT 
       COUNT(*) as total_notifications,
       COUNT(CASE WHEN status = 'unread' THEN 1 END) as unread_count,
       COUNT(CASE WHEN status = 'read' THEN 1 END) as read_count,
       COUNT(CASE WHEN created_at >= CURRENT_DATE THEN 1 END) as today_count,
       COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as week_count
     FROM notifications 
     WHERE user_id = $1`,
    [userId]
  );

  res.json({
    success: true,
    data: {
      stats: result.rows[0]
    }
  });
});

// Create notification (Admin only)
export const createNotification = asyncHandler(async (req, res) => {
  const { user_id, message } = req.body;

  // Verify user exists
  const userResult = await pool.query('SELECT user_id FROM users WHERE user_id = $1', [user_id]);
  if (userResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  const result = await pool.query(
    'INSERT INTO notifications (user_id, message) VALUES ($1, $2) RETURNING *',
    [user_id, message]
  );

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'CREATE_NOTIFICATION', `Created notification for user ${user_id}`]
  );

  res.status(201).json({
    success: true,
    message: 'Notification created successfully',
    data: {
      notification: result.rows[0]
    }
  });
});

// Broadcast notification to all users (Admin only)
export const broadcastNotification = asyncHandler(async (req, res) => {
  const { message } = req.body;

  // Get all user IDs
  const usersResult = await pool.query('SELECT user_id FROM users WHERE role = $1', ['user']);
  
  if (usersResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'No users found to broadcast to'
    });
  }

  // Create notifications for all users
  const notifications = usersResult.rows.map(user => [user.user_id, message]);
  
  await pool.query(
    `INSERT INTO notifications (user_id, message) 
     SELECT unnest($1::int[]), unnest($2::text[])`,
    [
      notifications.map(n => n[0]),
      notifications.map(n => n[1])
    ]
  );

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'BROADCAST_NOTIFICATION', `Broadcasted to ${usersResult.rows.length} users`]
  );

  res.json({
    success: true,
    message: `Notification broadcasted to ${usersResult.rows.length} users`
  });
});
