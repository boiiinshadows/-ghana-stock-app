/**
 * API service for Ghana Stock Backend
 */

// Use environment variable for API URL, fallback to localhost for development
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Types
export interface Stock {
  stock_id: number;
  ticker: string;
  company_name: string;
  sector?: string;
  listed_date?: string;
  last_price?: number;
  current_price?: number;
  updated_at: string;
}

export interface User {
  user_id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// API Client
class ApiClient {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.token = localStorage.getItem('auth_token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Auth methods
  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });

    if (response.success && response.data.token) {
      this.token = response.data.token;
      localStorage.setItem('auth_token', this.token);
    }

    return response;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (response.success && response.data.token) {
      this.token = response.data.token;
      localStorage.setItem('auth_token', this.token);
    }

    return response;
  }

  async logout(): Promise<void> {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  // Stock methods
  async getStocks(page = 1, limit = 20): Promise<ApiResponse<{ stocks: Stock[]; pagination: any }>> {
    return this.request(`/stocks?page=${page}&limit=${limit}`);
  }

  async getStockById(id: number): Promise<ApiResponse<{ stock: Stock }>> {
    return this.request(`/stocks/${id}`);
  }

  async getStockByTicker(ticker: string): Promise<ApiResponse<{ stock: Stock }>> {
    return this.request(`/stocks/ticker/${ticker}`);
  }

  async getSectors(): Promise<ApiResponse<{ sectors: string[] }>> {
    return this.request('/stocks/sectors');
  }

  async getTopPerformers(type: 'gainers' | 'losers' = 'gainers', limit = 10): Promise<ApiResponse<{ performers: Stock[] }>> {
    return this.request(`/stocks/top-performers?type=${type}&limit=${limit}`);
  }

  // Portfolio methods
  async getPortfolio(): Promise<ApiResponse<{ portfolio: any[]; summary: any }>> {
    return this.request('/portfolio');
  }

  async addToPortfolio(stockId: number, quantity: number, avgBuyPrice: number): Promise<ApiResponse<{ holding: any }>> {
    return this.request('/portfolio', {
      method: 'POST',
      body: JSON.stringify({ stock_id: stockId, quantity, avg_buy_price: avgBuyPrice }),
    });
  }

  // News methods
  async getNews(page = 1, limit = 20): Promise<ApiResponse<{ news: any[]; pagination: any }>> {
    return this.request(`/news?page=${page}&limit=${limit}`);
  }

  async getLatestNews(limit = 10): Promise<ApiResponse<{ news: any[] }>> {
    return this.request(`/news/latest?limit=${limit}`);
  }

  // Health check
  async healthCheck(): Promise<{ success: boolean; message: string }> {
    const healthUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
    return fetch(`${healthUrl}/health`).then(res => res.json());
  }
}

// Create and export API client instance
export const api = new ApiClient(API_BASE_URL);

// Helper function to check if user is authenticated
export const isAuthenticated = (): boolean => {
  return !!localStorage.getItem('auth_token');
};

// Helper function to get current user token
export const getAuthToken = (): string | null => {
  return localStorage.getItem('auth_token');
};
