import { Navigate, Outlet } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useUserStore } from '../store/user'

/** 鉴权守卫 */
export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { token } = useUserStore()
  if (!token) return <Navigate to="/login" replace />
  return children ? <>{children}</> : <Outlet />
}

/** 已登录访客路由（登录页用） */
export function GuestRoute({ children }: { children: ReactNode }) {
  const { token } = useUserStore()
  if (token) return <Navigate to="/" replace />
  return <>{children}</>
}
