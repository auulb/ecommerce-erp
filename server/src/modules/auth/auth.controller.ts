import { Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { config } from '../../config/index.js'
import { prisma } from '../../utils/prisma.js'
import { ApiResponse, ApiError, asyncHandler } from '../../utils/response.js'
import { AuthRequest } from '../../types/index.js'

/** 登录 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { username, password } = req.body
  if (!username || !password) throw new ApiError('请输入用户名和密码')

  const user = await prisma.user.findUnique({ where: { username } })
  if (!user || !user.status) throw new ApiError('用户名或密码错误')

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) throw new ApiError('用户名或密码错误')

  // 更新最后登录时间
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })

  const payload = { id: user.id, username: user.username, realName: user.realName, role: user.role }
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn as any })

  return ApiResponse.success(res, {
    token,
    user: {
      id: user.id,
      username: user.username,
      realName: user.realName,
      role: user.role,
      avatar: user.avatar,
    },
  }, '登录成功')
})

/** 获取当前用户信息 */
export const getCurrentUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, username: true, realName: true, role: true, phone: true, email: true, avatar: true, lastLoginAt: true },
  })
  if (!user) throw new ApiError('用户不存在', 404)
  return ApiResponse.success(res, user)
})

/** 修改密码 */
export const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { oldPassword, newPassword } = req.body
  if (!oldPassword || !newPassword) throw new ApiError('请填写完整信息')
  if (newPassword.length < 6) throw new ApiError('新密码长度不能少于6位')

  const user = await prisma.user.findUnique({ where: { id: req.user!.id } })
  if (!user) throw new ApiError('用户不存在', 404)
  const valid = await bcrypt.compare(oldPassword, user.passwordHash)
  if (!valid) throw new ApiError('原密码错误')

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 10) },
  })
  return ApiResponse.success(res, null, '密码修改成功')
})
