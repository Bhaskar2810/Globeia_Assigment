import axios from 'axios';
import type {
  ApiResponse,
  AuthResult,
  AuthUser,
  CustomerTrackingResult,
  DashboardStats,
  Order,
  OrderFilters,
  OrderHistoryEntry,
  PriorityOrder,
} from '../types';

export const TOKEN_STORAGE_KEY = 'papertrail_token';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiError(error: unknown): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return error.response?.data?.error?.message ?? error.message ?? 'Request failed.';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred.';
}

export const authApi = {
  async signup(payload: { username: string; email: string; password: string }): Promise<AuthResult> {
    const res = await api.post<ApiResponse<AuthResult>>('/auth/signup', payload);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.error?.message ?? 'Signup failed');
    }
    return res.data.data;
  },

  async login(payload: { identifier: string; password: string }): Promise<AuthResult> {
    const res = await api.post<ApiResponse<AuthResult>>('/auth/login', payload);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.error?.message ?? 'Login failed');
    }
    return res.data.data;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async me(): Promise<AuthUser> {
    const res = await api.get<ApiResponse<{ user: AuthUser }>>('/auth/me');
    if (!res.data.success || !res.data.data) {
      throw new Error('Could not load current user');
    }
    return res.data.data.user;
  },
};

export const ordersApi = {
  async list(filters: OrderFilters = {}): Promise<Order[]> {
    const params: Record<string, string> = {};
    if (filters.stage) params.stage = filters.stage;
    if (filters.risk) params.risk = filters.risk;
    if (filters.search?.trim()) params.search = filters.search.trim();

    const res = await api.get<ApiResponse<Order[]>>('/orders', { params });
    return res.data.data ?? [];
  },

  async getById(id: string): Promise<Order> {
    const res = await api.get<ApiResponse<Order>>(`/orders/${id}`);
    if (!res.data.data) throw new Error('Order not found');
    return res.data.data;
  },

  async getHistory(id: string): Promise<OrderHistoryEntry[]> {
    const res = await api.get<ApiResponse<OrderHistoryEntry[]>>(`/orders/${id}/history`);
    return res.data.data ?? [];
  },

  async advance(id: string, payload: { actorName?: string; reason?: string }): Promise<Order> {
    const res = await api.patch<ApiResponse<Order>>(`/orders/${id}/advance`, payload);
    if (!res.data.data) throw new Error('Failed to advance order');
    return res.data.data;
  },

  async hold(id: string, payload: { reason: string; actorName?: string }): Promise<Order> {
    const res = await api.patch<ApiResponse<Order>>(`/orders/${id}/hold`, payload);
    if (!res.data.data) throw new Error('Failed to place order on hold');
    return res.data.data;
  },

  async resume(id: string, payload: { actorName?: string; reason?: string }): Promise<Order> {
    const res = await api.patch<ApiResponse<Order>>(`/orders/${id}/resume`, payload);
    if (!res.data.data) throw new Error('Failed to resume order');
    return res.data.data;
  },

  async getStats(): Promise<DashboardStats> {
    const res = await api.get<ApiResponse<DashboardStats>>('/dashboard/stats');
    if (!res.data.data) throw new Error('Failed to load dashboard stats');
    return res.data.data;
  },

  async getPriority(): Promise<PriorityOrder[]> {
    const res = await api.get<ApiResponse<PriorityOrder[]>>('/orders/priority');
    return res.data.data ?? [];
  },
};

export const customerApi = {
  async track(payload: { reference: string; email: string }): Promise<CustomerTrackingResult> {
    const res = await api.post<ApiResponse<CustomerTrackingResult>>('/customer/track', payload);
    if (!res.data.data) {
      throw new Error(res.data.error?.message ?? 'Order not found');
    }
    return res.data.data;
  },
};
