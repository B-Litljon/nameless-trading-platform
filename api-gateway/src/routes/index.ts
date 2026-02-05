import { Router } from 'express';
import { authRoutes } from './auth.routes.js';
import { watchlistRoutes } from './watchlist.routes.js';
import { analysisRoutes } from './analysis.routes.js';

const router = Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/watchlists', watchlistRoutes);
router.use('/analysis', analysisRoutes);

// API root
router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      name: 'Nexus API Gateway',
      version: '0.1.0',
      endpoints: {
        auth: '/api/auth',
        watchlists: '/api/watchlists',
        analysis: '/api/analysis',
      },
    },
  });
});

export { router as apiRoutes };
