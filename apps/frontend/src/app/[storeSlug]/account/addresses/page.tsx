"use client";

import { useEffect, useState } from 'react';
import { Check, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { UserAddress } from '@repo/types';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const emptyAddress: UserAddress = {
  firstName: '',
  lastName: '',
  address1: '',
  address2: '',
  city: '',
  state: '',
  country: 'India',
  postalCode: '',
  phone: '',
  isDefault: false,
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<UserAddress>(emptyAddress);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get<UserAddress[]>('/users/addresses')
      .then((data) => {
        if (active) setAddresses(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (active) toast.error(error.message || 'Unable to load addresses');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyAddress);
    setShowForm(true);
  };

  const openEditForm = (address: UserAddress) => {
    setEditingId(address._id || null);
    setForm({
      firstName: address.firstName || '',
      lastName: address.lastName || '',
      address1: address.address1 || '',
      address2: address.address2 || '',
      city: address.city || '',
      state: address.state || '',
      country: address.country || 'India',
      postalCode: address.postalCode || '',
      phone: address.phone || '',
      isDefault: Boolean(address.isDefault),
    });
    setShowForm(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const next = editingId
        ? await api.put<UserAddress[]>(`/users/addresses/${editingId}`, form)
        : await api.post<UserAddress[]>('/users/addresses', form);
      setAddresses(next);
      setForm(emptyAddress);
      setEditingId(null);
      setShowForm(false);
      toast.success(editingId ? 'Address updated' : 'Address saved');
    } catch (error: any) {
      toast.error(error.message || 'Could not save address');
    } finally {
      setSaving(false);
    }
  };

  const setDefault = async (address: UserAddress) => {
    if (!address._id || address.isDefault) return;
    try {
      const next = await api.put<UserAddress[]>(`/users/addresses/${address._id}`, {
        ...address,
        isDefault: true,
      });
      setAddresses(next);
      toast.success('Default address updated');
    } catch (error: any) {
      toast.error(error.message || 'Could not update default address');
    }
  };

  const remove = async (id?: string) => {
    if (!id) return;
    if (!window.confirm('Remove this saved address?')) return;
    try {
      setAddresses(await api.delete<UserAddress[]>(`/users/addresses/${id}`));
      if (editingId === id) {
        setEditingId(null);
        setShowForm(false);
      }
      toast.success('Address removed');
    } catch (error: any) {
      toast.error(error.message || 'Could not remove address');
    }
  };

  const fields: Array<{
    key: keyof UserAddress;
    label: string;
    required?: boolean;
    pattern?: string;
    inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
    maxLength?: number;
  }> = [
    { key: 'firstName', label: 'First name', required: true },
    { key: 'lastName', label: 'Last name', required: true },
    { key: 'address1', label: 'Street address / house', required: true },
    { key: 'address2', label: 'Apartment, suite or landmark (optional)', required: false },
    { key: 'city', label: 'City', required: true },
    { key: 'state', label: 'State', required: true },
    { key: 'postalCode', label: 'Pincode', required: true, pattern: '[1-9][0-9]{5}', inputMode: 'numeric', maxLength: 6 },
    { key: 'phone', label: 'Phone (optional)', required: false, pattern: '(\\+91[ -]?)?[6-9][0-9]{9}', inputMode: 'tel' },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Saved addresses</h2>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            Manage delivery addresses for future purchases.
          </p>
        </div>
        <Button className="rounded-full" onClick={openAddForm}>
          <Plus className="mr-2 h-4 w-4" /> Add address
        </Button>
      </div>

      {showForm && (
        <form onSubmit={save} className="mt-8 grid gap-4 border border-gray-200 p-6 md:grid-cols-2 dark:border-white/10">
          <div className="md:col-span-2">
            <h3 className="text-lg font-semibold">
              {editingId ? 'Edit saved address' : 'Add a new address'}
            </h3>
          </div>
          {fields.map(({ key, label, required, pattern, inputMode, maxLength }) => (
            <label
              key={key}
              className={
                key === 'address1' || key === 'address2'
                  ? 'md:col-span-2 text-sm font-semibold'
                  : 'text-sm font-semibold'
              }
            >
              {label}
              <input
                required={required}
                pattern={pattern}
                inputMode={inputMode}
                maxLength={maxLength}
                value={String(form[key] || '')}
                onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                className="mt-2 w-full border border-gray-300 bg-transparent px-4 py-3 outline-none focus:border-black dark:border-white/20 dark:focus:border-white"
              />
            </label>
          ))}
          <label className="flex items-center gap-3 text-sm md:col-span-2">
            <input
              type="checkbox"
              checked={Boolean(form.isDefault)}
              onChange={(event) => setForm({ ...form, isDefault: event.target.checked })}
            />
            Make this my default address
          </label>
          <div className="md:col-span-2 flex gap-3">
            <Button disabled={saving} className="rounded-full px-8">
              {saving ? 'Saving...' : editingId ? 'Update address' : 'Save address'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="mt-8 py-12 text-center text-sm text-gray-500">Loading saved addresses...</div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {addresses.map((address) => (
            <article key={address._id} className="border border-gray-200 p-6 dark:border-white/10">
              <div className="flex justify-between gap-4">
                <MapPin className="h-5 w-5" />
                {address.isDefault && <span className="text-xs font-bold uppercase">Default</span>}
              </div>
              <p className="mt-5 font-bold">
                {address.firstName} {address.lastName}
              </p>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                {address.address1}
                {address.address2 ? `, ${address.address2}` : ''}
                <br />
                {address.city}, {address.state} {address.postalCode}
                <br />
                {address.country}
                {address.phone ? ` · ${address.phone}` : ''}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => openEditForm(address)}
                  className="flex items-center gap-1.5 hover:underline"
                >
                  <Pencil className="h-4 w-4" /> Edit
                </button>
                {!address.isDefault && (
                  <button
                    type="button"
                    onClick={() => setDefault(address)}
                    className="flex items-center gap-1.5 hover:underline"
                  >
                    <Check className="h-4 w-4" /> Set default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(address._id)}
                  className="flex items-center gap-1.5 text-red-600 dark:text-red-400 hover:underline"
                >
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              </div>
            </article>
          ))}
          {addresses.length === 0 && !showForm && (
            <div className="border border-dashed border-gray-300 p-10 text-center text-gray-500 dark:border-white/20 md:col-span-2">
              No saved addresses yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
