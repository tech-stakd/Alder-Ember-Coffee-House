import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useCart } from '../../context/CartContext.tsx';
import { cafeApi } from '../../services/api.ts';
import type { CafeSettings, OrderRecord } from '../../types/cafe.ts';
import { formatCents } from '../../utils/format.ts';
import { SafeImage } from '../common/SafeImage.tsx';

interface CartDrawerProps {
  settings: CafeSettings;
  paymentMode: 'stripe_test' | 'demo_checkout';
  onTrackOrder: (orderNumber: string) => void;
  onOrderCreated: () => void;
}

export function CartDrawer({
  settings,
  paymentMode,
  onTrackOrder,
  onOrderCreated,
}: CartDrawerProps) {
  const {
    items,
    isOpen,
    subtotalCents,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
    setLastOrderNumber,
  } = useCart();
  const { firebaseUser, getIdToken } = useAuth();

  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [customerName, setCustomerName] = useState(firebaseUser?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(firebaseUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<'pickup' | 'dine_in'>('pickup');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  if (!isOpen) return null;

  const taxRate = Number(settings.taxRatePercent || '8.88');
  const taxCents = Math.round(subtotalCents * (taxRate / 100));
  const totalCents = subtotalCents + taxCents;
  const currency = settings.currency || 'USD';

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    setErrorMsg(null);
    closeCart();
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (customerPhone.trim().length < 7) {
      setErrorMsg('Please enter a valid phone number so we can text when your order is ready.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getIdToken();
      const response = await cafeApi.placeOrder(
        {
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          orderType,
          notes: notes.trim(),
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            customizations: item.customizations,
          })),
        },
        token
      );

      setConfirmedOrder(response.order);
      setLastOrderNumber(response.order.orderNumber);
      clearCart();
      onOrderCreated();
      setStep('confirmed');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order Bag and Checkout"
      className="fixed inset-0 z-50 flex justify-end bg-[#140E0A]/60"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF7F2] h-full flex flex-col border-l border-[#E5DCD0] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#E5DCD0] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep('cart');
                }}
                aria-label="Back to bag"
                className="p-1.5 rounded-lg hover:bg-[#EFE7DC] text-[#1C1612] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1612]">
              {step === 'cart' && 'Your Order Bag'}
              {step === 'checkout' && 'Checkout Details'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close drawer"
            className="w-9 h-9 rounded-lg hover:bg-[#EFE7DC] flex items-center justify-center text-[#5A4B3E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Shopping Cart */}
        {step === 'cart' && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <ShoppingBag className="w-10 h-10 text-[#B8A592] mb-3" strokeWidth={1.5} />
                  <p className="font-editorial text-2xl font-semibold text-[#1C1612]">
                    Your bag is empty
                  </p>
                  <p className="text-sm text-[#6B5D52] mt-1 max-w-xs">
                    Browse our espresso bar, cold brews, and warm morning bakery items to start an
                    order.
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const customEntries = Object.entries(item.customizations);
                  return (
                    <div
                      key={item.key}
                      className="flex gap-3.5 pb-4 border-b border-[#EAE1D4] last:border-b-0"
                    >
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#EFE7DC]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1C1612] truncate">
                            {item.name}
                          </p>
                          <span className="font-mono text-sm tabular-nums text-[#1C1612] shrink-0">
                            {formatCents(item.unitPriceCents * item.quantity, currency)}
                          </span>
                        </div>
                        {customEntries.length > 0 && (
                          <p className="text-xs text-[#6B5D52] mt-0.5">
                            {customEntries.map(([, val]) => val).join(' · ')}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#D8CBB9] rounded-md bg-white">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.key, item.quantity - 1)}
                              aria-label={`Decrease ${item.name} quantity`}
                              className="w-7 h-7 flex items-center justify-center text-[#1C1612] hover:bg-[#F2EBE0] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.key, item.quantity + 1)}
                              aria-label={`Increase ${item.name} quantity`}
                              className="w-7 h-7 flex items-center justify-center text-[#1C1612] hover:bg-[#F2EBE0] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label={`Remove ${item.name}`}
                            className="inline-flex items-center gap-1 text-xs text-[#8C4A3B] hover:text-[#692E22] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 bg-[#F2EBE0] border-t border-[#E5DCD0] space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#5A4B3E]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatCents(subtotalCents, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5A4B3E]">
                    <span>Sales Tax ({taxRate.toFixed(2)}%)</span>
                    <span className="font-mono tabular-nums">
                      {formatCents(taxCents, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#1C1612] pt-2 border-t border-[#DFD3C3]">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatCents(totalCents, currency)}
                    </span>
                  </div>
                </div>

                {!settings.orderingEnabled ? (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    Online ordering is currently paused by {settings.cafeName}.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full py-3.5 px-5 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-semibold hover:bg-[#34251C] transition-colors cursor-pointer"
                  >
                    Proceed to Checkout · {formatCents(totalCents, currency)}
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* Step 2: Checkout Form */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
                >
                  {errorMsg}
                </div>
              )}

              {/* Order Type Toggle */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#1C1612]">
                  Fulfillment Option
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#EDE4D8] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setOrderType('pickup')}
                    className={`py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                      orderType === 'pickup'
                        ? 'bg-[#FAF7F2] text-[#1C1612] shadow-sm'
                        : 'text-[#5A4B3E] hover:text-[#1C1612]'
                    }`}
                  >
                    Counter Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType('dine_in')}
                    className={`py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                      orderType === 'dine_in'
                        ? 'bg-[#FAF7F2] text-[#1C1612] shadow-sm'
                        : 'text-[#5A4B3E] hover:text-[#1C1612]'
                    }`}
                  >
                    Dine-In Table
                  </button>
                </div>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-semibold text-[#1C1612] mb-1">
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Jordan Ellis"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CBB9] bg-white text-sm text-[#1C1612] focus:outline-none focus:ring-2 focus:ring-[#A66E38]"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-email" className="block text-xs font-semibold text-[#1C1612] mb-1">
                    Email Address
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="jordan@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CBB9] bg-white text-sm text-[#1C1612] focus:outline-none focus:ring-2 focus:ring-[#A66E38]"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-semibold text-[#1C1612] mb-1">
                    Phone Number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(212) 555-0148"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CBB9] bg-white text-sm text-[#1C1612] focus:outline-none focus:ring-2 focus:ring-[#A66E38]"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-notes" className="block text-xs font-semibold text-[#1C1612] mb-1">
                    Barista Notes (Optional)
                  </label>
                  <textarea
                    id="checkout-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra hot, table near window, light ice..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CBB9] bg-white text-sm text-[#1C1612] focus:outline-none focus:ring-2 focus:ring-[#A66E38]"
                  />
                </div>
              </div>

              {/* Explicit Transparent Payment State */}
              <div className="p-4 rounded-lg bg-[#F2EBE0] border border-[#DED2C1] space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1612]">
                  <CreditCard className="w-4 h-4 text-[#875525]" />
                  <span>
                    {paymentMode === 'stripe_test'
                      ? 'Stripe Test Mode Checkout'
                      : 'Demo Checkout Mode (No Real Charge)'}
                  </span>
                </div>
                <p className="text-xs text-[#5A4B3E] leading-relaxed">
                  {paymentMode === 'stripe_test'
                    ? 'Connected to Stripe in test mode. Your order and test PaymentIntent will be saved directly to the cafe database.'
                    : 'Stripe credentials are not configured on this environment. Submitting places a real order in the cafe database with a clearly labeled demo-payment record — no card is charged or stored.'}
                </p>
              </div>
            </div>

            <div className="p-6 bg-[#F2EBE0] border-t border-[#E5DCD0] space-y-3">
              <div className="flex justify-between text-sm font-semibold text-[#1C1612]">
                <span>Total Due</span>
                <span className="font-mono tabular-nums">
                  {formatCents(totalCents, currency)}
                </span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 rounded-lg bg-[#A66E38] text-[#FAF7F2] text-sm font-semibold hover:bg-[#875525] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Sending Order to Bar...'
                  : paymentMode === 'stripe_test'
                  ? `Complete Test Order · ${formatCents(totalCents, currency)}`
                  : `Place Demo Order · ${formatCents(totalCents, currency)}`}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Order Confirmed */}
        {step === 'confirmed' && confirmedOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col justify-between space-y-6">
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" strokeWidth={1.6} />
                <p className="text-xs font-semibold text-emerald-800">
                  Received by {settings.cafeName}
                </p>
                <h3 className="font-editorial text-3xl font-semibold text-[#1C1612]">
                  Order {confirmedOrder.orderNumber}
                </h3>
                <p className="text-sm text-[#5A4B3E]">
                  Thank you, {confirmedOrder.customerName}. Your{' '}
                  {confirmedOrder.orderType === 'dine_in' ? 'dine-in' : 'pickup'} order is now in
                  the barista queue.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-white border border-[#E5DCD0] space-y-3">
                <div className="flex justify-between text-xs text-[#6B5D52] pb-2 border-b border-[#EFE6DA]">
                  <span>Payment Record</span>
                  <span className="font-mono">
                    {confirmedOrder.paymentStatus === 'paid_stripe'
                      ? 'Stripe Test Paid'
                      : 'Demo Payment (Uncharged)'}
                  </span>
                </div>
                {confirmedOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-[#1C1612]">
                      {item.quantity}× {item.productNameSnapshot}
                    </span>
                    <span className="font-mono tabular-nums text-[#5A4B3E]">
                      {formatCents(item.lineTotalCents, currency)}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-[#EFE6DA] space-y-1 text-xs text-[#5A4B3E]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatCents(confirmedOrder.subtotalCents, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sales Tax ({confirmedOrder.taxRatePercent}%)</span>
                    <span className="font-mono tabular-nums">
                      {formatCents(confirmedOrder.taxCents, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-[#1C1612] pt-1">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatCents(confirmedOrder.totalCents, currency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const num = confirmedOrder.orderNumber;
                  handleClose();
                  onTrackOrder(num);
                }}
                className="w-full py-3.5 px-5 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-semibold hover:bg-[#34251C] transition-colors cursor-pointer"
              >
                Track Live Order Status
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3 px-5 rounded-lg border border-[#D4C3AE] text-sm font-medium text-[#1C1612] hover:bg-[#EFE7DC] transition-colors cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
