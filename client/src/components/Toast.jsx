import { useEffect, useState } from 'react';

export default function Toast({ message, type = 'success', duration = 4000, onClose }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setExiting(true);
      setTimeout(() => onClose?.(), 250);
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const bgColor = type === 'error'
    ? 'bg-red-600'
    : type === 'warning'
      ? 'bg-amber-500'
      : 'bg-emerald-600';

  const icon = type === 'error' ? '✕' : type === 'warning' ? '⚠' : '✓';

  return (
    <div
      className={`
        fixed top-5 right-5 z-50 flex items-center gap-2.5
        px-4 py-3 rounded-xl text-white text-sm font-medium
        shadow-lg ${bgColor}
        ${exiting ? 'toast-exit' : 'toast-enter'}
      `}
      role="status"
      aria-live="polite"
      id="toast"
    >
      <span className="text-base leading-none">{icon}</span>
      <span>{message}</span>
    </div>
  );
}
