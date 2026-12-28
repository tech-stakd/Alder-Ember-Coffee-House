import type { Response } from 'express';
import { z } from 'zod';
import {
  createProduct,
  deleteProduct,
  getDashboardAnalytics,
  listOrdersAdmin,
  listProducts,
  updateCafeSettings,
  updateOrderStatus,
  updateProduct,
} from '../../db/repositories.ts';
import type { AuthRequest } from '../../middleware/auth.ts';

// Connected SSE admin clients for real-time order notifications
const sseClients = new Set<Response>();

export function broadcastNewOrder(order: unknown) {
  const payload = `event: new_order\ndata: ${JSON.stringify(order)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

export function broadcastOrderUpdated(order: unknown) {
  const payload = `event: order_updated\ndata: ${JSON.stringify(order)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

const customizationGroupSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  required: z.boolean().optional(),
  options: z.array(
    z.object({
      label: z.string().min(1),
      priceDeltaCents: z.number().int().min(0).max(5000),
    })
  ),
});

const productCreateSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(4).max(500),
  priceCents: z.number().int().min(50).max(100000),
  imageUrl: z.string().trim().max(500).optional().default(''),
  isAvailable: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  customizationOptions: z.array(customizationGroupSchema).optional().default([]),
  calories: z.number().int().min(0).max(3000).nullable().optional(),
});

const productUpdateSchema = productCreateSchema.partial();

const orderStatusSchema = z.object({
  status: z.enum(['pending', 'accepted', 'preparing', 'ready', 'completed', 'rejected']),
});

const settingsUpdateSchema = z.object({
  cafeName: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().min(2).max(200).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  address: z.string().trim().min(2).max(200).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  state: z.string().trim().min(2).max(50).optional(),
  zipCode: z.string().trim().min(2).max(20).optional(),
  latitude: z.string().trim().optional(),
  longitude: z.string().trim().optional(),
  phone: z.string().trim().min(5).max(40).optional(),
  email: z.string().trim().email().optional(),
  instagramUrl: z.string().trim().max(300).optional(),
  facebookUrl: z.string().trim().max(300).optional(),
  businessHours: z
    .array(
      z.object({
        day: z.string().min(2),
        open: z.string(),
        close: z.string(),
        closed: z.boolean().optional(),
      })
    )
    .optional(),
  taxRatePercent: z.string().trim().optional(),
  currency: z.enum(['USD', 'CAD', 'EUR', 'GBP']).optional(),
  orderingEnabled: z.boolean().optional(),
});

function isSafeImageUrl(url?: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/') || url.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function handleAdminMe(req: AuthRequest, res: Response) {
  res.json({
    user: req.dbUser,
    isAdmin: req.dbUser?.role === 'admin',
  });
}

export async function handleAdminListProducts(_req: AuthRequest, res: Response) {
  try {
    const products = await listProducts({ includeUnavailable: true });
    res.json({ products });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load products' });
  }
}

export async function handleAdminCreateProduct(req: AuthRequest, res: Response) {
  try {
    const parsed = productCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product payload.' });
      return;
    }
    if (!isSafeImageUrl(parsed.data.imageUrl)) {
      res.status(400).json({ error: 'Invalid product image URL.' });
      return;
    }
    const created = await createProduct(parsed.data);
    res.status(201).json({ product: created });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create product' });
  }
}

export async function handleAdminUpdateProduct(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const parsed = productUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product update payload.' });
      return;
    }
    if (parsed.data.imageUrl !== undefined && !isSafeImageUrl(parsed.data.imageUrl)) {
      res.status(400).json({ error: 'Invalid product image URL.' });
      return;
    }

    const updated = await updateProduct(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update product' });
  }
}

export async function handleAdminDeleteProduct(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const deleted = await deleteProduct(id);
    if (!deleted) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete product' });
  }
}

export async function handleAdminListOrders(req: AuthRequest, res: Response) {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;

    const orders = await listOrdersAdmin({ status, dateFrom, dateTo });
    res.json({ orders });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load orders' });
  }
}

export async function handleAdminUpdateOrderStatus(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }
    const parsed = orderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order status value.' });
      return;
    }
    const updated = await updateOrderStatus(id, parsed.data.status);
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    broadcastOrderUpdated(updated);
    res.json({ order: updated });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update order status' });
  }
}

export async function handleAdminAnalytics(req: AuthRequest, res: Response) {
  try {
    const daysParam = typeof req.query.days === 'string' ? Number(req.query.days) : 30;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;

    const analytics = await getDashboardAnalytics({
      days: Number.isFinite(daysParam) && daysParam > 0 ? daysParam : undefined,
      dateFrom,
      dateTo,
    });
    res.json(analytics);
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to compute analytics' });
  }
}

export async function handleAdminUpdateSettings(req: AuthRequest, res: Response) {
  try {
    const parsed = settingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings payload.' });
      return;
    }
    if (parsed.data.logoUrl !== undefined && !isSafeImageUrl(parsed.data.logoUrl)) {
      res.status(400).json({ error: 'Invalid logo image URL.' });
      return;
    }
    const settings = await updateCafeSettings(parsed.data);
    res.json({ settings });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update cafe settings' });
  }
}

export async function handleAdminUploadImage(req: AuthRequest, res: Response) {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Please choose an image file to upload (JPG, PNG, or WebP).' });
    return;
  }
  res.status(201).json({
    url: `/uploads/${file.filename}`,
  });
}

export function handleAdminOrderStream(req: AuthRequest, res: Response) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(`: keepalive\n\n`);
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
}
