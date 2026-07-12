import pool from '../config/db.js';

// ─── Research Sessions ─────────────────────────────────────────────

export async function createSession(userId, companyName) {
  const result = await pool.query(
    `INSERT INTO research_sessions (user_id, company_name, status)
     VALUES ($1, $2, 'running')
     RETURNING *`,
    [userId, companyName]
  );
  return result.rows[0];
}

export async function updateSessionCompanyInfo(sessionId, { ticker, sector, industry }) {
  await pool.query(
    `UPDATE research_sessions
     SET ticker = $2, sector = $3, industry = $4
     WHERE id = $1`,
    [sessionId, ticker, sector, industry]
  );
}

export async function completeSession(sessionId, { verdict, confidence, summary, financialData, researchContext }) {
  await pool.query(
    `UPDATE research_sessions
     SET verdict = $2, confidence = $3, summary = $4,
         financial_data = $5, research_context = $6,
         status = 'completed', completed_at = NOW()
     WHERE id = $1`,
    [sessionId, verdict, confidence, summary,
     JSON.stringify(financialData), JSON.stringify(researchContext)]
  );
}

export async function failSession(sessionId, errorMessage) {
  await pool.query(
    `UPDATE research_sessions
     SET status = 'failed', error_message = $2, completed_at = NOW()
     WHERE id = $1`,
    [sessionId, errorMessage]
  );
}

export async function getSession(sessionId) {
  const session = await pool.query(
    `SELECT * FROM research_sessions WHERE id = $1`,
    [sessionId]
  );
  if (session.rows.length === 0) return null;

  const steps = await pool.query(
    `SELECT * FROM research_steps WHERE session_id = $1 ORDER BY started_at`,
    [sessionId]
  );

  const messages = await pool.query(
    `SELECT * FROM chat_messages WHERE session_id = $1 ORDER BY created_at`,
    [sessionId]
  );

  return {
    ...session.rows[0],
    steps: steps.rows,
    chatMessages: messages.rows,
  };
}

export async function getSessionHistory(userId, limit = 20) {
  const result = await pool.query(
    `SELECT id, company_name, ticker, sector, verdict, confidence, summary, status, created_at, financial_data
     FROM research_sessions
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

// ─── Research Steps ─────────────────────────────────────────────────

export async function createStep(sessionId, stepName, stepLabel) {
  const result = await pool.query(
    `INSERT INTO research_steps (session_id, step_name, step_label, status)
     VALUES ($1, $2, $3, 'running')
     RETURNING *`,
    [sessionId, stepName, stepLabel]
  );
  return result.rows[0];
}

export async function completeStep(stepId, stepData) {
  await pool.query(
    `UPDATE research_steps
     SET status = 'completed', step_data = $2, completed_at = NOW()
     WHERE id = $1`,
    [stepId, JSON.stringify(stepData)]
  );
}

export async function failStep(stepId) {
  await pool.query(
    `UPDATE research_steps
     SET status = 'failed', completed_at = NOW()
     WHERE id = $1`,
    [stepId]
  );
}

// ─── Chat Messages ──────────────────────────────────────────────────

export async function addChatMessage(sessionId, role, content) {
  const result = await pool.query(
    `INSERT INTO chat_messages (session_id, role, content)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [sessionId, role, content]
  );
  return result.rows[0];
}

export async function getChatHistory(sessionId) {
  const result = await pool.query(
    `SELECT * FROM chat_messages WHERE session_id = $1 ORDER BY created_at`,
    [sessionId]
  );
  return result.rows;
}
