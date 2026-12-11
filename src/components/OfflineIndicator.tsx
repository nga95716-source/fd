import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { MaterialIcon } from './MaterialIcon';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-4 left-1/2 -translate-x-1/2 lg:left-4 lg:translate-x-0 z-40 inline-flex items-center gap-2 rounded-full bg-dark-tertiary-container text-dark-on-tertiary-container px-4 py-2 font-label text-label-md shadow-lg whitespace-nowrap"
    >
      <MaterialIcon name="wifi_off" className="text-title-md" />
      <span>Offline Mode — Cached data active</span>
    </div>
  );
};
