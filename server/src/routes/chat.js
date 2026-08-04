import { Router } from 'express';
import { ChatGroq } from '@langchain/groq';
import { HumanMessage, SystemMessage, AIMessage } from '@langchain/core/messages';
import { addChatMessage, getChatHistory, getSession } from '../db/queries.js';
import { optionalAuthenticateToken } from '../api/middleware.js';

const router = Router();

const chatGroq = new ChatGroq({
  model: 'llama-3.3-70b-versatile',
  temperature: 0.3,
  apiKey: process.env.GROQ_API_KEY,
});

const truncate = (value, maxLen = 2000) => {
  const str = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  return str.length > maxLen ? str.slice(0, maxLen) + '\n[... truncated ...]' : str;
};

/**
 * POST /api/research/:id/chat
 * Send a follow-up question about a completed research session.
 * Guests can chat on sessions they created (user_id = null).
 * Authenticated users are verified to own the session.
 */
router.post('/:id/chat', optionalAuthenticateToken, async (req, res) => {
  const { id } = req.params;
  const { message } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'message is required' });
  }

  try {
    const session = await getSession(id);
    if (!session) {
      return res.status(404).json({ error: 'Research session not found' });
    }

    if (req.user && session.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (!req.user && session.user_id !== null) {
      return res.status(403).json({ error: 'Authentication required to access this session' });
    }

    if (session.status !== 'completed') {
      return res.status(400).json({ error: 'Research session is not completed yet' });
    }

    await addChatMessage(id, 'user', message.trim());

    const context = session.research_context || {};
    const chatHistory = await getChatHistory(id);
    const recentHistory = chatHistory.slice(-4);

    const currentPrice = session.financial_data?.currentPrice || 0;
    const isInvest = context.verdict?.verdict?.toUpperCase() === 'INVEST';
    const fallbackTarget = isInvest ? (currentPrice * 1.1).toFixed(2) : (currentPrice * 0.9).toFixed(2);
    const targetPrice = context.verdict?.targetPrice || session.financial_data?.targetPrice || `$${fallbackTarget} (Fallback calculation)`;

    const systemPrompt = `You are an AI investment research assistant. You have just completed a detailed analysis of ${session.company_name} (${session.ticker}).

Here is the full research context:

COMPANY INFO:
${truncate(context.companyInfo, 500)}

FINANCIAL DATA (key metrics):
- Current Price: $${currentPrice}
- Target Price: ${targetPrice} (Predicted range for the next 6-12 months based on momentum, financials, and company analysis)
- 52-Week High: $${session.financial_data?.fiftyTwoWeekHigh || 'N/A'}
- 52-Week Low: $${session.financial_data?.fiftyTwoWeekLow || 'N/A'}
- Day High: $${session.financial_data?.dayHigh || 'N/A'}
- Day Low: $${session.financial_data?.dayLow || 'N/A'}
- Open: $${session.financial_data?.open || 'N/A'}
- Previous Close: $${session.financial_data?.prevClose || 'N/A'}
- Market Cap: $${session.financial_data?.marketCap}
- P/E Ratio: ${session.financial_data?.peRatio}
- Revenue Growth: ${session.financial_data?.revenueGrowth ? (session.financial_data.revenueGrowth * 100).toFixed(1) + '%' : 'N/A'}
- Profit Margins: ${session.financial_data?.profitMargins ? (session.financial_data.profitMargins * 100).toFixed(1) + '%' : 'N/A'}
- Debt-to-Equity: ${session.financial_data?.debtToEquity}
- Free Cash Flow: $${session.financial_data?.freeCashflow}

COMPANY ANALYSIS:
${truncate(context.companyAnalysis, 3000)}

RISK ASSESSMENT:
${truncate(context.riskAssessment, 1000)}

INVESTMENT VERDICT: ${context.verdict?.verdict} (Confidence: ${context.verdict?.confidence}/100)
Summary: ${truncate(context.verdict?.summary, 500)}
Risks: ${truncate(context.verdict?.risks || [], 500)}

ADDITIONAL INFO:
- CEO: ${context.verdict?.ceo}
- Founded: ${context.verdict?.founded}
- Headquarters: ${context.verdict?.headquarters}
- Niche: ${context.verdict?.niche}

CONVERSATION HISTORY (for context on follow-up questions):
${recentHistory.map(m => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content}`).join('\n')}

Answer the user's follow-up questions based on this research. BE EXTREMELY CONCISE. Provide short, punchy answers (2-3 sentences max). Do not write long paragraphs. Cite data directly and immediately get to the point.

If the user asks about something not covered in the research context above, say so honestly rather than fabricating data.`;

    const messages = [new SystemMessage(systemPrompt)];

    for (const msg of recentHistory) {
      messages.push(
        msg.role === 'user' ? new HumanMessage(msg.content) : new AIMessage(msg.content)
      );
    }

    messages.push(new HumanMessage(message.trim()));

    let isAborted = false;
    req.on('close', () => { isAborted = true; });

    const response = await chatGroq.invoke(messages);
    const reply = response.content;

    // Always persist the reply even if the client disconnected, to avoid leaving
    // an orphaned user message with no paired response in the conversation history.
    await addChatMessage(id, 'assistant', reply);

    if (isAborted) {
      console.log('Client disconnected, response saved to DB but not sent.');
      return;
    }

    res.json({ reply });
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(500).json({ error: 'Failed to process chat message: ' + (err.message || 'Unknown error') });
  }
});

/**
 * GET /api/research/:id/chat
 * Get chat history for a research session.
 */
router.get('/:id/chat', optionalAuthenticateToken, async (req, res) => {
  try {
    const session = await getSession(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Research session not found' });
    }

    if (req.user && session.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (!req.user && session.user_id !== null) {
      return res.status(403).json({ error: 'Authentication required to access this session' });
    }

    const messages = await getChatHistory(req.params.id);
    res.json(messages);
  } catch (err) {
    console.error('Chat history error:', err.message);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

export default router;
