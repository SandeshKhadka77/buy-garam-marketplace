import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { FiMapPin, FiPackage, FiEdit2, FiCheckCircle, FiCreditCard } from 'react-icons/fi';
import { orderApi, extractError } from '../api/index.js';
import { clearCart } from '../store/slices/cartSlice.js';
import { formatNPR } from '../utils/index.js';
import { Alert, PageLoader } from '../components/ui/index.jsx';
import CheckoutStepper from '../components/ui/CheckoutStepper.jsx';
import { toast } from 'react-toastify';

export default function PlaceOrderPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { 
    items, 
    shippingAddress, 
    paymentMethod,
    itemsPrice, 
    shippingPrice, 
    totalPrice 
  } = useSelector((s) => s.cart);

  const quotedShippingFee = Number(shippingAddress?.quotedShippingFee);
  const effectiveShippingPrice = Number.isFinite(quotedShippingFee) ? quotedShippingFee : shippingPrice;
  const shippingBreakdown = shippingAddress?.shippingQuoteBreakdown;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!shippingAddress) {
      navigate('/shipping', { replace: true });
      return;
    }
    if (!paymentMethod) {
        navigate('/payment', { replace: true });
        return;
    }
    if (!items.length) {
      navigate('/cart', { replace: true });
    }
  }, [shippingAddress, paymentMethod, items.length, navigate]);

  if (!shippingAddress || !items.length || !paymentMethod) return <PageLoader />;

  const placeOrder = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: order } = await orderApi.create({
        orderItems: items.map(({ _id, name, images, image, price, qty }) => ({
          product: _id, name, image: images?.[0] || image, price, qty,
        })),
        shippingAddress,
        paymentMethod,
        itemsPrice,
        shippingPrice,
        totalPrice,
      });
      dispatch(clearCart());
      toast.success('Order placed successfully!');
      navigate(`/orders/${order._id}?success=1`, { replace: true, state: { justPlaced: true } });
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  };

  const { fullName, phone, province, district, municipality, area, landmark } = shippingAddress;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12 page">
      <CheckoutStepper currentStep={3} />
      
      <div className="mt-12">
        {error && <Alert type="error" className="mb-6">{error}</Alert>}

        <div className="mb-6 rounded-2xl border border-neutral-border bg-gradient-to-r from-blue-50 via-white to-red-50 p-5 sm:p-6">
          <h1 className="section-title text-2xl sm:text-3xl">Review and Place Your Order</h1>
          <p className="text-sm text-text-secondary mt-1">Confirm your address, payment, and items before final checkout.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Details */}
            <div className="bg-neutral-surface rounded-xl border border-neutral-border shadow-sm">
              <div className="p-5 flex justify-between items-center border-b border-neutral-border">
                <h3 className="text-lg font-semibold text-text-primary flex items-center gap-3"><FiMapPin /> Shipping To</h3>
                <Link to="/shipping" className="text-sm font-medium text-action-primary hover:underline flex items-center gap-1.5">
                  <FiEdit2 size={14} /> Change
                </Link>
              </div>
              <div className="p-5 text-text-secondary space-y-1">
                <p className="font-semibold text-text-primary">{fullName}</p>
                <p>{phone}</p>
                <p>{area}{landmark ? `, ${landmark}` : ''}</p>
                <p>{municipality}, {district}, {province}</p>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-neutral-surface rounded-xl border border-neutral-border shadow-sm">
                <div className="p-5 flex justify-between items-center border-b border-neutral-border">
                    <h3 className="text-lg font-semibold text-text-primary flex items-center gap-3"><FiCreditCard /> Payment Method</h3>
                    <Link to="/payment" className="text-sm font-medium text-action-primary hover:underline flex items-center gap-1.5">
                        <FiEdit2 size={14} /> Change
                    </Link>
                </div>
                <div className="p-5">
                    <p className="font-medium text-text-primary">{paymentMethod}</p>
                    <p className="text-xs text-text-secondary mt-1">Secure order processing with confirmation after placement.</p>
                </div>
            </div>

            {/* Order Items */}
            <div className="bg-neutral-surface rounded-xl border border-neutral-border shadow-sm">
              <div className="p-5 border-b border-neutral-border">
                <h3 className="text-lg font-semibold text-text-primary flex items-center gap-3"><FiPackage /> Order Items ({items.length})</h3>
              </div>
              <div className="divide-y divide-neutral-border">
                {items.map((item) => (
                  <div key={item._id} className="p-5 flex items-start gap-4">
                    <img 
                      src={item.images?.[0] || item.image} 
                      alt={item.name}
                      className="w-20 h-20 object-cover rounded-lg bg-neutral-bg border border-neutral-border" 
                    />
                    <div className="flex-grow">
                      <p className="font-medium text-text-primary leading-tight">{item.name}</p>
                       <p className="text-sm text-text-secondary mt-1">{item.qty} x {formatNPR(item.price)}</p>
                    </div>
                    <p className="font-semibold text-text-primary">{formatNPR(item.qty * item.price)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1 sticky top-24">
            <div className="bg-neutral-surface rounded-xl border border-neutral-border shadow-sm p-6">
              <h3 className="text-lg font-semibold text-text-primary mb-4 pb-4 border-b border-neutral-border">Order Summary</h3>
              <div className="space-y-3 text-text-secondary mb-5">
                <div className="flex justify-between">
                  <span>Items Price</span>
                  <span className="font-medium text-text-primary">{formatNPR(itemsPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="font-medium text-text-primary">
                    {formatNPR(effectiveShippingPrice)}
                  </span>
                </div>
                {shippingBreakdown ? (
                  <div className="rounded-lg border border-neutral-border bg-neutral-bg p-2.5 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Base Rate</span>
                      <span>{formatNPR(shippingBreakdown.base || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Remote Area Surcharge</span>
                      <span>{formatNPR(shippingBreakdown.remoteSurcharge || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>COD Surcharge</span>
                      <span>{formatNPR(shippingBreakdown.codSurcharge || 0)}</span>
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="flex justify-between font-bold text-lg border-t border-neutral-border pt-4">
                <span>Total Amount</span>
                <span className="text-action-primary">{formatNPR(totalPrice)}</span>
              </div>
              <p className="text-xs text-text-secondary mt-3">By placing this order, you agree to our shipping and return policy.</p>
              <button onClick={placeOrder} disabled={loading} className="btn-primary w-full mt-6">
                <FiCheckCircle />
                {loading ? 'Placing Order...' : 'Confirm & Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

