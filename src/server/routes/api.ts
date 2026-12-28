import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { optionalAuth, requireAdmin, requireAuth } from '../../middleware/auth.ts';
import {
  handleCreateOrder,
  handleGetCategories,
  handleGetProductById,
  handleGetProducts,
  handleGetReviews,
  handleGetSettings,
  handleNewsletterSignup,
  handleTrackOrder,
} from '../controllers/publicController.ts';
import {
  handleAdminAnalytics,
  handleAdminCreateProduct,
  handleAdminDeleteProduct,
  handleAdminListOrders,
  handleAdminListProducts,
  handleAdminMe,
  handleAdminOrderStream,
  handleAdminUpdateOrderStatus,
  handleAdminUpdateProduct,
  handleAdminUpdateSettings,
  handleAdminUploadImage,
} from '../controllers/adminController.ts';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME_EXT[file.mimetype] || '.jpg';
      const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      const resolved = path.resolve(UPLOADS_DIR, safeName);
      if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
        cb(new Error('Invalid upload target path'), '');
        return;
      }
      cb(null, safeName);
    },
  }),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, and AVIF images are supported.'));
    }
  },
});

export function createApiRouter() {
  const router = Router();

  // Public storefront endpoints
  router.get('/categories', handleGetCategories);
  router.get('/products', handleGetProducts);
  router.get('/products/:id', handleGetProductById);
  router.get('/settings', handleGetSettings);
  router.get('/reviews', handleGetReviews);
  router.post('/newsletter', handleNewsletterSignup);
  router.post('/orders', optionalAuth, handleCreateOrder);
  router.get('/orders/track/:orderNumber', handleTrackOrder);

  // Authenticated profile check
  router.get('/auth/me', requireAuth, handleAdminMe);

  // Secured Admin endpoints (Firebase Auth + PostgreSQL admin role check)
  router.get('/admin/products', requireAdmin, handleAdminListProducts);
  router.post('/admin/products', requireAdmin, handleAdminCreateProduct);
  router.put('/admin/products/:id', requireAdmin, handleAdminUpdateProduct);
  router.delete('/admin/products/:id', requireAdmin, handleAdminDeleteProduct);

  router.get('/admin/orders', requireAdmin, handleAdminListOrders);
  router.patch('/admin/orders/:id/status', requireAdmin, handleAdminUpdateOrderStatus);
  router.get('/admin/orders/stream', requireAdmin, handleAdminOrderStream);

  router.get('/admin/analytics', requireAdmin, handleAdminAnalytics);
  router.put('/admin/settings', requireAdmin, handleAdminUpdateSettings);

  router.post('/admin/upload', requireAdmin, (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
        return;
      }
      next();
    });
  }, handleAdminUploadImage);

  return router;
}
