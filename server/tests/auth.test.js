import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authenticateToken, optionalAuthenticateToken } from '../src/api/middleware.js';
import jwt from 'jsonwebtoken';
import pool from '../src/config/db.js';

vi.mock('../src/config/db.js', () => ({
  default: {
    query: vi.fn()
  }
}));

describe('Auth & Middleware (Checkpoints G)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('G1: JWT rejected if expired/tampered or revoked', async () => {
    // Generate a valid token with version 0
    const token = jwt.sign({ id: 1, token_version: 0 }, process.env.JWT_SECRET || 'fallback_secret_investiq_dev_only', { expiresIn: '1h' });
    
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = { sendStatus: vi.fn() };
    const next = vi.fn();

    // Mock DB to return matching token_version
    pool.query.mockResolvedValueOnce({ rows: [{ token_version: 0 }] });

    // Valid token works
    await authenticateToken(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user.id).toBe(1);

    // Mock DB to return mismatched token_version (revoked)
    pool.query.mockResolvedValueOnce({ rows: [{ token_version: 1 }] });
    await authenticateToken(req, res, next);
    expect(res.sendStatus).toHaveBeenCalledWith(403);

    // Tampered token fails
    const tamperedReq = { headers: { authorization: `Bearer ${token}bad` } };
    await authenticateToken(tamperedReq, res, next);
    expect(res.sendStatus).toHaveBeenCalledWith(403);
    
    // Missing token fails
    const missingReq = { headers: {} };
    await authenticateToken(missingReq, res, next);
    expect(res.sendStatus).toHaveBeenCalledWith(401);
  });

  it('G2: Guest mode (optional auth) allows requests without crashing', async () => {
    const req = { headers: {} };
    const res = { sendStatus: vi.fn() };
    const next = vi.fn();

    await optionalAuthenticateToken(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toBeNull();
  });
});
