import { Router } from 'express';
import { runResearchAgent } from '../agent/graph.js';
import {
  createSession,
  updateSessionCompanyInfo,
  completeSession,
  failSession,
  getSession,
  getSessionHistory,
  createStep,
  completeStep,
  failStep,
} from '../db/queries.js';
import { authenticateToken, optionalAuthenticateToken } from '../api/middleware.js';
import rateLimit from 'express-rate-limit';

const router = Router();

const researchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  message: { error: 'Too many research requests from this IP, please try again after 15 minutes' }
});

/**
 * POST /api/research
 * Start a new research session. Returns SSE stream of agent steps.
 */
router.post('/', researchLimiter, optionalAuthenticateToken, async (req, res) => {
  const { companyName, provider = 'groq' } = req.body;

  if (!companyName || typeof companyName !== 'string' || companyName.trim().length === 0) {
    return res.status(400).json({ error: 'companyName is required' });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  let session;
  try {
    // Create session in DB linked to user (if logged in, otherwise null)
    session = await createSession(req.user?.id || null, companyName.trim());

    // Send session ID to client
    sendSSE(res, {
      type: 'session',
      sessionId: session.id,
      companyName: companyName.trim(),
    });

    // Track step DB records for updating
    const stepRecords = {};

    // onStep callback — streams progress to client via SSE AND saves to DB
    const onStep = async (stepName, label, status, data = null) => {
      // Handle special stream chunks for the UI console
      if (data && data.chunk) {
        sendSSE(res, { type: 'stream', text: data.chunk });
        return; // don't save every chunk to DB
      }

      // Send to client immediately
      sendSSE(res, { type: 'step', step: stepName, label, status, data });

      // Save to DB
      try {
        if (status === 'running') {
          const stepRecord = await createStep(session.id, stepName, label);
          stepRecords[stepName] = stepRecord.id;
        } else if (status === 'completed' && stepRecords[stepName]) {
          await completeStep(stepRecords[stepName], data);
        } else if (status === 'failed' && stepRecords[stepName]) {
          await failStep(stepRecords[stepName]);
        }
      } catch (dbErr) {
        console.error('DB step tracking error:', dbErr.message);
        // Don't fail the research because of a DB step-tracking error
      }
    };

    // Run the agent
    const result = await runResearchAgent(companyName.trim(), session.id, onStep, provider);

    // Check for errors
    if (result.error) {
      await failSession(session.id, result.error);
      sendSSE(res, { type: 'error', message: result.error });
      sendSSE(res, { type: 'done' });
      res.end();
      return;
    }

    // Update session with company info
    if (result.companyInfo) {
      await updateSessionCompanyInfo(session.id, {
        ticker: result.companyInfo.ticker,
        sector: result.companyInfo.sector,
        industry: result.companyInfo.industry,
      });
    }

    // Complete the session with verdict
    await completeSession(session.id, {
      verdict: result.verdict?.verdict,
      confidence: result.verdict?.confidence,
      summary: result.verdict?.summary,
      financialData: result.financialData,
      researchContext: {
        companyInfo: result.companyInfo,
        companyAnalysis: result.companyAnalysis,
        riskAssessment: result.riskAssessment,
        verdict: result.verdict,
      },
    });

    // Send final verdict
    sendSSE(res, {
      type: 'verdict',
      verdict: result.verdict,
      companyInfo: result.companyInfo,
      financialData: result.financialData,
      companyAnalysis: result.companyAnalysis,
      riskAssessment: result.riskAssessment,
    });

    sendSSE(res, { type: 'done' });
    res.end();
  } catch (err) {
    console.error('Research error:', err);
    if (session?.id) {
      // BUG-14: Log DB errors instead of silently swallowing them. A failed
      // failSession call leaves the session permanently stuck in 'running' state.
      await failSession(session.id, err.message).catch((dbErr) => {
        console.error('Failed to mark session as failed in DB:', dbErr.message);
      });
    }
    sendSSE(res, { type: 'error', message: 'An unexpected error occurred during research.' });
    sendSSE(res, { type: 'done' });
    res.end();
  }
});

/**
 * GET /api/research/history
 * Get all past research sessions for user.
 */
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const history = await getSessionHistory(req.user.id, 30);
    res.json(history);
  } catch (err) {
    console.error('History fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch research history' });
  }
});

/**
 * GET /api/research/:id
 * Get a specific research session with all steps and chat messages.
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const session = await getSession(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Research session not found' });
    }
    res.json(session);
  } catch (err) {
    console.error('Session fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch research session' });
  }
});

/**
 * Send an SSE event to the client.
 */
function sendSSE(res, data) {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

export default router;
