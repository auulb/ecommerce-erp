import { Request, Response } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma.js'
import { ApiResponse, ApiError, asyncHandler } from '../../utils/response.js'

/** 商品列表（分页 + 多条件筛选 + 库存信息） */
export const list = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', categoryId, status, stockStatus } = req.query as any

  const where: Prisma.ProductWhereInput = {}
  if (keyword) {
    where.OR = [
      { name: { contains: keyword, mode: 'insensitive' } },
      { sku: { contains: keyword, mode: 'insensitive' } },
      { specification: { contains: keyword, mode: 'insensitive' } },
    ]
  }
  if (categoryId) where.categoryId = Number(categoryId)
  if (status !== undefined && status !== '') where.status = status === 'true'

  // 库存状态筛选需要在结果上处理，这里用原始查询
  if (stockStatus === 'low' || stockStatus === 'out') {
    const all = await prisma.product.findMany({
      where,
      include: { category: true, inventory: true },
      orderBy: { id: 'desc' },
    })
    const filtered = all.filter(p => {
      const qty = p.inventory?.quantity ?? 0
      const warning = p.inventory?.warning ?? 10
      return stockStatus === 'out' ? qty === 0 : qty > 0 && qty <= warning
    })
    const start = (Number(page) - 1) * Number(pageSize)
    return ApiResponse.paginated(res, filtered.slice(start, start + Number(pageSize)), filtered.length, Number(page), Number(pageSize))
  }

  const [total, list] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { category: { select: { id: true, name: true } }, inventory: true },
      orderBy: { id: 'desc' },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
    }),
  ])
  return ApiResponse.paginated(res, list, total, Number(page), Number(pageSize))
})

/** 商品详情 */
export const detail = asyncHandler(async (req: Request, res: Response) => {
  const product = await prisma.product.findUnique({
    where: { id: Number(req.params.id) },
    include: { category: true, inventory: true },
  })
  if (!product) throw new ApiError('商品不存在', 404)
  return ApiResponse.success(res, product)
})

/** 创建商品（同时初始化库存） */
export const create = asyncHandler(async (req: Request, res: Response) => {
  const { name, sku, specification, categoryId, unit, price, costPrice, barcode, warning, location, quantity, status, description } = req.body
  if (!name || !sku || !categoryId) throw new ApiError('商品名称、编码和分类为必填项')

  const exists = await prisma.product.findUnique({ where: { sku } })
  if (exists) throw new ApiError('商品编码已存在')

  const product = await prisma.product.create({
    data: {
      name, sku, specification, categoryId: Number(categoryId), unit: unit || '件',
      price: Number(price), costPrice: Number(costPrice || 0), barcode,
      status: status !== false, description,
      inventory: {
        create: { quantity: Number(quantity || 0), locked: 0, warning: Number(warning || 10), location },
      },
    },
    include: { category: true, inventory: true },
  })

  if (Number(quantity) > 0) {
    await prisma.stockLog.create({
      data: { productId: product.id, type: 'IN' as any, quantity: Number(quantity), before: 0, after: Number(quantity), relatedNo: sku, remark: '创建商品初始库存' },
    })
  }
  return ApiResponse.success(res, product, '商品创建成功', 201)
})

/** 更新商品 */
export const update = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const { name, specification, categoryId, unit, price, costPrice, barcode, status, description, warning, location } = req.body
  const product = await prisma.product.findUnique({ where: { id } })
  if (!product) throw new ApiError('商品不存在', 404)

  const updated = await prisma.$transaction([
    prisma.product.update({
      where: { id },
      data: { name, specification, categoryId: categoryId ? Number(categoryId) : undefined, unit, price: price !== undefined ? Number(price) : undefined, costPrice: costPrice !== undefined ? Number(costPrice) : undefined, barcode, status, description },
    }),
    prisma.inventory.update({
      where: { productId: id },
      data: { warning: warning !== undefined ? Number(warning) : undefined, location },
    }),
  ])
  return ApiResponse.success(res, updated[0], '商品更新成功')
})

/** 删除商品（有关联订单明细时禁止删除） */
export const remove = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const orderItems = await prisma.orderItem.count({ where: { productId: id } })
  if (orderItems > 0) throw new ApiError('该商品已产生订单记录，无法删除，建议改为下架', 400)
  await prisma.product.delete({ where: { id } })
  return ApiResponse.success(res, null, '商品删除成功')
})

/** 分类列表 */
export const categories = asyncHandler(async (req: Request, res: Response) => {
  const list = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { sortOrder: 'asc' },
  })
  return ApiResponse.success(res, list)
})

/** 创建分类 */
export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const { name, code, description, sortOrder } = req.body
  if (!name || !code) throw new ApiError('分类名称和编码为必填项')
  const category = await prisma.category.create({ data: { name, code, description, sortOrder: Number(sortOrder || 0) } })
  return ApiResponse.success(res, category, '分类创建成功', 201)
})
