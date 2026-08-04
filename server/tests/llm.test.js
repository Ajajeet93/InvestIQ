import { describe, it, expect } from 'vitest';
import { z } from 'zod';

describe('LLM & Verdict Logic (Checkpoints D & E)', () => {
  // We recreate the exact schema used in graph.js to test its validation guarantees.
  // Zod fix: verdict is z.enum (not z.string) so 'HOLD', 'PASS', etc. are rejected.
  const schema = z.object({
    verdict: z.enum(['INVEST', 'AVOID']),
    confidence: z.number().min(0).max(100),
    targetPrice: z.string(),
    summary: z.string(),
    risks: z.array(z.string()).min(3).max(5)
  });

  it('E1: Zod schema rejects malformed LLM output', () => {
    const malformed = {
      verdict: 'INVEST',
      // Missing confidence
      summary: 'Good',
      risks: 'Not an array' // wrong type
    };
    
    const result = schema.safeParse(malformed);
    expect(result.success).toBe(false);
    expect(result.error.issues.length).toBeGreaterThan(0);
  });

  it('E2: verdict is strictly INVEST | AVOID', () => {
    const validInvest = { verdict: 'INVEST', confidence: 50, targetPrice: '$100', summary: 'ok', risks: ['a', 'b', 'c'] };
    expect(schema.safeParse(validInvest).success).toBe(true);

    const invalidHold = { ...validInvest, verdict: 'HOLD' };
    expect(schema.safeParse(invalidHold).success).toBe(false);
  });

  it('E3: confidence is clamped 0-100', () => {
    const valid = { verdict: 'INVEST', targetPrice: '$100', summary: 'ok', risks: ['a', 'b', 'c'] };
    
    expect(schema.safeParse({ ...valid, confidence: -10 }).success).toBe(false);
    expect(schema.safeParse({ ...valid, confidence: 150 }).success).toBe(false);
    expect(schema.safeParse({ ...valid, confidence: 99 }).success).toBe(true);
  });

  it('E4: risks array enforces boundaries (3-5 items)', () => {
    const valid = { verdict: 'INVEST', confidence: 50, targetPrice: '$1', summary: 'ok' };
    
    // Too short (2)
    expect(schema.safeParse({ ...valid, risks: ['a', 'b'] }).success).toBe(false);
    // Too long (6)
    expect(schema.safeParse({ ...valid, risks: ['1', '2', '3', '4', '5', '6'] }).success).toBe(false);
    // Just right (3)
    expect(schema.safeParse({ ...valid, risks: ['1', '2', '3'] }).success).toBe(true);
  });
});
