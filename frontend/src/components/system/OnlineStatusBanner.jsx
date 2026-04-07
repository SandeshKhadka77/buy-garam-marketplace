import { useEffect, useState } from 'react';

export default function OnlineStatusBanner() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showBackOnline, setShowBackOnline] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowBackOnline(true);
      setTimeout(() => setShowBackOnline(false), 2200);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowBackOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline && !showBackOnline) return null;

  return (
    <div
      className={`sticky top-0 z-50 text-center text-xs sm:text-sm font-semibold px-3 py-2 ${
        isOnline ? 'bg-blue-600 text-white' : 'bg-red-600 text-white'
      }`}
      role="status"
      aria-live="polite"
    >
      {isOnline ? 'Connection restored. You are back online.' : 'You are offline. Some actions may not work.'}
    </div>
  );
}

