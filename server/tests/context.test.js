import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { _testExports } from '../src/agent/graph.js';
import axios from 'axios';

const { assembleContext, cache } = _testExports;

// Mock axios globally for these tests so we don't hit real APIs
vi.mock('axios');

describe('assembleContext (Checkpoints C)', () => {
  beforeEach(() => {
    cache.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('C2: One failing source does not kill the others', async () => {
    // Mock Finnhub to succeed, Wikipedia to fail
    axios.get.mockImplementation(async (url) => {
      if (url.includes('wikipedia')) throw new Error('Wiki is down');
      return { data: { metric: { peExclExtraTTM: 15 }, c: 100 } };
    });

    const context = await assembleContext('AAPL', 'Apple');
    
    // Core data still there
    expect(context._meta.failures).toContain('Wiki is down');
    expect(context.background).toBeNull();
    // But other data exists
    expect(context.quote).toBeDefined();
  });

  it('C3 & C4: Failed source produces clean failure and handles null safely', async () => {
    // Mock everything to fail
    axios.get.mockRejectedValue(new Error('Network error'));
    
    // In actual implementation, Yahoo Finance uses the yahoo-finance2 library, 
    // which we would also mock if we wanted to fail it cleanly. 
    // For now we just test that assembleContext handles missing data gracefully.
    
    const context = await assembleContext('INVALID', 'Invalid');
    
    expect(context._meta.failures.length).toBeGreaterThan(0);
    // Everything should be null/empty, not undefined
    expect(context.quote).toBeNull();
    expect(context.news).toBe('');
    expect(context.socialSentiment).toBeNull();
  });
});
