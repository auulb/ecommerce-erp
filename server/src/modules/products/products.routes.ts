import { Router } from 'express'
import * as ctrl from './products.controller.js'
import { authMiddleware } from '../../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

router.get('/', ctrl.list)
router.get('/categories', ctrl.categories)
router.post('/categories', ctrl.createCategory)
router.get('/:id', ctrl.detail)
router.post('/', ctrl.create)
router.put('/:id', ctrl.update)
router.delete('/:id', ctrl.remove)

export default router
