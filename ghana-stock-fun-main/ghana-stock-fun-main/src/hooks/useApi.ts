/**
 * React hooks for API integration
 */

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, Stock, AuthResponse, ApiResponse } from '@/lib/api';

// Auth hooks
export const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    setIsAuthenticated(!!token);
  }, []);

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      api.login(email, password),
    onSuccess: () => {
      setIsAuthenticated(true);
    },
  });

  const registerMutation = useMutation({
    mutationFn: ({ name, email, password }: { name: string; email: string; password: string }) =>
      api.register(name, email, password),
    onSuccess: () => {
      setIsAuthenticated(true);
    },
  });

  const logout = () => {
    api.logout();
    setIsAuthenticated(false);
  };

  return {
    isAuthenticated,
    login: loginMutation.mutate,
    register: registerMutation.mutate,
    logout,
    isLoading: loginMutation.isPending || registerMutation.isPending,
    error: loginMutation.error || registerMutation.error,
  };
};

// Stocks hooks
export const useStocks = (page = 1, limit = 20) => {
  return useQuery({
    queryKey: ['stocks', page, limit],
    queryFn: () => api.getStocks(page, limit),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useStock = (id: number) => {
  return useQuery({
    queryKey: ['stock', id],
    queryFn: () => api.getStockById(id),
    enabled: !!id,
  });
};

export const useStockByTicker = (ticker: string) => {
  return useQuery({
    queryKey: ['stock', ticker],
    queryFn: () => api.getStockByTicker(ticker),
    enabled: !!ticker,
  });
};

export const useSectors = () => {
  return useQuery({
    queryKey: ['sectors'],
    queryFn: () => api.getSectors(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useTopPerformers = (type: 'gainers' | 'losers' = 'gainers', limit = 10) => {
  return useQuery({
    queryKey: ['topPerformers', type, limit],
    queryFn: () => api.getTopPerformers(type, limit),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

// Portfolio hooks
export const usePortfolio = () => {
  return useQuery({
    queryKey: ['portfolio'],
    queryFn: () => api.getPortfolio(),
    staleTime: 1 * 60 * 1000, // 1 minute
  });
};

export const useAddToPortfolio = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ stockId, quantity, avgBuyPrice }: { stockId: number; quantity: number; avgBuyPrice: number }) =>
      api.addToPortfolio(stockId, quantity, avgBuyPrice),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio'] });
    },
  });
};

// News hooks
export const useNews = (page = 1, limit = 20) => {
  return useQuery({
    queryKey: ['news', page, limit],
    queryFn: () => api.getNews(page, limit),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useLatestNews = (limit = 10) => {
  return useQuery({
    queryKey: ['latestNews', limit],
    queryFn: () => api.getLatestNews(limit),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

// Health check hook
export const useHealthCheck = () => {
  return useQuery({
    queryKey: ['health'],
    queryFn: () => api.healthCheck(),
    refetchInterval: 30 * 1000, // Check every 30 seconds
    retry: 3,
  });
};
