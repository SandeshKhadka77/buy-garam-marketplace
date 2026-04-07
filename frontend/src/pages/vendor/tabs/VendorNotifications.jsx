import { FiBell, FiCheckCircle } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useFetch } from '../../../hooks/index.js';
import { vendorApi } from '../../../api/index.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';
import { formatDate } from '../../../utils/index.js';

const typeTone = (type) => {
  if (type === 'inventory_low') return 'bg-amber-100 text-amber-700';
  if (type === 'sla_delay') return 'bg-red-100 text-red-700';
  if (type === 'payout_released') return 'bg-green-100 text-green-700';
  return 'bg-slate-100 text-slate-700';
};

export default function VendorNotifications() {
  const { data, loading, error, setData, refetch } = useFetch(() => vendorApi.getNotifications({ limit: 50 }));

  const notifications = data?.notifications || [];
  const unread = data?.unread || 0;

  const markRead = async (id) => {
    try {
      await vendorApi.markNotificationRead(id);
      setData((prev) => ({
        ...prev,
        unread: Math.max(0, Number(prev?.unread || 0) - 1),
        notifications: (prev?.notifications || []).map((item) =>
          item._id === id ? { ...item, isRead: true } : item
        ),
      }));
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to mark notification read');
    }
  };

  const markAllRead = async () => {
    try {
      await vendorApi.markAllNotificationsRead();
      await refetch({ limit: 50 });
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to mark all notifications read');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-5">
        <div className="flex items-center gap-2">
          <FiBell className="text-action-primary" />
          <h2 className="text-2xl font-bold text-text-primary">Notification Center</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-text-secondary">Unread: <strong className="text-text-primary">{unread}</strong></span>
          <button type="button" onClick={markAllRead} className="btn btn-secondary btn-sm">
            <FiCheckCircle /> Mark all read
          </button>
        </div>
      </div>

      {error ? <Alert type="error" className="mb-4">{error?.message || error}</Alert> : null}

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="rounded-xl border border-neutral-border bg-white p-10 text-center text-text-secondary">
            No notifications yet.
          </div>
        ) : notifications.map((note) => (
          <div key={note._id} className={`rounded-xl border p-4 bg-white ${note.isRead ? 'border-neutral-border' : 'border-action-primary/40'}`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`badge ${typeTone(note.type)}`}>{note.type.replace('_', ' ')}</span>
                  {!note.isRead ? <span className="text-[11px] font-semibold text-action-primary">NEW</span> : null}
                </div>
                <p className="font-semibold text-text-primary">{note.title}</p>
                <p className="text-sm text-text-secondary mt-1">{note.message}</p>
                <p className="text-xs text-text-secondary mt-2">{formatDate(note.createdAt)}</p>
              </div>

              {!note.isRead ? (
                <button type="button" onClick={() => markRead(note._id)} className="btn btn-ghost btn-sm">Mark read</button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

