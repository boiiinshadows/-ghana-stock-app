/**
 * Mock database for testing - stores data in memory
 * This allows you to test the API without setting up a real database
 */

// In-memory storage
const data = {
  users: [],
  stocks: [],
  stock_prices: [],
  portfolios: [],
  alerts: [],
  notifications: [],
  news: [],
  admin_logs: [],
  backdoor_access: []
};

// Auto-incrementing IDs
const nextIds = {
  users: 1,
  stocks: 1,
  stock_prices: 1,
  portfolios: 1,
  alerts: 1,
  notifications: 1,
  news: 1,
  admin_logs: 1,
  backdoor_access: 1
};

// Mock database class
class MockDatabase {
  constructor() {
    console.log('🗄️  Using mock database (in-memory storage)');
    this.initializeSampleData();
  }

  async query(sql, params = []) {
    // Parse SQL and execute appropriate operation
    const sqlLower = sql.toLowerCase().trim();
    
    if (sqlLower.startsWith('select')) {
      return this.handleSelect(sql, params);
    } else if (sqlLower.startsWith('insert')) {
      return this.handleInsert(sql, params);
    } else if (sqlLower.startsWith('update')) {
      return this.handleUpdate(sql, params);
    } else if (sqlLower.startsWith('delete')) {
      return this.handleDelete(sql, params);
    } else if (sqlLower.startsWith('create table')) {
      return this.handleCreateTable(sql, params);
    } else {
      // For other SQL operations, return empty result
      return { rows: [], rowCount: 0 };
    }
  }

  handleSelect(sql, params) {
    // Simple SELECT implementation
    if (sql.includes('FROM users WHERE email')) {
      const email = params[0];
      const user = data.users.find(u => u.email === email);
      return { rows: user ? [user] : [] };
    }
    
    if (sql.includes('FROM stocks')) {
      return { rows: data.stocks };
    }
    
    if (sql.includes('FROM users WHERE user_id')) {
      const userId = params[0];
      const user = data.users.find(u => u.user_id === userId);
      return { rows: user ? [user] : [] };
    }
    
    // Default: return empty result
    return { rows: [] };
  }

  handleInsert(sql, params) {
    if (sql.includes('INTO users')) {
      const user = {
        user_id: nextIds.users++,
        name: params[0],
        email: params[1],
        password_hash: params[2],
        role: params[3] || 'user',
        created_at: new Date().toISOString()
      };
      data.users.push(user);
      return { rows: [user], rowCount: 1 };
    }
    
    if (sql.includes('INTO stocks')) {
      const stock = {
        stock_id: nextIds.stocks++,
        ticker: params[0],
        company_name: params[1],
        sector: params[2],
        listed_date: params[3],
        last_price: params[4],
        updated_at: new Date().toISOString()
      };
      data.stocks.push(stock);
      return { rows: [stock], rowCount: 1 };
    }
    
    return { rows: [], rowCount: 0 };
  }

  handleUpdate(sql, params) {
    // Simple UPDATE implementation
    return { rows: [], rowCount: 1 };
  }

  handleDelete(sql, params) {
    // Simple DELETE implementation
    return { rows: [], rowCount: 1 };
  }

  handleCreateTable(sql, params) {
    // Tables are already "created" in our data structure
    return { rows: [], rowCount: 0 };
  }

  async end() {
    console.log('🔌 Mock database connection closed');
  }

  initializeSampleData() {
    // Add some sample data
    data.stocks = [
      {
        stock_id: 1,
        ticker: 'MTNGH',
        company_name: 'MTN Ghana Limited',
        sector: 'Telecommunications',
        listed_date: '2018-05-31',
        last_price: 1.20,
        updated_at: new Date().toISOString()
      },
      {
        stock_id: 2,
        ticker: 'GCB',
        company_name: 'GCB Bank Limited',
        sector: 'Banking',
        listed_date: '1996-11-15',
        last_price: 4.50,
        updated_at: new Date().toISOString()
      }
    ];

    data.news = [
      {
        news_id: 1,
        stock_id: 1,
        headline: 'MTN Ghana Reports Strong Q4 2023 Performance',
        content: 'MTN Ghana has reported impressive financial results...',
        sentiment: 'positive',
        published_at: new Date().toISOString()
      }
    ];

    console.log('📊 Sample data initialized');
  }
}

// Create singleton instance
const mockDb = new MockDatabase();

export default mockDb;
