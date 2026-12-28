import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import type { DashboardAnalytics } from '../../types/cafe.ts';
import { formatCents, formatDateTime, formatShortDate, ORDER_STATUS_META } from '../../utils/format.ts';

interface AdminOverviewTabProps {
  analytics: DashboardAnalytics | null;
  loading: boolean;
  currency: string;
  onGoToOrders: () => void;
}

export function AdminOverviewTab({
  analytics,
  loading,
  currency,
  onGoToOrders,
}: AdminOverviewTabProps) {
  if (loading || !analytics) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-white border border-[#E5DCD0]" />
          ))}
        </div>
        <div className="h-80 rounded-xl bg-white border border-[#E5DCD0]" />
      </div>
    );
  }

  const { summary, dailyRevenueSeries, bestSellingProducts, recentOrders } = analytics;

  const kpis = [
    { label: 'Total Sales', value: formatCents(summary.totalSalesCents, currency) },
    { label: "Today's Revenue", value: formatCents(summary.todayRevenueCents, currency) },
    { label: 'Total Orders', value: String(summary.totalOrdersCount) },
    { label: 'Active / Pending', value: String(summary.pendingOrdersCount) },
    { label: 'Completed Orders', value: String(summary.completedOrdersCount) },
  ];

  return (
    <div className="space-y-8">
      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-[#E5DCD0] rounded-xl p-5 space-y-1.5"
          >
            <p className="text-xs font-medium text-[#6B5D52]">{kpi.label}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#1C1612]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue Chart + Best Sellers */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white border border-[#E5DCD0] rounded-xl p-6">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="font-sans text-base font-semibold text-[#1C1612]">
                Revenue Trend (Last 30 Days)
              </h2>
              <p className="text-xs text-[#6B5D52] mt-0.5">
                Daily completed and active order totals from PostgreSQL
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#875525]">
              Avg Order {formatCents(summary.averageOrderCents, currency)}
            </span>
          </div>

          <div className="h-72 w-full">
            {dailyRevenueSeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#6B5D52]">
                No order revenue recorded in this period yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyRevenueSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cafeRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A66E38" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#A66E38" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE6DA" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => formatShortDate(String(v))}
                    tick={{ fontSize: 11, fill: '#6B5D52' }}
                    axisLine={{ stroke: '#E5DCD0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `$${v}`}
                    tick={{ fontSize: 11, fill: '#6B5D52' }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [`$${Number(val).toFixed(2)}`, 'Revenue']}
                    labelFormatter={(label) => formatShortDate(String(label))}
                    contentStyle={{
                      backgroundColor: '#1C1612',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#FAF7F2',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#A66E38"
                    strokeWidth={2.2}
                    fill="url(#cafeRevGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="xl:col-span-4 bg-white border border-[#E5DCD0] rounded-xl p-6 flex flex-col">
          <h2 className="font-sans text-base font-semibold text-[#1C1612] mb-1">
            Best-Selling Products
          </h2>
          <p className="text-xs text-[#6B5D52] mb-4">Ranked by total product revenue</p>

          <div className="divide-y divide-[#EFE6DA] flex-1">
            {bestSellingProducts.length === 0 ? (
              <p className="text-sm text-[#6B5D52] py-8 text-center">No sales yet.</p>
            ) : (
              bestSellingProducts.map((item, index) => (
                <div key={item.productName} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1C1612] truncate">
                      {index + 1}. {item.productName}
                    </p>
                    <p className="text-xs text-[#6B5D52] tabular-nums">
                      {item.quantitySold} {item.quantitySold === 1 ? 'unit' : 'units'} sold
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#1C1612] shrink-0">
                    {formatCents(item.revenueCents, currency)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders Ledger */}
      <div className="bg-white border border-[#E5DCD0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFE6DA] flex items-center justify-between gap-4">
          <h2 className="font-sans text-base font-semibold text-[#1C1612]">Recent Orders</h2>
          <button
            type="button"
            onClick={onGoToOrders}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#875525] hover:text-[#1C1612] cursor-pointer"
          >
            <span>Manage All Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFE6DA] text-xs font-semibold text-[#6B5D52] bg-[#FAF7F2]">
                <th className="py-3 px-6">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Placed</th>
                <th className="py-3 px-6 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE6DA] text-sm">
              {recentOrders.map((order) => {
                const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
                return (
                  <tr key={order.id} className="hover:bg-[#FAF7F2]/70 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#1C1612]">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 px-4 text-[#1C1612]">{order.customerName}</td>
                    <td className="py-3.5 px-4 text-xs text-[#5A4B3E]">
                      {order.orderType === 'dine_in' ? 'Dine-In' : 'Pickup'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded border text-xs font-medium ${meta.bgColor} ${meta.textColor} ${meta.borderColor}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6B5D52] tabular-nums">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-medium tabular-nums text-[#1C1612]">
                      {formatCents(order.totalCents, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
