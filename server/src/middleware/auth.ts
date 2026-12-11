import { Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config/index.js'
import { ApiResponse } from '../utils/response.js'
import { AuthRequest, AuthUser } from '../types/index.js'

/** JWT 认证中间件 */
export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return ApiResponse.fail(res, '未登录或登录已过期', 401)
  }
  const token = authHeader.split(' ')[1]
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthUser
    req.user = decoded
    next()
  } catch (error) {
    return ApiResponse.fail(res, '登录已过期，请重新登录', 401)
  }
}

/** 角色权限中间件 */
export function roleMiddleware(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return ApiResponse.fail(res, '未登录', 401)
    if (!roles.includes(req.user.role)) {
      return ApiResponse.fail(res, '无权限执行此操作', 403)
    }
    next()
  }
}
