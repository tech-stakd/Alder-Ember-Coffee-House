import React, { useEffect, useState } from 'react';
import { Check, Clock, RefreshCw, Search } from 'lucide-react';
import { cafeApi } from '../services/api.ts';
import type { OrderRecord } from '../types/cafe.ts';
import { formatCents, formatDateTime, ORDER_STATUS_META } from '../utils/format.ts';

interface TrackOrderPageProps {
  initialOrderNumber?: string | null;
  currency: string;
}

const PROGRESS_STEPS = [
  { key: 'pending', label: 'Order Received' },
  { key: 'accepted', label: 'Accepted by Bar' },
  { key: 'preparing', label: 'Brewing & Baking' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
];

export function TrackOrderPage({ initialOrderNumber, currency }: TrackOrderPageProps) {
  const [query, setQuery] = useState(initialOrderNumber || 'AE-1007');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = async (num: string) => {
    const clean = num.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await cafeApi.trackOrder(clean);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Unable to locate that order number.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = initialOrderNumber || 'AE-1007';
    setQuery(target);
    void fetchOrder(target);
  }, [initialOrderNumber]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchOrder(query);
  };

  const statusMeta = order ? ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending : null;

  return (
    <div className="min-h-[80vh] bg-[#FAF7F2] py-14 lg:py-20">
      <div className="max-w-3xl mx-auto px-5 sm:px-8 space-y-8">
        <div>
          <p className="text-sm font-medium text-[#875525] mb-2">Live Kitchen Status</p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1C1612]">
            Track Your Cafe Order
          </h1>
          <p className="mt-2 text-base text-[#5A4B3E]">
            Enter your order number to check live preparation progress directly from our barista
            station.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E7DED2] rounded-xl p-5 flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B7B6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. AE-1007"
              aria-label="Order number"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#DED3C5] bg-[#FAF7F2] font-mono text-sm text-[#1C1612] uppercase focus:outline-none focus:ring-2 focus:ring-[#A66E38]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-semibold hover:bg-[#34251C] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B5D52]">
          <span>Try a live sample order:</span>
          {['AE-1008', 'AE-1007', 'AE-1006'].map((sampleNum) => (
            <button
              key={sampleNum}
              type="button"
              onClick={() => {
                setQuery(sampleNum);
                void fetchOrder(sampleNum);
              }}
              className="font-mono underline underline-offset-4 hover:text-[#1C1612] cursor-pointer"
            >
              {sampleNum}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        {order && statusMeta && (
          <div className="bg-white border border-[#E7DED2] rounded-xl p-6 sm:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EFE6DA]">
              <div>
                <div className="flex items-center gap-3 text-xs text-[#6B5D52]">
                  <span className="font-mono font-medium text-[#1C1612]">{order.orderNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{order.orderType === 'dine_in' ? 'Dine-In' : 'Counter Pickup'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTime(order.createdAt)}</span>
                </div>
                <h2 className="font-editorial text-3xl font-semibold text-[#1C1612] mt-1">
                  {order.customerName}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`px-3 py-1.5 rounded-md border text-xs font-semibold ${statusMeta.bgColor} ${statusMeta.textColor} ${statusMeta.borderColor}`}
                >
                  {statusMeta.label}
                </span>
                <button
                  type="button"
                  onClick={() => void fetchOrder(order.orderNumber)}
                  aria-label="Refresh order status"
                  className="p-2 rounded-lg border border-[#DED3C5] text-[#5A4B3E] hover:text-[#1C1612] hover:bg-[#FAF7F2] cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Step Tracker */}
            {order.status === 'rejected' ? (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                This order was declined by the cafe. Please call the cafe counter if you need
                assistance.
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {PROGRESS_STEPS.map((st, idx) => {
                  const done = statusMeta.stepIndex >= idx;
                  const active = statusMeta.stepIndex === idx;
                  return (
                    <div key={st.key} className="space-y-2">
                      <div className="flex items-center gap-1.5">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                            done
                              ? 'bg-[#1C1612] text-[#FAF7F2]'
                              : 'bg-[#EDE4D8] text-[#8C7B6B]'
                          }`}
                        >
                          {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </div>
                        <div
                          className={`h-0.5 flex-1 ${
                            statusMeta.stepIndex > idx ? 'bg-[#1C1612]' : 'bg-[#E5DCD0]'
                          }`}
                        />
                      </div>
                      <div
                        className={`text-xs leading-tight ${
                          active
                            ? 'font-semibold text-[#1C1612]'
                            : done
                            ? 'text-[#5A4B3E]'
                            : 'text-[#9A8A7A]'
                        }`}
                      >
                        {st.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Itemized Receipt */}
            <div className="space-y-3 pt-4 border-t border-[#EFE6DA]">
              <h3 className="font-sans text-xs font-semibold text-[#6B5D52]">Order Items</h3>
              {order.items.map((item) => {
                const customs = Object.values(item.customizations || {});
                return (
                  <div key={item.id} className="flex items-start justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-[#1C1612]">
                        {item.quantity}× {item.productNameSnapshot}
                      </p>
                      {customs.length > 0 && (
                        <p className="text-xs text-[#6B5D52]">{customs.join(' · ')}</p>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[#1C1612]">
                      {formatCents(item.lineTotalCents, currency)}
                    </span>
                  </div>
                );
              })}

              <div className="pt-4 border-t border-[#EFE6DA] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5A4B3E]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {formatCents(order.subtotalCents, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5A4B3E]">
                  <span>Sales Tax ({order.taxRatePercent}%)</span>
                  <span className="font-mono tabular-nums">
                    {formatCents(order.taxCents, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold text-[#1C1612] pt-1">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">
                    {formatCents(order.totalCents, currency)}
                  </span>
                </div>
              </div>

              <div className="pt-3 flex items-center gap-2 text-xs text-[#6B5D52]">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Payment status:{' '}
                  {order.paymentStatus === 'paid_stripe'
                    ? 'Stripe Test Payment Verified'
                    : 'Demo Checkout Payment Record'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
