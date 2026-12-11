import { Response } from 'express'

/** 统一 API 响应格式 */
export class ApiResponse {
  static success<T>(res: Response, data: T, message = 'success', status = 200) {
    return res.status(status).json({ code: 0, message, data })
  }

  static fail(res: Response, message = '操作失败', status = 400, code = 1) {
    return res.status(status).json({ code, message, data: null })
  }

  static paginated<T>(res: Response, list: T[], total: number, page: number, pageSize: number) {
    return res.status(200).json({
      code: 0,
      message: 'success',
      data: {
        list,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  }
}

/** 自定义业务异常 */
export class ApiError extends Error {
  constructor(public message: string, public status = 400, public code = 1) {
    super(message)
    this.name = 'ApiError'
  }
}

/** 异步路由处理器，自动捕获异常 */
export const asyncHandler = (fn: Function) => (req: any, res: Response, next: any) =>
  Promise.resolve(fn(req, res, next)).catch(next)
