/**
 * index.jsx
 *
 * Reusable UI component in frontend/src/components/ui/index.jsx.
 */
import { FiStar, FiAlertCircle, FiCheckCircle, FiInfo, FiAlertTriangle } from 'react-icons/fi';

export function Spinner({ size = 'md', className = '' }) {
  const s = { sm: 'w-4 h-4', md: 'w-7 h-7', lg: 'w-12 h-12' }[size];
  return (
    <div className={`${s} border-[3px] border-neutral-border border-t-action-primary rounded-full animate-spin ${className}`} />
  );
}

export function PageLoader() {
  return (
    <div className="flex justify-center items-center min-h-[40vh]">
      <Spinner size="lg" />
    </div>
  );
}

export function Alert({ type = 'info', children, className = '' }) {
  const map = {
    info: { cls: 'bg-blue-50 border-blue-200 text-blue-800', Icon: FiInfo },
    error: { cls: 'bg-red-50 border-red-200 text-red-800', Icon: FiAlertCircle },
    success: { cls: 'bg-green-50 border-green-200 text-green-700', Icon: FiCheckCircle },
    warning: { cls: 'bg-amber-50 border-amber-200 text-amber-700', Icon: FiAlertTriangle },
  };
  const { cls, Icon } = map[type];
  return (
    <div className={`flex items-start gap-3 border rounded-lg px-4 py-3 text-sm ${cls} ${className}`}>
      <Icon size={16} className="mt-0.5 flex-shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function StarRating({ value = 0, numReviews, size = 15 }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <FiStar key={s} size={size}
          className={s <= Math.round(value) ? 'text-amber-400 fill-current' : 'text-gray-200 fill-current'} />
      ))}
      {numReviews !== undefined && (
        <span className="text-xs text-gray-400 ml-1">({numReviews})</span>
      )}
    </div>
  );
}

export function CheckoutProgress({ step }) {
  const steps = ['Login', 'Shipping', 'Place Order'];
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {steps.map((label, i) => (
        <div key={label} className="flex items-center">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold
            ${i + 1 <= step ? 'bg-action-primary text-white' : 'bg-gray-100 text-gray-400'}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold
              ${i + 1 <= step ? 'bg-white/20' : 'bg-white/10'}`}>{i + 1}</span>
            <span className="hidden sm:block">{label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`h-0.5 w-8 ${i + 1 < step ? 'bg-action-primary' : 'bg-gray-200'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`bg-gray-200 animate-pulse rounded ${className}`} />;
}

export function ProductSkeleton() {
  return (
    <div className="card overflow-hidden">
      <Skeleton className="aspect-square" />
      <div className="p-4 space-y-2.5">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-3/4" />
        <div className="flex justify-between pt-1">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, message, action }) {
  const DisplayIcon = Icon || FiInfo;

  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <DisplayIcon size={28} className="text-gray-300" />
      </div>
      <h3 className="font-semibold text-gray-600 mb-1">{title}</h3>
      <p className="text-sm text-gray-400 mb-4">{message}</p>
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-xl shadow-2xl w-full ${width} max-h-[90vh] flex flex-col animate-slide-up`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-8 space-y-3">
      <div className="sm:hidden flex items-center justify-center gap-2">
        <button onClick={() => onPage(page - 1)} disabled={page === 1}
          className="px-3 py-2 rounded-lg border border-gray-300 text-sm disabled:opacity-40 hover:border-action-primary hover:text-action-primary transition-colors">
          Prev
        </button>
        <span className="px-3 py-2 rounded-lg bg-gray-100 text-sm font-medium text-gray-700 min-w-[104px] text-center">
          {page} / {pages}
        </span>
        <button onClick={() => onPage(page + 1)} disabled={page === pages}
          className="px-3 py-2 rounded-lg border border-gray-300 text-sm disabled:opacity-40 hover:border-action-primary hover:text-action-primary transition-colors">
          Next
        </button>
      </div>

      <div className="hidden sm:flex items-center justify-center gap-2">
        <button onClick={() => onPage(page - 1)} disabled={page === 1}
          className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm disabled:opacity-40 hover:border-action-primary hover:text-action-primary transition-colors">
          Prev
        </button>
        {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
          <button key={p} onClick={() => onPage(p)}
            className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors
              ${p === page ? 'bg-action-primary text-white' : 'border border-gray-300 hover:border-action-primary hover:text-action-primary'}`}>
            {p}
          </button>
        ))}
        <button onClick={() => onPage(page + 1)} disabled={page === pages}
          className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm disabled:opacity-40 hover:border-action-primary hover:text-action-primary transition-colors">
          Next
        </button>
      </div>
    </div>
  );
}

export function Radio({ name, value, label, checked, onChange, className = '' }) {
  return (
    <label className={`flex items-center gap-2 cursor-pointer ${className}`}>
      <input 
        type="radio" 
        name={name} 
        value={value} 
        checked={checked} 
        onChange={onChange} 
        className="form-radio text-action-primary focus:ring-action-primary border-neutral-border"
      />
      <span className="text-sm text-text-secondary hover:text-text-primary transition-colors">{label}</span>
    </label>
  );
}

export function Checkbox({ name, value, label, checked, onChange, className = '' }) {
  return (
    <label className={`flex items-center gap-2 cursor-pointer ${className}`}>
      <input 
        type="checkbox" 
        name={name} 
        value={value} 
        checked={checked} 
        onChange={onChange} 
        className="form-checkbox rounded text-action-primary focus:ring-action-primary border-neutral-border"
      />
      <span className="text-sm text-text-secondary hover:text-text-primary transition-colors">{label}</span>
    </label>
  );
}

