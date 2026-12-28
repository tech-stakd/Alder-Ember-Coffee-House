import type { Request, Response } from 'express';
import Stripe from 'stripe';
import { z } from 'zod';
import {
  addNewsletterSubscriber,
  createOrderWithItems,
  getCafeSettings,
  getOrderByNumber,
  getProductById,
  listCategories,
  listProducts,
  listReviews,
  updatePaymentRecordReference,
} from '../../db/repositories.ts';
import type { AuthRequest } from '../../middleware/auth.ts';
import { broadcastNewOrder } from './adminController.ts';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim() || '';
const stripeClient = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your full name').max(100),
  customerEmail: z.string().trim().email('Please enter a valid email address'),
  customerPhone: z.string().trim().min(7, 'Please enter a valid phone number').max(30),
  orderType: z.enum(['pickup', 'dine_in']),
  notes: z.string().trim().max(400).optional().default(''),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(25),
        customizations: z.record(z.string(), z.string()).optional(),
      })
    )
    .min(1, 'Your cart must contain at least one item'),
});

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export async function handleGetCategories(_req: Request, res: Response) {
  try {
    const data = await listCategories();
    res.json({ categories: data });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load categories' });
  }
}

export async function handleGetProducts(req: Request, res: Response) {
  try {
    const categorySlug = typeof req.query.category === 'string' ? req.query.category : undefined;
    const featuredOnly = req.query.featured === 'true';
    const includeUnavailable = req.query.includeUnavailable === 'true';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    const data = await listProducts({
      categorySlug,
      featuredOnly,
      includeUnavailable,
      search,
    });
    res.json({ products: data });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load menu products' });
  }
}

export async function handleGetProductById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const product = await getProductById(id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load product' });
  }
}

export async function handleGetSettings(_req: Request, res: Response) {
  try {
    const settings = await getCafeSettings();
    res.json({
      settings,
      paymentMode: stripeClient ? 'stripe_test' : 'demo_checkout',
    });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load cafe settings' });
  }
}

export async function handleGetReviews(_req: Request, res: Response) {
  try {
    const data = await listReviews();
    res.json({ reviews: data });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load testimonials' });
  }
}

export async function handleNewsletterSignup(req: Request, res: Response) {
  try {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email address.' });
      return;
    }
    const result = await addNewsletterSubscriber(parsed.data.email);
    res.status(201).json({
      message: result.alreadySubscribed
        ? 'You are already subscribed to Alder & Ember notes.'
        : 'Welcome! You are subscribed to seasonal roast releases and bakery notes.',
      ...result,
    });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to subscribe' });
  }
}

export async function handleCreateOrder(req: AuthRequest, res: Response) {
  try {
    const settings = await getCafeSettings();
    if (!settings.orderingEnabled) {
      res.status(400).json({
        error: 'Online ordering is temporarily paused by the cafe. Please check back shortly.',
      });
      return;
    }

    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your order details and try again.',
      });
      return;
    }

    let paymentProvider: 'stripe_test' | 'demo_checkout' = 'demo_checkout';
    const paymentReference = `DEMO-${Date.now().toString(36).toUpperCase()}`;
    const paymentMetadata: Record<string, unknown> = {
      mode: 'demo',
      disclaimer: 'Demonstration checkout — no real payment card was charged.',
    };

    const createdOrder = await createOrderWithItems({
      userId: req.dbUser?.id ?? null,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone,
      orderType: parsed.data.orderType,
      notes: parsed.data.notes,
      items: parsed.data.items,
      paymentProvider,
      paymentReference,
      paymentMetadata,
    });

    if (stripeClient) {
      try {
        const intent = await stripeClient.paymentIntents.create({
          amount: createdOrder.totalCents,
          currency: (settings.currency || 'USD').toLowerCase(),
          automatic_payment_methods: { enabled: true },
          description: `Order ${createdOrder.orderNumber} for ${parsed.data.customerName}`,
          metadata: { orderNumber: createdOrder.orderNumber },
        });
        paymentProvider = 'stripe_test';
        const updatedPayment = await updatePaymentRecordReference(
          createdOrder.id,
          'stripe_test',
          intent.id,
          {
            mode: 'stripe_test',
            intentStatus: intent.status,
          }
        );
        if (updatedPayment) {
          createdOrder.payment = updatedPayment;
          createdOrder.paymentStatus = 'paid_stripe';
        }
      } catch (stripeError) {
        console.warn('Stripe test intent unavailable, order recorded in demo mode:', stripeError);
      }
    }

    broadcastNewOrder(createdOrder);

    res.status(201).json({
      order: createdOrder,
      paymentMode: paymentProvider,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to process your order.';
    const status = message.includes('no longer exists') || message.includes('unavailable') ? 400 : 500;
    res.status(status).json({ error: message });
  }
}

export async function handleTrackOrder(req: Request, res: Response) {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim();
    if (!orderNumber || orderNumber.length > 32) {
      res.status(400).json({ error: 'Please provide a valid order number.' });
      return;
    }
    const order = await getOrderByNumber(orderNumber);
    if (!order) {
      res.status(404).json({ error: `No order found matching ${orderNumber}.` });
      return;
    }
    res.json({ order });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to look up order' });
  }
}
