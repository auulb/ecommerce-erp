import { Request, Response } from 'express'
import { Prisma, OrderStatus } from '@prisma/client'
import { prisma } from '../../utils/prisma.js'
import { ApiResponse, ApiError, asyncHandler } from '../../utils/response.js'
import { AuthRequest } from '../../types/index.js'

/** 订单列表（分页 + 多条件筛选） */
export const list = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', status, customerId, startDate, endDate } = req.query as any
  const where: Prisma.OrderWhereInput = {}

  if (keyword) {
    where.OR = [
      { orderNo: { contains: keyword, mode: 'insensitive' } },
      { receiverName: { contains: keyword, mode: 'insensitive' } },
      { receiverPhone: { contains: keyword } },
    ]
  }
  if (status) where.status = status as OrderStatus
  if (customerId) where.customerId = Number(customerId)
  if (startDate || endDate) {
    where.createdAt = {
      ...(startDate ? { gte: new Date(startDate) } : {}),
      ...(endDate ? { lte: new Date(new Date(endDate).getTime() + 86400000) } : {}),
    }
  }

  const [total, list] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, phone: true, level: { select: { name: true } } } },
        operator: { select: { realName: true } },
        items: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
    }),
  ])
  return ApiResponse.paginated(res, list, total, Number(page), Number(pageSize))
})

/** 订单详情 */
export const detail = asyncHandler(async (req: Request, res: Response) => {
  const order = await prisma.order.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      customer: { include: { level: true } },
      operator: { select: { realName: true } },
      items: { include: { product: { select: { name: true, sku: true, specification: true } } } },
    },
  })
  if (!order) throw new ApiError('订单不存在', 404)
  return ApiResponse.success(res, order)
})

/** 创建订单（事务：校验库存 → 扣减库存 → 生成订单 → 记录流水） */
export const create = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { customerId, items, receiverName, receiverPhone, receiverAddress, remark, payMethod } = req.body
  if (!customerId || !Array.isArray(items) || items.length === 0) throw new ApiError('客户和商品明细为必填项')
  if (!receiverName || !receiverPhone || !receiverAddress) throw new ApiError('收货信息不完整')

  const customer = await prisma.customer.findUnique({ where: { id: Number(customerId) }, include: { level: true } })
  if (!customer) throw new ApiError('客户不存在', 404)

  // 校验库存并计算金额
  let total = 0
  const orderItems: any[] = []
  for (const item of items) {
    const product = await prisma.product.findUnique({ where: { id: Number(item.productId) }, include: { inventory: true } })
    if (!product || !product.status) throw new ApiError(`商品「${product?.name || item.productId}」已下架`)
    if (!product.inventory || product.inventory.quantity - product.inventory.locked < item.quantity) {
      throw new ApiError(`商品「${product.name}」库存不足`)
    }
    const subtotal = Number(product.price) * Number(item.quantity)
    total += subtotal
    orderItems.push({
      productId: product.id, productName: product.name, sku: product.sku,
      quantity: Number(item.quantity), price: Number(product.price), subtotal,
    })
  }
  const discountRate = customer.level ? Number(customer.level.discount) : 1
  const discountAmount = Math.round(total * (1 - discountRate) * 100) / 100
  const payable = Math.round((total - discountAmount) * 100) / 100
  const orderNo = `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`

  const order = await prisma.$transaction(async (tx) => {
    // 扣减库存、增加锁定
    for (const item of orderItems) {
      await tx.inventory.update({
        where: { productId: item.productId },
        data: { quantity: { decrement: item.quantity }, locked: { increment: item.quantity } },
      })
      await tx.stockLog.create({
        data: { productId: item.productId, type: 'OUT' as any, quantity: item.quantity, before: 0, after: 0, relatedNo: orderNo, remark: '订单占用', operatorId: req.user!.id },
      })
    }

    return tx.order.create({
      data: {
        orderNo, customerId: customer.id,
        totalAmount: total, discountAmount, payableAmount: payable,
        status: payMethod ? 'PAID' : 'PENDING', payMethod: payMethod || null,
        receiverName, receiverPhone, receiverAddress, remark,
        operatorId: req.user!.id,
        items: { create: orderItems },
      },
      include: { items: true },
    })
  })

  return ApiResponse.success(res, order, '订单创建成功', 201)
})

/** 更新订单状态（状态机：待付款→已付款→已发货→已完成，支持取消/退款） */
export const updateStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id)
  const { status, trackingNo, logistics, remark } = req.body
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } })
  if (!order) throw new ApiError('订单不存在', 404)

  const validTransitions: Record<string, string[]> = {
    PENDING: ['PAID', 'CANCELLED'],
    PAID: ['SHIPPED', 'CANCELLED', 'REFUNDING'],
    SHIPPED: ['COMPLETED', 'REFUNDING'],
    COMPLETED: ['REFUNDING'],
    REFUNDING: ['REFUNDED'],
    CANCELLED: [],
    REFUNDED: [],
  }
  if (status !== order.status && !validTransitions[order.status]?.includes(status)) {
    throw new ApiError(`订单状态不能从「${order.status}」变更为「${status}」`)
  }
  if ((status === 'SHIPPED') && (!trackingNo || !logistics)) {
    throw new ApiError('发货时需填写物流公司和运单号')
  }

  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    // 发货：释放锁定库存
    if (status === 'SHIPPED' && order.status !== 'SHIPPED') {
      for (const item of order.items) {
        await tx.inventory.update({
          where: { productId: item.productId },
          data: { locked: { decrement: item.quantity } },
        })
      }
    }
    // 取消/退款：恢复库存
    if (['CANCELLED', 'REFUNDED'].includes(status) && !['CANCELLED', 'REFUNDED'].includes(order.status)) {
      for (const item of order.items) {
        await tx.inventory.update({
          where: { productId: item.productId },
          data: { quantity: { increment: item.quantity }, locked: { decrement: item.quantity } },
        })
        await tx.stockLog.create({
          data: { productId: item.productId, type: 'RETURN' as any, quantity: item.quantity, before: 0, after: 0, relatedNo: order.orderNo, remark: '订单取消/退款入库', operatorId: req.user!.id },
        })
      }
    }
    // 完成订单：增加客户积分和累计消费
    if (status === 'COMPLETED' && order.status !== 'COMPLETED') {
      const earnedPoints = Math.floor(Number(order.payableAmount))
      const customer = await tx.customer.findUnique({ where: { id: order.customerId } })
      if (customer) {
        const newPoints = customer.points + earnedPoints
        await tx.customer.update({
          where: { id: customer.id },
          data: { points: newPoints, totalSpent: { increment: order.payableAmount } },
        })
        await tx.pointLog.create({
          data: { customerId: customer.id, change: earnedPoints, balance: newPoints, reason: `订单 ${order.orderNo} 完成奖励` },
        })
      }
    }

    return tx.order.update({
      where: { id },
      data: {
        status: status as OrderStatus,
        trackingNo: trackingNo || order.trackingNo,
        logistics: logistics || order.logistics,
        remark: remark !== undefined ? remark : order.remark,
        paidAt: status === 'PAID' && !order.paidAt ? now : order.paidAt,
        shippedAt: status === 'SHIPPED' && !order.shippedAt ? now : order.shippedAt,
        completedAt: status === 'COMPLETED' && !order.completedAt ? now : order.completedAt,
      },
    })
  })

  return ApiResponse.success(res, updated, '订单状态更新成功')
})

/** 各状态订单数量统计 */
export const stats = asyncHandler(async (req: Request, res: Response) => {
  const counts = await prisma.order.groupBy({ by: ['status'], _count: { id: true } })
  const result: Record<string, number> = {}
  counts.forEach(c => { result[c.status] = c._count.id })
  return ApiResponse.success(res, result)
})
