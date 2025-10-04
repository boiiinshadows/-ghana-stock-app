import pool from '../database/simple-connection.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// Get all news with pagination and filtering
export const getAllNews = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, stock_id, sentiment, search } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT n.*, s.ticker, s.company_name
    FROM news n
    JOIN stocks s ON n.stock_id = s.stock_id
    WHERE 1=1
  `;
  
  const queryParams = [];
  let paramCount = 1;

  if (stock_id) {
    query += ` AND n.stock_id = $${paramCount++}`;
    queryParams.push(stock_id);
  }

  if (sentiment) {
    query += ` AND n.sentiment = $${paramCount++}`;
    queryParams.push(sentiment);
  }

  if (search) {
    query += ` AND (n.headline ILIKE $${paramCount++} OR n.content ILIKE $${paramCount++})`;
    queryParams.push(`%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY n.published_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
  queryParams.push(limit, offset);

  const result = await pool.query(query, queryParams);

  // Get total count for pagination
  let countQuery = `
    SELECT COUNT(*) 
    FROM news n
    JOIN stocks s ON n.stock_id = s.stock_id
    WHERE 1=1
  `;
  const countParams = [];
  let countParamCount = 1;

  if (stock_id) {
    countQuery += ` AND n.stock_id = $${countParamCount++}`;
    countParams.push(stock_id);
  }

  if (sentiment) {
    countQuery += ` AND n.sentiment = $${countParamCount++}`;
    countParams.push(sentiment);
  }

  if (search) {
    countQuery += ` AND (n.headline ILIKE $${countParamCount++} OR n.content ILIKE $${countParamCount++})`;
    countParams.push(`%${search}%`, `%${search}%`);
  }

  const countResult = await pool.query(countQuery, countParams);
  const totalCount = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: {
      news: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    }
  });
});

// Get single news article
export const getNewsById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await pool.query(
    `SELECT n.*, s.ticker, s.company_name
     FROM news n
     JOIN stocks s ON n.stock_id = s.stock_id
     WHERE n.news_id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'News article not found'
    });
  }

  res.json({
    success: true,
    data: {
      news: result.rows[0]
    }
  });
});

// Get news for specific stock
export const getStockNews = asyncHandler(async (req, res) => {
  const { stock_id } = req.params;
  const { page = 1, limit = 10, sentiment } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT n.*, s.ticker, s.company_name
    FROM news n
    JOIN stocks s ON n.stock_id = s.stock_id
    WHERE n.stock_id = $1
  `;
  
  const queryParams = [stock_id];
  let paramCount = 2;

  if (sentiment) {
    query += ` AND n.sentiment = $${paramCount++}`;
    queryParams.push(sentiment);
  }

  query += ` ORDER BY n.published_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
  queryParams.push(limit, offset);

  const result = await pool.query(query, queryParams);

  res.json({
    success: true,
    data: {
      news: result.rows
    }
  });
});

// Create news article (Admin only)
export const createNews = asyncHandler(async (req, res) => {
  const { stock_id, headline, content, sentiment } = req.body;

  // Check if stock exists
  const stockResult = await pool.query('SELECT * FROM stocks WHERE stock_id = $1', [stock_id]);
  if (stockResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  const result = await pool.query(
    `INSERT INTO news (stock_id, headline, content, sentiment) 
     VALUES ($1, $2, $3, $4) 
     RETURNING *`,
    [stock_id, headline, content, sentiment]
  );

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'CREATE_NEWS', `Created news: ${headline}`]
  );

  res.status(201).json({
    success: true,
    message: 'News article created successfully',
    data: {
      news: result.rows[0]
    }
  });
});

// Update news article (Admin only)
export const updateNews = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { stock_id, headline, content, sentiment } = req.body;

  const result = await pool.query(
    `UPDATE news 
     SET stock_id = $1, headline = $2, content = $3, sentiment = $4, updated_at = CURRENT_TIMESTAMP
     WHERE news_id = $5 
     RETURNING *`,
    [stock_id, headline, content, sentiment, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'News article not found'
    });
  }

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'UPDATE_NEWS', `Updated news: ${headline}`]
  );

  res.json({
    success: true,
    message: 'News article updated successfully',
    data: {
      news: result.rows[0]
    }
  });
});

// Delete news article (Admin only)
export const deleteNews = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get news info before deletion for logging
  const newsResult = await pool.query('SELECT headline FROM news WHERE news_id = $1', [id]);
  
  if (newsResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'News article not found'
    });
  }

  const news = newsResult.rows[0];

  await pool.query('DELETE FROM news WHERE news_id = $1', [id]);

  // Log admin action
  await pool.query(
    'INSERT INTO admin_logs (admin_id, action, details) VALUES ($1, $2, $3)',
    [req.user.user_id, 'DELETE_NEWS', `Deleted news: ${news.headline}`]
  );

  res.json({
    success: true,
    message: 'News article deleted successfully'
  });
});

// Get latest news
export const getLatestNews = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  const result = await pool.query(
    `SELECT n.*, s.ticker, s.company_name
     FROM news n
     JOIN stocks s ON n.stock_id = s.stock_id
     ORDER BY n.published_at DESC
     LIMIT $1`,
    [limit]
  );

  res.json({
    success: true,
    data: {
      news: result.rows
    }
  });
});

// Get news by sentiment
export const getNewsBySentiment = asyncHandler(async (req, res) => {
  const { sentiment } = req.params;
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  if (!['positive', 'neutral', 'negative'].includes(sentiment)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid sentiment. Must be positive, neutral, or negative'
    });
  }

  const result = await pool.query(
    `SELECT n.*, s.ticker, s.company_name
     FROM news n
     JOIN stocks s ON n.stock_id = s.stock_id
     WHERE n.sentiment = $1
     ORDER BY n.published_at DESC
     LIMIT $2 OFFSET $3`,
    [sentiment, limit, offset]
  );

  res.json({
    success: true,
    data: {
      news: result.rows
    }
  });
});

// Get news statistics
export const getNewsStats = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT 
       COUNT(*) as total_news,
       COUNT(CASE WHEN sentiment = 'positive' THEN 1 END) as positive_news,
       COUNT(CASE WHEN sentiment = 'neutral' THEN 1 END) as neutral_news,
       COUNT(CASE WHEN sentiment = 'negative' THEN 1 END) as negative_news,
       COUNT(CASE WHEN published_at >= CURRENT_DATE THEN 1 END) as today_news,
       COUNT(CASE WHEN published_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as week_news
     FROM news`
  );

  res.json({
    success: true,
    data: {
      stats: result.rows[0]
    }
  });
});
