import YahooFinance from 'yahoo-finance2';
const yahooFinance = new YahooFinance();

/**
 * Search for a company by name and return the best matching ticker.
 * BUG-18: Distinguishes between "not found" (returns null) and genuine network/API
 * errors (throws). Previously both cases returned null, so callers couldn't tell
 * whether Yahoo was down or the company genuinely doesn't exist — leading to a
 * misleading "Couldn't find company" error message when the API was failing.
 */
export async function searchCompany(companyName) {
  let result;
  try {
    result = await yahooFinance.search(companyName, { newsCount: 0 });
  } catch (err) {
    // Re-throw network/API errors so callers can surface the real cause.
    throw new Error(`Yahoo Finance search failed: ${err.message}`);
  }

  const quotes = result.quotes?.filter(
    (q) => q.quoteType === 'EQUITY' && q.symbol
  );

  if (!quotes || quotes.length === 0) {
    return null; // Genuine "not found" — return null so caller shows helpful message.
  }

  const best = quotes[0];
  return {
    ticker: best.symbol,
    name: best.shortname || best.longname || companyName,
    exchange: best.exchange || 'Unknown',
  };
}

/**
 * Fetch comprehensive financial data for a given ticker.
 */
export async function getFinancialData(ticker) {
  try {
    const [quote, summaryDetail, history] = await Promise.all([
      yahooFinance.quote(ticker),
      yahooFinance.quoteSummary(ticker, {
        // PERF-04: Removed 'earnings' and 'incomeStatementHistory' — neither
        // module's data is used anywhere in the return object. Fetching them
        // added unnecessary payload size and latency on every Yahoo call.
        modules: [
          'summaryProfile',
          'financialData',
          'defaultKeyStatistics',
        ],
      }),
      yahooFinance.chart(ticker, {
        period1: new Date(Date.now() - 180 * 86_400_000).toISOString().split('T')[0],
        interval: '1d',
      }).then((res) => res.quotes).catch(() => []),
    ]);

    const profile = summaryDetail?.summaryProfile || {};
    const financial = summaryDetail?.financialData || {};
    const keyStats = summaryDetail?.defaultKeyStatistics || {};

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
      historicalPrices: history.map((h) => ({
        date: h.date,
        close: h.close,
        volume: h.volume,
      })),
    };
  } catch (err) {
    console.error('Yahoo Finance data error:', err.message);
    throw new Error(`Failed to fetch financial data for ${ticker}: ${err.message}`);
  }
}
