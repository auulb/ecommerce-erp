import { Request, Response } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma.js'
import { ApiResponse, ApiError, asyncHandler } from '../../utils/response.js'

/** 客户列表 */
export const list = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', levelId, status } = req.query as any
  const where: Prisma.CustomerWhereInput = {}
  if (keyword) {
    where.OR = [
      { name: { contains: keyword, mode: 'insensitive' } },
      { phone: { contains: keyword } },
      { email: { contains: keyword, mode: 'insensitive' } },
    ]
  }
  if (levelId) where.levelId = Number(levelId)
  if (status !== undefined && status !== '') where.status = status === 'true'

  const [total, list] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      include: {
        level: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
    }),
  ])
  return ApiResponse.paginated(res, list, total, Number(page), Number(pageSize))
})

/** 客户详情（含订单和积分流水） */
export const detail = asyncHandler(async (req: Request, res: Response) => {
  const customer = await prisma.customer.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      level: true,
      orders: { orderBy: { createdAt: 'desc' }, take: 10, include: { items: true } },
      pointLogs: { orderBy: { createdAt: 'desc' }, take: 20 },
    },
  })
  if (!customer) throw new ApiError('客户不存在', 404)
  const orderCount = await prisma.order.count({ where: { customerId: customer.id } })
  return ApiResponse.success(res, { ...customer, orderCount })
})

/** 创建客户 */
export const create = asyncHandler(async (req: Request, res: Response) => {
  const { name, phone, email, gender, levelId, address, remark } = req.body
  if (!name || !phone) throw new ApiError('客户姓名和手机号为必填项')
  const exists = await prisma.customer.findUnique({ where: { phone } })
  if (exists) throw new ApiError('该手机号已存在')

  const customer = await prisma.customer.create({
    data: { name, phone, email, gender, levelId: levelId ? Number(levelId) : null, address, remark },
    include: { level: true },
  })
  return ApiResponse.success(res, customer, '客户创建成功', 201)
})

/** 更新客户 */
export const update = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const { name, phone, email, gender, levelId, address, status, remark } = req.body
  const customer = await prisma.customer.findUnique({ where: { id } })
  if (!customer) throw new ApiError('客户不存在', 404)
  if (phone && phone !== customer.phone) {
    const exists = await prisma.customer.findUnique({ where: { phone } })
    if (exists) throw new ApiError('该手机号已存在')
  }
  const updated = await prisma.customer.update({
    where: { id },
    data: { name, phone, email, gender, levelId: levelId ? Number(levelId) : levelId === null ? null : undefined, address, status, remark },
    include: { level: true },
  })
  return ApiResponse.success(res, updated, '客户更新成功')
})

/** 删除客户（有订单时禁止删除） */
export const remove = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const orderCount = await prisma.order.count({ where: { customerId: id } })
  if (orderCount > 0) throw new ApiError('该客户已有订单记录，无法删除')
  await prisma.customer.delete({ where: { id } })
  return ApiResponse.success(res, null, '客户删除成功')
})

/** 调整积分（带流水记录） */
export const adjustPoints = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const { change, reason } = req.body
  if (!change || !reason) throw new ApiError('积分变动值和原因为必填项')

  const customer = await prisma.customer.findUnique({ where: { id } })
  if (!customer) throw new ApiError('客户不存在', 404)
  const newBalance = customer.points + Number(change)
  if (newBalance < 0) throw new ApiError('积分不能为负数')

  await prisma.$transaction([
    prisma.customer.update({ where: { id }, data: { points: newBalance } }),
    prisma.pointLog.create({ data: { customerId: id, change: Number(change), balance: newBalance, reason } }),
  ])
  return ApiResponse.success(res, { balance: newBalance }, '积分调整成功')
})

/** 会员等级列表 */
export const levels = asyncHandler(async (req: Request, res: Response) => {
  const list = await prisma.memberLevel.findMany({
    include: { _count: { select: { customers: true } } },
    orderBy: { minPoints: 'asc' },
  })
  return ApiResponse.success(res, list)
})
