import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { cafeApi } from '../../services/api.ts';
import type { OrderRecord } from '../../types/cafe.ts';
import { formatCents, formatDateTime, ORDER_STATUS_META } from '../../utils/format.ts';

interface AdminOrdersTabProps {
  orders: OrderRecord[];
  currency: string;
  statusFilter: string;
  dateFrom: string;
  dateTo: string;
  onFilterChange: (next: { status: string; dateFrom: string; dateTo: string }) => void;
  onRefresh: () => Promise<void>;
}

const STATUS_FILTERS = [
  { key: 'all', label: 'All Orders' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
  { key: 'rejected', label: 'Declined' },
];

export function AdminOrdersTab({
  orders,
  currency,
  statusFilter,
  dateFrom,
  dateTo,
  onFilterChange,
  onRefresh,
}: AdminOrdersTabProps) {
  const { getIdToken } = useAuth();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleStatusChange = async (orderId: number, status: string) => {
    setUpdatingId(orderId);
    try {
      const token = await getIdToken();
      if (!token) return;
      await cafeApi.adminUpdateOrderStatus(token, orderId, status);
      await onRefresh();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="bg-white border border-[#E5DCD0] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {STATUS_FILTERS.map((sf) => (
              <button
                key={sf.key}
                type="button"
                onClick={() => onFilterChange({ status: sf.key, dateFrom, dateTo })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === sf.key
                    ? 'bg-[#1C1612] text-[#FAF7F2]'
                    : 'bg-[#F2EBE0] text-[#5A4B3E] hover:text-[#1C1612]'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#DED3C5] text-xs font-medium text-[#1C1612] hover:bg-[#FAF7F2] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Queue</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#EFE6DA] text-xs">
          <span className="font-semibold text-[#5A4B3E]">Date Range:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) =>
              onFilterChange({ status: statusFilter, dateFrom: e.target.value, dateTo })
            }
            aria-label="Filter from date"
            className="px-2.5 py-1.5 rounded-md border border-[#DED3C5] bg-[#FAF7F2] font-mono text-xs"
          />
          <span className="text-[#8B7B6B]">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) =>
              onFilterChange({ status: statusFilter, dateFrom, dateTo: e.target.value })
            }
            aria-label="Filter to date"
            className="px-2.5 py-1.5 rounded-md border border-[#DED3C5] bg-[#FAF7F2] font-mono text-xs"
          />
          {(dateFrom || dateTo || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => onFilterChange({ status: 'all', dateFrom: '', dateTo: '' })}
              className="text-xs font-medium text-[#875525] underline underline-offset-4 cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="bg-white border border-[#E5DCD0] rounded-xl p-12 text-center text-sm text-[#6B5D52]">
          No orders match your current status or date filter.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const busy = updatingId === order.id;

            return (
              <div
                key={order.id}
                className="bg-white border border-[#E5DCD0] rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#EFE6DA]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6B5D52]">
                      <span className="font-mono font-semibold text-[#1C1612]">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{order.orderType === 'dine_in' ? 'Dine-In' : 'Pickup'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDateTime(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.paymentStatus === 'paid_stripe' ? 'Stripe Test' : 'Demo Payment'}
                      </span>
                    </div>
                    <h3 className="font-sans text-base font-semibold text-[#1C1612] mt-1">
                      {order.customerName}
                    </h3>
                    <p className="text-xs text-[#5A4B3E]">
                      {order.customerEmail} · {order.customerPhone}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-md border text-xs font-semibold ${meta.bgColor} ${meta.textColor} ${meta.borderColor}`}
                    >
                      {meta.label}
                    </span>
                    <span className="font-mono text-lg font-semibold tabular-nums text-[#1C1612]">
                      {formatCents(order.totalCents, currency)}
                    </span>
                  </div>
                </div>

                {/* Items Ordered */}
                <div className="space-y-2">
                  {order.items.map((item) => {
                    const customs = Object.values(item.customizations || {});
                    return (
                      <div key={item.id} className="flex items-start justify-between gap-4 text-sm">
                        <div>
                          <span className="font-semibold text-[#1C1612] tabular-nums">
                            {item.quantity}×
                          </span>{' '}
                          <span className="text-[#1C1612]">{item.productNameSnapshot}</span>
                          {customs.length > 0 && (
                            <span className="text-xs text-[#6B5D52] ml-2">
                              ({customs.join(', ')})
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs tabular-nums text-[#5A4B3E]">
                          {formatCents(item.lineTotalCents, currency)}
                        </span>
                      </div>
                    );
                  })}
                  {order.notes && (
                    <p className="text-xs text-[#875525] pt-1">Customer Note: “{order.notes}”</p>
                  )}
                </div>

                {/* Action Workflow Buttons */}
                <div className="pt-4 border-t border-[#EFE6DA] flex flex-wrap items-center gap-2">
                  {order.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStatusChange(order.id, 'accepted')}
                        className="px-3.5 py-2 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-xs font-semibold hover:bg-[#34251C] disabled:opacity-50 cursor-pointer"
                      >
                        Accept Order
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStatusChange(order.id, 'rejected')}
                        className="px-3.5 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                      >
                        Reject Order
                      </button>
                    </>
                  )}
                  {(order.status === 'pending' || order.status === 'accepted') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleStatusChange(order.id, 'preparing')}
                      className="px-3.5 py-2 rounded-lg bg-[#A66E38] text-[#FAF7F2] text-xs font-semibold hover:bg-[#875525] disabled:opacity-50 cursor-pointer"
                    >
                      Mark Preparing
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleStatusChange(order.id, 'ready')}
                      className="px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                    >
                      Mark Ready
                    </button>
                  )}
                  {(order.status === 'ready' || order.status === 'preparing') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleStatusChange(order.id, 'completed')}
                      className="px-3.5 py-2 rounded-lg border border-[#1C1612] text-[#1C1612] text-xs font-semibold hover:bg-[#F2EBE0] disabled:opacity-50 cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
