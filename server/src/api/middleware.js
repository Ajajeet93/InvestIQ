import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_investiq_dev_only';

async function verifyToken(req) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"
  if (!token) return { token: null, error: null, user: null };

  try {
    const user = jwt.verify(token, JWT_SECRET);
    
    // DB Check for JWT Revocation via token_version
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
  const { token, error, user } = await verifyToken(req);
  console.log('Optional Auth:', { hasToken: !!token, error: error?.message, userId: user?.id });
  req.user = user || null;
  next();
}
