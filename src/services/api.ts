import type {
  CafeSettings,
  Category,
  DashboardAnalytics,
  OrderRecord,
  Product,
  ProductCustomizationGroup,
  Review,
} from '../types/cafe.ts';

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  idToken?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (idToken) {
    headers['Authorization'] = `Bearer ${idToken}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload as T;
}

export const cafeApi = {
  // Public storefront endpoints
  getCategories: () => apiFetch<{ categories: Category[] }>('/api/categories'),

  getProducts: (params?: { category?: string; featured?: boolean; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.featured) qs.set('featured', 'true');
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ products: Product[] }>(`/api/products${suffix}`);
  },

  getSettings: () =>
    apiFetch<{ settings: CafeSettings; paymentMode: 'stripe_test' | 'demo_checkout' }>(
      '/api/settings'
    ),

  getReviews: () => apiFetch<{ reviews: Review[] }>('/api/reviews'),

  subscribeNewsletter: (email: string) =>
    apiFetch<{ message: string; alreadySubscribed: boolean }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  placeOrder: (
    payload: {
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      orderType: 'pickup' | 'dine_in';
      notes?: string;
      items: Array<{
        productId: number;
        quantity: number;
        customizations?: Record<string, string>;
      }>;
    },
    idToken?: string | null
  ) =>
    apiFetch<{ order: OrderRecord; paymentMode: string }>(
      '/api/orders',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      idToken
    ),

  trackOrder: (orderNumber: string) =>
    apiFetch<{ order: OrderRecord }>(`/api/orders/track/${encodeURIComponent(orderNumber)}`),

  // Authenticated & Admin endpoints
  getAuthMe: (idToken: string) =>
    apiFetch<{ user: { id: number; uid: string; email: string; role: string }; isAdmin: boolean }>(
      '/api/auth/me',
      {},
      idToken
    ),

  adminListProducts: (idToken: string) =>
    apiFetch<{ products: Product[] }>('/api/admin/products', {}, idToken),

  adminCreateProduct: (
    idToken: string,
    payload: {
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
  ) =>
    apiFetch<{ product: Product }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      idToken
    ),

  adminUpdateProduct: (
    idToken: string,
    id: number,
    payload: Partial<{
      categoryId: number;
      name: string;
      description: string;
      priceCents: number;
      imageUrl: string;
      isAvailable: boolean;
      isFeatured: boolean;
      customizationOptions: ProductCustomizationGroup[];
      calories: number | null;
    }>
  ) =>
    apiFetch<{ product: Product }>(
      `/api/admin/products/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      idToken
    ),

  adminDeleteProduct: (idToken: string, id: number) =>
    apiFetch<{ deleted: boolean; id: number }>(
      `/api/admin/products/${id}`,
      { method: 'DELETE' },
      idToken
    ),

  adminUploadImage: (idToken: string, file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiFetch<{ url: string }>(
      '/api/admin/upload',
      { method: 'POST', body: formData },
      idToken
    );
  },

  adminListOrders: (
    idToken: string,
    params?: { status?: string; dateFrom?: string; dateTo?: string }
  ) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ orders: OrderRecord[] }>(`/api/admin/orders${suffix}`, {}, idToken);
  },

  adminUpdateOrderStatus: (idToken: string, orderId: number, status: string) =>
    apiFetch<{ order: OrderRecord }>(
      `/api/admin/orders/${orderId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      idToken
    ),

  adminGetAnalytics: (
    idToken: string,
    params?: { days?: number; dateFrom?: string; dateTo?: string }
  ) => {
    const qs = new URLSearchParams();
    if (params?.days) qs.set('days', String(params.days));
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<DashboardAnalytics>(`/api/admin/analytics${suffix}`, {}, idToken);
  },

  adminUpdateSettings: (idToken: string, payload: Partial<CafeSettings>) =>
    apiFetch<{ settings: CafeSettings }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(payload) },
      idToken
    ),
};
