import { useEffect, useRef } from 'react';

const PIPELINE_STEPS = [
  { id: 'resolveCompany', label: 'Resolving Entity', sub: 'Validating ticker & profile' },
  { id: 'fetchFinancials', label: 'Fetching Financials', sub: 'Price, margins, ratios' },
  { id: 'analyzeCompany', label: 'Company Analysis', sub: 'Moat, growth & valuation' },
  { id: 'assessRisk', label: 'Risk Assessment', sub: 'Red flags & market risks' },
  { id: 'generateVerdict', label: 'Synthesizing Verdict', sub: 'Final AI recommendation' },
];

export default function LoadingPage({ query, steps, streamText = '' }) {
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [steps]);

  const pct = steps.length > 0 ? Math.min(Math.round((steps.length / 5) * 100), 95) : 5;

  return (
    <div className="flex-1 flex flex-col gap-4 p-4 overflow-auto">
      {/* Status Hero */}
      <section className="bg-surface-elevated border border-outline-variant rounded p-8 relative overflow-hidden flex flex-col items-center justify-center min-h-[300px]">
        {/* dot-grid bg */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(#00e1ab 1px, transparent 1px)', backgroundSize: '20px 20px' }}
        />
        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Pulsing icon */}
          <div className="w-24 h-24 rounded-full bg-surface border-2 border-primary-fixed-dim flex items-center justify-center mb-6 pulse-ring relative">
            <span
              className="material-symbols-outlined text-4xl text-primary-fixed-dim animate-spin"
              style={{ animationDuration: '3s' }}
            >
              memory
            </span>
            <div
              className="absolute inset-0 rounded-full border border-primary-fixed-dim opacity-30 animate-ping"
              style={{ animationDuration: '2s' }}
            />
          </div>

          <h2 className="font-headline-xl text-headline-xl font-bold text-on-surface mb-2">
            Agent scanning <span className="uppercase text-primary-fixed-dim">{query}</span>...
          </h2>
          <p className="font-data-mono text-data-mono text-on-surface-variant mb-8 flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">hourglass_empty</span>
            Estimated completion: <span className="text-primary-fixed-dim">...</span>
          </p>

          {/* Progress bar */}
          <div className="w-full max-w-2xl bg-surface border border-outline-variant rounded p-1">
            <div className="flex justify-between font-label-caps text-label-caps text-on-surface-variant px-2 py-1 mb-2">
              <span>Pipeline Progress</span>
              <span className="text-primary-fixed-dim">{pct}%</span>
            </div>
            <div className="h-1 bg-surface-variant w-full overflow-hidden rounded">
              <div
                className="h-full bg-primary-fixed-dim transition-all duration-1000 ease-out relative"
                style={{ width: `${pct}%` }}
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="flex gap-4 flex-1">
        {/* Task bento grid */}
        <div className="flex-1 flex flex-col gap-4">
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PIPELINE_STEPS.slice(0, 3).map((s, i) => {
              const stepData = steps.find(st => st.step === s.id);
              const status = stepData ? stepData.status : null;
              
              const done  = status === 'completed';
              const failed = status === 'failed';
              const active = status === 'running';
              const queued = !status;

              return (
                <div
                  key={i}
                  className={[
                    'bg-surface-elevated rounded p-5 relative',
                    done   ? 'border border-outline-variant opacity-70' :
                    failed ? 'border border-signal-red shadow-[0_0_15px_rgba(239,68,68,0.1)]' :
                    active ? 'border border-primary-fixed-dim/50 shadow-[0_0_15px_rgba(0,225,171,0.05)]' :
                             'border border-outline-variant border-dashed opacity-50',
                  ].join(' ')}
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className={`material-symbols-outlined ${done ? 'text-data-emerald' : failed ? 'text-signal-red' : active ? 'text-primary-fixed-dim' : 'text-on-surface-variant'}`}>
                      {done ? 'check_circle' : failed ? 'error' : active ? 'description' : 'pending_actions'}
                    </span>
                    <span className={`font-label-caps text-label-caps px-2 py-1 rounded text-[10px] ${
                      done   ? 'text-data-emerald bg-data-emerald/10' :
                      failed ? 'text-signal-red bg-signal-red/10' :
                      active ? 'text-primary-fixed-dim bg-primary-fixed-dim/10' :
                               'text-on-surface-variant bg-surface-variant'
                    }`}>
                      {done ? 'Complete' : failed ? 'Failed' : active ? 'Processing' : 'Queued'}
                    </span>
                  </div>
                  <h3 className="font-body-base font-semibold mb-1">{s.label}</h3>
                  <p className="font-data-mono text-[12px] text-on-surface-variant mb-3">{s.sub}</p>
                  {active && (
                    <div className="space-y-2">
                      <div className="h-2 w-full skeleton-load rounded" />
                      <div className="h-2 w-3/4 skeleton-load rounded" />
                    </div>
                  )}
                  {stepData && (
                    <div className={`font-data-mono text-xs truncate ${done ? 'text-data-emerald' : failed ? 'text-signal-red' : 'text-primary-fixed-dim'}`}>
                      {stepData.label || '...'}
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {/* Preliminary metrics skeleton */}
          <section className="bg-surface-elevated border border-outline-variant rounded p-6">
            <div className="flex items-center gap-2 mb-6 border-b border-outline-variant pb-2">
              <span className="material-symbols-outlined text-on-surface-variant text-sm">grid_view</span>
              <h3 className="font-label-caps text-label-caps text-on-surface-variant">Preliminary Metrics Space</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[16, 20, 12, 24].map((w, i) => (
                <div key={i}>
                  <div className="h-3 bg-surface-variant rounded mb-2" style={{ width: `${w * 4}px` }} />
                  <div className="h-6 skeleton-load rounded" style={{ width: `${(w + 4) * 4}px` }} />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Agent log sidebar */}
        <aside className="w-[300px] bg-terminal-black border border-outline-variant rounded flex flex-col shrink-0">
          <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface-elevated rounded-t">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary-fixed-dim text-sm pulse-ring rounded-full">terminal</span>
              <h3 className="font-label-caps text-label-caps text-on-surface">Real-Time Agent Logs</h3>
            </div>
            <span className="font-data-mono text-[10px] text-primary-fixed-dim">LIVE</span>
          </div>

          <div
            ref={logRef}
            className="flex-1 overflow-y-auto p-4 font-data-mono text-xs space-y-3"
          >
            <div className="text-on-surface-variant opacity-50">Initializing inference engine... [OK]</div>
            <div className="text-on-surface-variant opacity-50">Connecting to data sources... [OK]</div>
            <div className="text-on-surface-variant">&gt; Querying symbol: <span className="text-primary-fixed-dim">{query}</span></div>
            {steps.map((s, i) => {
              let color = 'text-on-surface-variant';
              if (s.status === 'running') color = 'text-primary-fixed-dim';
              if (s.status === 'completed') color = 'text-data-emerald';
              if (s.status === 'failed') color = 'text-signal-red';

              return (
                <div key={i} className={`${color} log-entry-enter`}>
                  &gt; {s.label || s.message || s.step}
                </div>
              );
            })}
            
            {streamText && (
              <div className="text-primary-fixed-dim whitespace-pre-wrap mt-2 pt-2 border-t border-primary-fixed-dim/20">
                {streamText}
              </div>
            )}
            
            <div className="flex items-center gap-2 mt-2">
              <div className="w-2 h-4 bg-primary-fixed-dim animate-pulse" />
              <span className="text-on-surface-variant opacity-70">
                {streamText ? "Agent synthesizing..." : "Waiting for next step..."}
              </span>
            </div>
          </div>

          <div className="p-2 border-t border-outline-variant bg-surface-elevated rounded-b flex items-center">
            <div className="w-2 h-4 bg-primary-fixed-dim animate-pulse mr-2" />
            <span className="font-data-mono text-xs text-on-surface-variant">Processing...</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
