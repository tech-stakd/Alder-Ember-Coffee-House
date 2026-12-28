export interface ProductCustomizationGroup {
  id: string;
  label: string;
  required?: boolean;
  options: Array<{
    label: string;
    priceDeltaCents: number;
  }>;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export interface Product {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  customizationOptions: ProductCustomizationGroup[];
  calories: number | null;
  sortOrder: number;
}

export interface BusinessHourEntry {
  day: string;
  open: string;
  close: string;
  closed?: boolean;
}

export interface CafeSettings {
  id: number;
  cafeName: string;
  tagline: string;
  logoUrl: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  latitude: string;
  longitude: string;
  phone: string;
  email: string;
  instagramUrl: string;
  facebookUrl: string;
  businessHours: BusinessHourEntry[];
  taxRatePercent: string;
  currency: string;
  orderingEnabled: boolean;
}

export interface Review {
  id: number;
  authorName: string;
  authorRole: string;
  rating: number;
  comment: string;
  isSample: boolean;
  createdAt: string;
}

export interface CartItem {
  key: string;
  productId: number;
  name: string;
  imageUrl: string;
  basePriceCents: number;
  unitPriceCents: number;
  quantity: number;
  customizations: Record<string, string>;
}

export interface OrderItemRecord {
  id: number;
  orderId: number;
  productId: number | null;
  productNameSnapshot: string;
  unitPriceCents: number;
  quantity: number;
  customizations: Record<string, string>;
  lineTotalCents: number;
}

export interface PaymentRecord {
  id: number;
  orderId: number;
  provider: string;
  providerReference: string;
  amountCents: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: 'pickup' | 'dine_in';
  status: 'pending' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'rejected';
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  taxRatePercent: string;
  notes: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
  payment?: PaymentRecord | null;
}

export interface DashboardAnalytics {
  summary: {
    totalSalesCents: number;
    todayRevenueCents: number;
    weeklyRevenueCents: number;
    monthlyRevenueCents: number;
    rangeSalesCents: number;
    totalOrdersCount: number;
    rangeOrdersCount: number;
    pendingOrdersCount: number;
    completedOrdersCount: number;
    averageOrderCents: number;
  };
  dailyRevenueSeries: Array<{
    date: string;
    revenue: number;
    orders: number;
  }>;
  bestSellingProducts: Array<{
    productName: string;
    quantitySold: number;
    revenueCents: number;
  }>;
  productSales: Array<{
    productName: string;
    quantitySold: number;
    revenueCents: number;
  }>;
  recentOrders: OrderRecord[];
}
