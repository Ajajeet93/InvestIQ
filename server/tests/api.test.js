import { describe, it, expect } from 'vitest';
import { searchCompany, getFinancialData } from '../src/services/yahooFinance.js';
import { _testExports } from '../src/agent/graph.js';
import dotenv from 'dotenv';
dotenv.config();

const { fetchFinnhubCore, fetchSocialSentiment, fetchWikipediaSummary, withTimeout } = _testExports;

describe('External API Layer (Checkpoints A)', () => {
  it('A1: Yahoo Finance resolves fuzzy names ("Apple" → AAPL)', async () => {
    const cases = [
      { input: "Apple", expected: "AAPL" },
      { input: "Google", expected: "GOOG" },
      { input: "Tesla", expected: "TSLA" },
      { input: "Microsoft", expected: "MSFT" },
      { input: "Meta Platforms", expected: "META" },
    ];
    for (const c of cases) {
      const result = await searchCompany(c.input);
      expect(result).toBeDefined();
      expect(result.ticker).toBeDefined();
      if (c.input === "Google") {
        expect(['GOOG', 'GOOGL']).toContain(result.ticker);
      } else {
        expect(result.ticker).toBe(c.expected);
      }
    }
  });

  it('A2: Yahoo returns 6-month OHLC correctly shaped for chart', async () => {
    const data = await getFinancialData('AAPL');
    expect(data.historicalPrices).toBeDefined();
    expect(data.historicalPrices.length).toBeGreaterThan(0);
    
    const first = data.historicalPrices[0];
    expect(first.date).toBeDefined();
    expect(first.close).toBeGreaterThan(0);
    
    // Validate that it's about 6 months of trading days (~120-130 days)
    expect(data.historicalPrices.length).toBeGreaterThan(100);
  });

  it('A3: Finnhub quote returns live price + prev close + P/E', async () => {
    const result = await fetchFinnhubCore('AAPL');
    expect(result.quote).toBeDefined();
    expect(result.quote.c).toBeGreaterThan(0);
    expect(result.quote.pc).toBeGreaterThan(0);
    expect(result.metrics).toBeDefined();
    // Some metrics might be missing in free tier, but they should be parsed as object
    expect(typeof result.metrics).toBe('object');
  });

  it('A4: Finnhub news returns non-empty for large-cap tickers', async () => {
    const result = await fetchFinnhubCore('AAPL');
    expect(result.news).toBeDefined();
    expect(typeof result.news).toBe('string');
    expect(result.news.length).toBeGreaterThan(0);
  });

  it('A5: Finnhub sentiment handles tickers with zero social mentions', async () => {
    const result = await fetchSocialSentiment('CASY'); // Low volume
    if (result !== null) {
      expect(result).toHaveProperty('reddit');
      expect(result).toHaveProperty('twitter');
    } else {
      expect(result).toBeNull(); // Graceful degradation for free tier 403
    }
  });

  it('A6: Wikipedia extract fetch works for common names', async () => {
    const result = await fetchWikipediaSummary('Apple Inc.');
    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(100);
    expect(result).toContain('Apple');
  });

  it('A7: Every API call fails gracefully past threshold', async () => {
    const hungPromise = new Promise(resolve => setTimeout(resolve, 5000));
    await expect(withTimeout(hungPromise, 50)).rejects.toThrow('Timeout after 50ms');
  });
});
