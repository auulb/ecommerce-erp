import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { errorMiddleware, notFoundMiddleware } from './middleware/error.js'

import authRoutes from './modules/auth/auth.routes.js'
import productRoutes from './modules/products/products.routes.js'
import inventoryRoutes from './modules/inventory/inventory.routes.js'
import orderRoutes from './modules/orders/orders.routes.js'
import customerRoutes from './modules/customers/customers.routes.js'
import dashboardRoutes from './modules/dashboard/dashboard.routes.js'

const app = express()

// 中间件
app.use(helmet())
app.use(
  cors({
    origin: (origin, callback) => callback(null, true),
    credentials: true,
  })
)
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(morgan('dev'))

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 路由
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/customers', customerRoutes)
app.use('/api/dashboard', dashboardRoutes)

// 错误处理
app.use(notFoundMiddleware)
app.use(errorMiddleware)

export { app }
export default app
