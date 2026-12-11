import { Router } from 'express'
import * as ctrl from './customers.controller.js'
import { authMiddleware } from '../../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

router.get('/', ctrl.list)
router.get('/levels', ctrl.levels)
router.get('/:id', ctrl.detail)
router.post('/', ctrl.create)
router.put('/:id', ctrl.update)
router.delete('/:id', ctrl.remove)
router.post('/:id/points', ctrl.adjustPoints)

export default router
