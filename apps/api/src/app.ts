import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler.js';
import healthRouter from './routes/health.js';

export function createApp() {
  const app = express();

  // CORS middleware
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  app.use(
    cors({
      origin: frontendUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // JSON body parser middleware
  app.use(express.json());

  // Request logger middleware
  app.use((req: Request, _res: Response, next: NextFunction) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });

  // Health check route
  app.use('/api/v1', healthRouter);

  // 404 handler - should be before error handler
  app.use((req: Request, res: Response) => {
    const error = new Error('Not Found') as any;
    error.code = 'NOT_FOUND';
    error.statusCode = 404;
    res.status(404).json({
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    });
  });

  // Error handling middleware (must be last)
  app.use(errorHandler);

  return app;
}
