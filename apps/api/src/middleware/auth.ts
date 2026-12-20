/**
 * Authentication Middleware
 * 
 * Validates session tokens and attaches authenticated user to request.
 */

import { Request, Response, NextFunction } from 'express';
import { validateToken } from '../services/auth-service';

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name: string | null;
        createdAt: Date;
      };
    }
  }
}

/**
 * Require authentication - blocks request if not authenticated
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }

    const user = await validateToken(token);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired session',
        },
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('[auth-middleware] Error:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'AUTH_ERROR',
        message: 'Authentication error',
      },
    });
  }
}

/**
 * Optional authentication - attaches user if authenticated but doesn't block
 */
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);

    if (token) {
      const user = await validateToken(token);
      if (user) {
        req.user = user;
      }
    }

    next();
  } catch (error) {
    console.error('[auth-middleware] Error:', error);
    next();
  }
}

/**
 * Extract token from Authorization header or cookie
 */
function extractToken(req: Request): string | null {
  // Try Authorization header first (Bearer token)
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Try cookie as fallback
  const cookieToken = req.cookies?.auth_token;
  if (cookieToken) {
    return cookieToken;
  }

  return null;
}
