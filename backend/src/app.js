import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import healthRouter from './routes/health.routes.js'
import authRouter from './routes/auth.routes.js'
import { errorHandler } from './middleware/error.middleware.js'
import tripRouter from './routes/trip.routes.js'
import aiRouter from './routes/ai.routes.js'

const app = express()

app.use(cors({ origin: env.corsOrigin }))
app.use(express.json())
app.use('/api/v1/health', healthRouter)
app.use('/api/v1/auth', authRouter)
app.use('/api/v1/trips', tripRouter)
app.use('/api/v1/ai', aiRouter)
app.use(errorHandler)

export default app
