export default function HistoryPage({ history = [], isGuest, onRerun }) {
  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-headline-xl text-on-surface mb-1" style={{ fontSize: '32px', fontWeight: 700 }}>
            Analysis History
          </h1>
          <p className="font-body-base text-on-surface-variant" style={{ fontSize: '14px' }}>
            Past AI research sessions — click any row to re-run analysis.
            {isGuest && <span className="text-signal-red ml-2">(Guest Mode: History will not be saved)</span>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 bg-surface-elevated border border-outline-variant rounded font-label-caps text-label-caps text-on-surface hover:border-primary-fixed-dim transition-colors flex items-center gap-2">
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>filter_list</span>
            Filter
          </button>
          <button className="px-4 py-2 bg-surface-elevated border border-outline-variant rounded font-label-caps text-label-caps text-on-surface hover:border-primary-fixed-dim transition-colors flex items-center gap-2">
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>download</span>
            Export CSV
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Total Analyses', value: history.length.toString(), icon: 'analytics' },
          { label: 'INVEST Signals', value: history.filter(h => h.invest).length.toString(), icon: 'trending_up', green: true },
          { label: 'PASS Signals',   value: history.filter(h => !h.invest).length.toString(), icon: 'trending_down', red: true },
        ].map((s, i) => (
          <div key={i} className="bg-surface-elevated border border-outline-variant rounded-lg p-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.green ? 'bg-data-emerald/10' : s.red ? 'bg-signal-red/10' : 'bg-primary-fixed-dim/10'}`}>
              <span className={`material-symbols-outlined ${s.green ? 'text-data-emerald' : s.red ? 'text-signal-red' : 'text-primary-fixed-dim'}`} style={{ fontSize: '20px' }}>
                {s.icon}
              </span>
            </div>
            <div>
              <div className="font-data-mono text-on-surface text-lg font-bold">{s.value}</div>
              <div className="font-label-caps text-on-surface-variant" style={{ fontSize: '10px' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-surface-elevated border border-outline-variant rounded-lg overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-outline-variant bg-surface-container-lowest">
          <div className="col-span-2 font-label-caps text-label-caps text-on-surface-variant">TICKER</div>
          <div className="col-span-4 font-label-caps text-label-caps text-on-surface-variant">SUMMARY</div>
          <div className="col-span-2 font-label-caps text-label-caps text-on-surface-variant text-right">CONFIDENCE</div>
          <div className="col-span-1 font-label-caps text-label-caps text-on-surface-variant text-right">PRICE</div>
          <div className="col-span-2 font-label-caps text-label-caps text-on-surface-variant text-center">SIGNAL</div>
          <div className="col-span-1 font-label-caps text-label-caps text-on-surface-variant text-right">TIME</div>
        </div>

        {/* Rows */}
        {history.length === 0 ? (
          <div className="text-center py-12 text-[#b9cbc1] font-data-mono">
            No history available in this session.
          </div>
        ) : (
          history.map((row, i) => {
          const isInvest = row.invest;
          return (
            <button
              key={i}
              onClick={() => onRerun(row.ticker)}
              className="w-full grid grid-cols-12 gap-4 px-6 py-4 border-b border-outline-variant hover:bg-surface-container-high transition-colors text-left group"
              style={{ borderBottomColor: i === history.length - 1 ? 'transparent' : undefined }}
            >
              {/* Ticker */}
              <div className="col-span-2">
                <div className="font-headline-lg text-on-surface leading-none" style={{ fontSize: '18px', fontWeight: 600 }}>
                  {row.ticker}
                </div>
                <div className="font-data-mono text-on-surface-variant mt-0.5" style={{ fontSize: '11px' }}>
                  {row.company.toUpperCase()}
                </div>
              </div>

              {/* Summary */}
              <div className="col-span-4 flex items-center gap-3">
                <span
                  className={`material-symbols-outlined shrink-0 ${isInvest ? 'text-primary-fixed-dim' : 'text-signal-red'}`}
                  style={{ fontSize: '18px' }}
                >
                  {isInvest ? 'check_circle' : 'warning'}
                </span>
                <p className="font-body-sm text-on-surface/80 line-clamp-2 leading-snug" style={{ fontSize: '13px' }}>
                  {row.summary}
                </p>
              </div>

              {/* Confidence */}
              <div className="col-span-2 flex flex-col items-end justify-center">
                <span className={`font-data-mono text-data-mono font-bold ${isInvest ? 'text-data-emerald' : 'text-signal-red'}`}>
                  {row.confidence}%
                </span>
                {/* confidence bar */}
                <div className="w-full bg-surface-variant rounded-full overflow-hidden mt-1.5" style={{ height: '3px' }}>
                  <div
                    className={`h-full rounded-full ${isInvest ? 'bg-data-emerald' : 'bg-signal-red'}`}
                    style={{ width: `${row.confidence}%` }}
                  />
                </div>
              </div>

              {/* Price */}
              <div className="col-span-1 flex items-center justify-end">
                <span className="font-data-mono text-on-surface" style={{ fontSize: '13px' }}>{row.price}</span>
              </div>

              {/* Signal badge */}
              <div className="col-span-2 flex items-center justify-center">
                <span className={`font-label-caps text-label-caps px-3 py-1 rounded text-center min-w-[60px] ${
                  isInvest
                    ? 'bg-primary-fixed-dim/10 text-primary-fixed-dim border border-primary-fixed-dim/20'
                    : 'bg-signal-red/10 text-signal-red border border-signal-red/20'
                }`}>
                  {row.signal}
                </span>
              </div>

              {/* Time */}
              <div className="col-span-1 flex items-center justify-end">
                <span className="font-data-mono text-on-surface-variant" style={{ fontSize: '10px' }}>{row.time}</span>
              </div>
            </button>
          );
        })
        )}
      </div>

      {/* Footer note */}
      <p className="text-center font-data-mono text-on-surface-variant mt-6 opacity-50" style={{ fontSize: '11px' }}>
        Showing last 6 analyses • History is session-only
      </p>
    </div>
  );
}
