import request from './request'
import type { Paginated, Product, Category, Customer, MemberLevel, Order, StockLog, DashboardOverview, OrderStatus } from '../types'

// ============ 认证 ============
export const authApi = {
  login: (username: string, password: string) =>
    request.post<any, { token: string; user: any }>('/auth/login', { username, password }),
  getMe: () => request.get<any, any>('/auth/me'),
  changePassword: (oldPassword: string, newPassword: string) =>
    request.post('/auth/change-password', { oldPassword, newPassword }),
}

// ============ 商品 ============
export const productApi = {
  list: (params: any) => request.get<any, Paginated<Product>>('/products', { params }),
  detail: (id: number) => request.get<any, Product>(`/products/${id}`),
  create: (data: any) => request.post('/products', data),
  update: (id: number, data: any) => request.put(`/products/${id}`, data),
  delete: (id: number) => request.delete(`/products/${id}`),
  categories: () => request.get<any, Category[]>('/products/categories'),
  createCategory: (data: any) => request.post('/products/categories', data),
}

// ============ 库存 ============
export const inventoryApi = {
  list: (params: any) => request.get<any, Paginated<any>>('/inventory', { params }),
  logs: (params: any) => request.get<any, Paginated<StockLog>>('/inventory/logs', { params }),
  warnings: () => request.get<any, any>('/inventory/warnings'),
  adjust: (data: any) => request.post('/inventory/adjust', data),
}

// ============ 订单 ============
export const orderApi = {
  list: (params: any) => request.get<any, Paginated<Order>>('/orders', { params }),
  detail: (id: number) => request.get<any, Order>(`/orders/${id}`),
  create: (data: any) => request.post('/orders', data),
  updateStatus: (id: number, data: any) => request.put(`/orders/${id}/status`, data),
  stats: () => request.get<any, Record<OrderStatus, number>>('/orders/stats'),
}

// ============ 客户 ============
export const customerApi = {
  list: (params: any) => request.get<any, Paginated<Customer>>('/customers', { params }),
  detail: (id: number) => request.get<any, Customer>(`/customers/${id}`),
  create: (data: any) => request.post('/customers', data),
  update: (id: number, data: any) => request.put(`/customers/${id}`, data),
  delete: (id: number) => request.delete(`/customers/${id}`),
  adjustPoints: (id: number, change: number, reason: string) => request.post(`/customers/${id}/points`, { change, reason }),
  levels: () => request.get<any, MemberLevel[]>('/customers/levels'),
}

// ============ 看板 ============
export const dashboardApi = {
  overview: () => request.get<any, DashboardOverview>('/dashboard/overview'),
  salesTrend: (days = 14) => request.get<any, any[]>('/dashboard/sales-trend', { params: { days } }),
  orderDistribution: () => request.get<any, any[]>('/dashboard/order-distribution'),
  topProducts: (limit = 8) => request.get<any, any[]>('/dashboard/top-products', { params: { limit } }),
  categorySales: () => request.get<any, any[]>('/dashboard/category-sales'),
  customerGrowth: (days = 14) => request.get<any, any[]>('/dashboard/customer-growth', { params: { days } }),
}
