import axios, { AxiosError, AxiosResponse } from 'axios'
import { message } from 'antd'
import { ApiResult } from '../types'

const request = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

// 请求拦截器：注入 Token
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('erp_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器：统一处理业务码和错误
request.interceptors.response.use(
  (response: AxiosResponse<ApiResult<any>>) => {
    const res = response.data
    if (res.code === 0) {
      return res.data as any
    }
    message.error(res.message || '请求失败')
    return Promise.reject(new Error(res.message))
  },
  (error: AxiosError<ApiResult<any>>) => {
    if (error.response) {
      const status = error.response.status
      if (status === 401) {
        localStorage.removeItem('erp_token')
        localStorage.removeItem('erp_user')
        window.location.href = '/login'
        message.error('登录已过期，请重新登录')
      } else {
        message.error(error.response.data?.message || `请求错误 (${status})`)
      }
    } else {
      message.error('网络连接失败，请检查网络')
    }
    return Promise.reject(error)
  }
)

export default request
