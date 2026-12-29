import { Router } from 'express'
import { login, logout, register } from '../controllers/auth.controller.js'
import { requireAuthentication } from '../middleware/auth.middleware.js'

const authRouter = Router()

authRouter.post('/register', register)
authRouter.post('/login', login)
authRouter.post('/logout', requireAuthentication, logout)

export default authRouter
