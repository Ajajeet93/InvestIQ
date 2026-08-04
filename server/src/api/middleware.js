import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { JWT_SECRET } from '../config/constants.js';

async function verifyToken(req) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return { token: null, error: null, user: null };

  try {
    const user = jwt.verify(token, JWT_SECRET);

    // Validate token_version against DB to support instant server-side revocation.
    const dbUser = await pool.query('SELECT token_version FROM users WHERE id = $1', [user.id]);
    if (dbUser.rows.length === 0) {
      return { token, error: new Error('User not found'), user: null };
    }

    const currentVersion = dbUser.rows[0].token_version || 0;
    const tokenVersion = user.token_version || 0;

    if (currentVersion !== tokenVersion) {
      return { token, error: new Error('Token revoked (version mismatch)'), user: null };
    }

    return { token, error: null, user };
  } catch (err) {
    return { token, error: err, user: null };
  }
}

export async function authenticateToken(req, res, next) {
  const { token, error, user } = await verifyToken(req);
  if (!token) return res.sendStatus(401);
  if (error) return res.sendStatus(403);
  req.user = user;
  next();
}

export async function optionalAuthenticateToken(req, res, next) {
  const { user } = await verifyToken(req);
  req.user = user || null;
  next();
}
