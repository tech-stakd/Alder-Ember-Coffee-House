import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardAnalytics } from '../../types/cafe.ts';
import { formatCents, formatShortDate } from '../../utils/format.ts';

interface AdminAnalyticsTabProps {
  analytics: DashboardAnalytics | null;
  currency: string;
  rangeDays: number;
  dateFrom: string;
  dateTo: string;
  onRangeChange: (next: { days: number; dateFrom: string; dateTo: string }) => void;
}

const PRESETS = [
  { label: 'Last 7 Days', days: 7 },
  { label: 'Last 30 Days', days: 30 },
  { label: 'Last 90 Days', days: 90 },
  { label: 'All Time', days: 3650 },
];

export function AdminAnalyticsTab({
  analytics,
  currency,
  rangeDays,
  dateFrom,
  dateTo,
  onRangeChange,
}: AdminAnalyticsTabProps) {
  if (!analytics) {
    return (
      <div className="h-72 bg-white border border-[#E5DCD0] rounded-xl animate-pulse" />
    );
  }

  const { summary, dailyRevenueSeries, productSales } = analytics;
  const totalProductRevCents = productSales.reduce((acc, p) => acc + p.revenueCents, 0) || 1;

  return (
    <div className="space-y-6">
      {/* Range Controls */}
      <div className="bg-white border border-[#E5DCD0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onRangeChange({ days: p.days, dateFrom: '', dateTo: '' })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                !dateFrom && !dateTo && rangeDays === p.days
                  ? 'bg-[#1C1612] text-[#FAF7F2]'
                  : 'bg-[#F2EBE0] text-[#5A4B3E] hover:text-[#1C1612]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => onRangeChange({ days: 0, dateFrom: e.target.value, dateTo })}
            aria-label="Analytics start date"
            className="px-2.5 py-1.5 rounded-md border border-[#DED3C5] bg-[#FAF7F2] font-mono text-xs"
          />
          <span className="text-[#8B7B6B]">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => onRangeChange({ days: 0, dateFrom, dateTo: e.target.value })}
            aria-label="Analytics end date"
            className="px-2.5 py-1.5 rounded-md border border-[#DED3C5] bg-[#FAF7F2] font-mono text-xs"
          />
        </div>
      </div>

      {/* Period Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5DCD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6B5D52]">Daily Revenue (Today)</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1C1612] mt-1">
            {formatCents(summary.todayRevenueCents, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DCD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6B5D52]">Weekly Revenue (7d)</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1C1612] mt-1">
            {formatCents(summary.weeklyRevenueCents, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DCD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6B5D52]">Monthly Revenue (30d)</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1C1612] mt-1">
            {formatCents(summary.monthlyRevenueCents, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DCD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6B5D52]">Selected Range Total</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#875525] mt-1">
            {formatCents(summary.rangeSalesCents, currency)}
          </p>
          <p className="text-xs text-[#6B5D52] tabular-nums mt-0.5">
            {summary.rangeOrdersCount} orders in range
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5DCD0] rounded-xl p-6">
          <h3 className="font-sans text-base font-semibold text-[#1C1612] mb-4">
            Daily Revenue Breakdown
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyRevenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE6DA" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => formatShortDate(String(v))}
                  tick={{ fontSize: 11, fill: '#6B5D52' }}
                />
                <YAxis
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fontSize: 11, fill: '#6B5D52' }}
                  width={48}
                />
                <Tooltip
                  formatter={(v: unknown) => [`$${Number(v).toFixed(2)}`, 'Revenue']}
                  labelFormatter={(l) => formatShortDate(String(l))}
                />
                <Bar dataKey="revenue" fill="#1C1612" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E5DCD0] rounded-xl p-6">
          <h3 className="font-sans text-base font-semibold text-[#1C1612] mb-4">
            Top Products by Units Sold
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={productSales.slice(0, 6)}
                layout="vertical"
                margin={{ left: 10, right: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE6DA" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B5D52' }} />
                <YAxis
                  type="category"
                  dataKey="productName"
                  width={120}
                  tick={{ fontSize: 11, fill: '#1C1612' }}
                />
                <Tooltip formatter={(v: unknown) => [`${v} sold`, 'Quantity']} />
                <Bar dataKey="quantitySold" fill="#A66E38" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Product-wise Sales Ledger */}
      <div className="bg-white border border-[#E5DCD0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFE6DA]">
          <h3 className="font-sans text-base font-semibold text-[#1C1612]">
            Product-Wise Sales Ledger
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFE6DA] text-xs font-semibold text-[#6B5D52] bg-[#FAF7F2]">
                <th className="py-3 px-6">Product</th>
                <th className="py-3 px-4 text-right">Units Sold</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-6 text-right">Revenue Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE6DA] text-sm">
              {productSales.map((row) => {
                const share = (row.revenueCents / totalProductRevCents) * 100;
                return (
                  <tr key={row.productName}>
                    <td className="py-3 px-6 font-medium text-[#1C1612]">{row.productName}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#5A4B3E]">
                      {row.quantitySold}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#1C1612]">
                      {formatCents(row.revenueCents, currency)}
                    </td>
                    <td className="py-3 px-6 text-right font-mono text-xs tabular-nums text-[#6B5D52]">
                      {share.toFixed(1)}%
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
