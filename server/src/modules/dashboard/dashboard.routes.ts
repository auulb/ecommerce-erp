import { Router } from 'express'
import * as ctrl from './dashboard.controller.js'
import { authMiddleware } from '../../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

router.get('/overview', ctrl.overview)
router.get('/sales-trend', ctrl.salesTrend)
router.get('/order-distribution', ctrl.orderDistribution)
router.get('/top-products', ctrl.topProducts)
router.get('/category-sales', ctrl.categorySales)
router.get('/customer-growth', ctrl.customerGrowth)

export default router
