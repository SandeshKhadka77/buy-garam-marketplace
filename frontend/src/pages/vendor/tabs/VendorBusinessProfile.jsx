import { useEffect, useMemo, useState } from 'react';
import { FiCheckCircle, FiSave, FiShield } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { vendorApi } from '../../../api/index.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';

const initialForm = {
  name: '',
  description: '',
  logo: '',
  contact: {
    phone: '',
    email: '',
  },
  address: {
    street: '',
    city: '',
    postalCode: '',
    country: 'Nepal',
  },
  business: {
    businessType: '',
    registrationNumber: '',
    taxId: '',
    establishedYear: '',
    bankAccountName: '',
    bankAccountNumber: '',
    bankName: '',
    returnWindowDays: 7,
    shippingSlaHours: 24,
  },
};

const setNested = (source, path, value) => {
  const parts = path.split('.');
  const clone = structuredClone(source);
  let pointer = clone;

  for (let i = 0; i < parts.length - 1; i += 1) {
    pointer = pointer[parts[i]];
  }

  pointer[parts.at(-1)] = value;
  return clone;
};

export default function VendorBusinessProfile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [completion, setCompletion] = useState(0);
  const [form, setForm] = useState(initialForm);

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await vendorApi.getMine();
      setForm({
        ...initialForm,
        ...data.profile,
        contact: { ...initialForm.contact, ...(data.profile?.contact || {}) },
        address: { ...initialForm.address, ...(data.profile?.address || {}) },
        business: { ...initialForm.business, ...(data.profile?.business || {}) },
      });
      setCompletion(data.profileCompletion || 0);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load business profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const missingItems = useMemo(() => {
    const checks = [
      ['Store name', form.name],
      ['Store description', form.description],
      ['Store logo URL', form.logo],
      ['Business phone', form.contact.phone],
      ['Business city', form.address.city],
      ['Business type', form.business.businessType],
      ['Registration number', form.business.registrationNumber],
      ['Tax/PAN ID', form.business.taxId],
      ['Bank account name', form.business.bankAccountName],
      ['Bank account number', form.business.bankAccountNumber],
    ];

    return checks.filter(([, value]) => !String(value || '').trim()).map(([label]) => label);
  }, [form]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => setNested(prev, name, value));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        business: {
          ...form.business,
          establishedYear: form.business.establishedYear ? Number(form.business.establishedYear) : null,
          returnWindowDays: Number(form.business.returnWindowDays || 7),
          shippingSlaHours: Number(form.business.shippingSlaHours || 24),
        },
      };

      const { data } = await vendorApi.saveMine(payload);
      setCompletion(data.profileCompletion || 0);
      toast.success('Business profile saved');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div>
      <div className="mb-6 rounded-xl border border-neutral-border bg-white p-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-xl font-bold text-text-primary">Business Verification & Store Profile</h2>
            <p className="text-sm text-text-secondary mt-1">Complete your profile to unlock full seller operations and buyer trust badges.</p>
          </div>
          <div className="min-w-[180px]">
            <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
              <span>Profile completion</span>
              <span className="font-semibold text-text-primary">{completion}%</span>
            </div>
            <div className="h-2 rounded-full bg-neutral-border overflow-hidden">
              <div className="h-full bg-action-primary" style={{ width: `${completion}%` }} />
            </div>
          </div>
        </div>
      </div>

      {error ? <Alert type="error" className="mb-4">{error}</Alert> : null}

      {missingItems.length > 0 ? (
        <Alert type="warning" className="mb-4">
          Complete these details to improve seller readiness: {missingItems.join(', ')}.
        </Alert>
      ) : (
        <Alert type="success" className="mb-4">
          <span className="inline-flex items-center gap-1"><FiCheckCircle size={14} /> Your store profile is complete and ready for scaling.</span>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-neutral-border bg-white p-5">
          <h3 className="font-semibold text-text-primary mb-4">Store Identity</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Store Name</label>
              <input name="name" value={form.name} onChange={handleChange} className="input" placeholder="Himal Sports Hub" />
            </div>
            <div>
              <label className="label">Logo URL</label>
              <input name="logo" value={form.logo} onChange={handleChange} className="input" placeholder="https://..." />
            </div>
            <div className="md:col-span-2">
              <label className="label">Store Description</label>
              <textarea name="description" value={form.description} onChange={handleChange} className="input min-h-[96px]" placeholder="Describe your brand promise, niche, and shipping strengths" />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-border bg-white p-5">
          <h3 className="font-semibold text-text-primary mb-4">Business & Compliance</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Business Type</label>
              <select name="business.businessType" value={form.business.businessType} onChange={handleChange} className="input">
                <option value="">Select type</option>
                <option value="Sole Proprietorship">Sole Proprietorship</option>
                <option value="Partnership">Partnership</option>
                <option value="Private Limited">Private Limited</option>
                <option value="LLP">LLP</option>
              </select>
            </div>
            <div>
              <label className="label">Established Year</label>
              <input type="number" name="business.establishedYear" value={form.business.establishedYear || ''} onChange={handleChange} className="input" placeholder="2020" />
            </div>
            <div>
              <label className="label">Registration Number</label>
              <input name="business.registrationNumber" value={form.business.registrationNumber} onChange={handleChange} className="input" placeholder="REG-2026-001" />
            </div>
            <div>
              <label className="label">PAN / Tax ID</label>
              <input name="business.taxId" value={form.business.taxId} onChange={handleChange} className="input" placeholder="PAN123456789" />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-border bg-white p-5">
          <h3 className="font-semibold text-text-primary mb-4">Operations & Contact</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Business Phone</label>
              <input name="contact.phone" value={form.contact.phone} onChange={handleChange} className="input" placeholder="98XXXXXXXX" />
            </div>
            <div>
              <label className="label">Business Email</label>
              <input name="contact.email" value={form.contact.email} onChange={handleChange} className="input" placeholder="seller@example.com" />
            </div>
            <div>
              <label className="label">Street Address</label>
              <input name="address.street" value={form.address.street} onChange={handleChange} className="input" placeholder="Ward 10, New Baneshwor" />
            </div>
            <div>
              <label className="label">City</label>
              <input name="address.city" value={form.address.city} onChange={handleChange} className="input" placeholder="Kathmandu" />
            </div>
            <div>
              <label className="label">Postal Code</label>
              <input name="address.postalCode" value={form.address.postalCode} onChange={handleChange} className="input" placeholder="44600" />
            </div>
            <div>
              <label className="label">Country</label>
              <input name="address.country" value={form.address.country} onChange={handleChange} className="input" placeholder="Nepal" />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-border bg-white p-5">
          <h3 className="font-semibold text-text-primary mb-4">Payout & Service Policy</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Bank Name</label>
              <input name="business.bankName" value={form.business.bankName} onChange={handleChange} className="input" placeholder="Nabil Bank" />
            </div>
            <div>
              <label className="label">Bank Account Name</label>
              <input name="business.bankAccountName" value={form.business.bankAccountName} onChange={handleChange} className="input" placeholder="Himal Sports Hub Pvt Ltd" />
            </div>
            <div>
              <label className="label">Bank Account Number</label>
              <input name="business.bankAccountNumber" value={form.business.bankAccountNumber} onChange={handleChange} className="input" placeholder="001000123456" />
            </div>
            <div>
              <label className="label">Default Return Window (days)</label>
              <input type="number" min="1" name="business.returnWindowDays" value={form.business.returnWindowDays} onChange={handleChange} className="input" />
            </div>
            <div>
              <label className="label">Shipping SLA (hours)</label>
              <input type="number" min="1" name="business.shippingSlaHours" value={form.business.shippingSlaHours} onChange={handleChange} className="input" />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between gap-4 flex-wrap">
          <p className="text-xs text-text-secondary inline-flex items-center gap-1"><FiShield size={13} /> Compliance details are only visible to authorized platform admins.</p>
          <button type="submit" disabled={saving} className="btn btn-primary">
            <FiSave /> {saving ? 'Saving...' : 'Save Business Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}

