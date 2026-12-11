import { Request, Response, NextFunction } from 'express'
import { ApiError, ApiResponse } from '../utils/response.js'

/** 全局错误处理中间件 */
export function errorMiddleware(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('[Error]', err)

  if (err instanceof ApiError) {
    return ApiResponse.fail(res, err.message, err.status, err.code)
  }

  // Prisma 唯一约束冲突
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || '字段'
    return ApiResponse.fail(res, `${field} 已存在，请勿重复添加`, 409)
  }
  // Prisma 记录不存在
  if (err.code === 'P2025') {
    return ApiResponse.fail(res, '记录不存在或已被删除', 404)
  }
  // Prisma 外键约束
  if (err.code === 'P2003') {
    return ApiResponse.fail(res, '该记录被其他数据引用，无法删除', 400)
  }

  const status = err.status || 500
  return ApiResponse.fail(res, err.message || '服务器内部错误', status)
}

/** 404 处理 */
export function notFoundMiddleware(req: Request, res: Response) {
  return ApiResponse.fail(res, `接口不存在: ${req.method} ${req.path}`, 404)
}
