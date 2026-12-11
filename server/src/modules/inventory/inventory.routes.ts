import { Router } from 'express'
import * as ctrl from './inventory.controller.js'
import { authMiddleware } from '../../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

router.get('/', ctrl.list)
router.get('/logs', ctrl.logs)
router.get('/warnings', ctrl.warnings)
router.post('/adjust', ctrl.adjust)

export default router
