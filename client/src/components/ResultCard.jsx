import ReactMarkdown from 'react-markdown';

export default function ResultCard({ data }) {
  if (!data) return null;

  const { verdict, companyInfo, financialData, companyAnalysis, riskAssessment } = data;

  // Extract recommendation from verdict
  const recommendation = verdict?.recommendation || verdict?.verdict || '—';
  const confidence = verdict?.confidence;
  const summary = verdict?.summary || companyAnalysis?.summary || '';
  const pros = verdict?.pros || companyAnalysis?.pros || [];
  const risks = verdict?.risks || riskAssessment?.risks || [];

  const companyName = companyInfo?.name || companyInfo?.companyName || '';
  const ticker = companyInfo?.ticker || companyInfo?.symbol || '';
  const price = financialData?.currentPrice || financialData?.price || null;

  // Build metrics from financial data
  const metrics = buildMetrics(financialData);

  // Sources
  const sources = companyAnalysis?.sources || verdict?.sources || [];

  return (
    <div
      className="w-full max-w-2xl mx-auto mt-10 animate-slide-up"
      id="result-card"
    >
      {/* ─── Company header ─── */}
      <div className="bg-white rounded-2xl border border-surface-200 shadow-card-lg overflow-hidden">

        {/* Top bar: name + recommendation */}
        <div className="px-6 py-5 border-b border-surface-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-surface-900">
              {companyName}{' '}
              {ticker && (
                <span className="text-surface-400 font-medium text-base">({ticker})</span>
              )}
            </h2>
            {price != null && (
              <p className="text-sm text-surface-500 mt-0.5">
                Current price:{' '}
                <span className="font-semibold text-surface-800">
                  ${typeof price === 'number' ? price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : price}
                </span>
              </p>
            )}
          </div>

          <VerdictBadge recommendation={recommendation} confidence={confidence} />
        </div>

        {/* ─── Key metrics ─── */}
        {metrics.length > 0 && (
          <div className="px-6 py-4 border-b border-surface-100 bg-surface-50">
            <h3 className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3">
              Key Metrics
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {metrics.map(({ label, value }) => (
                <div key={label} className="text-center py-2 px-3 bg-white rounded-lg border border-surface-200">
                  <p className="text-xs text-surface-400 mb-0.5">{label}</p>
                  <p className="text-sm font-semibold text-surface-800">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── AI Summary ─── */}
        {summary && (
          <div className="px-6 py-5 border-b border-surface-100">
            <h3 className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-2">
              AI Summary
            </h3>
            <div className="prose-result text-sm text-surface-700">
              <ReactMarkdown>{summary}</ReactMarkdown>
            </div>
          </div>
        )}

        {/* ─── Pros & Risks ─── */}
        {(pros.length > 0 || risks.length > 0) && (
          <div className="px-6 py-5 border-b border-surface-100 grid sm:grid-cols-2 gap-6">
            {pros.length > 0 && (
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-success uppercase tracking-wider mb-2">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  Pros
                </h3>
                <ul className="space-y-1.5">
                  {normalizeList(pros).map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-surface-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {risks.length > 0 && (
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-danger uppercase tracking-wider mb-2">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" />
                  </svg>
                  Risks
                </h3>
                <ul className="space-y-1.5">
                  {normalizeList(risks).map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-surface-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* ─── Sources ─── */}
        {sources.length > 0 && (
          <div className="px-6 py-4">
            <h3 className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-2">
              Sources
            </h3>
            <div className="flex flex-wrap gap-2">
              {sources.map((src, i) => {
                const title = typeof src === 'string' ? src : src.title || src.name || `Source ${i + 1}`;
                const url = typeof src === 'string' ? null : src.url || src.link;
                return url ? (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="
                      inline-flex items-center gap-1 px-2.5 py-1 text-xs
                      bg-brand-50 text-brand-700 rounded-md
                      hover:bg-brand-100 transition-colors duration-200
                    "
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                    </svg>
                    {title}
                  </a>
                ) : (
                  <span key={i} className="inline-flex px-2.5 py-1 text-xs bg-surface-100 text-surface-600 rounded-md">
                    {title}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Verdict badge ─── */
function VerdictBadge({ recommendation, confidence }) {
  const rec = (recommendation || '').toLowerCase();
  let bg, text;

  if (rec.includes('buy') || rec.includes('invest')) {
    bg = 'bg-emerald-50 border-emerald-200';
    text = 'text-emerald-700';
  } else if (rec.includes('sell') || rec.includes('pass') || rec.includes('avoid')) {
    bg = 'bg-red-50 border-red-200';
    text = 'text-red-700';
  } else {
    bg = 'bg-amber-50 border-amber-200';
    text = 'text-amber-700';
  }

  return (
    <div className={`flex flex-col items-center px-4 py-2 rounded-xl border ${bg}`}>
      <span className={`text-lg font-bold ${text}`}>
        {recommendation}
      </span>
      {confidence != null && (
        <span className="text-xs text-surface-500 mt-0.5">
          {typeof confidence === 'number'
            ? `${(confidence * 100).toFixed(0)}% confidence`
            : confidence}
        </span>
      )}
    </div>
  );
}

/* ─── Helpers ─── */
function normalizeList(items) {
  if (!items) return [];
  if (typeof items === 'string') return items.split('\n').filter(Boolean);
  return items.map(item => typeof item === 'string' ? item : item.description || item.text || JSON.stringify(item));
}

function buildMetrics(data) {
  if (!data) return [];
  const result = [];

  const map = {
    'P/E Ratio': data.peRatio || data.pe || data.PE,
    'Market Cap': data.marketCap || data.MarketCap,
    'Revenue': data.revenue,
    'EPS': data.eps || data.EPS,
    'Dividend Yield': data.dividendYield,
    '52W High': data.fiftyTwoWeekHigh || data['52WeekHigh'],
    '52W Low': data.fiftyTwoWeekLow || data['52WeekLow'],
    'Volume': data.volume,
    'Beta': data.beta,
    'ROE': data.roe || data.ROE,
    'Debt/Equity': data.debtToEquity,
    'Profit Margin': data.profitMargin,
  };

  for (const [label, value] of Object.entries(map)) {
    if (value != null && value !== '' && value !== undefined) {
      result.push({ label, value: formatMetric(value) });
    }
  }

  // Also handle arbitrary key-value pairs from financialData.metrics or similar
  if (data.metrics && typeof data.metrics === 'object') {
    for (const [label, value] of Object.entries(data.metrics)) {
      if (value != null && !result.find(r => r.label === label)) {
        result.push({ label, value: formatMetric(value) });
      }
    }
  }

  return result.slice(0, 8); // max 8 metrics displayed
}

function formatMetric(val) {
  if (typeof val === 'number') {
    if (Math.abs(val) >= 1e12) return `$${(val / 1e12).toFixed(1)}T`;
    if (Math.abs(val) >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
    if (Math.abs(val) >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
    if (val < 1 && val > 0) return (val * 100).toFixed(1) + '%';
    return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return String(val);
}
