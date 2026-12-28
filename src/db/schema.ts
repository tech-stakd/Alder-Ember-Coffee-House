import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface ProductCustomizationGroup {
  id: string;
  label: string;
  required?: boolean;
  options: Array<{
    label: string;
    priceDeltaCents: number;
  }>;
}

export interface BusinessHourEntry {
  day: string;
  open: string;
  close: string;
  closed?: boolean;
}

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    role: text('role').notNull().default('customer'), // 'admin' | 'customer'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('users_email_idx').on(table.email)]
);

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  fullName: text('full_name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  avatarUrl: text('avatar_url').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull().default(''),
    imageUrl: text('image_url').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('categories_sort_order_idx').on(table.sortOrder)]
);

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull(),
    priceCents: integer('price_cents').notNull(),
    imageUrl: text('image_url').notNull().default(''),
    isAvailable: boolean('is_available').notNull().default(true),
    isFeatured: boolean('is_featured').notNull().default(false),
    customizationOptions: jsonb('customization_options')
      .$type<ProductCustomizationGroup[]>()
      .notNull()
      .default([]),
    calories: integer('calories'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('products_category_idx').on(table.categoryId),
    index('products_featured_idx').on(table.isFeatured),
  ]
);

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email').notNull(),
    customerPhone: text('customer_phone').notNull(),
    orderType: text('order_type').notNull().default('pickup'), // 'pickup' | 'dine_in'
    status: text('status').notNull().default('pending'), // 'pending' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'rejected'
    subtotalCents: integer('subtotal_cents').notNull(),
    taxCents: integer('tax_cents').notNull(),
    totalCents: integer('total_cents').notNull(),
    taxRatePercent: numeric('tax_rate_percent', { precision: 5, scale: 2 }).notNull().default('8.88'),
    notes: text('notes').notNull().default(''),
    paymentStatus: text('payment_status').notNull().default('paid_demo'), // 'paid_demo' | 'paid_stripe' | 'pending' | 'failed'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('orders_status_idx').on(table.status),
    index('orders_created_at_idx').on(table.createdAt),
    index('orders_number_idx').on(table.orderNumber),
  ]
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    productNameSnapshot: text('product_name_snapshot').notNull(),
    unitPriceCents: integer('unit_price_cents').notNull(),
    quantity: integer('quantity').notNull(),
    customizations: jsonb('customizations')
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    lineTotalCents: integer('line_total_cents').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)]
);

export const cafeSettings = pgTable('cafe_settings', {
  id: serial('id').primaryKey(),
  cafeName: text('cafe_name').notNull().default('Alder & Ember Coffee House'),
  tagline: text('tagline').notNull().default('Your Daily Ritual, Perfectly Brewed.'),
  logoUrl: text('logo_url').notNull().default(''),
  address: text('address').notNull().default('284 Crosby Street'),
  city: text('city').notNull().default('New York'),
  state: text('state').notNull().default('NY'),
  zipCode: text('zip_code').notNull().default('10012'),
  latitude: numeric('latitude', { precision: 9, scale: 6 }).notNull().default('40.724200'),
  longitude: numeric('longitude', { precision: 9, scale: 6 }).notNull().default('-73.996300'),
  phone: text('phone').notNull().default('(212) 555-0194'),
  email: text('email').notNull().default('hello@alderandember.com'),
  instagramUrl: text('instagram_url').notNull().default('https://instagram.com/alderandember'),
  facebookUrl: text('facebook_url').notNull().default('https://facebook.com/alderandember'),
  businessHours: jsonb('business_hours')
    .$type<BusinessHourEntry[]>()
    .notNull()
    .default([]),
  taxRatePercent: numeric('tax_rate_percent', { precision: 5, scale: 2 }).notNull().default('8.88'),
  currency: text('currency').notNull().default('USD'),
  orderingEnabled: boolean('ordering_enabled').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').notNull().default('Regular Guest'),
  rating: integer('rating').notNull().default(5),
  comment: text('comment').notNull(),
  isSample: boolean('is_sample').notNull().default(true),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const paymentRecords = pgTable(
  'payment_records',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    provider: text('provider').notNull().default('demo_checkout'), // 'stripe_test' | 'demo_checkout'
    providerReference: text('provider_reference').notNull(),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull().default('USD'),
    status: text('status').notNull().default('succeeded'), // 'succeeded' | 'pending' | 'failed'
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('payment_records_order_idx').on(table.orderId)]
);

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Drizzle Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [users.id],
    references: [profiles.userId],
  }),
  orders: many(orders),
}));

export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, {
    fields: [profiles.userId],
    references: [users.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  orderItems: many(orderItems),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
  payments: many(paymentRecords),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const paymentRecordsRelations = relations(paymentRecords, ({ one }) => ({
  order: one(orders, {
    fields: [paymentRecords.orderId],
    references: [orders.id],
  }),
}));
