import { useState } from 'react';

export default function TopBar({ statusLabel, onMenuClick, onUserClick, notifications = [], onMarkRead }) {
  const [showDropdown, setShowDropdown] = useState(false);
  
  const unreadCount = notifications.filter(n => !n.read).length;
  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant flex justify-between items-center h-16 px-gutter shrink-0">
      <div className="flex items-center gap-4">
        {/* Hamburger */}
        <button
          onClick={onMenuClick}
          className="text-on-surface-variant hover:text-primary-fixed-dim transition-colors p-1 md:hidden"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>
        {/* Brand */}
        <div className="hidden md:flex items-center gap-4">
          <span className="font-headline-lg font-bold text-xl text-on-surface">
            InvestIQ Terminal
          </span>
          {statusLabel && (
            <>
              <div className="h-4 w-px bg-outline-variant" />
              <span className="font-label-caps text-[12px] text-primary-fixed-dim tracking-wide font-medium">
                {statusLabel}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-4 relative">
        <button
          onClick={() => {
            setShowDropdown(!showDropdown);
            if (!showDropdown && unreadCount > 0) {
              onMarkRead();
            }
          }}
          className="text-on-surface-variant hover:text-primary-fixed-dim transition-colors relative p-1"
        >
          <span className="material-symbols-outlined text-[24px]">notifications</span>
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-primary-fixed-dim rounded-full" />
          )}
        </button>

        {showDropdown && (
          <div className="absolute top-full right-10 w-80 bg-surface-elevated border border-outline-variant rounded-lg shadow-xl z-50 overflow-hidden mt-2">
            <div className="p-3 border-b border-outline-variant flex justify-between items-center">
              <span className="font-label-caps text-on-surface text-sm">Notifications</span>
              {unreadCount > 0 && (
                <span className="font-data-mono text-[10px] bg-primary-fixed-dim/20 text-primary-fixed-dim px-2 py-0.5 rounded">
                  {unreadCount} NEW
                </span>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-on-surface-variant font-data-mono text-sm">
                  No notifications yet.
                </div>
              ) : (
                notifications.map(n => (
                  <div key={n.id} className={`p-3 border-b border-outline-variant ${n.read ? 'bg-transparent' : 'bg-primary-fixed-dim/5'}`}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-body-base text-on-surface font-bold text-sm">{n.title}</span>
                      <span className="font-data-mono text-on-surface-variant text-[10px]">
                        {n.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="font-body-sm text-on-surface-variant text-xs line-clamp-2">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <button
          onClick={onUserClick}
          className="text-on-surface-variant hover:text-primary-fixed-dim transition-colors p-1"
        >
          <span className="material-symbols-outlined text-[24px]">account_circle</span>
        </button>
      </div>
    </header>
  );
}
