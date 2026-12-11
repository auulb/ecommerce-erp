import { Request, Response } from 'express'
import { prisma } from '../../utils/prisma.js'
import { ApiResponse, ApiError, asyncHandler } from '../../utils/response.js'
import { AuthRequest } from '../../types/index.js'

/** 库存列表（含预警状态） */
export const list = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', warningOnly } = req.query as any
  const where: any = {}
  if (keyword) {
    where.product = {
      OR: [
        { name: { contains: keyword, mode: 'insensitive' } },
        { sku: { contains: keyword, mode: 'insensitive' } },
      ],
    }
  }
  const all = await prisma.inventory.findMany({
    where,
    include: {
      product: { select: { id: true, name: true, sku: true, specification: true, unit: true, image: true } },
    },
    orderBy: { updatedAt: 'desc' },
  })
  let result = all.map(inv => ({
    ...inv,
    available: inv.quantity - inv.locked,
    warningStatus: inv.quantity === 0 ? 'out' : inv.quantity <= inv.warning ? 'low' : 'normal',
  }))
  if (warningOnly === 'true') result = result.filter(i => i.warningStatus !== 'normal')

  const start = (Number(page) - 1) * Number(pageSize)
  return ApiResponse.paginated(res, result.slice(start, start + Number(pageSize)), result.length, Number(page), Number(pageSize))
})

/** 库存流水 */
export const logs = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, productId, type } = req.query as any
  const where: any = {}
  if (productId) where.productId = Number(productId)
  if (type) where.type = type

  const [total, list] = await Promise.all([
    prisma.stockLog.count({ where }),
    prisma.stockLog.findMany({
      where,
      include: {
        product: { select: { name: true, sku: true } },
        operator: { select: { realName: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
    }),
  ])
  return ApiResponse.paginated(res, list, total, Number(page), Number(pageSize))
})

/** 库存调整（入库/出库/盘点，带事务和流水） */
export const adjust = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { productId, type, quantity, remark } = req.body
  if (!productId || !type || !quantity || quantity <= 0) throw new ApiError('参数不完整')

  const inv = await prisma.inventory.findUnique({ where: { productId: Number(productId) } })
  if (!inv) throw new ApiError('库存记录不存在', 404)

  const before = inv.quantity
  let after = before
  if (type === 'IN' || type === 'RETURN') after = before + Number(quantity)
  else if (type === 'OUT' || type === 'ADJUST') {
    after = type === 'ADJUST' ? Number(quantity) : before - Number(quantity) // ADJUST: 直接设为盘点值
    if (after < 0) throw new ApiError('出库数量不能大于当前库存')
    if (after < inv.locked) throw new ApiError('调整后库存不能低于已锁定数量')
  }

  await prisma.$transaction([
    prisma.inventory.update({ where: { productId: Number(productId) }, data: { quantity: after } }),
    prisma.stockLog.create({
      data: {
        productId: Number(productId), type,
        quantity: type === 'ADJUST' ? Math.abs(after - before) : Number(quantity),
        before, after,
        operatorId: req.user!.id,
        remark: remark || (type === 'IN' ? '采购入库' : type === 'OUT' ? '手动出库' : type === 'RETURN' ? '退货入库' : '库存盘点'),
      },
    }),
  ])
  return ApiResponse.success(res, { before, after }, '库存调整成功')
})

/** 库存预警统计 */
export const warnings = asyncHandler(async (req: Request, res: Response) => {
  const inventories = await prisma.inventory.findMany({
    include: { product: { select: { name: true, sku: true } } },
  })
  const low = inventories.filter(i => i.quantity > 0 && i.quantity <= i.warning)
  const out = inventories.filter(i => i.quantity === 0)
  return ApiResponse.success(res, {
    lowCount: low.length,
    outCount: out.length,
    low: low.map(i => ({ ...i.product, quantity: i.quantity, warning: i.warning })),
    out: out.map(i => ({ ...i.product, quantity: 0, warning: i.warning })),
  })
})
