import pool from '../database/simple-connection.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// Get user's alerts
export const getUserAlerts = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { is_active } = req.query;

  let query = `
    SELECT a.*, s.ticker, s.company_name,
           (SELECT close_price FROM stock_prices sp 
            WHERE sp.stock_id = s.stock_id 
            ORDER BY sp.trade_date DESC LIMIT 1) as current_price
    FROM alerts a
    JOIN stocks s ON a.stock_id = s.stock_id
    WHERE a.user_id = $1
  `;
  
  const queryParams = [userId];
  let paramCount = 2;

  if (is_active !== undefined) {
    query += ` AND a.is_active = $${paramCount++}`;
    queryParams.push(is_active === 'true');
  }

  query += ` ORDER BY a.created_at DESC`;

  const result = await pool.query(query, queryParams);

  res.json({
    success: true,
    data: {
      alerts: result.rows
    }
  });
});

// Create new alert
export const createAlert = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { stock_id, alert_type, alert_value } = req.body;

  // Check if stock exists
  const stockResult = await pool.query('SELECT * FROM stocks WHERE stock_id = $1', [stock_id]);
  if (stockResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  // Validate alert type and value
  if (['price_above', 'price_below'].includes(alert_type) && !alert_value) {
    return res.status(400).json({
      success: false,
      message: 'Alert value is required for price alerts'
    });
  }

  // Check if user already has the same alert
  const existingAlert = await pool.query(
    `SELECT alert_id FROM alerts 
     WHERE user_id = $1 AND stock_id = $2 AND alert_type = $3 AND alert_value = $4 AND is_active = true`,
    [userId, stock_id, alert_type, alert_value]
  );

  if (existingAlert.rows.length > 0) {
    return res.status(409).json({
      success: false,
      message: 'Similar alert already exists'
    });
  }

  const result = await pool.query(
    `INSERT INTO alerts (user_id, stock_id, alert_type, alert_value) 
     VALUES ($1, $2, $3, $4) 
     RETURNING *`,
    [userId, stock_id, alert_type, alert_value]
  );

  res.status(201).json({
    success: true,
    message: 'Alert created successfully',
    data: {
      alert: result.rows[0]
    }
  });
});

// Update alert
export const updateAlert = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { id } = req.params;
  const { alert_type, alert_value, is_active } = req.body;

  const result = await pool.query(
    `UPDATE alerts 
     SET alert_type = $1, alert_value = $2, is_active = $3, updated_at = CURRENT_TIMESTAMP
     WHERE alert_id = $4 AND user_id = $5
     RETURNING *`,
    [alert_type, alert_value, is_active, id, userId]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found'
    });
  }

  res.json({
    success: true,
    message: 'Alert updated successfully',
    data: {
      alert: result.rows[0]
    }
  });
});

// Delete alert
export const deleteAlert = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { id } = req.params;

  const result = await pool.query(
    'DELETE FROM alerts WHERE alert_id = $1 AND user_id = $2 RETURNING *',
    [id, userId]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found'
    });
  }

  res.json({
    success: true,
    message: 'Alert deleted successfully'
  });
});

// Toggle alert status
export const toggleAlert = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { id } = req.params;

  const result = await pool.query(
    `UPDATE alerts 
     SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP
     WHERE alert_id = $1 AND user_id = $2
     RETURNING *`,
    [id, userId]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found'
    });
  }

  res.json({
    success: true,
    message: `Alert ${result.rows[0].is_active ? 'activated' : 'deactivated'} successfully`,
    data: {
      alert: result.rows[0]
    }
  });
});

// Check and trigger alerts (called by scheduled job or manually)
export const checkAlerts = asyncHandler(async (req, res) => {
  // Get all active price alerts
  const alertsResult = await pool.query(
    `SELECT a.*, s.ticker, s.company_name,
            (SELECT close_price FROM stock_prices sp 
             WHERE sp.stock_id = s.stock_id 
             ORDER BY sp.trade_date DESC LIMIT 1) as current_price
     FROM alerts a
     JOIN stocks s ON a.stock_id = s.stock_id
     WHERE a.is_active = true 
     AND a.alert_type IN ('price_above', 'price_below')
     AND EXISTS (SELECT 1 FROM stock_prices sp WHERE sp.stock_id = s.stock_id)`
  );

  const triggeredAlerts = [];

  for (const alert of alertsResult.rows) {
    let shouldTrigger = false;
    let message = '';

    if (alert.alert_type === 'price_above' && alert.current_price >= alert.alert_value) {
      shouldTrigger = true;
      message = `${alert.ticker} price (${alert.current_price}) is above your alert threshold (${alert.alert_value})`;
    } else if (alert.alert_type === 'price_below' && alert.current_price <= alert.alert_value) {
      shouldTrigger = true;
      message = `${alert.ticker} price (${alert.current_price}) is below your alert threshold (${alert.alert_value})`;
    }

    if (shouldTrigger) {
      // Create notification
      await pool.query(
        'INSERT INTO notifications (user_id, message) VALUES ($1, $2)',
        [alert.user_id, message]
      );

      // Deactivate the alert to prevent spam
      await pool.query(
        'UPDATE alerts SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE alert_id = $1',
        [alert.alert_id]
      );

      triggeredAlerts.push({
        alert_id: alert.alert_id,
        user_id: alert.user_id,
        ticker: alert.ticker,
        message
      });
    }
  }

  res.json({
    success: true,
    message: `Checked ${alertsResult.rows.length} alerts, triggered ${triggeredAlerts.length}`,
    data: {
      triggeredAlerts
    }
  });
});

// Get alert statistics
export const getAlertStats = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;

  const result = await pool.query(
    `SELECT 
       COUNT(*) as total_alerts,
       COUNT(CASE WHEN is_active = true THEN 1 END) as active_alerts,
       COUNT(CASE WHEN alert_type = 'price_above' THEN 1 END) as price_above_alerts,
       COUNT(CASE WHEN alert_type = 'price_below' THEN 1 END) as price_below_alerts,
       COUNT(CASE WHEN alert_type = 'dividend' THEN 1 END) as dividend_alerts,
       COUNT(CASE WHEN alert_type = 'news' THEN 1 END) as news_alerts
     FROM alerts 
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
