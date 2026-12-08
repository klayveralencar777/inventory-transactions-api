import express from 'express'
import cors from 'cors'
import UserRouter from './routes/UserRoutes.js'
import AuthRouter from './routes/AuthRouter.js'
import ProductRouter from './routes/ProductRoutes.js'
import CustomerRouter from './routes/CustomerRoutes.js'
import TransactionRouter from './routes/TransactionRoutes.js'
import MovementRouter from './routes/ProductMovementRoutes.js'
import MetricsRouter from './routes/MetricsRoutes.js'
import exceptionHandler from './middleware/ExceptionHandler.js'
import { swaggerUi, swaggerDocument } from '../config/swagger.js'

const app = express()

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
}));
app.use(express.json())

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/users', UserRouter);
app.use('/auth', AuthRouter);
app.use('/products', ProductRouter);
app.use('/customers', CustomerRouter);
app.use('/transactions', TransactionRouter);
app.use('/movements', MovementRouter);
app.use('/metrics', MetricsRouter);

app.use(exceptionHandler);

export default app
