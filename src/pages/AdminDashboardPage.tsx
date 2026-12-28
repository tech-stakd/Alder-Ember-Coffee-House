import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  ClipboardList,
  Coffee,
  LayoutDashboard,
  Lock,
  LogOut,
  Settings,
  Store,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { cafeApi } from '../services/api.ts';
import type {
  CafeSettings,
  Category,
  DashboardAnalytics,
  OrderRecord,
  Product,
} from '../types/cafe.ts';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab.tsx';
import { AdminMenuTab } from '../components/admin/AdminMenuTab.tsx';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab.tsx';
import { AdminAnalyticsTab } from '../components/admin/AdminAnalyticsTab.tsx';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab.tsx';

type AdminTab = 'overview' | 'menu' | 'orders' | 'analytics' | 'settings';

interface AdminDashboardPageProps {
  settings: CafeSettings;
  categories: Category[];
  onBackToStorefront: () => void;
  onStorefrontDataChanged: () => Promise<void>;
}

export function AdminDashboardPage({
  settings,
  categories,
  onBackToStorefront,
  onStorefrontDataChanged,
}: AdminDashboardPageProps) {
  const { firebaseUser, dbUser, isAdmin, loading: authLoading, authError, signInWithGoogle, logout, getIdToken } =
    useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [orderFilters, setOrderFilters] = useState({ status: 'all', dateFrom: '', dateTo: '' });
  const [analyticsRange, setAnalyticsRange] = useState({ days: 30, dateFrom: '', dateTo: '' });
  const [newOrderAlert, setNewOrderAlert] = useState<string | null>(null);
  const knownOrderCountRef = useRef<number | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const token = await getIdToken();
      if (!token) return;

      const [prodRes, ordersRes, analyticsRes] = await Promise.all([
        cafeApi.adminListProducts(token),
        cafeApi.adminListOrders(token, orderFilters),
        cafeApi.adminGetAnalytics(token, analyticsRange),
      ]);

      setAdminProducts(prodRes.products);
      setAdminOrders(ordersRes.orders);
      setAnalytics(analyticsRes);

      const latestTotal = analyticsRes.summary.totalOrdersCount;
      if (knownOrderCountRef.current !== null && latestTotal > knownOrderCountRef.current) {
        const newest = analyticsRes.recentOrders[0];
        if (newest) {
          setNewOrderAlert(`New order received: ${newest.orderNumber} from ${newest.customerName}`);
        }
      }
      knownOrderCountRef.current = latestTotal;
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setDataLoading(false);
    }
  }, [isAdmin, getIdToken, orderFilters, analyticsRange]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  // Real-time background polling for new incoming orders while dashboard is open
  useEffect(() => {
    if (!isAdmin) return;
    const interval = window.setInterval(() => {
      void loadAdminData();
    }, 15000);
    return () => window.clearInterval(interval);
  }, [isAdmin, loadAdminData]);

  // Auth Gate Screen
  if (authLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center bg-[#FAF7F2]">
        <p className="text-sm text-[#6B5D52]">Verifying cafe owner session...</p>
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="min-h-[82vh] bg-[#FAF7F2] flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-md bg-white border border-[#E5DCD0] rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-lg bg-[#1C1612] text-[#DFB88A] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#1C1612] pt-2">
              Cafe Owner Dashboard
            </h1>
            <p className="text-sm text-[#5A4B3E] leading-relaxed">
              Sign in with your authorized Google account to manage live menu prices, incoming
              orders, revenue analytics, and cafe settings.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          {firebaseUser && !isAdmin ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-semibold">Admin Access Required</p>
                <p>
                  You are signed in as <span className="font-mono">{dbUser?.email}</span>, which
                  does not hold the cafe owner role.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full py-2.5 px-4 rounded-lg border border-[#D4C3AE] text-sm font-medium text-[#1C1612] hover:bg-[#FAF7F2] cursor-pointer"
              >
                Sign Out &amp; Switch Account
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full py-3 px-5 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-semibold hover:bg-[#34251C] transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
          )}

          <button
            type="button"
            onClick={onBackToStorefront}
            className="w-full text-center text-xs font-medium text-[#6B5D52] hover:text-[#1C1612] cursor-pointer"
          >
            Return to Customer Website
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'menu', label: 'Menu Items', icon: Coffee },
    { key: 'orders', label: 'Orders', icon: ClipboardList },
    { key: 'analytics', label: 'Analytics', icon: BarChart3 },
    { key: 'settings', label: 'Cafe Settings', icon: Settings },
  ];

  const activeNavMeta = navItems.find((n) => n.key === activeTab)!;

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="lg:w-64 bg-[#18120E] text-[#E8DFD3] border-b lg:border-b-0 lg:border-r border-[#2E231B] flex flex-col justify-between shrink-0">
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between lg:block">
            <div>
              <p className="font-editorial text-2xl font-semibold text-[#FAF7F2]">
                {settings.cafeName}
              </p>
              <p className="text-xs text-[#A89888] mt-0.5">Owner Operations</p>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#A66E38] text-[#FAF7F2]'
                      : 'text-[#C6B6A4] hover:bg-[#271E18] hover:text-[#FAF7F2]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.key === 'orders' && analytics && analytics.summary.pendingOrdersCount > 0 && (
                    <span className="ml-auto font-mono text-xs tabular-nums text-[#F4D5B0]">
                      {analytics.summary.pendingOrdersCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-5 border-t border-[#2A2019] space-y-3">
          <div className="text-xs text-[#A89888] truncate">{dbUser?.email}</div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onBackToStorefront}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#3B2E24] text-xs font-medium text-[#E8DFD3] hover:bg-[#271E18] cursor-pointer"
            >
              <Store className="w-3.5 h-3.5" />
              <span>View Storefront</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#C6B6A4] hover:text-[#FAF7F2] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Dashboard Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E5DCD0] px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-[#6B5D52]">
            <span>Admin</span>
            <span>/</span>
            <span className="font-semibold text-[#1C1612]">{activeNavMeta.label}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStorefront}
              className="px-3.5 py-1.5 rounded-lg border border-[#DED3C5] text-xs font-medium text-[#1C1612] hover:bg-[#FAF7F2] cursor-pointer whitespace-nowrap"
            >
              Open Live Storefront
            </button>
          </div>
        </header>

        <main className="p-5 sm:p-8 flex-1 space-y-6">
          {newOrderAlert && (
            <div className="p-4 rounded-xl bg-[#1C1612] text-[#FAF7F2] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-sm">
                <Bell className="w-4 h-4 text-[#DFB88A] shrink-0" />
                <span>{newOrderAlert}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setNewOrderAlert(null);
                    setActiveTab('orders');
                  }}
                  className="text-xs font-semibold text-[#DFB88A] underline underline-offset-4 cursor-pointer"
                >
                  View Order
                </button>
                <button
                  type="button"
                  onClick={() => setNewOrderAlert(null)}
                  className="text-xs text-[#A89888] hover:text-white cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {dataError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {dataError}
            </div>
          )}

          {activeTab === 'overview' && (
            <AdminOverviewTab
              analytics={analytics}
              loading={dataLoading}
              currency={settings.currency || 'USD'}
              onGoToOrders={() => setActiveTab('orders')}
            />
          )}

          {activeTab === 'menu' && (
            <AdminMenuTab
              categories={categories}
              products={adminProducts}
              currency={settings.currency || 'USD'}
              onRefresh={async () => {
                await Promise.all([loadAdminData(), onStorefrontDataChanged()]);
              }}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersTab
              orders={adminOrders}
              currency={settings.currency || 'USD'}
              statusFilter={orderFilters.status}
              dateFrom={orderFilters.dateFrom}
              dateTo={orderFilters.dateTo}
              onFilterChange={setOrderFilters}
              onRefresh={loadAdminData}
            />
          )}

          {activeTab === 'analytics' && (
            <AdminAnalyticsTab
              analytics={analytics}
              currency={settings.currency || 'USD'}
              rangeDays={analyticsRange.days}
              dateFrom={analyticsRange.dateFrom}
              dateTo={analyticsRange.dateTo}
              onRangeChange={setAnalyticsRange}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              settings={settings}
              onUpdated={onStorefrontDataChanged}
            />
          )}
        </main>
      </div>
    </div>
  );
}
