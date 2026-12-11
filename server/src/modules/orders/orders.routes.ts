import { Router } from 'express'
import * as ctrl from './orders.controller.js'
import { authMiddleware } from '../../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

router.get('/', ctrl.list)
router.get('/stats', ctrl.stats)
router.get('/:id', ctrl.detail)
router.post('/', ctrl.create)
router.put('/:id/status', ctrl.updateStatus)

export default router
