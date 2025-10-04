import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pkg;

// Supabase connection configuration
const pool = new Pool({
  host: process.env.SUPABASE_HOST || process.env.DB_HOST || 'localhost',
  port: process.env.SUPABASE_PORT || process.env.DB_PORT || 5432,
  database: process.env.SUPABASE_DB_NAME || process.env.DB_NAME || 'ghana_stocks',
  user: process.env.SUPABASE_USER || process.env.DB_USER || 'postgres',
  password: process.env.SUPABASE_PASSWORD || process.env.DB_PASSWORD || 'password',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 20000,
});

// Test database connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Database connection error:', err);
});

export default pool;
