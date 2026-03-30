import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();

import { testConnection } from './db';
import personasRouter from './routes/personas';
import analysesRouter from './routes/analyses';
import healthRouter from './routes/health';

export function createServer(startServer = false) {
  const app = express();
  const PORT = process.env.PORT || 5000;

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // API Routes
  app.use('/api/personas', personasRouter);
  app.use('/api/analyses', analysesRouter);
  app.use('/api/health', healthRouter);

  // Global error handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  });

  // Start server only if explicitly requested (not when running as Vite middleware)
  if (startServer) {
    testConnection().then(() => {
      app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
        console.log(`📱 Frontend: http://localhost:${PORT}`);
        console.log(`🔧 API: http://localhost:${PORT}/api`);
      });
    }).catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
  }

  return app;
}

// If this file is run directly, start the server
if (import.meta.url === `file://${process.argv[1]}`) {
  createServer();
}