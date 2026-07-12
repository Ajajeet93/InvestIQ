import YahooFinance from 'yahoo-finance2';
const yahooFinance = new YahooFinance();

/**
 * Search for a company by name and return the best matching ticker.
 */
export async function searchCompany(companyName) {
  try {
    const result = await yahooFinance.search(companyName, { newsCount: 0 });
    const quotes = result.quotes?.filter(
      (q) => q.quoteType === 'EQUITY' && q.symbol
    );

    if (!quotes || quotes.length === 0) {
      return null;
    }

    const best = quotes[0];
    return {
      ticker: best.symbol,
      name: best.shortname || best.longname || companyName,
      exchange: best.exchange || 'Unknown',
    };
  } catch (err) {
    console.error('Yahoo Finance search error:', err.message);
    return null;
  }
}

/**
 * Fetch comprehensive financial data for a given ticker.
 */
export async function getFinancialData(ticker) {
  try {
    const [quote, summaryDetail, history] = await Promise.all([
      yahooFinance.quote(ticker),
      yahooFinance.quoteSummary(ticker, {
        modules: [
          'summaryProfile',
          'financialData',
          'defaultKeyStatistics',
          'earnings',
          'incomeStatementHistory',
        ],
      }),
      yahooFinance.chart(ticker, { 
        period1: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        interval: '1d'
      }).then(res => res.quotes).catch(() => []), // Fallback to empty array if chart fails
    ]);

    const profile = summaryDetail?.summaryProfile || {};
    const financial = summaryDetail?.financialData || {};
    const keyStats = summaryDetail?.defaultKeyStatistics || {};
    const earnings = summaryDetail?.earnings || {};

    return {
      // Basic info
      name: quote?.shortName || quote?.longName || ticker,
      ticker: ticker,
      sector: profile.sector || 'N/A',
      industry: profile.industry || 'N/A',
      website: profile.website || 'N/A',
      description: profile.longBusinessSummary || 'N/A',
      fullTimeEmployees: profile.fullTimeEmployees || null,
      country: profile.country || 'N/A',

      // Price data
      currentPrice: quote?.regularMarketPrice || null,
      previousClose: quote?.regularMarketPreviousClose || null,
      dayChange: quote?.regularMarketChange || null,
      dayChangePercent: quote?.regularMarketChangePercent || null,
      fiftyTwoWeekHigh: quote?.fiftyTwoWeekHigh || null,
      fiftyTwoWeekLow: quote?.fiftyTwoWeekLow || null,
      fiftyDayAvg: quote?.fiftyDayAverage || null,
      twoHundredDayAvg: quote?.twoHundredDayAverage || null,

      // Market data
      marketCap: quote?.marketCap || null,
      volume: quote?.regularMarketVolume || null,
      avgVolume: quote?.averageDailyVolume3Month || null,

      // Valuation
      peRatio: keyStats.trailingPE || quote?.trailingPE || null,
      forwardPE: keyStats.forwardPE || quote?.forwardPE || null,
      pegRatio: keyStats.pegRatio || null,
      priceToBook: keyStats.priceToBook || null,
      priceToSales: keyStats.priceToSalesTrailing12Months || null,
      enterpriseValue: keyStats.enterpriseValue || null,
      evToRevenue: keyStats.enterpriseToRevenue || null,
      evToEbitda: keyStats.enterpriseToEbitda || null,

      // Financial health
      totalRevenue: financial.totalRevenue || null,
      revenueGrowth: financial.revenueGrowth || null,
      grossMargins: financial.grossMargins || null,
      operatingMargins: financial.operatingMargins || null,
      profitMargins: financial.profitMargins || null,
      ebitda: financial.ebitda || null,
      totalDebt: financial.totalDebt || null,
      totalCash: financial.totalCash || null,
      debtToEquity: financial.debtToEquity || null,
      currentRatio: financial.currentRatio || null,
      returnOnEquity: financial.returnOnEquity || null,
      returnOnAssets: financial.returnOnAssets || null,
      freeCashflow: financial.freeCashflow || null,
      operatingCashflow: financial.operatingCashflow || null,

      // Dividends
      dividendYield: quote?.dividendYield || keyStats.dividendYield || null,
      dividendRate: quote?.dividendRate || null,
      payoutRatio: keyStats.payoutRatio || null,

      // Earnings
      earningsGrowth: financial.earningsGrowth || null,
      revenuePerShare: financial.revenuePerShare || null,
      earningsQuarterlyGrowth: keyStats.earningsQuarterlyGrowth || null,

      // Target
      targetMeanPrice: financial.targetMeanPrice || null,
      targetHighPrice: financial.targetHighPrice || null,
      targetLowPrice: financial.targetLowPrice || null,
      recommendationMean: financial.recommendationMean || null,
      recommendationKey: financial.recommendationKey || null,
      numberOfAnalystOpinions: financial.numberOfAnalystOpinions || null,

      // Beta (volatility)
      beta: keyStats.beta || quote?.beta || null,
      
      // Historical data (for charting)
      historicalPrices: history.map(h => ({
        date: h.date,
        close: h.close,
        volume: h.volume
      })),
    };
  } catch (err) {
    console.error('Yahoo Finance data error:', err.message);
    throw new Error(`Failed to fetch financial data for ${ticker}: ${err.message}`);
  }
}

/**
 * Format large numbers for display (e.g., 3.2T, 156.7B, 45.2M)
 */
export function formatNumber(num) {
  if (num === null || num === undefined) return 'N/A';
  if (Math.abs(num) >= 1e12) return (num / 1e12).toFixed(2) + 'T';
  if (Math.abs(num) >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (Math.abs(num) >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (Math.abs(num) >= 1e3) return (num / 1e3).toFixed(2) + 'K';
  return num.toFixed(2);
}

/**
 * Format a percentage value
 */
export function formatPercent(num) {
  if (num === null || num === undefined) return 'N/A';
  return (num * 100).toFixed(2) + '%';
}
