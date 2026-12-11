// ============ 通用类型 ============
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

export interface Paginated<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface User {
  id: number
  username: string
  realName: string
  role: 'ADMIN' | 'MANAGER' | 'STAFF'
  avatar?: string
}

// ============ 业务实体 ============
export interface Category {
  id: number
  name: string
  code: string
  _count?: { products: number }
}

export interface Inventory {
  id: number
  quantity: number
  locked: number
  warning: number
  location?: string
  available?: number
  warningStatus?: 'normal' | 'low' | 'out'
}

export interface Product {
  id: number
  sku: string
  name: string
  specification?: string
  unit: string
  price: number
  costPrice: number
  barcode?: string
  status: boolean
  description?: string
  categoryId: number
  category?: Category
  inventory?: Inventory
  createdAt: string
}

export interface Customer {
  id: number
  name: string
  phone: string
  email?: string
  gender?: string
  points: number
  totalSpent: number
  address?: string
  status: boolean
  levelId?: number
  level?: MemberLevel
  _count?: { orders: number }
  orderCount?: number
  orders?: Order[]
  pointLogs?: Array<{ id: number; change: number; balance: number; reason: string; createdAt: string }>
  createdAt: string
}

export interface MemberLevel {
  id: number
  name: string
  discount: number
  minPoints: number
  color?: string
  _count?: { customers: number }
}

export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED' | 'REFUNDING' | 'REFUNDED'

export interface OrderItem {
  id: number
  productId: number
  productName: string
  sku: string
  quantity: number
  price: number
  subtotal: number
  product?: { name: string; sku: string; specification: string }
}

export interface Order {
  id: number
  orderNo: string
  customerId: number
  totalAmount: number
  discountAmount: number
  payableAmount: number
  status: OrderStatus
  payMethod?: string
  receiverName: string
  receiverPhone: string
  receiverAddress: string
  trackingNo?: string
  logistics?: string
  remark?: string
  operatorId?: number
  operator?: { realName: string }
  customer?: Customer
  items: OrderItem[]
  paidAt?: string
  shippedAt?: string
  completedAt?: string
  createdAt: string
}

export interface StockLog {
  id: number
  productId: number
  type: 'IN' | 'OUT' | 'RETURN' | 'ADJUST'
  quantity: number
  before: number
  after: number
  operatorId?: number
  relatedNo?: string
  remark?: string
  createdAt: string
  product?: { name: string; sku: string }
  operator?: { realName: string }
}

// ============ 看板数据 ============
export interface DashboardOverview {
  today: { orders: number; sales: number }
  month: { orders: number; sales: number }
  customers: number
  products: number
  lowStock: number
  pendingShip: number
}
