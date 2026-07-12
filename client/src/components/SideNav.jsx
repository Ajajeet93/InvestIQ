export default function SideNav({ activePage, collapsed, onNavigate, onNewAnalysis, onToggle, user, isGuest, onLogin }) {
  const w = collapsed ? 72 : 240;

  const navItems = [
    { id: 'research', label: 'Research', icon: 'analytics' },
    { id: 'history',  label: 'History',  icon: 'history'   },
    { id: 'settings', label: 'Settings', icon: 'settings'  },
  ];

  return (
    <nav
      className={`fixed left-0 top-0 h-full flex flex-col z-50 bg-surface-container-lowest border-r border-outline-variant transition-all duration-300 ${
        collapsed ? 'w-[72px]' : 'w-[240px]'
      }`}
    >
      {/* Brand */}
      <div className={`border-b border-outline-variant shrink-0 ${collapsed ? 'p-4' : 'p-6'}`}>
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <div className="flex items-center gap-3">
            {collapsed ? (
              <button
                onClick={onToggle}
                className="text-on-surface-variant hover:text-primary-fixed-dim transition-colors p-1"
                title="Expand menu"
              >
                <span className="material-symbols-outlined text-[24px]">menu</span>
              </button>
            ) : (
              <>
                <div className="w-8 h-8 rounded-full bg-primary-fixed-dim/20 border border-primary-fixed-dim/30 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-primary-fixed-dim text-lg">psychology</span>
                </div>
                <span className="font-headline-lg font-bold text-xl text-primary-fixed-dim whitespace-nowrap">
                  InvestIQ
                </span>
              </>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={onToggle}
              className="text-on-surface-variant hover:text-primary-fixed-dim transition-colors p-1"
              title="Collapse menu"
            >
              <span className="material-symbols-outlined text-[22px]">menu_open</span>
            </button>
          )}
        </div>
        {!collapsed && (
          <div className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest mt-2">
            Investment Research
          </div>
        )}
      </div>

      {/* Nav links */}
      <div className="flex-1 p-3 flex flex-col gap-2 overflow-y-auto">
        {navItems.map(({ id, label, icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              title={collapsed ? label : undefined}
              className={`flex items-center gap-3 w-full text-left rounded-l-md transition-all duration-150 ${
                collapsed ? 'justify-center py-3' : 'px-4 py-3'
              } ${
                isActive
                  ? 'bg-surface-container-highest text-primary-fixed-dim border-r-2 border-primary-fixed-dim opacity-90'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-variant'
              }`}
            >
              <span
                className="material-symbols-outlined shrink-0 text-[22px]"
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {icon}
              </span>
              {!collapsed && (
                <span className="font-label-caps text-[12px] tracking-wide font-medium whitespace-nowrap">
                  {label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* CTA */}
      <div className={`shrink-0 ${collapsed ? 'p-2 pt-4' : 'p-6 pb-3'}`}>
        <button
          onClick={onNewAnalysis}
          title={collapsed ? 'New Analysis' : undefined}
          className={`w-full bg-primary-fixed-dim text-terminal-black font-label-caps font-bold rounded flex items-center justify-center gap-2 hover:bg-primary-container transition-colors whitespace-nowrap ${
            collapsed ? 'py-3' : 'py-3'
          }`}
        >
          <span className="material-symbols-outlined text-[18px] text-black">add</span>
          {!collapsed && <span>New Analysis</span>}
        </button>
      </div>

      {/* User Profile / Login Bottom Section */}
      <div className={`border-t border-outline-variant shrink-0 ${collapsed ? 'p-2' : 'p-6 pt-3'}`}>
        {isGuest ? (
          <button
            onClick={onLogin}
            title={collapsed ? 'Log In' : undefined}
            className={`w-full bg-primary-fixed-dim/10 text-primary-fixed-dim border border-primary-fixed-dim/30 rounded flex items-center justify-center gap-2 font-label-caps font-semibold hover:bg-primary-fixed-dim/20 transition-colors whitespace-nowrap ${
              collapsed ? 'py-2' : 'py-2 px-4'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">login</span>
            {!collapsed && <span>Log In</span>}
          </button>
        ) : (
          <button
            onClick={() => onNavigate('settings')}
            title={collapsed ? (user?.name || user?.email) : undefined}
            className={`w-full bg-transparent hover:bg-surface-variant text-on-surface transition-colors rounded flex items-center gap-3 text-left ${
              collapsed ? 'p-2 justify-center' : 'p-2'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-surface-variant flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">account_circle</span>
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <div className="font-headline-lg text-[14px] font-semibold whitespace-nowrap overflow-hidden text-ellipsis">
                  {user?.name || user?.email?.split('@')[0]}
                </div>
                <div className="font-label-caps text-[10px] text-on-surface-variant whitespace-nowrap overflow-hidden text-ellipsis">
                  {user?.email}
                </div>
              </div>
            )}
          </button>
        )}
      </div>
    </nav>
  );
}
