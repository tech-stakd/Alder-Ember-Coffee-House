import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  cafeSettings,
  categories,
  newsletterSubscribers,
  orderItems,
  orders,
  paymentRecords,
  products,
  reviews,
  type BusinessHourEntry,
  type ProductCustomizationGroup,
} from './schema.ts';

function wrapDbError(context: string, error: unknown): never {
  console.error(`Database error (${context}):`, error);
  throw new Error('Database request failed. Please try again shortly.', { cause: error });
}

export async function listCategories() {
  try {
    return await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.id));
  } catch (error) {
    wrapDbError('listCategories', error);
  }
}

export async function listProducts(filters?: {
  categorySlug?: string;
  featuredOnly?: boolean;
  includeUnavailable?: boolean;
  search?: string;
}) {
  try {
    const rows = await db
      .select({
        id: products.id,
        categoryId: products.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        name: products.name,
        slug: products.slug,
        description: products.description,
        priceCents: products.priceCents,
        imageUrl: products.imageUrl,
        isAvailable: products.isAvailable,
        isFeatured: products.isFeatured,
        customizationOptions: products.customizationOptions,
        calories: products.calories,
        sortOrder: products.sortOrder,
        createdAt: products.createdAt,
        updatedAt: products.updatedAt,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .orderBy(asc(categories.sortOrder), asc(products.sortOrder), asc(products.id));

    return rows.filter((item) => {
      if (filters?.categorySlug && filters.categorySlug !== 'all' && item.categorySlug !== filters.categorySlug) {
        return false;
      }
      if (filters?.featuredOnly && !item.isFeatured) {
        return false;
      }
      if (!filters?.includeUnavailable && !item.isAvailable) {
        return false;
      }
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        const hay = `${item.name} ${item.description} ${item.categoryName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  } catch (error) {
    wrapDbError('listProducts', error);
  }
}

export async function getProductById(id: number) {
  try {
    const rows = await db
      .select({
        id: products.id,
        categoryId: products.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        name: products.name,
        slug: products.slug,
        description: products.description,
        priceCents: products.priceCents,
        imageUrl: products.imageUrl,
        isAvailable: products.isAvailable,
        isFeatured: products.isFeatured,
        customizationOptions: products.customizationOptions,
        calories: products.calories,
        sortOrder: products.sortOrder,
        createdAt: products.createdAt,
        updatedAt: products.updatedAt,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.id, id))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('getProductById', error);
  }
}

export interface CreateProductInput {
  categoryId: number;
  name: string;
  description: string;
  priceCents: number;
  imageUrl?: string;
  isAvailable?: boolean;
  isFeatured?: boolean;
  customizationOptions?: ProductCustomizationGroup[];
  calories?: number | null;
}

export async function createProduct(input: CreateProductInput) {
  try {
    const baseSlug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = `${baseSlug || 'item'}-${Date.now().toString(36)}`;

    const inserted = await db
      .insert(products)
      .values({
        categoryId: input.categoryId,
        name: input.name,
        slug,
        description: input.description,
        priceCents: input.priceCents,
        imageUrl: input.imageUrl ?? '',
        isAvailable: input.isAvailable ?? true,
        isFeatured: input.isFeatured ?? false,
        customizationOptions: input.customizationOptions ?? [],
        calories: input.calories ?? null,
      })
      .returning();

    return await getProductById(inserted[0].id);
  } catch (error) {
    wrapDbError('createProduct', error);
  }
}

export async function updateProduct(id: number, patch: Partial<CreateProductInput>) {
  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: new Date(),
    };
    if (patch.categoryId !== undefined) updatePayload.categoryId = patch.categoryId;
    if (patch.name !== undefined) updatePayload.name = patch.name;
    if (patch.description !== undefined) updatePayload.description = patch.description;
    if (patch.priceCents !== undefined) updatePayload.priceCents = patch.priceCents;
    if (patch.imageUrl !== undefined) updatePayload.imageUrl = patch.imageUrl;
    if (patch.isAvailable !== undefined) updatePayload.isAvailable = patch.isAvailable;
    if (patch.isFeatured !== undefined) updatePayload.isFeatured = patch.isFeatured;
    if (patch.customizationOptions !== undefined) {
      updatePayload.customizationOptions = patch.customizationOptions;
    }
    if (patch.calories !== undefined) updatePayload.calories = patch.calories;

    const updated = await db
      .update(products)
      .set(updatePayload)
      .where(eq(products.id, id))
      .returning();

    if (!updated[0]) return null;
    return await getProductById(id);
  } catch (error) {
    wrapDbError('updateProduct', error);
  }
}

export async function deleteProduct(id: number) {
  try {
    const deleted = await db.delete(products).where(eq(products.id, id)).returning();
    return deleted[0] ?? null;
  } catch (error) {
    wrapDbError('deleteProduct', error);
  }
}

export async function getCafeSettings() {
  try {
    const rows = await db.select().from(cafeSettings).orderBy(asc(cafeSettings.id)).limit(1);
    if (rows[0]) return rows[0];

    const defaultHours: BusinessHourEntry[] = [
      { day: 'Monday', open: '7:00 AM', close: '7:00 PM' },
      { day: 'Tuesday', open: '7:00 AM', close: '7:00 PM' },
      { day: 'Wednesday', open: '7:00 AM', close: '7:00 PM' },
      { day: 'Thursday', open: '7:00 AM', close: '7:00 PM' },
      { day: 'Friday', open: '7:00 AM', close: '8:00 PM' },
      { day: 'Saturday', open: '8:00 AM', close: '8:00 PM' },
      { day: 'Sunday', open: '8:00 AM', close: '6:00 PM' },
    ];

    const inserted = await db
      .insert(cafeSettings)
      .values({
        businessHours: defaultHours,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    wrapDbError('getCafeSettings', error);
  }
}

export async function updateCafeSettings(patch: {
  cafeName?: string;
  tagline?: string;
  logoUrl?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  latitude?: string;
  longitude?: string;
  phone?: string;
  email?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  businessHours?: BusinessHourEntry[];
  taxRatePercent?: string;
  currency?: string;
  orderingEnabled?: boolean;
}) {
  try {
    const current = await getCafeSettings();
    const updated = await db
      .update(cafeSettings)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(eq(cafeSettings.id, current.id))
      .returning();
    return updated[0];
  } catch (error) {
    wrapDbError('updateCafeSettings', error);
  }
}

export async function listReviews() {
  try {
    return await db
      .select()
      .from(reviews)
      .where(eq(reviews.isPublished, true))
      .orderBy(desc(reviews.createdAt));
  } catch (error) {
    wrapDbError('listReviews', error);
  }
}

export async function addNewsletterSubscriber(email: string) {
  try {
    const normalized = email.trim().toLowerCase();
    const inserted = await db
      .insert(newsletterSubscribers)
      .values({ email: normalized })
      .onConflictDoNothing({ target: newsletterSubscribers.email })
      .returning();
    return { email: normalized, alreadySubscribed: inserted.length === 0 };
  } catch (error) {
    wrapDbError('addNewsletterSubscriber', error);
  }
}

export interface CreateOrderLineInput {
  productId: number;
  quantity: number;
  customizations?: Record<string, string>;
}

export interface CreateOrderInput {
  userId?: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: 'pickup' | 'dine_in';
  notes?: string;
  items: CreateOrderLineInput[];
  paymentProvider: 'stripe_test' | 'demo_checkout';
  paymentReference: string;
  paymentMetadata?: Record<string, unknown>;
}

export async function createOrderWithItems(input: CreateOrderInput) {
  try {
    const settings = await getCafeSettings();
    const taxRateNum = Number(settings.taxRatePercent || '8.88');

    // Fetch all referenced products from DB to ensure server-authoritative pricing
    const allProducts = await db.select().from(products);
    const productById = new Map(allProducts.map((p) => [p.id, p]));

    const resolvedItems: Array<{
      productId: number;
      productNameSnapshot: string;
      unitPriceCents: number;
      quantity: number;
      customizations: Record<string, string>;
      lineTotalCents: number;
    }> = [];

    let subtotalCents = 0;

    for (const line of input.items) {
      const product = productById.get(line.productId);
      if (!product) {
        throw new Error(`Product #${line.productId} no longer exists.`);
      }
      if (!product.isAvailable) {
        throw new Error(`${product.name} is currently unavailable.`);
      }

      let customizationDelta = 0;
      const cleanCustomizations: Record<string, string> = {};
      const groups = product.customizationOptions || [];

      if (line.customizations) {
        for (const group of groups) {
          const selectedLabel = line.customizations[group.label];
          if (selectedLabel) {
            const matchedOpt = group.options.find((opt) => opt.label === selectedLabel);
            if (matchedOpt) {
              cleanCustomizations[group.label] = matchedOpt.label;
              customizationDelta += matchedOpt.priceDeltaCents;
            }
          }
        }
      }

      const unitPriceCents = product.priceCents + customizationDelta;
      const lineTotalCents = unitPriceCents * line.quantity;
      subtotalCents += lineTotalCents;

      resolvedItems.push({
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents,
        quantity: line.quantity,
        customizations: cleanCustomizations,
        lineTotalCents,
      });
    }

    const taxCents = Math.round(subtotalCents * (taxRateNum / 100));
    const totalCents = subtotalCents + taxCents;

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `AE-${Date.now().toString().slice(-4)}${randomSuffix.toString().slice(-2)}`;

    const created = await db.transaction(async (tx) => {
      const [orderRow] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: input.userId ?? null,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          orderType: input.orderType,
          status: 'pending',
          subtotalCents,
          taxCents,
          totalCents,
          taxRatePercent: taxRateNum.toFixed(2),
          notes: input.notes ?? '',
          paymentStatus: input.paymentProvider === 'stripe_test' ? 'paid_stripe' : 'paid_demo',
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          resolvedItems.map((item) => ({
            orderId: orderRow.id,
            ...item,
          }))
        )
        .returning();

      const [paymentRow] = await tx
        .insert(paymentRecords)
        .values({
          orderId: orderRow.id,
          provider: input.paymentProvider,
          providerReference: input.paymentReference,
          amountCents: totalCents,
          currency: settings.currency || 'USD',
          status: 'succeeded',
          metadata: input.paymentMetadata ?? {},
        })
        .returning();

      return {
        ...orderRow,
        items: insertedItems,
        payment: paymentRow,
      };
    });

    return created;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('no longer exists') || error.message.includes('currently unavailable'))) {
      throw error;
    }
    wrapDbError('createOrderWithItems', error);
  }
}

export async function updatePaymentRecordReference(
  orderId: number,
  provider: 'stripe_test' | 'demo_checkout',
  providerReference: string,
  metadata: Record<string, unknown>
) {
  try {
    const [updatedPayment] = await db
      .update(paymentRecords)
      .set({
        provider,
        providerReference,
        metadata,
      })
      .where(eq(paymentRecords.orderId, orderId))
      .returning();

    await db
      .update(orders)
      .set({
        paymentStatus: provider === 'stripe_test' ? 'paid_stripe' : 'paid_demo',
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId));

    return updatedPayment ?? null;
  } catch (error) {
    wrapDbError('updatePaymentRecordReference', error);
  }
}

export async function getOrderByNumber(orderNumber: string) {
  try {
    const normalized = orderNumber.trim().toUpperCase();
    const orderRows = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, normalized))
      .limit(1);
    if (!orderRows[0]) return null;

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderRows[0].id));
    const payments = await db
      .select()
      .from(paymentRecords)
      .where(eq(paymentRecords.orderId, orderRows[0].id));

    return {
      ...orderRows[0],
      items,
      payment: payments[0] ?? null,
    };
  } catch (error) {
    wrapDbError('getOrderByNumber', error);
  }
}

export async function listOrdersAdmin(filters?: {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  try {
    const conditions = [];
    if (filters?.status && filters.status !== 'all') {
      conditions.push(eq(orders.status, filters.status));
    }
    if (filters?.dateFrom) {
      const fromDate = new Date(`${filters.dateFrom}T00:00:00.000Z`);
      if (!Number.isNaN(fromDate.getTime())) {
        conditions.push(gte(orders.createdAt, fromDate));
      }
    }
    if (filters?.dateTo) {
      const toDate = new Date(`${filters.dateTo}T23:59:59.999Z`);
      if (!Number.isNaN(toDate.getTime())) {
        conditions.push(lte(orders.createdAt, toDate));
      }
    }

    const orderRows =
      conditions.length > 0
        ? await db
            .select()
            .from(orders)
            .where(and(...conditions))
            .orderBy(desc(orders.createdAt))
        : await db.select().from(orders).orderBy(desc(orders.createdAt));

    const allItems = await db.select().from(orderItems);
    const allPayments = await db.select().from(paymentRecords);

    const itemsByOrder = new Map<number, typeof allItems>();
    for (const item of allItems) {
      const arr = itemsByOrder.get(item.orderId) ?? [];
      arr.push(item);
      itemsByOrder.set(item.orderId, arr);
    }

    const paymentByOrder = new Map<number, (typeof allPayments)[number]>();
    for (const p of allPayments) {
      paymentByOrder.set(p.orderId, p);
    }

    return orderRows.map((order) => ({
      ...order,
      items: itemsByOrder.get(order.id) ?? [],
      payment: paymentByOrder.get(order.id) ?? null,
    }));
  } catch (error) {
    wrapDbError('listOrdersAdmin', error);
  }
}

export async function updateOrderStatus(orderId: number, status: string) {
  try {
    const updated = await db
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();

    if (!updated[0]) return null;
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    return { ...updated[0], items };
  } catch (error) {
    wrapDbError('updateOrderStatus', error);
  }
}

export async function getDashboardAnalytics(range: {
  days?: number;
  dateFrom?: string;
  dateTo?: string;
}) {
  try {
    const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const allItems = await db.select().from(orderItems);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    let filterStart: Date | null = null;
    let filterEnd: Date | null = null;
    if (range.dateFrom) {
      const parsed = new Date(`${range.dateFrom}T00:00:00.000Z`);
      if (!Number.isNaN(parsed.getTime())) filterStart = parsed;
    } else if (range.days && range.days > 0) {
      filterStart = new Date(now.getTime() - range.days * 24 * 60 * 60 * 1000);
    }
    if (range.dateTo) {
      const parsed = new Date(`${range.dateTo}T23:59:59.999Z`);
      if (!Number.isNaN(parsed.getTime())) filterEnd = parsed;
    }

    const validOrdersAll = allOrders.filter((o) => o.status !== 'rejected');
    const filteredOrders = allOrders.filter((o) => {
      const t = new Date(o.createdAt);
      if (filterStart && t < filterStart) return false;
      if (filterEnd && t > filterEnd) return false;
      return true;
    });
    const filteredValidOrders = filteredOrders.filter((o) => o.status !== 'rejected');
    const filteredOrderIds = new Set(filteredValidOrders.map((o) => o.id));

    const totalSalesCents = validOrdersAll.reduce((acc, o) => acc + o.totalCents, 0);
    const todayRevenueCents = validOrdersAll
      .filter((o) => new Date(o.createdAt) >= startOfToday)
      .reduce((acc, o) => acc + o.totalCents, 0);
    const weeklyRevenueCents = validOrdersAll
      .filter((o) => new Date(o.createdAt) >= sevenDaysAgo)
      .reduce((acc, o) => acc + o.totalCents, 0);
    const monthlyRevenueCents = validOrdersAll
      .filter((o) => new Date(o.createdAt) >= thirtyDaysAgo)
      .reduce((acc, o) => acc + o.totalCents, 0);

    const rangeSalesCents = filteredValidOrders.reduce((acc, o) => acc + o.totalCents, 0);
    const totalOrdersCount = allOrders.length;
    const rangeOrdersCount = filteredOrders.length;
    const pendingOrdersCount = allOrders.filter((o) =>
      ['pending', 'accepted', 'preparing', 'ready'].includes(o.status)
    ).length;
    const completedOrdersCount = allOrders.filter((o) => o.status === 'completed').length;

    // Daily revenue series
    const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
    for (const o of filteredValidOrders) {
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      const entry = dailyMap.get(key) ?? { date: key, revenue: 0, orders: 0 };
      entry.revenue += Number((o.totalCents / 100).toFixed(2));
      entry.orders += 1;
      dailyMap.set(key, entry);
    }

    const dailyRevenueSeries = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({
        ...d,
        revenue: Number(d.revenue.toFixed(2)),
      }));

    // Product-wise sales
    const productStatsMap = new Map<
      string,
      { productName: string; quantitySold: number; revenueCents: number }
    >();
    for (const item of allItems) {
      if (!filteredOrderIds.has(item.orderId)) continue;
      const existing = productStatsMap.get(item.productNameSnapshot) ?? {
        productName: item.productNameSnapshot,
        quantitySold: 0,
        revenueCents: 0,
      };
      existing.quantitySold += item.quantity;
      existing.revenueCents += item.lineTotalCents;
      productStatsMap.set(item.productNameSnapshot, existing);
    }

    const productSales = Array.from(productStatsMap.values()).sort(
      (a, b) => b.revenueCents - a.revenueCents
    );

    const bestSellingProducts = productSales.slice(0, 6);
    const recentOrders = allOrders.slice(0, 8);

    return {
      summary: {
        totalSalesCents,
        todayRevenueCents,
        weeklyRevenueCents,
        monthlyRevenueCents,
        rangeSalesCents,
        totalOrdersCount,
        rangeOrdersCount,
        pendingOrdersCount,
        completedOrdersCount,
        averageOrderCents:
          validOrdersAll.length > 0 ? Math.round(totalSalesCents / validOrdersAll.length) : 0,
      },
      dailyRevenueSeries,
      bestSellingProducts,
      productSales,
      recentOrders,
    };
  } catch (error) {
    wrapDbError('getDashboardAnalytics', error);
  }
}

export async function getTotalOrderCount() {
  try {
    const res = await db.select({ count: sql<number>`count(*)::int` }).from(orders);
    return res[0]?.count ?? 0;
  } catch (error) {
    wrapDbError('getTotalOrderCount', error);
  }
}
