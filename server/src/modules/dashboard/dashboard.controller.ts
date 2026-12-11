import { Request, Response } from 'express'
import dayjs from 'dayjs'
import { prisma } from '../../utils/prisma.js'
import { ApiResponse, asyncHandler } from '../../utils/response.js'

/** 核心指标卡片 */
export const overview = asyncHandler(async (req: Request, res: Response) => {
  const today = dayjs().startOf('day').toDate()
  const monthStart = dayjs().startOf('month').toDate()

  const [
    todayOrders, todaySales,
    monthOrders, monthSales,
    customerCount, productCount,
    pendingShipCount,
  ] = await Promise.all([
    prisma.order.count({ where: { createdAt: { gte: today }, status: { notIn: ['CANCELLED', 'REFUNDED'] } } }),
    prisma.order.aggregate({ where: { createdAt: { gte: today }, status: { notIn: ['CANCELLED', 'REFUNDED', 'PENDING'] } }, _sum: { payableAmount: true } }),
    prisma.order.count({ where: { createdAt: { gte: monthStart }, status: { notIn: ['CANCELLED', 'REFUNDED'] } } }),
    prisma.order.aggregate({ where: { createdAt: { gte: monthStart }, status: { notIn: ['CANCELLED', 'REFUNDED', 'PENDING'] } }, _sum: { payableAmount: true } }),
    prisma.customer.count(),
    prisma.product.count(),
    prisma.order.count({ where: { status: 'PAID' } }),
  ])

  // 库存预警（用原生查询更准确）
  const lowStock = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*) as count FROM inventories WHERE quantity <= warning
  `

  return ApiResponse.success(res, {
    today: {
      orders: todayOrders,
      sales: Number(todaySales._sum.payableAmount || 0),
    },
    month: {
      orders: monthOrders,
      sales: Number(monthSales._sum.payableAmount || 0),
    },
    customers: customerCount,
    products: productCount,
    lowStock: Number(lowStock[0]?.count || 0),
    pendingShip: pendingShipCount,
  })
})

/** 销售趋势（近 N 天） */
export const salesTrend = asyncHandler(async (req: Request, res: Response) => {
  const days = Number(req.query.days || 14)
  const startDate = dayjs().subtract(days - 1, 'day').startOf('day').toDate()

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: startDate }, status: { notIn: ['CANCELLED', 'REFUNDED', 'PENDING'] } },
    select: { createdAt: true, payableAmount: true },
  })

  // 按日期聚合
  const map = new Map<string, { sales: number; orders: number }>()
  for (let i = 0; i < days; i++) {
    const key = dayjs().subtract(days - 1 - i, 'day').format('YYYY-MM-DD')
    map.set(key, { sales: 0, orders: 0 })
  }
  orders.forEach(o => {
    const key = dayjs(o.createdAt).format('YYYY-MM-DD')
    const item = map.get(key)
    if (item) {
      item.sales += Number(o.payableAmount)
      item.orders += 1
    }
  })

  const result = Array.from(map.entries()).map(([date, v]) => ({
    date,
    sales: Math.round(v.sales * 100) / 100,
    orders: v.orders,
  }))
  return ApiResponse.success(res, result)
})

/** 订单状态分布 */
export const orderDistribution = asyncHandler(async (req: Request, res: Response) => {
  const counts = await prisma.order.groupBy({ by: ['status'], _count: { id: true } })
  const statusNames: Record<string, string> = {
    PENDING: '待付款', PAID: '待发货', SHIPPED: '已发货', COMPLETED: '已完成',
    CANCELLED: '已取消', REFUNDING: '退款中', REFUNDED: '已退款',
  }
  return ApiResponse.success(res, counts.map(c => ({
    status: c.status,
    name: statusNames[c.status] || c.status,
    count: c._count.id,
  })))
})

/** 商品销售排行 TOP N */
export const topProducts = asyncHandler(async (req: Request, res: Response) => {
  const limit = Number(req.query.limit || 8)
  const items = await prisma.orderItem.groupBy({
    by: ['productId', 'productName', 'sku'],
    _sum: { quantity: true, subtotal: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: limit,
  })
  return ApiResponse.success(res, items.map(i => ({
    productId: i.productId,
    name: i.productName,
    sku: i.sku,
    quantity: i._sum.quantity,
    revenue: Number(i._sum.subtotal || 0),
  })))
})

/** 分类销售占比 */
export const categorySales = asyncHandler(async (req: Request, res: Response) => {
  const result = await prisma.$queryRaw<Array<{ name: string; revenue: bigint; quantity: bigint }>>`
    SELECT c.name, SUM(oi.subtotal) as revenue, SUM(oi.quantity) as quantity
    FROM order_items oi
    JOIN products p ON oi."productId" = p.id
    JOIN categories c ON p."categoryId" = c.id
    JOIN orders o ON oi."orderId" = o.id
    WHERE o.status NOT IN ('CANCELLED', 'REFUNDED', 'PENDING')
    GROUP BY c.id, c.name
    ORDER BY revenue DESC
  `
  return ApiResponse.success(res, result.map(r => ({
    name: r.name,
    revenue: Number(r.revenue),
    quantity: Number(r.quantity),
  })))
})

/** 客户增长趋势 */
export const customerGrowth = asyncHandler(async (req: Request, res: Response) => {
  const days = Number(req.query.days || 14)
  const startDate = dayjs().subtract(days - 1, 'day').startOf('day').toDate()
  const customers = await prisma.customer.findMany({
    where: { createdAt: { gte: startDate } },
    select: { createdAt: true },
  })
  const map = new Map<string, number>()
  for (let i = 0; i < days; i++) {
    map.set(dayjs().subtract(days - 1 - i, 'day').format('YYYY-MM-DD'), 0)
  }
  customers.forEach(c => {
    const key = dayjs(c.createdAt).format('YYYY-MM-DD')
    map.set(key, (map.get(key) || 0) + 1)
  })
  return ApiResponse.success(res, Array.from(map.entries()).map(([date, count]) => ({ date, count })))
})
