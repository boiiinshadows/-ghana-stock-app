import { body, param, query, validationResult } from 'express-validator';

export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// User validation rules
export const validateUserRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  handleValidationErrors
];

export const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

// Stock validation rules
export const validateStockId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Valid stock ID is required'),
  handleValidationErrors
];

export const validateStockCreation = [
  body('ticker')
    .trim()
    .isLength({ min: 1, max: 10 })
    .withMessage('Ticker must be between 1 and 10 characters'),
  body('company_name')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Company name must be between 1 and 200 characters'),
  body('sector')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Sector must be less than 100 characters'),
  body('listed_date')
    .optional()
    .isISO8601()
    .withMessage('Valid date format is required'),
  body('last_price')
    .optional()
    .isDecimal()
    .withMessage('Last price must be a valid decimal'),
  handleValidationErrors
];

// Portfolio validation rules
export const validatePortfolioEntry = [
  body('stock_id')
    .isInt({ min: 1 })
    .withMessage('Valid stock ID is required'),
  body('quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be a positive integer'),
  body('avg_buy_price')
    .isDecimal()
    .withMessage('Average buy price must be a valid decimal'),
  handleValidationErrors
];

// Alert validation rules
export const validateAlert = [
  body('stock_id')
    .isInt({ min: 1 })
    .withMessage('Valid stock ID is required'),
  body('alert_type')
    .isIn(['price_above', 'price_below', 'dividend', 'news'])
    .withMessage('Valid alert type is required'),
  body('alert_value')
    .optional()
    .isDecimal()
    .withMessage('Alert value must be a valid decimal'),
  handleValidationErrors
];

// Price history validation rules
export const validatePriceHistory = [
  body('stock_id')
    .isInt({ min: 1 })
    .withMessage('Valid stock ID is required'),
  body('trade_date')
    .isISO8601()
    .withMessage('Valid trade date is required'),
  body('open_price')
    .optional()
    .isDecimal()
    .withMessage('Open price must be a valid decimal'),
  body('close_price')
    .optional()
    .isDecimal()
    .withMessage('Close price must be a valid decimal'),
  body('high_price')
    .optional()
    .isDecimal()
    .withMessage('High price must be a valid decimal'),
  body('low_price')
    .optional()
    .isDecimal()
    .withMessage('Low price must be a valid decimal'),
  body('volume')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Volume must be a non-negative integer'),
  handleValidationErrors
];

// News validation rules
export const validateNews = [
  body('stock_id')
    .isInt({ min: 1 })
    .withMessage('Valid stock ID is required'),
  body('headline')
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('Headline must be between 1 and 300 characters'),
  body('content')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Content must be less than 5000 characters'),
  body('sentiment')
    .optional()
    .isIn(['positive', 'neutral', 'negative'])
    .withMessage('Sentiment must be positive, neutral, or negative'),
  handleValidationErrors
];

// Query parameter validation
export const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

export const validateDateRange = [
  query('start_date')
    .optional()
    .isISO8601()
    .withMessage('Start date must be in valid ISO format'),
  query('end_date')
    .optional()
    .isISO8601()
    .withMessage('End date must be in valid ISO format'),
  handleValidationErrors
];
