import React, { useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { Product } from '../../types/cafe.ts';
import { formatCents } from '../../utils/format.ts';
import { SafeImage } from '../common/SafeImage.tsx';

interface ProductCustomizeModalProps {
  product: Product;
  currency?: string;
  onClose: () => void;
  onConfirmAdd: (quantity: number, customizations: Record<string, string>) => void;
}

export function ProductCustomizeModal({
  product,
  currency = 'USD',
  onClose,
  onConfirmAdd,
}: ProductCustomizeModalProps) {
  const initialSelections = useMemo(() => {
    const map: Record<string, string> = {};
    for (const group of product.customizationOptions || []) {
      if (group.options[0]) {
        map[group.label] = group.options[0].label;
      }
    }
    return map;
  }, [product]);

  const [selections, setSelections] = useState<Record<string, string>>(initialSelections);
  const [quantity, setQuantity] = useState(1);

  const unitPriceCents = useMemo(() => {
    let total = product.priceCents;
    for (const group of product.customizationOptions || []) {
      const chosen = selections[group.label];
      const opt = group.options.find((o) => o.label === chosen);
      if (opt) total += opt.priceDeltaCents;
    }
    return total;
  }, [product, selections]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Customize ${product.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#140E0A]/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FAF7F2] rounded-xl border border-[#E5DCD0] overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-52 bg-[#EFE7DC] shrink-0">
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization dialog"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#1C1612]/80 text-[#FAF7F2] flex items-center justify-center hover:bg-[#1C1612] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <div>
            <p className="text-xs font-medium text-[#875525] mb-1">
              {product.categoryName}
              {product.calories ? ` · ${product.calories} cal` : ''}
            </p>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-editorial text-3xl font-semibold text-[#1C1612]">
                {product.name}
              </h3>
              <span className="font-mono text-base font-medium tabular-nums text-[#1C1612]">
                {formatCents(unitPriceCents, currency)}
              </span>
            </div>
            <p className="mt-2 text-sm text-[#5A4B3E] leading-relaxed">{product.description}</p>
          </div>

          {(product.customizationOptions || []).map((group) => (
            <div key={group.id} className="space-y-2.5 pt-4 border-t border-[#E8DFD3]">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#1C1612]">{group.label}</span>
                <span className="text-xs text-[#6B5D52]">Select one</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.options.map((opt) => {
                  const selected = selections[group.label] === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() =>
                        setSelections((prev) => ({ ...prev, [group.label]: opt.label }))
                      }
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#1C1612] text-[#FAF7F2] border-[#1C1612]'
                          : 'bg-white text-[#1C1612] border-[#DED3C5] hover:border-[#A66E38]'
                      }`}
                    >
                      <span className="truncate pr-2">{opt.label}</span>
                      {opt.priceDeltaCents > 0 && (
                        <span
                          className={`font-mono text-xs tabular-nums shrink-0 ${
                            selected ? 'text-[#DFB88A]' : 'text-[#6B5D52]'
                          }`}
                        >
                          +{formatCents(opt.priceDeltaCents, currency)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="p-5 bg-[#F2EBE0] border-t border-[#E5DCD0] flex items-center justify-between gap-4 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-[#D4C3AE] bg-[#FAF7F2]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-10 h-10 flex items-center justify-center text-[#1C1612] hover:bg-[#EFE7DC] rounded-l-lg cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-9 text-center font-mono text-sm font-medium tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(25, q + 1))}
              aria-label="Increase quantity"
              className="w-10 h-10 flex items-center justify-center text-[#1C1612] hover:bg-[#EFE7DC] rounded-r-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onConfirmAdd(quantity, selections)}
            className="flex-1 py-3 px-5 rounded-lg bg-[#A66E38] text-[#FAF7F2] text-sm font-semibold hover:bg-[#875525] transition-colors cursor-pointer whitespace-nowrap"
          >
            Add to Bag · {formatCents(unitPriceCents * quantity, currency)}
          </button>
        </div>
      </div>
    </div>
  );
}
