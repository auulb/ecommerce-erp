import { create } from 'zustand'
import type { User } from '../types'

interface UserState {
  user: User | null
  token: string | null
  setUser: (user: User) => void
  setToken: (token: string) => void
  logout: () => void
}

// 从 localStorage 恢复状态
const storedUser = localStorage.getItem('erp_user')
const storedToken = localStorage.getItem('erp_token')

export const useUserStore = create<UserState>((set) => ({
  user: storedUser ? JSON.parse(storedUser) : null,
  token: storedToken,
  setUser: (user) => {
    localStorage.setItem('erp_user', JSON.stringify(user))
    set({ user })
  },
  setToken: (token) => {
    localStorage.setItem('erp_token', token)
    set({ token })
  },
  logout: () => {
    localStorage.removeItem('erp_user')
    localStorage.removeItem('erp_token')
    set({ user: null, token: null })
  },
}))
