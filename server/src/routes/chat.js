import { Router } from 'express';
import { ChatGroq } from '@langchain/groq';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { addChatMessage, getChatHistory, getSession } from '../db/queries.js';

const router = Router();

/**
 * POST /api/research/:id/chat
 * Send a follow-up question about a completed research session.
 */
router.post('/:id/chat', async (req, res) => {
  const { id } = req.params;
  const { message } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'message is required' });
  }

  try {
    // Get the research session for context
    const session = await getSession(id);
    if (!session) {
      return res.status(404).json({ error: 'Research session not found' });
    }

    if (session.status !== 'completed') {
      return res.status(400).json({ error: 'Research session is not completed yet' });
    }

    // Save user message
    await addChatMessage(id, 'user', message.trim());

    // Build context from research
    const context = session.research_context || {};
    const chatHistory = await getChatHistory(id);
    const recentHistory = chatHistory.slice(-4);

    // Use LLM-generated target price if available, otherwise calculate a fallback
    const currentPrice = session.financial_data?.currentPrice || 0;
    const isInvest = context.verdict?.verdict?.toUpperCase() !== 'PASS' && context.verdict?.verdict?.toUpperCase() !== 'SELL';
    const fallbackTarget = isInvest ? (currentPrice * 1.1).toFixed(2) : (currentPrice * 0.9).toFixed(2);
    const targetPrice = context.verdict?.targetPrice || session.financial_data?.targetPrice || `$${fallbackTarget} (Fallback calculation)`;

    // Build the conversation for the LLM
    const systemPrompt = `You are an AI investment research assistant. You have just completed a detailed analysis of ${session.company_name} (${session.ticker}).

Here is the full research context:

COMPANY INFO:
${JSON.stringify(context.companyInfo, null, 2)}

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
${JSON.stringify(context.companyAnalysis, null, 2)}

RISK ASSESSMENT:
${JSON.stringify(context.riskAssessment, null, 2)}

INVESTMENT VERDICT: ${context.verdict?.verdict} (Confidence: ${context.verdict?.confidence}/100)
Summary: ${context.verdict?.summary}
Risks: ${JSON.stringify(context.verdict?.risks || [])}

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

    // Add chat history (last 4 messages for context window management and speed)
    for (const msg of recentHistory) {
      if (msg.role === 'user') {
        messages.push(new HumanMessage(msg.content));
      } else {
        // Use HumanMessage with a prefix for assistant messages to avoid issues
        messages.push(new HumanMessage(`[Previous assistant response]: ${msg.content}`));
      }
    }

    // Add current question
    messages.push(new HumanMessage(message.trim()));

    // Create a flag to track if client disconnects
    let isAborted = false;
    req.on('close', () => {
      isAborted = true;
    });

    // Get LLM response using Groq to avoid Google rate limits on large contexts
    const chatGroq = new ChatGroq({
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      apiKey: process.env.GROQ_API_KEY
    });

    const response = await chatGroq.invoke(messages);
    const reply = response.content;

    if (isAborted) {
      console.log('Client disconnected, ignoring LLM response.');
      return;
    }

    // Save assistant reply
    await addChatMessage(id, 'assistant', reply);

    res.json({ reply });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: 'Failed to process chat message: ' + (err.message || 'Unknown error') });
  }
});

/**
 * GET /api/research/:id/chat
 * Get chat history for a research session.
 */
router.get('/:id/chat', async (req, res) => {
  try {
    const messages = await getChatHistory(req.params.id);
    res.json(messages);
  } catch (err) {
    console.error('Chat history error:', err);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

export default router;
