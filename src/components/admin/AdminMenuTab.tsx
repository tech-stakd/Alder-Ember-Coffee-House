import React, { useState } from 'react';
import { Pencil, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { cafeApi } from '../../services/api.ts';
import type { Category, Product } from '../../types/cafe.ts';
import { formatCents } from '../../utils/format.ts';
import { SafeImage } from '../common/SafeImage.tsx';

interface AdminMenuTabProps {
  categories: Category[];
  products: Product[];
  currency: string;
  onRefresh: () => Promise<void>;
}

const PRESET_CAFE_IMAGES = [
  { label: 'Espresso & Latte Art', url: '/src/assets/images/product_espresso_latte_1796655707384.jpg' },
  { label: 'Iced Cold Brew', url: '/src/assets/images/product_cold_brew_1796655709564.jpg' },
  { label: 'Artisan Bakery', url: '/src/assets/images/product_artisan_bakery_1796655708531.jpg' },
  { label: 'Barista Pour', url: '/src/assets/images/story_roastery_craft_1796655706051.jpg' },
  { label: 'Espresso Bar', url: '/src/assets/images/hero_cafe_bar_1796655715947.jpg' },
  { label: 'Cafe Dining', url: '/src/assets/images/gallery_cafe_interior_1796655712998.jpg' },
];

export function AdminMenuTab({ categories, products, currency, onRefresh }: AdminMenuTabProps) {
  const { getIdToken } = useAuth();
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);
  const [priceDollars, setPriceDollars] = useState('4.50');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(PRESET_CAFE_IMAGES[0].url);
  const [calories, setCalories] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const openCreateModal = () => {
    setEditingProduct(null);
    setName('');
    setCategoryId(categories[0]?.id || 1);
    setPriceDollars('4.50');
    setDescription('');
    setImageUrl(PRESET_CAFE_IMAGES[0].url);
    setCalories('');
    setIsAvailable(true);
    setIsFeatured(false);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setCategoryId(product.categoryId);
    setPriceDollars((product.priceCents / 100).toFixed(2));
    setDescription(product.description);
    setImageUrl(product.imageUrl || PRESET_CAFE_IMAGES[0].url);
    setCalories(product.calories != null ? String(product.calories) : '');
    setIsAvailable(product.isAvailable);
    setIsFeatured(product.isFeatured);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Please sign in again.');
      const res = await cafeApi.adminUploadImage(token, file);
      setImageUrl(res.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsedDollars = Number(priceDollars);
    if (!Number.isFinite(parsedDollars) || parsedDollars < 0.5) {
      setErrorMsg('Please enter a valid price of at least $0.50.');
      return;
    }

    const priceCents = Math.round(parsedDollars * 100);
    const parsedCal = calories.trim() ? Number(calories.trim()) : null;

    setSaving(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Session expired. Please sign in again.');

      if (editingProduct) {
        await cafeApi.adminUpdateProduct(token, editingProduct.id, {
          name: name.trim(),
          categoryId,
          description: description.trim(),
          priceCents,
          imageUrl: imageUrl.trim(),
          isAvailable,
          isFeatured,
          calories: parsedCal && Number.isFinite(parsedCal) ? Math.round(parsedCal) : null,
        });
      } else {
        await cafeApi.adminCreateProduct(token, {
          name: name.trim(),
          categoryId,
          description: description.trim(),
          priceCents,
          imageUrl: imageUrl.trim(),
          isAvailable,
          isFeatured,
          calories: parsedCal && Number.isFinite(parsedCal) ? Math.round(parsedCal) : null,
        });
      }

      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleField = async (
    product: Product,
    field: 'isAvailable' | 'isFeatured'
  ) => {
    setBusyId(product.id);
    try {
      const token = await getIdToken();
      if (!token) return;
      await cafeApi.adminUpdateProduct(token, product.id, {
        [field]: !product[field],
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product: Product) => {
    setBusyId(product.id);
    try {
      const token = await getIdToken();
      if (!token) return;
      await cafeApi.adminDeleteProduct(token, product.id);
      setConfirmDeleteId(null);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const visibleProducts =
    filterCategory === 'all'
      ? products
      : products.filter((p) => p.categorySlug === filterCategory);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              filterCategory === 'all'
                ? 'bg-[#1C1612] text-[#FAF7F2]'
                : 'bg-white border border-[#E5DCD0] text-[#5A4B3E]'
            }`}
          >
            All ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilterCategory(cat.slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                filterCategory === cat.slug
                  ? 'bg-[#1C1612] text-[#FAF7F2]'
                  : 'bg-white border border-[#E5DCD0] text-[#5A4B3E]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#A66E38] text-[#FAF7F2] text-sm font-semibold hover:bg-[#875525] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Menu Item</span>
        </button>
      </div>

      {/* Menu Table */}
      <div className="bg-white border border-[#E5DCD0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFE6DA] text-xs font-semibold text-[#6B5D52] bg-[#FAF7F2]">
                <th className="py-3 px-6">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4">Availability</th>
                <th className="py-3 px-4">Homepage</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE6DA] text-sm">
              {visibleProducts.map((product) => (
                <tr key={product.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-3.5 px-6">
                    <div className="flex items-center gap-3.5">
                      <SafeImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-12 h-12 rounded-lg object-cover bg-[#EFE7DC] shrink-0"
                      />
                      <div className="min-w-0 max-w-xs">
                        <p className="font-semibold text-[#1C1612] truncate">{product.name}</p>
                        <p className="text-xs text-[#6B5D52] truncate">{product.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#5A4B3E] whitespace-nowrap">
                    {product.categoryName}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#1C1612] whitespace-nowrap">
                    {formatCents(product.priceCents, currency)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => void handleToggleField(product, 'isAvailable')}
                      className={`px-2.5 py-1 rounded border text-xs font-medium cursor-pointer transition-colors ${
                        product.isAvailable
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                      }`}
                    >
                      {product.isAvailable ? 'Available' : 'Unavailable'}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => void handleToggleField(product, 'isFeatured')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-medium cursor-pointer transition-colors ${
                        product.isFeatured
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-white text-[#6B5D52] border-[#E5DCD0] hover:text-[#1C1612]'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          product.isFeatured ? 'fill-[#A66E38] text-[#A66E38]' : ''
                        }`}
                      />
                      <span>{product.isFeatured ? 'Featured' : 'Standard'}</span>
                    </button>
                  </td>
                  <td className="py-3.5 px-6 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {confirmDeleteId === product.id ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === product.id}
                            onClick={() => void handleDelete(product)}
                            className="px-2.5 py-1.5 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 cursor-pointer"
                          >
                            {busyId === product.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-md border border-[#DED3C5] text-xs font-medium text-[#5A4B3E] hover:bg-[#F2EBE0] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#DED3C5] text-xs font-medium text-[#1C1612] hover:bg-[#F2EBE0] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === product.id}
                            onClick={() => setConfirmDeleteId(product.id)}
                            aria-label={`Delete ${product.name}`}
                            className="p-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Product Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#140E0A]/65"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-[#FAF7F2] rounded-xl border border-[#E5DCD0] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E5DCD0] flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-semibold text-[#1C1612]">
                {editingProduct ? `Edit ${editingProduct.name}` : 'Add New Menu Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#EFE7DC] text-[#5A4B3E] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1612] mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Maple Oat Cortado"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C1612] mb-1">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] bg-white text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1612] mb-1">
                    Price ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.50"
                    required
                    value={priceDollars}
                    onChange={(e) => setPriceDollars(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] bg-white font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C1612] mb-1">
                    Calories (Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="180"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] bg-white font-mono text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1612] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe flavor notes, roast origin, or fresh ingredients..."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] bg-white text-sm"
                />
              </div>

              {/* Image Upload + Cafe Asset Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-[#1C1612]">
                  Product Image
                </label>
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={imageUrl}
                    alt={name || 'Preview'}
                    className="w-16 h-16 rounded-lg object-cover border border-[#DED3C5] shrink-0"
                  />
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D4C3AE] bg-white text-xs font-medium text-[#1C1612] hover:bg-[#F2EBE0] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? 'Uploading...' : 'Upload Image File'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="/src/assets/images/..."
                      className="w-full px-3 py-1.5 rounded-lg border border-[#D8CBB9] bg-white text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {PRESET_CAFE_IMAGES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`px-2.5 py-1 rounded text-[11px] border cursor-pointer ${
                        imageUrl === preset.url
                          ? 'bg-[#1C1612] text-[#FAF7F2] border-[#1C1612]'
                          : 'bg-white text-[#5A4B3E] border-[#DED3C5]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-sm text-[#1C1612] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-[#A66E38]"
                  />
                  <span>Available for Online Ordering</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#1C1612] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#A66E38]"
                  />
                  <span>Feature in Homepage Best Sellers</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#E5DCD0] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D4C3AE] text-sm font-medium text-[#1C1612] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-5 py-2 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-semibold hover:bg-[#34251C] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
