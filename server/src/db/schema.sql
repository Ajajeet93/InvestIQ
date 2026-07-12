-- InvestIQ Database Schema
-- Run this file to initialize the database tables

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255),
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  token_version INTEGER DEFAULT 0,
  created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Research sessions table
CREATE TABLE IF NOT EXISTS research_sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  company_name    VARCHAR(255) NOT NULL,
  ticker          VARCHAR(20),
  sector          VARCHAR(100),
  industry        VARCHAR(150),
  verdict         VARCHAR(10),
  confidence      INTEGER,
  summary         TEXT,
  financial_data  JSONB,
  research_context JSONB,
  status          VARCHAR(20) DEFAULT 'pending',
  error_message   TEXT,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at    TIMESTAMP WITH TIME ZONE,
  CONSTRAINT chk_status CHECK (status IN ('pending','running','completed','failed')),
  CONSTRAINT chk_confidence CHECK (confidence BETWEEN 0 AND 100)
);

-- Agent steps (for thinking visualization + replay)
CREATE TABLE IF NOT EXISTS research_steps (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id    UUID REFERENCES research_sessions(id) ON DELETE CASCADE,
  step_name     VARCHAR(50) NOT NULL,
  step_label    VARCHAR(200) NOT NULL,
  step_data     JSONB,
  status        VARCHAR(20) DEFAULT 'running',
  started_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at  TIMESTAMP WITH TIME ZONE
);

-- Follow-up chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID REFERENCES research_sessions(id) ON DELETE CASCADE,
  role        VARCHAR(10) NOT NULL,
  content     TEXT NOT NULL,
  created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT chk_role CHECK (role IN ('user','assistant'))
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sessions_user ON research_sessions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_created ON research_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON research_sessions(status);
CREATE INDEX IF NOT EXISTS idx_steps_session ON research_steps(session_id, started_at);
CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_messages(session_id, created_at);
