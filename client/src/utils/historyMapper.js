export function mapHistoryEntry(row) {
  const isInvest = row.verdict?.toUpperCase() !== 'PASS' && row.verdict?.toUpperCase() !== 'SELL';
  
  return {
    ticker: row.ticker || row.company_name,
    company: row.company_name,
    confidence: row.confidence ?? 50,
    invest: isInvest,
    summary: row.summary || "Analysis completed with missing summary data.",
    time: row.created_at ? new Date(row.created_at).toLocaleDateString() : 'JUST NOW',
    price: row.financial_data?.currentPrice ? `$${row.financial_data.currentPrice}` : '—',
    signal: row.verdict?.toUpperCase() || 'PASS'
  };
}
