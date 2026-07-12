import { useState } from 'react';

function Toggle({ checked, onChange }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`toggle-track ${checked ? 'checked' : ''}`}
    >
      <span className="toggle-thumb" />
    </button>
  );
}

export default function SettingsPage({ user, isGuest, onLogout }) {
  return (
    <div className="flex-1 overflow-y-auto p-8 bg-background">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Page title */}
        <div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface">Settings</h1>
          <p className="font-body-base text-on-surface-variant mt-2">Manage your account preferences and access.</p>
        </div>

        {/* User Information */}
        <section className="bg-surface-elevated border border-outline-variant rounded p-6 shadow-[0_0_20px_rgba(0,225,171,0.02)]">
          <h2 className="font-label-caps text-label-caps text-primary-fixed-dim mb-6 uppercase border-b border-outline-variant pb-2">
            Account Information
          </h2>
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-full bg-primary-fixed-dim/20 border-2 border-primary-fixed-dim flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-primary-fixed-dim" style={{ fontSize: '40px' }}>psychology</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h3 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
                  {isGuest ? 'Guest User' : (user?.name || (user?.email ? user.email.split('@')[0] : 'Agent User'))}
                </h3>
                <span className={`px-2 py-1 rounded font-label-caps text-[10px] ${
                  isGuest 
                    ? 'bg-outline-variant text-on-surface-variant'
                    : 'bg-primary-fixed-dim text-terminal-black shadow-[0_0_10px_rgba(0,225,171,0.2)]'
                }`}>
                  {isGuest ? 'GUEST' : 'ACTIVE'}
                </span>
              </div>
              <p className="font-data-mono text-data-mono text-on-surface-variant">
                {isGuest ? 'Not logged in' : (user?.email || 'user@investiq.ai')}
              </p>
              <p className="font-data-mono text-data-mono text-on-surface-variant text-xs opacity-70">
                {isGuest ? 'Temporary Session' : 'Authenticated Session'}
              </p>
            </div>
          </div>
          <div className="mt-8 flex gap-4">
            <button
              onClick={onLogout}
              className={`px-6 py-2 border rounded font-label-caps text-label-caps transition-colors flex items-center gap-2 font-bold ${
                isGuest
                  ? 'bg-primary-fixed-dim text-terminal-black hover:opacity-90'
                  : 'bg-signal-red/10 border-signal-red/50 text-signal-red hover:bg-signal-red hover:text-terminal-black'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {isGuest ? 'login' : 'logout'}
              </span>
              {isGuest ? 'Log In' : 'Log Out'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
