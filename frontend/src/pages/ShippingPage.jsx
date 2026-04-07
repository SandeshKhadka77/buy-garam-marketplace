
import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { saveAddress } from '../store/slices/cartSlice';
import { FiMapPin } from 'react-icons/fi';
import CheckoutStepper from '../components/ui/CheckoutStepper';
import { orderApi, locationApi } from '../api/index.js';
import { formatNPR } from '../utils/index.js';

const FALLBACK_PROVINCES = [
  { id: 1, province_name: 'Koshi Province' },
  { id: 2, province_name: 'Madhesh Province' },
  { id: 3, province_name: 'Bagmati Province' },
  { id: 4, province_name: 'Gandaki Province' },
  { id: 5, province_name: 'Lumbini Province' },
  { id: 6, province_name: 'Karnali Province' },
  { id: 7, province_name: 'Sudurpashchim Province' },
];

const extractLocationList = (res) => {
  const list = res?.data?.data;
  if (!Array.isArray(list)) throw new Error('Invalid location API payload');
  return list;
};

const Field = ({ name, label, value, onChange, type = 'text', placeholder, required = true }) => (
  <div>
    <label htmlFor={name} className="label">{label} {required && '*'}</label>
    <input
      type={type}
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      className="input bg-neutral-bg"
    />
  </div>
);

const SelectField = ({ name, label, value, onChange, children, disabled = false, required = true }) => (
    <div>
        <label htmlFor={name} className="label">{label} {required && '*'}</label>
        <select
            id={name}
            name={name}
            value={value}
            onChange={onChange}
            required={required}
            disabled={disabled}
            className="input bg-neutral-bg"
        >
            {children}
        </select>
    </div>
);


export default function ShippingPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { shippingAddress } = useSelector((state) => state.cart);
  const { itemsPrice, paymentMethod } = useSelector((state) => state.cart);

  const [form, setForm] = useState({
    fullName: shippingAddress?.fullName || '',
    phone: shippingAddress?.phone || '',
    province: shippingAddress?.province || '',
    district: shippingAddress?.district || '',
    municipality: shippingAddress?.municipality || '',
    area: shippingAddress?.area || '',
    landmark: shippingAddress?.landmark || '',
  });

  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [municipalities, setMunicipalities] = useState([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [showRetryApi, setShowRetryApi] = useState(false);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');

  const loadProvinces = useCallback(async () => {
    setAddressLoading(true);
    setAddressError('');
    try {
      const response = await locationApi.getProvinces();
      const list = extractLocationList(response);
      setShowRetryApi(false);
      setProvinces(list);
    } catch (err) {
      setShowRetryApi(true);
      setAddressError('Could not load location data from server. Using fallback province list.');
      setProvinces(FALLBACK_PROVINCES);
      console.error('Failed to fetch provinces:', err);
    } finally {
      setAddressLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProvinces();
  }, [loadProvinces]);

  useEffect(() => {
    if (!form.province) {
      setDistricts([]);
      setMunicipalities([]);
      return;
    }

    const loadDistricts = async () => {
      try {
        const response = await locationApi.getDistricts(form.province);
        const list = extractLocationList(response);
        setShowRetryApi(false);
        setAddressError('');
        setDistricts(list);
      } catch (err) {
        setShowRetryApi(true);
        setAddressError('District list is unavailable from server. You can still proceed by selecting province and entering area details.');
        setDistricts([]);
        console.error('Failed to fetch districts:', err);
      }
    };

    loadDistricts();
  }, [form.province]);

  useEffect(() => {
    if (!form.district) {
      setMunicipalities([]);
      return;
    }

    const loadMunicipalities = async () => {
      try {
        const response = await locationApi.getMunicipalities(form.district);
        const list = extractLocationList(response);
        setShowRetryApi(false);
        setAddressError('');
        setMunicipalities(list);
      } catch (err) {
        setShowRetryApi(true);
        setAddressError('Municipality list is unavailable from server. You can continue with area details.');
        setMunicipalities([]);
        console.error('Failed to fetch municipalities:', err);
      }
    };

    loadMunicipalities();
  }, [form.district]);

  useEffect(() => {
    if (!shippingAddress) return;

    // Support previously saved addresses that store location names instead of numeric ids.
    if (shippingAddress.province && Number.isNaN(Number(shippingAddress.province)) && provinces.length > 0) {
      const provinceMatch = provinces.find((p) => p.province_name === shippingAddress.province);
      if (provinceMatch) {
        setForm((prev) => ({ ...prev, province: String(provinceMatch.id) }));
      }
    }
  }, [shippingAddress, provinces]);

  useEffect(() => {
    if (!shippingAddress) return;
    if (!shippingAddress.district || Number.isNaN(Number(shippingAddress.district)) === false) return;
    if (!districts.length) return;

    const districtMatch = districts.find((d) => d.district_name === shippingAddress.district);
    if (districtMatch) {
      setForm((prev) => ({ ...prev, district: String(districtMatch.id) }));
    }
  }, [shippingAddress, districts]);

  useEffect(() => {
    if (!shippingAddress) return;
    if (!shippingAddress.municipality || Number.isNaN(Number(shippingAddress.municipality)) === false) return;
    if (!municipalities.length) return;

    const municipalityMatch = municipalities.find((m) => m.municipality_name === shippingAddress.municipality);
    if (municipalityMatch) {
      setForm((prev) => ({ ...prev, municipality: String(municipalityMatch.id) }));
    }
  }, [shippingAddress, municipalities]);

  useEffect(() => {
    const provinceName = provinces.find(p => p.id === parseInt(form.province))?.province_name;
    const districtName = districts.find(d => d.id === parseInt(form.district))?.district_name || '';
    const municipalityName = municipalities.find(m => m.id === parseInt(form.municipality))?.municipality_name || '';

    if (!provinceName || !itemsPrice) {
      setQuote(null);
      return;
    }

    const run = async () => {
      try {
        setQuoteError('');
        const { data } = await orderApi.getShippingQuote({
          itemsPrice,
          paymentMethod: paymentMethod || 'Cash on Delivery',
          shippingAddress: {
            province: provinceName,
            district: districtName,
            municipality: municipalityName,
            city: municipalityName || districtName,
            area: form.area,
          },
        });
        setQuote(data);
      } catch (err) {
        setQuote(null);
        setQuoteError(err?.response?.data?.message || 'Unable to fetch shipping quote right now.');
      }
    };

    run();
  }, [form.province, form.district, form.municipality, form.area, provinces, districts, municipalities, itemsPrice, paymentMethod]);


  const handleSet = (e) => {
    const { name, value } = e.target;
    setForm(prev => {
        const newState = { ...prev, [name]: value };
        if (name === 'province') {
            newState.district = '';
            newState.municipality = '';
        }
        if (name === 'district') {
            newState.municipality = '';
        }
        return newState;
    });
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const provinceName = provinces.find(p => p.id === parseInt(form.province, 10))?.province_name || form.province;
    const districtName = districts.find(d => d.id === parseInt(form.district, 10))?.district_name || form.district;
    const municipalityName = municipalities.find(m => m.id === parseInt(form.municipality, 10))?.municipality_name || form.municipality;

    const addressPayload = {
        ...form,
        province: provinceName,
        district: districtName,
        municipality: municipalityName,
      city: municipalityName || districtName || form.area,
      quotedShippingFee: quote?.shippingPrice,
      shippingQuoteBreakdown: quote?.breakdown || null,
    };

    dispatch(saveAddress(addressPayload));
    navigate('/payment');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 page">
      <CheckoutStepper currentStep={1} />
      
      <div className="mt-10 bg-neutral-surface rounded-2xl border border-neutral-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-neutral-border bg-gradient-to-r from-blue-50 to-white">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-xl font-semibold text-text-primary flex items-center gap-3">
              <FiMapPin /> Shipping Information
            </h2>
            {showRetryApi && (
              <button type="button" onClick={loadProvinces} className="btn btn-ghost btn-sm" disabled={addressLoading}>
                {addressLoading ? 'Retrying...' : 'Retry API'}
              </button>
            )}
          </div>
          <p className="text-sm text-text-secondary mt-1">Please provide your delivery address.</p>
          {addressError && <p className="text-xs text-error mt-2">{addressError}</p>}
          {quoteError && <p className="text-xs text-error mt-2">{quoteError}</p>}
        </div>

        <form onSubmit={onSubmit} className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Field name="fullName" label="Full Name" value={form.fullName} onChange={handleSet} placeholder="e.g. Ram Bahadur" />
            <Field name="phone" label="Phone Number" value={form.phone} onChange={handleSet} placeholder="e.g. 98XXXXXXXX" type="tel" />
            
            <SelectField name="province" label="Province" value={form.province} onChange={handleSet} disabled={addressLoading}>
              <option value="">Select Province</option>
              {provinces.map(p => <option key={p.id} value={p.id}>{p.province_name}</option>)}
            </SelectField>

            <SelectField name="district" label="District" value={form.district} onChange={handleSet} disabled={!form.province || districts.length === 0}>
              <option value="">Select District</option>
              {districts.map(d => <option key={d.id} value={d.id}>{d.district_name}</option>)}
            </SelectField>

            <SelectField name="municipality" label="Municipality" value={form.municipality} onChange={handleSet} disabled={!form.district || municipalities.length === 0}>
              <option value="">Select Municipality</option>
              {municipalities.map(m => <option key={m.id} value={m.id}>{m.municipality_name}</option>)}
            </SelectField>

            <Field name="area" label="Area / Street" value={form.area} onChange={handleSet} placeholder="e.g. Baneshwor, Ward No. 10" />
            <Field name="landmark" label="Landmark (Optional)" value={form.landmark} onChange={handleSet} required={false} placeholder="e.g. Near the big temple" />
          </div>

          {quote && (
            <div className="mt-5 rounded-xl border border-neutral-border bg-neutral-bg p-4">
              <p className="text-sm font-semibold text-text-primary">Estimated Delivery Fee</p>
              <p className="text-xl font-bold text-action-primary mt-1">
                {formatNPR(quote.shippingPrice)}
              </p>
              <p className="text-xs text-text-secondary mt-1">
                This estimate is based on Nepali market province, distance, and dispatch factors.
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-text-secondary">Please make sure your phone number is reachable for delivery updates.</p>
            <button type="submit" className="btn-primary">
              Continue to Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
