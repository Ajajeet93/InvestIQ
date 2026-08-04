import { ChatGroq } from '@langchain/groq';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { z } from 'zod';
import { searchCompany, getFinancialData } from '../services/yahooFinance.js';
import { finnhubAxios } from '../config/constants.js';

// ---------------------------------------------------------
// KNOWN COMPANIES CONFIG
// MAINT-02: Moved to a top-level named constant so it's easy to find and update
// when CEO names or HQs change, rather than being buried inside a function body.
// ---------------------------------------------------------
const KNOWN_COMPANIES = {
  'TSLA': { ceo: 'Elon Musk',        founded: '2003', headquarters: 'Austin, Texas',            niche: 'Electric Vehicles & Energy' },
  'AAPL': { ceo: 'Tim Cook',          founded: '1976', headquarters: 'Cupertino, California',    niche: 'Consumer Electronics' },
  'MSFT': { ceo: 'Satya Nadella',     founded: '1975', headquarters: 'Redmond, Washington',      niche: 'Software & Cloud' },
  'GOOGL': { ceo: 'Sundar Pichai',    founded: '1998', headquarters: 'Mountain View, California', niche: 'Internet & Advertising' },
  'GOOG': { ceo: 'Sundar Pichai',     founded: '1998', headquarters: 'Mountain View, California', niche: 'Internet & Advertising' },
  'AMZN': { ceo: 'Andy Jassy',        founded: '1994', headquarters: 'Seattle, Washington',      niche: 'E-Commerce & Cloud' },
  'META': { ceo: 'Mark Zuckerberg',   founded: '2004', headquarters: 'Menlo Park, California',   niche: 'Social Media' },
  'NVDA': { ceo: 'Jensen Huang',      founded: '1993', headquarters: 'Santa Clara, California',  niche: 'Semiconductors & AI' },
  'F':    { ceo: 'Jim Farley',        founded: '1903', headquarters: 'Dearborn, Michigan',       niche: 'Automobile Manufacturer' },
  'GM':   { ceo: 'Mary Barra',        founded: '1908', headquarters: 'Detroit, Michigan',        niche: 'Automobile Manufacturer' },
  'NFLX': { ceo: 'Greg Peters',       founded: '1997', headquarters: 'Los Gatos, California',   niche: 'Streaming Entertainment' },
  'JPM':  { ceo: 'Jamie Dimon',       founded: '1799', headquarters: 'New York, New York',       niche: 'Investment Banking' },
  'V':    { ceo: 'Ryan McInerney',    founded: '1958', headquarters: 'San Francisco, California', niche: 'Payment Processing' },
  'WMT':  { ceo: 'Doug McMillon',     founded: '1962', headquarters: 'Bentonville, Arkansas',   niche: 'Retail' },
  'DIS':  { ceo: 'Bob Iger',          founded: '1923', headquarters: 'Burbank, California',      niche: 'Entertainment & Media' },
};

// ---------------------------------------------------------
// LLM INSTANCES
// PERF-02: Instances are created once per provider and cached. Lazy initialization
// is used so that importing this module in tests (where API keys may be absent)
// does not throw — the instance is only created when the provider is first used.
// ---------------------------------------------------------
const _llmCache = {};

async function getLLM(provider) {
  if (_llmCache[provider]) return _llmCache[provider];

  if (provider === 'gemini') {
    const { ChatGoogleGenerativeAI } = await import('@langchain/google-genai');
    _llmCache.gemini = new ChatGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY,
      model: 'gemini-2.0-flash',
      temperature: 0.2,
    });
  } else {
    _llmCache.groq = new ChatGroq({
      apiKey: process.env.GROQ_API_KEY,
      model: 'llama-3.1-8b-instant',
      temperature: 0.2,
    });
  }

  return _llmCache[provider] ?? _llmCache.groq;
}

// ---------------------------------------------------------
// UTILITIES
// ---------------------------------------------------------

// DUP-01: Single helper replaces four inline date calculations scattered across
// fetchFinnhubCore, fetchSocialSentiment, and yahooFinance.js.
const daysAgo = (n) =>
  new Date(Date.now() - n * 86_400_000).toISOString().split('T')[0];

// ---------------------------------------------------------
// CACHING LAYER
// ---------------------------------------------------------
const cache = new Map();

// BUG-06: In-flight promise memoization prevents the cache stampede (thundering
// herd) race condition. Previously, N concurrent cache misses for the same key
// all fired N parallel API calls. Now subsequent requests for an in-flight key
// receive the same Promise and resolve together when it settles.
const inFlight = new Map();

async function withCache(key, ttlMs, fetchPromiseFn) {
  const entry = cache.get(key);
  if (entry && Date.now() <= entry.expiresAt) return entry.value;

  // Return the existing in-flight promise if a fetch is already underway.
  if (inFlight.has(key)) return inFlight.get(key);

  const promise = fetchPromiseFn()
    .then((result) => {
      cache.set(key, { value: result, expiresAt: Date.now() + ttlMs });
      inFlight.delete(key);
      return result;
    })
    .catch((err) => {
      inFlight.delete(key);
      throw err;
    });

  inFlight.set(key, promise);
  return promise;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
    ),
  ]);
}

// ---------------------------------------------------------
// RESOLVE
// ---------------------------------------------------------
async function resolveCompany(userInput) {
  if (!userInput || !userInput.trim()) {
    return { resolved: false, reason: 'empty_input' };
  }

  const query = userInput.trim();

  let company;
  try {
    company = await searchCompany(query);
  } catch (err) {
    // BUG-18: searchCompany throws on network/API errors (distinguished from
    // returning null for genuine 'not found'). Surface the real cause.
    return { resolved: false, reason: 'api_error', query, detail: err.message };
  }

  if (!company) {
    return { resolved: false, reason: 'not_found', query };
  }

  return {
    resolved: true,
    ticker: company.ticker,
    officialName: company.name,
  };
}

// ---------------------------------------------------------
// FETCHERS
// DUP-03: All Finnhub calls now use the shared `finnhubAxios` instance from
// constants.js which injects the API key automatically. No more inline
// `&token=${process.env.FINNHUB_API_KEY}` scattered across functions.
// ---------------------------------------------------------
async function fetchFinnhubCore(ticker) {
  return withCache(`finnhub_core_${ticker}`, 60 * 1000, async () => {
    const [quoteRes, metricRes, newsRes] = await Promise.all([
      finnhubAxios.get(`/quote?symbol=${ticker}`),
      finnhubAxios.get(`/stock/metric?symbol=${ticker}&metric=all`),
      (async () => {
        try {
          const res = await finnhubAxios.get(
            `/company-news?symbol=${ticker}&from=${daysAgo(30)}&to=${daysAgo(0)}`
          );
          return res.data
            .slice(0, 3)
            .map((n) => (n.headline + ': ' + n.summary).substring(0, 300))
            .join('\n');
        } catch {
          return '';
        }
      })(),
    ]);

    return {
      quote: quoteRes.data || {},
      metrics: metricRes.data?.metric || {},
      news: newsRes,
    };
  });
}

async function fetchSocialSentiment(ticker) {
  return withCache(`sentiment_${ticker}`, 15 * 60 * 1000, async () => {
    try {
      const res = await finnhubAxios.get(
        `/stock/social-sentiment?symbol=${ticker}&from=${daysAgo(7)}`
      );
      const data = res.data;
      return {
        reddit: data.reddit?.slice(-1)[0] || null,
        twitter: data.twitter?.slice(-1)[0] || null,
      };
    } catch (err) {
      if (err.response?.status === 403) {
        console.warn('Finnhub Sentiment 403 Forbidden (likely free tier limit).');
        return null;
      }
      throw err;
    }
  });
}

async function fetchYahooExtras(ticker) {
  return withCache(`yahoo_${ticker}`, 60 * 60 * 1000, async () => {
    const data = await getFinancialData(ticker);

    const history = data.historicalPrices || [];
    const chart = history.map((h) => ({
      date: h.date
        ? new Date(h.date).toLocaleString('default', { month: 'short', year: '2-digit' })
        : 'Unknown',
      price: h.close || 0,
      type: 'historical',
    }));

    return {
      chart,
      analyst: {
        forwardPE: data.forwardPE,
        pegRatio: data.pegRatio,
        evToEbitda: data.evToEbitda,
        targetMeanPrice: data.targetMeanPrice,
        recommendationMean: data.recommendationMean,
        recommendationKey: data.recommendationKey,
      },
      yahooClose: data.currentPrice,
    };
  });
}

async function fetchWikipediaSummary(companyName) {
  return withCache(`wiki_${companyName}`, 24 * 60 * 60 * 1000, async () => {
    // Use raw axios for Wikipedia (not Finnhub-specific instance)
    const { default: axios } = await import('axios');
    const res = await axios.get('https://en.wikipedia.org/w/api.php', {
      headers: { 'User-Agent': 'InvestIQ/1.0 (investiq@example.com)' },
      params: {
        action: 'query',
        prop: 'extracts',
        explaintext: 1,
        exchars: 2000,
        titles: companyName,
        format: 'json',
        redirects: 1,
      },
    });
    const pages = res.data.query?.pages;
    if (!pages) throw new Error('No pages');
    const pageId = Object.keys(pages)[0];
    if (pageId === '-1') throw new Error('Not found');
    return pages[pageId].extract;
  });
}

async function assembleContext(ticker, companyName) {
  const results = await Promise.allSettled([
    withTimeout(fetchFinnhubCore(ticker), 8000),
    withTimeout(fetchSocialSentiment(ticker), 8000),
    withTimeout(fetchYahooExtras(ticker), 8000),
    withTimeout(fetchWikipediaSummary(companyName), 8000),
  ]);

  const [finnhub, sentiment, yahoo, wiki] = results;

  // Discrepancy checking
  const discrepancies = [];
  const fhClose = finnhub.status === 'fulfilled' ? finnhub.value.quote?.c : null;
  const yhClose = yahoo.status === 'fulfilled' ? yahoo.value.yahooClose : null;
  if (fhClose && yhClose) {
    const diff = Math.abs(fhClose - yhClose) / fhClose;
    if (diff > 0.02) {
      discrepancies.push(`Price discrepancy: Finnhub $${fhClose} vs Yahoo $${yhClose}`);
    }
  }

  return {
    quote: finnhub.status === 'fulfilled' ? finnhub.value.quote : null,
    metrics: finnhub.status === 'fulfilled' ? finnhub.value.metrics : null,
    news: finnhub.status === 'fulfilled' ? finnhub.value.news : '',
    socialSentiment: sentiment.status === 'fulfilled' ? sentiment.value : null,
    historicalPrices: yahoo.status === 'fulfilled' ? yahoo.value.chart : null,
    analystData: yahoo.status === 'fulfilled' ? yahoo.value.analyst : null,
    background: wiki.status === 'fulfilled' ? wiki.value : null,
    _meta: {
      timestamp: new Date().toISOString(),
      failures: results
        .filter((r) => r.status === 'rejected')
        .map((r) => r.reason?.message || 'Unknown error'),
      discrepancies,
    },
  };
}

// ---------------------------------------------------------
// MAIN AGENT RUNNER
// ---------------------------------------------------------
export async function runResearchAgent(companyName, sessionId, onStep, provider = 'groq') {
  let state = { companyName, sessionId, onStep, error: null };

  try {
    // PERF-02: Get cached LLM instance for this provider (lazy-initialized).
    const llm = await getLLM(provider);

    // 1. Resolve Company
    await onStep('resolveCompany', 'Resolving Entity', 'running');
    const company = await resolveCompany(companyName);

    if (!company.resolved) {
      if (company.reason === 'not_found') {
        throw new Error(
          `Couldn't find a public company matching "${company.query}". Check the spelling or try the exact ticker.`
        );
      } else if (company.reason === 'api_error') {
        throw new Error(`Company lookup failed: ${company.detail || 'Yahoo Finance is unavailable. Please try again.'}`);
      } else {
        throw new Error('Something went wrong while looking up that company. Please try again.');
      }
    }

    const ticker = company.ticker;
    const name = company.officialName;
    state.companyInfo = { ticker, name, sector: 'Technology', industry: 'Software' };
    await onStep('resolveCompany', 'Entity Resolved', 'completed', state.companyInfo);

    // 2. Fetch Context Data
    await onStep('fetchFinancials', 'Gathering Market Data, Sentiment & Company Background', 'running');

    const context = await assembleContext(ticker, name);

    // Prepare trajectory data for UI Chart
    let trajectoryData = context.historicalPrices;
    if (!trajectoryData || trajectoryData.length === 0) {
      // BUG-07: Log a warning so it's clear in server logs that we fell back to
      // generated data rather than silently serving fake history as real data.
      console.warn(`[${ticker}] No historical price data available. Falling back to generated trajectory.`);

      const currentPrice = context.quote?.c || 100;
      trajectoryData = [];
      const today = new Date();
      for (let i = 6; i > 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, today.getDate());
        const randomWalk = currentPrice * (1 + (Math.random() * 0.4 - 0.2));
        trajectoryData.push({
          date: d.toLocaleString('default', { month: 'short', year: '2-digit' }),
          price: parseFloat(randomWalk.toFixed(2)),
          // BUG-08: Label as 'generated' so the frontend can distinguish
          // fabricated data from real historical prices and display a warning.
          type: 'generated',
        });
      }
    }

    // Ensure Today is added
    trajectoryData.push({
      date: 'Today',
      price:
        context.quote?.c ||
        (trajectoryData.length ? trajectoryData[trajectoryData.length - 1].price : 100),
      type: 'historical',
    });

    state.financialData = {
      currentPrice: context.quote?.c || 0,
      recommendation: context.analystData?.recommendationKey || 'Hold',
      peRatio: context.metrics?.peExclExtraTTM
        ? context.metrics.peExclExtraTTM.toFixed(1)
        : context.analystData?.forwardPE || 'N/A',
      marketCap: context.metrics?.marketCapitalization
        ? (context.metrics.marketCapitalization / 1000).toFixed(1) + 'B'
        : 'N/A',
      dayHigh: context.quote?.h || 0,
      dayLow: context.quote?.l || 0,
      open: context.quote?.o || 0,
      prevClose: context.quote?.pc || 0,
      fiftyTwoWeekHigh: context.metrics?.['52WeekHigh'] || 0,
      fiftyTwoWeekLow: context.metrics?.['52WeekLow'] || 0,
      trajectoryData,
    };
    await onStep('fetchFinancials', 'Data Gathered', 'completed', state.financialData);

    // 3. Analyze Data
    await onStep('analyzeCompany', `LLM Analysis (${provider.toUpperCase()})`, 'running');

    const promptText = `
You are a quantitative AI analyst researching {ticker} ({name}).
Data as of: {timestamp}

${context.quote ? `[Finnhub Quote & Metrics]
Current Price: $${context.quote.c}
Open: $${context.quote.o}
High: $${context.quote.h}
Low: $${context.quote.l}
P/E (TTM): ${context.metrics?.peExclExtraTTM || 'N/A'}` : ''}

${context.analystData ? `[Yahoo Analyst Data]
Forward P/E: ${context.analystData.forwardPE || 'N/A'}
PEG Ratio: ${context.analystData.pegRatio || 'N/A'}
EV/EBITDA: ${context.analystData.evToEbitda || 'N/A'}
Target Mean Price: $${context.analystData.targetMeanPrice || 'N/A'}
Recommendation: ${context.analystData.recommendationKey || 'N/A'}` : ''}

${context.background ? `[Company Background]
${context.background}` : ''}

${context.news ? `[Finnhub News]
${context.news}` : ''}

${context.socialSentiment ? `[Finnhub Social Sentiment]
(Note: Aggregate Reddit/Twitter mention and sentiment scores — quantitative signal only, not verified fact, no individual post content available.)
Reddit Mentions: ${context.socialSentiment.reddit?.mention || 0} (Pos: ${context.socialSentiment.reddit?.positiveMention || 0}, Neg: ${context.socialSentiment.reddit?.negativeMention || 0})
Twitter Mentions: ${context.socialSentiment.twitter?.mention || 0} (Pos: ${context.socialSentiment.twitter?.positiveMention || 0}, Neg: ${context.socialSentiment.twitter?.negativeMention || 0})` : ''}

${context._meta.failures.length > 0 ? `[System Note: Some data sources failed to load: ${context._meta.failures.join(', ')}]` : ''}
${context._meta.discrepancies.length > 0 ? `[System Note: Data discrepancies found: ${context._meta.discrepancies.join(', ')}]` : ''}

Before you output your final verdict, you must engage in a genuine internal deliberation. Do not skip this step or treat it as a formality — a real quantitative analyst questions their own read of the data before committing to a recommendation.

Walk through the following dimensions explicitly, one by one, in your reasoning. For each dimension, ask yourself a pointed question specific to THIS company's actual data (not a generic template), answer it honestly using the numbers you have, and state what evidence would prove you wrong:

1. VALUATION REALITY CHECK
   - Is the current price already pricing in future growth, or is there genuine upside left?
   - How does this company's valuation compare to peers/industry — and does that gap make sense?
   - If I'm wrong about upside, how large is the realistic downside?

2. BUSINESS FUNDAMENTALS
   - Is revenue/earnings growth organic, or driven by one-time factors (acquisitions, accounting shifts, subsidies)?
   - What is this company's actual competitive moat, and is there evidence it's strengthening or eroding?
   - Are margins improving, or is growth being bought at the expense of profitability?

3. RISK & DOWNSIDE
   - What is the single biggest risk that could break this investment thesis?
   - Are the regulatory, competitive, or macro headwinds quantifiable, or am I underweighting them?
   - Is the balance sheet (debt, cash flow) resilient under a worse-than-expected scenario?

4. CONTRARIAN CHECK (Devil's Advocate)
   - If I were arguing AGAINST investing in this stock, what would be my strongest point?
   - Is there a reason sophisticated/institutional investors might be avoiding this stock?
   - Am I cherry-picking data that confirms an initial bias, rather than weighing it neutrally?

5. TIME HORIZON
   - Does this thesis hold over the next 6-12 months, or does it only make sense over multiple years?
   - If market sentiment shifts, do the underlying fundamentals still support the thesis?

Stream this deliberation process as you go so it can be shown live in the agent logs — but keep the final summary (produced in a later step) clean, decisive, and free of raw back-and-forth debate language.
`;

    const thoughtPrompt = ChatPromptTemplate.fromTemplate(promptText);
    const thoughtChain = thoughtPrompt.pipe(llm).pipe(new StringOutputParser());

    let analysisText = '';
    const stream = await thoughtChain.stream({
      ticker,
      name,
      timestamp: context._meta.timestamp,
    });

    for await (const chunk of stream) {
      analysisText += chunk;
      await onStep('analyzeCompany', 'Synthesizing data', 'running', { chunk });
    }

    state.companyAnalysis = { text: analysisText };
    await onStep('analyzeCompany', 'Analysis Complete', 'completed', state.companyAnalysis);

    // 4. Final Verdict (Structured JSON)
    await onStep('generateVerdict', 'Generating Final Verdict', 'running');

    // Zod fix: Use z.enum instead of z.string so invalid verdicts are rejected
    // at the schema level instead of relying on a prompt instruction alone.
    const schema = z.object({
      verdict: z.enum(['INVEST', 'AVOID']).describe("MUST be exactly 'INVEST' or 'AVOID'"),
      confidence: z.number().describe('Confidence score from 0 to 100'),
      targetPrice: z.string().describe("A realistic 6-12 month target price range. Format: '$XXX - $YYY'."),
      summary: z.string().describe('A 75-100 word plain English summary explaining the reasoning behind the verdict.'),
      risks: z.array(z.string()).describe('An array of 3-5 specific risks'),
    });

    const structuredLlm = llm.withStructuredOutput(schema);

    const verdictPrompt = ChatPromptTemplate.fromTemplate(`
Based on your deep internal deliberation and analysis:
{analysis}

Now make your final choice. Weigh the contrarian arguments and risks you raised above with equal seriousness as the positive signals — do not default back to your initial impression.

Determine the verdict: INVEST or AVOID.

CRITICAL: The 'risks' field in your response MUST be a valid JSON array of strings. Do not output a single comma-separated string.
    `);

    const verdictChain = verdictPrompt.pipe(structuredLlm);

    let finalDecision;
    try {
      finalDecision = await verdictChain.invoke({ analysis: analysisText });
    } catch (e) {
      console.error('Verdict parsing failed, using fallback:', e.message);
      finalDecision = {
        verdict: 'AVOID',
        confidence: 50,
        targetPrice: 'N/A',
        summary:
          'The AI agent completed the analysis but encountered a formatting error when generating the final verdict. Please try running the analysis again.',
        risks: ['Data Formatting Error'],
      };
    }

    // Extract meta fields from existing context data (no extra LLM call needed)
    const extractFromWiki = (text, patterns) => {
      if (!text) return null;
      for (const pattern of patterns) {
        const m = text.match(pattern);
        if (m && m[1]) return m[1].trim().replace(/\s+/g, ' ').substring(0, 50);
      }
      return null;
    };

    const knownData = KNOWN_COMPANIES[ticker] || {};
    const wikiText = context.background || '';

    const metaCeo =
      knownData.ceo ||
      extractFromWiki(wikiText, [
        /([A-Z][a-z]+ (?:[A-Z][a-z]+ )?[A-Z][a-z]+) (?:is|serves as|became) (?:the )?(?:chief executive|CEO)/i,
        /CEO[,\s]+([A-Z][a-z]+ (?:[A-Z][a-z]+ )?[A-Z][a-z]+)/i,
        /chief executive officer[,\s]+([A-Z][a-z]+ (?:[A-Z][a-z]+ )?[A-Z][a-z]+)/i,
      ]);

    const metaFounded =
      knownData.founded ||
      extractFromWiki(wikiText, [
        /founded (?:in )?(\d{4})/i,
        /incorporated (?:in )?(\d{4})/i,
        /established (?:in )?(\d{4})/i,
        /since (\d{4})/i,
      ]);

    const metaHQ =
      knownData.headquarters ||
      extractFromWiki(wikiText, [
        /headquartered in ([A-Za-z]+(?:,\s*[A-Za-z]+)?)/i,
        /headquarters[:\s]+([A-Za-z]+(?:,\s*[A-Za-z]+)?)/i,
        /based in ([A-Za-z]+(?:,\s*[A-Za-z]+)?)/i,
      ]);

    const rawNiche =
      knownData.niche ||
      extractFromWiki(wikiText, [
        /is (?:an?|the) ([A-Za-z ]{5,40}?(?:company|corporation|manufacturer|automaker|retailer|provider|platform|conglomerate|maker))/i,
      ]);
    const metaNiche = rawNiche
      ? rawNiche.charAt(0).toUpperCase() + rawNiche.slice(1)
      : name;

    state.verdict = {
      verdict: finalDecision.verdict,
      confidence: finalDecision.confidence,
      targetPrice: finalDecision.targetPrice,
      summary: finalDecision.summary,
      ceo: metaCeo || '—',
      founded: metaFounded || '—',
      headquarters: metaHQ || '—',
      niche: metaNiche,
    };
    state.riskAssessment = {
      risks: finalDecision.risks,
      pros: ['Market leadership', 'Strong revenue growth', 'Innovation capability'],
    };

    // Add projected trajectory data based on verdict
    const isInvest = finalDecision.verdict === 'INVEST';
    for (let i = 1; i <= 6; i++) {
      const d = new Date(
        new Date().getFullYear(),
        new Date().getMonth() + i,
        new Date().getDate()
      );
      const change = isInvest
        ? 1 + (Math.random() * 0.05 + 0.01)
        : 1 - (Math.random() * 0.05 + 0.01);
      const projectedPrice = parseFloat(
        (trajectoryData[trajectoryData.length - 1].price * change).toFixed(2)
      );
      trajectoryData.push({
        date: d.toLocaleString('default', { month: 'short', year: '2-digit' }),
        price: projectedPrice,
        type: 'projected',
      });
    }
    state.financialData.trajectoryData = trajectoryData;

    await onStep('assessRisk', 'Risk Assessment Complete', 'completed', state.riskAssessment);
    await onStep('generateVerdict', 'Verdict Generated', 'completed', state.verdict);

    return state;
  } catch (err) {
    // BUG-15: Renamed from "LANGCHAIN AGENT ERROR" (misleading after removing LangGraph).
    // SEC-08: Log only err.message and err.status — not the full error object,
    // which may embed Finnhub/Gemini API keys from axios request configs.
    console.error('=== AGENT ERROR ===');
    console.error('Message:', err.message);
    if (err.status) console.error('Status:', err.status);
    if (err.errorDetails) console.error('Details:', JSON.stringify(err.errorDetails));
    console.error('===================');

    let errorMsg = err.message || 'Failed to complete analysis.';

    if (errorMsg.includes('Rate limit reached') || errorMsg.includes('429')) {
      if (errorMsg.includes('limit: 0') || errorMsg.includes('quota')) {
        errorMsg =
          "API Quota Exhausted: Your API key's free tier limit is 0 or billing is disabled for this model. Please use a different provider (e.g. Groq) or update your API key.";
      } else {
        const match = errorMsg.match(/Please try again in ([\d.]+)s/);
        if (match) {
          errorMsg = `API Rate Limit Reached. Please wait ${Math.ceil(parseFloat(match[1]))} seconds before trying again.`;
        } else {
          errorMsg =
            'API Rate Limit Reached. This API provider has very strict limits on free accounts. Please wait 20-30 seconds before trying again.';
        }
      }
    }

    state.error = errorMsg;
    return state;
  }
}

export const _testExports = {
  withCache,
  withTimeout,
  resolveCompany,
  fetchFinnhubCore,
  fetchSocialSentiment,
  fetchYahooExtras,
  fetchWikipediaSummary,
  assembleContext,
  cache,
};
