import { Request } from 'express'
import { Role } from '@prisma/client'

export interface AuthUser {
  id: number
  username: string
  realName: string
  role: Role
}

export interface AuthRequest extends Request {
  user?: AuthUser
}

export interface PaginationParams {
  page: number
  pageSize: number
  keyword?: string
  [key: string]: any
}
