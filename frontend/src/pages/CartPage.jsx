import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiTrash2, FiMinus, FiPlus, FiArrowRight, FiShoppingBag } from 'react-icons/fi';
import { removeItem, setQty } from '../store/slices/cartSlice.js';
import { formatNPR } from '../utils/index.js';
import { EmptyState } from '../components/ui/index.jsx';

export function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, itemsPrice, shippingPrice, totalPrice } = useSelector((s) => s.cart);
  const { user } = useSelector((s) => s.auth);

  const checkout = () => navigate(user ? '/shipping' : '/login?redirect=shipping');

  if (!items.length) {
    return (
      <div className="page section py-8">
        <EmptyState icon={FiShoppingBag} title="Your cart is empty"
          message="Add some products to get started"
          action={<Link to="/products" className="btn-primary">Browse Products</Link>} />
      </div>
    );
  }

  return (
    <div className="page section py-8">
      <div className="mb-7 rounded-2xl border border-neutral-border bg-gradient-to-r from-blue-50 via-white to-red-50 p-5 sm:p-6">
        <h1 className="section-title">Shopping Cart</h1>
        <p className="text-sm text-text-secondary mt-1">Review your items and continue to secure checkout.</p>
      </div>
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-3">
          {items.map((item) => (
            <div key={item._id} className="card flex gap-3 sm:gap-4 p-3 sm:p-4">
              <Link to={`/product/${item._id}`}>
                <img src={item.images?.[0] || item.image} alt={item.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg bg-gray-50 flex-shrink-0" />
              </Link>
              <div className="flex-1 min-w-0">
                <Link to={`/product/${item._id}`}
                  className="font-semibold text-sm text-text-primary hover:text-action-primary line-clamp-2 transition-colors">
                  {item.name}
                </Link>
                <p className="text-xs text-text-secondary mb-2 sm:mb-3">{item.brand}</p>
                <div className="flex items-center justify-between flex-wrap gap-2 sm:gap-3">
                  <div className="flex items-center border border-neutral-border rounded-lg overflow-hidden bg-neutral-bg">
                    <button onClick={() => item.qty === 1 ? dispatch(removeItem(item._id)) : dispatch(setQty({ id: item._id, qty: item.qty - 1 }))}
                      className="px-3 py-2 hover:bg-white transition-colors"><FiMinus size={12} /></button>
                    <span className="w-7 text-center text-sm font-semibold">{item.qty}</span>
                    <button onClick={() => dispatch(setQty({ id: item._id, qty: Math.min(item.countInStock, item.qty + 1) }))}
                      className="px-3 py-2 hover:bg-white transition-colors"><FiPlus size={12} /></button>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 ml-auto">
                    <span className="font-display font-bold text-action-primary text-sm sm:text-base">{formatNPR(item.price * item.qty)}</span>
                    <button onClick={() => dispatch(removeItem(item._id))} className="text-gray-400 hover:text-danger transition-colors p-1">
                      <FiTrash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card p-5 sm:p-6 h-fit border-neutral-border">
          <h2 className="font-semibold text-base mb-4 pb-3 border-b border-neutral-border">Order Summary</h2>
          <div className="space-y-2.5 text-sm mb-5">
            <div className="flex justify-between">
              <span className="text-text-secondary">Subtotal ({items.reduce((s,i) => s+i.qty, 0)} items)</span>
              <span className="font-medium">{formatNPR(itemsPrice)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Shipping</span>
              <span className="font-medium">{formatNPR(shippingPrice)}</span>
            </div>
            <div className="flex justify-between font-bold text-base border-t border-neutral-border pt-3">
              <span>Total</span>
              <span className="text-action-primary text-lg">{formatNPR(totalPrice)}</span>
            </div>
          </div>
          <button onClick={checkout} className="btn-primary w-full py-3">
            Checkout <FiArrowRight />
          </button>
          <Link to="/products" className="block text-center mt-3 text-sm text-action-primary hover:underline">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

