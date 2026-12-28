import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { CartItem, Product } from '../types/cafe.ts';

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  itemCount: number;
  subtotalCents: number;
  lastOrderNumber: string | null;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (
    product: Product,
    quantity: number,
    customizations?: Record<string, string>
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  setLastOrderNumber: (orderNumber: string | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [lastOrderNumber, setLastOrderNumber] = useState<string | null>(null);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addToCart = useCallback(
    (product: Product, quantity: number, customizations: Record<string, string> = {}) => {
      let deltaCents = 0;
      const cleanCustomizations: Record<string, string> = {};

      for (const group of product.customizationOptions || []) {
        const chosen = customizations[group.label] ?? group.options[0]?.label;
        if (chosen) {
          const match = group.options.find((opt) => opt.label === chosen);
          if (match) {
            cleanCustomizations[group.label] = match.label;
            deltaCents += match.priceDeltaCents;
          }
        }
      }

      const unitPriceCents = product.priceCents + deltaCents;
      const key = `${product.id}::${JSON.stringify(
        Object.entries(cleanCustomizations).sort(([a], [b]) => a.localeCompare(b))
      )}`;

      setItems((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(25, next[idx].quantity + quantity),
          };
          return next;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            imageUrl: product.imageUrl,
            basePriceCents: product.priceCents,
            unitPriceCents,
            quantity: Math.max(1, Math.min(25, quantity)),
            customizations: cleanCustomizations,
          },
        ];
      });
    },
    []
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.key !== key);
      }
      return prev.map((item) =>
        item.key === key ? { ...item, quantity: Math.min(25, quantity) } : item
      );
    });
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        itemCount,
        subtotalCents,
        lastOrderNumber,
        openCart,
        closeCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        setLastOrderNumber,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
