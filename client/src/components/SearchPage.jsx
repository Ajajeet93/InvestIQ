import { useState } from 'react';

export default function SearchPage({ onSearch, errorMsg, recentAnalyses = [] }) {
  const [query, setQuery] = useState('');
  const [touched, setTouched] = useState(false);
  const [provider, setProvider] = useState('groq');

  const isEmpty = touched && !query.trim();

  const doSearch = (q) => {
    if (!q.trim()) { setTouched(true); return; }
    onSearch(q.trim(), provider);
  };

  return (
    <div className="flex flex-col p-8 mx-auto w-full max-w-5xl">
      {/* Hero Search */}
      <div className="w-full text-center mb-12 mt-8">
        <h2 className="font-headline-xl text-headline-xl text-[#e2e2e8] mb-2">Initialize Agent</h2>
        <p className="text-[#b9cbc1] font-body-base max-w-lg mx-auto mb-8">
          Enter a company name or ticker below to deploy the AI research agent for comprehensive financial analysis, sentiment evaluation, and technical screening.
        </p>
        
        <div className="relative max-w-2xl mx-auto flex flex-col gap-6">
          {/* Input container exactly matching make.html */}
          <div className="relative">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#b9cbc1] text-2xl select-none">
              search
            </span>
            <input
              id="company-search"
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setTouched(false); }}
              onBlur={() => setTouched(true)}
              onKeyDown={(e) => e.key === 'Enter' && doSearch(query)}
              placeholder="Enter company name or ticker to begin research"
              aria-label="Company name or ticker"
              className={`w-full bg-[#161B22] border ${isEmpty ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]' : 'border-[#3a4a43] focus:border-[#00e1ab] focus:ring-[#00e1ab]'} text-[#e2e2e8] font-data-mono py-4 pl-12 pr-12 rounded-lg focus:outline-none focus:ring-1 transition-all placeholder:text-[#b9cbc1]/50`}
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
              <span className="font-data-mono text-xs text-[#b9cbc1] px-2 py-1 bg-[#1e2024] rounded border border-[#3a4a43]">
                ⌘K
              </span>
            </div>
          </div>

          <div className="flex justify-center gap-4 mt-2 mb-2">
            <button
              onClick={() => setProvider('groq')}
              className={`px-4 py-2 rounded-full font-label-caps text-xs flex items-center gap-2 transition-colors border ${provider === 'groq' ? 'border-[#00e1ab] bg-[#00e1ab]/10 text-[#00e1ab]' : 'border-[#3a4a43] text-[#b9cbc1] hover:border-[#00e1ab]/50'}`}
            >
              <span className="material-symbols-outlined text-[14px]">bolt</span>
              Groq (Llama 3)
            </button>
            <button
              onClick={() => setProvider('gemini')}
              className={`px-4 py-2 rounded-full font-label-caps text-xs flex items-center gap-2 transition-colors border ${provider === 'gemini' ? 'border-[#00e1ab] bg-[#00e1ab]/10 text-[#00e1ab]' : 'border-[#3a4a43] text-[#b9cbc1] hover:border-[#00e1ab]/50'}`}
            >
              <span className="material-symbols-outlined text-[14px]">psychology</span>
              Google Gemini
            </button>
          </div>

          <button
            onClick={() => doSearch(query)}
            className="px-8 py-3 bg-[#00e1ab] text-black font-label-caps text-label-caps rounded hover:bg-[#36ffc4] transition-colors font-bold flex items-center justify-center gap-2 w-full sm:w-auto self-center shadow-[0_0_15px_rgba(0,225,171,0.2)]"
          >
            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
            RUN ANALYSIS
          </button>

          {isEmpty && (
            <p className="text-xs text-[#EF4444] font-label-caps">Please enter a company name or ticker.</p>
          )}
          {errorMsg && (
            <div className="max-w-2xl mx-auto bg-[#93000a]/20 border border-[#EF4444]/30 rounded-lg p-4 flex items-start gap-3 text-left">
              <span className="material-symbols-outlined text-[#EF4444] shrink-0">error</span>
              <div>
                <p className="font-label-caps text-label-caps text-[#EF4444] mb-1">Analysis Failed</p>
                <p className="font-body-sm text-body-sm text-[#b9cbc1]">{errorMsg}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent / Example analyses */}
      <div className="w-full">
        <h3 className="font-label-caps text-label-caps text-on-surface-variant mb-4 pl-2 border-l-2 border-outline-variant">
          Recent Analysis
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4 border-t border-outline-variant pt-6">
          {recentAnalyses.length === 0 && (
            <div className="col-span-3 text-center py-8 text-[#b9cbc1] font-data-mono text-sm">
              No recent analyses found.
            </div>
          )}
          {recentAnalyses.map((row) => (
            <button
              key={row.ticker}
              onClick={() => doSearch(row.ticker)}
              className="bg-surface-elevated border border-outline-variant rounded-lg p-5 hover:border-primary-fixed-dim transition-colors group cursor-pointer relative overflow-hidden flex flex-col h-[200px] text-left"
            >
              <div className={`absolute top-0 right-0 w-24 h-24 rounded-bl-full blur-2xl transition-colors ${row.invest ? 'bg-primary-fixed-dim/5 group-hover:bg-primary-fixed-dim/10' : 'bg-signal-red/5 group-hover:bg-signal-red/10'}`}></div>
              <div className="flex justify-between items-start mb-4 relative z-10 w-full">
                <div>
                  <h4 className="font-headline-lg text-lg text-on-surface m-0 leading-none">{row.ticker}</h4>
                  <span className="font-data-mono text-[11px] text-on-surface-variant uppercase">{row.company}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className={`font-data-mono text-data-mono ${row.invest ? 'text-data-emerald' : 'text-signal-red'}`}>{row.confidence}%</span>
                  <span className="font-label-caps text-[10px] text-on-surface-variant">CONFIDENCE</span>
                </div>
              </div>
              <div className="flex-1 relative z-10 w-full">
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <span className={`material-symbols-outlined text-[16px] mt-0.5 shrink-0 ${row.invest ? 'text-primary-fixed-dim' : 'text-signal-red'}`}>
                      {row.invest ? 'check_circle' : 'warning'}
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface/80 line-clamp-2">{row.summary}</span>
                  </li>
                </ul>
              </div>
              <div className="mt-auto pt-3 border-t border-outline-variant flex justify-between items-center relative z-10 w-full">
                <span className={`font-label-caps text-[10px] px-2 py-0.5 rounded ${row.invest ? 'bg-primary-fixed-dim/10 text-primary-fixed-dim' : 'bg-signal-red/10 text-signal-red'}`}>
                  {row.invest ? 'INVEST' : 'PASS'}
                </span>
                <span className="font-data-mono text-[10px] text-on-surface-variant">{row.time}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
