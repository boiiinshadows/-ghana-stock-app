import pool from '../database/simple-connection.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// Get user's portfolio
export const getUserPortfolio = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;

  const result = await pool.query(
    `SELECT p.*, s.ticker, s.company_name, s.sector,
            (SELECT close_price FROM stock_prices sp 
             WHERE sp.stock_id = s.stock_id 
             ORDER BY sp.trade_date DESC LIMIT 1) as current_price,
            (p.quantity * (SELECT close_price FROM stock_prices sp 
                          WHERE sp.stock_id = s.stock_id 
                          ORDER BY sp.trade_date DESC LIMIT 1)) as current_value,
            (p.quantity * p.avg_buy_price) as total_cost,
            ROUND((((SELECT close_price FROM stock_prices sp 
                    WHERE sp.stock_id = s.stock_id 
                    ORDER BY sp.trade_date DESC LIMIT 1) - p.avg_buy_price) / p.avg_buy_price * 100), 2) as gain_loss_percent
     FROM portfolios p
     JOIN stocks s ON p.stock_id = s.stock_id
     WHERE p.user_id = $1
     ORDER BY s.ticker`,
    [userId]
  );

  // Calculate portfolio summary
  let totalValue = 0;
  let totalCost = 0;
  let totalGainLoss = 0;

  result.rows.forEach(holding => {
    totalValue += parseFloat(holding.current_value || 0);
    totalCost += parseFloat(holding.total_cost || 0);
  });

  totalGainLoss = totalValue - totalCost;
  const totalGainLossPercent = totalCost > 0 ? ((totalGainLoss / totalCost) * 100) : 0;

  res.json({
    success: true,
    data: {
      portfolio: result.rows,
      summary: {
        totalValue: Math.round(totalValue * 100) / 100,
        totalCost: Math.round(totalCost * 100) / 100,
        totalGainLoss: Math.round(totalGainLoss * 100) / 100,
        totalGainLossPercent: Math.round(totalGainLossPercent * 100) / 100,
        holdingsCount: result.rows.length
      }
    }
  });
});

// Add stock to portfolio
export const addToPortfolio = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { stock_id, quantity, avg_buy_price } = req.body;

  // Check if stock exists
  const stockResult = await pool.query('SELECT * FROM stocks WHERE stock_id = $1', [stock_id]);
  if (stockResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  // Check if user already has this stock in portfolio
  const existingHolding = await pool.query(
    'SELECT * FROM portfolios WHERE user_id = $1 AND stock_id = $2',
    [userId, stock_id]
  );

  if (existingHolding.rows.length > 0) {
    // Update existing holding
    const existing = existingHolding.rows[0];
    const newQuantity = existing.quantity + quantity;
    const newAvgPrice = ((existing.quantity * existing.avg_buy_price) + (quantity * avg_buy_price)) / newQuantity;

    const result = await pool.query(
      `UPDATE portfolios 
       SET quantity = $1, avg_buy_price = $2, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $3 AND stock_id = $4
       RETURNING *`,
      [newQuantity, newAvgPrice, userId, stock_id]
    );

    res.json({
      success: true,
      message: 'Portfolio updated successfully',
      data: {
        holding: result.rows[0]
      }
    });
  } else {
    // Create new holding
    const result = await pool.query(
      `INSERT INTO portfolios (user_id, stock_id, quantity, avg_buy_price) 
       VALUES ($1, $2, $3, $4) 
       RETURNING *`,
      [userId, stock_id, quantity, avg_buy_price]
    );

    res.status(201).json({
      success: true,
      message: 'Stock added to portfolio successfully',
      data: {
        holding: result.rows[0]
      }
    });
  }
});

// Update portfolio holding
export const updatePortfolioHolding = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { stock_id } = req.params;
  const { quantity, avg_buy_price } = req.body;

  const result = await pool.query(
    `UPDATE portfolios 
     SET quantity = $1, avg_buy_price = $2, updated_at = CURRENT_TIMESTAMP
     WHERE user_id = $3 AND stock_id = $4
     RETURNING *`,
    [quantity, avg_buy_price, userId, stock_id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Portfolio holding not found'
    });
  }

  res.json({
    success: true,
    message: 'Portfolio holding updated successfully',
    data: {
      holding: result.rows[0]
    }
  });
});

// Remove stock from portfolio
export const removeFromPortfolio = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { stock_id } = req.params;

  const result = await pool.query(
    'DELETE FROM portfolios WHERE user_id = $1 AND stock_id = $2 RETURNING *',
    [userId, stock_id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Portfolio holding not found'
    });
  }

  res.json({
    success: true,
    message: 'Stock removed from portfolio successfully'
  });
});

// Get portfolio performance over time
export const getPortfolioPerformance = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { days = 30 } = req.query;

  // Get user's current holdings
  const holdingsResult = await pool.query(
    'SELECT stock_id, quantity, avg_buy_price FROM portfolios WHERE user_id = $1',
    [userId]
  );

  if (holdingsResult.rows.length === 0) {
    return res.json({
      success: true,
      data: {
        performance: [],
        message: 'No holdings found'
      }
    });
  }

  const holdings = holdingsResult.rows;
  const stockIds = holdings.map(h => h.stock_id);

  // Get price history for user's stocks
  const priceHistoryResult = await pool.query(
    `SELECT sp.stock_id, sp.trade_date, sp.close_price, s.ticker
     FROM stock_prices sp
     JOIN stocks s ON sp.stock_id = s.stock_id
     WHERE sp.stock_id = ANY($1)
     AND sp.trade_date >= CURRENT_DATE - INTERVAL '${days} days'
     ORDER BY sp.trade_date ASC`,
    [stockIds]
  );

  // Calculate portfolio value for each date
  const performanceData = {};
  
  priceHistoryResult.rows.forEach(price => {
    const date = price.trade_date.toISOString().split('T')[0];
    if (!performanceData[date]) {
      performanceData[date] = { date, totalValue: 0, totalCost: 0 };
    }
    
    const holding = holdings.find(h => h.stock_id === price.stock_id);
    if (holding) {
      performanceData[date].totalValue += holding.quantity * price.close_price;
      performanceData[date].totalCost += holding.quantity * holding.avg_buy_price;
    }
  });

  // Convert to array and calculate gain/loss
  const performance = Object.values(performanceData).map(day => ({
    ...day,
    gainLoss: day.totalValue - day.totalCost,
    gainLossPercent: day.totalCost > 0 ? ((day.totalValue - day.totalCost) / day.totalCost * 100) : 0
  }));

  res.json({
    success: true,
    data: {
      performance: performance.sort((a, b) => new Date(a.date) - new Date(b.date))
    }
  });
});

// Get portfolio allocation by sector
export const getPortfolioAllocation = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;

  const result = await pool.query(
    `SELECT s.sector,
            SUM(p.quantity * (SELECT close_price FROM stock_prices sp 
                             WHERE sp.stock_id = s.stock_id 
                             ORDER BY sp.trade_date DESC LIMIT 1)) as sector_value,
            COUNT(*) as holdings_count
     FROM portfolios p
     JOIN stocks s ON p.stock_id = s.stock_id
     WHERE p.user_id = $1 AND s.sector IS NOT NULL
     GROUP BY s.sector
     ORDER BY sector_value DESC`,
    [userId]
  );

  // Calculate total portfolio value
  const totalValue = result.rows.reduce((sum, row) => sum + parseFloat(row.sector_value), 0);

  // Add percentage allocation
  const allocation = result.rows.map(row => ({
    sector: row.sector,
    value: Math.round(parseFloat(row.sector_value) * 100) / 100,
    percentage: totalValue > 0 ? Math.round((parseFloat(row.sector_value) / totalValue) * 100 * 100) / 100 : 0,
    holdingsCount: parseInt(row.holdings_count)
  }));

  res.json({
    success: true,
    data: {
      allocation,
      totalValue: Math.round(totalValue * 100) / 100
    }
  });
});
