import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { savePaymentMethod } from '../store/slices/cartSlice';
import CheckoutStepper from '../components/ui/CheckoutStepper';
import { FiCreditCard, FiTruck, FiShield, FiClock } from 'react-icons/fi';

const PaymentPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { shippingAddress, paymentMethod: savedPaymentMethod } = useSelector((state) => state.cart);

  const [paymentMethod, setPaymentMethod] = useState(savedPaymentMethod || 'Cash on Delivery');

  useEffect(() => {
    if (!shippingAddress) {
      navigate('/shipping');
    }
  }, [shippingAddress, navigate]);

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(savePaymentMethod(paymentMethod));
    navigate('/placeorder');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 page">
      <CheckoutStepper currentStep={2} />

      <div className="mt-10 bg-neutral-surface rounded-2xl border border-neutral-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-neutral-border bg-gradient-to-r from-blue-50 to-white">
          <h2 className="text-xl font-semibold text-text-primary flex items-center gap-3">
            <FiCreditCard /> Payment Method
          </h2>
          <p className="text-sm text-text-secondary mt-1">Select how you'd like to pay.</p>
        </div>

        <form onSubmit={submitHandler} className="p-6">
          <div className="space-y-4 mb-6">
            <label className="flex items-center p-4 rounded-xl border border-neutral-border has-[:checked]:border-action-primary has-[:checked]:bg-action-primary/5 transition-colors cursor-pointer">
              <FiTruck className="text-2xl text-action-primary mr-4" />
              <div className="flex-grow">
                <h3 className="font-medium text-text-primary">Cash on Delivery</h3>
                <p className="text-sm text-text-secondary">Pay with cash when your order is delivered.</p>
              </div>
              <input
                type="radio"
                name="paymentMethod"
                className="h-4 w-4 accent-[#0A66C2]"
                value="Cash on Delivery"
                checked={paymentMethod === 'Cash on Delivery'}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
            </label>

            <label className="flex items-center p-4 rounded-xl border border-neutral-border has-[:checked]:border-action-primary has-[:checked]:bg-action-primary/5 transition-colors cursor-not-allowed opacity-50">
              <FiCreditCard className="text-2xl text-action-primary mr-4" />
              <div className="flex-grow">
                <h3 className="font-medium text-text-primary">Online Payment (Coming Soon)</h3>
                <p className="text-sm text-text-secondary">Pay with eSewa, Khalti, or Card.</p>
              </div>
              <input
                type="radio"
                name="paymentMethod"
                className="h-4 w-4 accent-[#0A66C2]"
                value="Online"
                disabled
                checked={paymentMethod === 'Online'}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 mb-6">
            <div className="rounded-xl border border-neutral-border bg-neutral-bg p-3 text-xs text-text-secondary">
              <FiShield className="text-action-primary mb-2" size={16} />
              Secure checkout protection
            </div>
            <div className="rounded-xl border border-neutral-border bg-neutral-bg p-3 text-xs text-text-secondary">
              <FiClock className="text-action-primary mb-2" size={16} />
              Fast order confirmation
            </div>
            <div className="rounded-xl border border-neutral-border bg-neutral-bg p-3 text-xs text-text-secondary">
              <FiTruck className="text-action-primary mb-2" size={16} />
              Payment on delivery option
            </div>
          </div>

          <div className="mt-8 flex justify-end">
            <button type="submit" className="btn-primary">
              Continue to Order Summary
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentPage;

