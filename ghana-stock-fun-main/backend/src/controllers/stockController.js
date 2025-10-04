import pool from '../database/simple-connection.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// Get all stocks with pagination and filtering
export const getAllStocks = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, sector, search } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT s.*, 
           (SELECT close_price FROM stock_prices sp 
            WHERE sp.stock_id = s.stock_id 
            ORDER BY sp.trade_date DESC LIMIT 1) as current_price,
           (SELECT COUNT(*) FROM stock_prices sp 
            WHERE sp.stock_id = s.stock_id) as price_history_count
    FROM stocks s
    WHERE 1=1
  `;
  
  const queryParams = [];
  let paramCount = 1;

  if (sector) {
    query += ` AND s.sector = $${paramCount++}`;
    queryParams.push(sector);
  }

  if (search) {
    query += ` AND (s.ticker ILIKE $${paramCount++} OR s.company_name ILIKE $${paramCount++})`;
    queryParams.push(`%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY s.ticker LIMIT $${paramCount++} OFFSET $${paramCount++}`;
  queryParams.push(limit, offset);

  const result = await pool.query(query, queryParams);

  // Get total count for pagination
  let countQuery = 'SELECT COUNT(*) FROM stocks WHERE 1=1';
  const countParams = [];
  let countParamCount = 1;

  if (sector) {
    countQuery += ` AND sector = $${countParamCount++}`;
    countParams.push(sector);
  }

  if (search) {
    countQuery += ` AND (ticker ILIKE $${countParamCount++} OR company_name ILIKE $${countParamCount++})`;
    countParams.push(`%${search}%`, `%${search}%`);
  }

  const countResult = await pool.query(countQuery, countParams);
  const totalCount = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: {
      stocks: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    }
  });
});

// Get single stock by ID
export const getStockById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await pool.query(
    `SELECT s.*, 
            (SELECT close_price FROM stock_prices sp 
             WHERE sp.stock_id = s.stock_id 
             ORDER BY sp.trade_date DESC LIMIT 1) as current_price
     FROM stocks s 
     WHERE s.stock_id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  res.json({
    success: true,
    data: {
      stock: result.rows[0]
    }
  });
});

// Get stock by ticker
export const getStockByTicker = asyncHandler(async (req, res) => {
  const { ticker } = req.params;

  const result = await pool.query(
    `SELECT s.*, 
            (SELECT close_price FROM stock_prices sp 
             WHERE sp.stock_id = s.stock_id 
             ORDER BY sp.trade_date DESC LIMIT 1) as current_price
     FROM stocks s 
     WHERE s.ticker = $1`,
    [ticker.toUpperCase()]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  res.json({
    success: true,
    data: {
      stock: result.rows[0]
    }
  });
});

// Create new stock (Admin only)
export const createStock = asyncHandler(async (req, res) => {
  const { ticker, company_name, sector, listed_date, last_price } = req.body;

  const result = await pool.query(
    `INSERT INTO stocks (ticker, company_name, sector, listed_date, last_price) 
     VALUES ($1, $2, $3, $4, $5) 
     RETURNING *`,
    [ticker.toUpperCase(), company_name, sector, listed_date, last_price]
  );

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'CREATE_STOCK', `Created stock: ${ticker} - ${company_name}`]
  );

  res.status(201).json({
    success: true,
    message: 'Stock created successfully',
    data: {
      stock: result.rows[0]
    }
  });
});

// Update stock (Admin only)
export const updateStock = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { ticker, company_name, sector, listed_date, last_price } = req.body;

  const result = await pool.query(
    `UPDATE stocks 
     SET ticker = $1, company_name = $2, sector = $3, listed_date = $4, last_price = $5, updated_at = CURRENT_TIMESTAMP
     WHERE stock_id = $6 
     RETURNING *`,
    [ticker?.toUpperCase(), company_name, sector, listed_date, last_price, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'UPDATE_STOCK', `Updated stock: ${result.rows[0].ticker}`]
  );

  res.json({
    success: true,
    message: 'Stock updated successfully',
    data: {
      stock: result.rows[0]
    }
  });
});

// Delete stock (Admin only)
export const deleteStock = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get stock info before deletion for logging
  const stockResult = await pool.query('SELECT ticker, company_name FROM stocks WHERE stock_id = $1', [id]);
  
  if (stockResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  const stock = stockResult.rows[0];

  await pool.query('DELETE FROM stocks WHERE stock_id = $1', [id]);

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'DELETE_STOCK', `Deleted stock: ${stock.ticker} - ${stock.company_name}`]
  );

  res.json({
    success: true,
    message: 'Stock deleted successfully'
  });
});

// Get stock sectors
export const getSectors = asyncHandler(async (req, res) => {
  const result = await pool.query(
    'SELECT DISTINCT sector FROM stocks WHERE sector IS NOT NULL ORDER BY sector'
  );

  res.json({
    success: true,
    data: {
      sectors: result.rows.map(row => row.sector)
    }
  });
});

// Get stock price history
export const getStockPriceHistory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { start_date, end_date, limit = 30 } = req.query;

  let query = `
    SELECT sp.*, s.ticker, s.company_name
    FROM stock_prices sp
    JOIN stocks s ON sp.stock_id = s.stock_id
    WHERE sp.stock_id = $1
  `;
  
  const queryParams = [id];
  let paramCount = 2;

  if (start_date) {
    query += ` AND sp.trade_date >= $${paramCount++}`;
    queryParams.push(start_date);
  }

  if (end_date) {
    query += ` AND sp.trade_date <= $${paramCount++}`;
    queryParams.push(end_date);
  }

  query += ` ORDER BY sp.trade_date DESC LIMIT $${paramCount++}`;
  queryParams.push(limit);

  const result = await pool.query(query, queryParams);

  res.json({
    success: true,
    data: {
      priceHistory: result.rows
    }
  });
});

// Get top gainers/losers
export const getTopPerformers = asyncHandler(async (req, res) => {
  const { type = 'gainers', limit = 10 } = req.query;

  let orderDirection = type === 'gainers' ? 'DESC' : 'ASC';

  const result = await pool.query(
    `SELECT s.*, 
            sp1.close_price as current_price,
            sp2.close_price as previous_price,
            ROUND(((sp1.close_price - sp2.close_price) / sp2.close_price * 100), 2) as change_percent
     FROM stocks s
     JOIN stock_prices sp1 ON s.stock_id = sp1.stock_id
     JOIN stock_prices sp2 ON s.stock_id = sp2.stock_id
     WHERE sp1.trade_date = (SELECT MAX(trade_date) FROM stock_prices WHERE stock_id = s.stock_id)
     AND sp2.trade_date = (
       SELECT MAX(trade_date) 
       FROM stock_prices 
       WHERE stock_id = s.stock_id 
       AND trade_date < sp1.trade_date
     )
     AND sp2.close_price > 0
     ORDER BY change_percent ${orderDirection}
     LIMIT $1`,
    [limit]
  );

  res.json({
    success: true,
    data: {
      performers: result.rows
    }
  });
});
