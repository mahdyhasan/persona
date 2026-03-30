// GET /api/health
// Tests DB connection and returns server status

import express from 'express';
import pool from '../db';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      success: true,
      data: {
        status: 'ok',
        db: 'connected',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      }
    });
  } catch {
    res.status(503).json({
      success: false,
      error: 'Database unavailable',
      data: { status: 'degraded', db: 'disconnected' }
    });
  }
});

export default router;
