import React, { useState } from 'react';
import { Check, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { cafeApi } from '../../services/api.ts';
import type { BusinessHourEntry, CafeSettings } from '../../types/cafe.ts';

interface AdminSettingsTabProps {
  settings: CafeSettings;
  onUpdated: () => Promise<void>;
}

export function AdminSettingsTab({ settings, onUpdated }: AdminSettingsTabProps) {
  const { getIdToken } = useAuth();
  const [form, setForm] = useState<CafeSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateHour = (idx: number, patch: Partial<BusinessHourEntry>) => {
    setForm((prev) => ({
      ...prev,
      businessHours: prev.businessHours.map((h, i) => (i === idx ? { ...h, ...patch } : h)),
    }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Session expired.');
      const res = await cafeApi.adminUploadImage(token, file);
      setForm((prev) => ({ ...prev, logoUrl: res.url }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Please sign in again.');

      await cafeApi.adminUpdateSettings(token, {
        cafeName: form.cafeName,
        tagline: form.tagline,
        logoUrl: form.logoUrl,
        address: form.address,
        city: form.city,
        state: form.state,
        zipCode: form.zipCode,
        latitude: String(form.latitude),
        longitude: String(form.longitude),
        phone: form.phone,
        email: form.email,
        instagramUrl: form.instagramUrl,
        facebookUrl: form.facebookUrl,
        businessHours: form.businessHours,
        taxRatePercent: String(form.taxRatePercent),
        currency: form.currency,
        orderingEnabled: form.orderingEnabled,
      });

      await onUpdated();
      setSavedBanner(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {errorMsg}
        </div>
      )}
      {savedBanner && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>Cafe settings saved and synced live to the customer storefront.</span>
        </div>
      )}

      {/* Brand Identity */}
      <section className="bg-white border border-[#E5DCD0] rounded-xl p-6 space-y-4">
        <h2 className="font-sans text-base font-semibold text-[#1C1612]">
          Brand Identity &amp; Ordering
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">Cafe Name</label>
            <input
              type="text"
              required
              value={form.cafeName}
              onChange={(e) => setForm({ ...form, cafeName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">
              Hero Headline Tagline
            </label>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">
              Sales Tax Rate (%)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="25"
              value={form.taxRatePercent}
              onChange={(e) => setForm({ ...form, taxRatePercent: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">Currency</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm bg-white"
            >
              <option value="USD">USD ($)</option>
              <option value="CAD">CAD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1C1612] cursor-pointer">
              <input
                type="checkbox"
                checked={form.orderingEnabled}
                onChange={(e) => setForm({ ...form, orderingEnabled: e.target.checked })}
                className="accent-[#A66E38] w-4 h-4"
              />
              <span>Accept Online Orders</span>
            </label>
          </div>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-semibold text-[#1C1612] mb-1">
            Brand Logo (Optional Upload or URL)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D4C3AE] text-xs font-medium text-[#1C1612] hover:bg-[#FAF7F2] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="/uploads/logo.png"
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-[#D8CBB9] text-xs font-mono"
            />
          </div>
        </div>
      </section>

      {/* Location & Contact */}
      <section className="bg-white border border-[#E5DCD0] rounded-xl p-6 space-y-4">
        <h2 className="font-sans text-base font-semibold text-[#1C1612]">
          Location, Contact &amp; Social Links
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">Street Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">City</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C1612] mb-1">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1612] mb-1">ZIP Code</label>
              <input
                type="text"
                value={form.zipCode}
                onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] font-mono text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">Instagram URL</label>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C1612] mb-1">Facebook URL</label>
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8CBB9] text-sm"
            />
          </div>
        </div>
      </section>

      {/* Business Hours */}
      <section className="bg-white border border-[#E5DCD0] rounded-xl p-6 space-y-3">
        <h2 className="font-sans text-base font-semibold text-[#1C1612]">Business Hours</h2>
        <div className="space-y-2.5">
          {form.businessHours.map((entry, idx) => (
            <div
              key={entry.day}
              className="grid grid-cols-12 gap-2.5 items-center text-sm py-1.5 border-b border-[#F3ECE2] last:border-b-0"
            >
              <span className="col-span-3 font-medium text-[#1C1612]">{entry.day}</span>
              <input
                type="text"
                disabled={Boolean(entry.closed)}
                value={entry.open}
                onChange={(e) => updateHour(idx, { open: e.target.value })}
                className="col-span-3 px-2.5 py-1.5 rounded border border-[#D8CBB9] font-mono text-xs disabled:opacity-40"
              />
              <input
                type="text"
                disabled={Boolean(entry.closed)}
                value={entry.close}
                onChange={(e) => updateHour(idx, { close: e.target.value })}
                className="col-span-3 px-2.5 py-1.5 rounded border border-[#D8CBB9] font-mono text-xs disabled:opacity-40"
              />
              <label className="col-span-3 inline-flex items-center justify-end gap-1.5 text-xs text-[#5A4B3E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(entry.closed)}
                  onChange={(e) => updateHour(idx, { closed: e.target.checked })}
                  className="accent-[#A66E38]"
                />
                <span>Closed</span>
              </label>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-semibold hover:bg-[#34251C] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {saving ? 'Saving Settings...' : 'Save Cafe Settings'}
        </button>
      </div>
    </form>
  );
}
