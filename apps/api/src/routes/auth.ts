/**
 * Authentication Routes
 * 
 * Public endpoints for user registration, login, and logout.
 */

import { Router } from 'express';
import {
  registerUser,
  loginUser,
  logoutUser,
  getUserSessions,
  revokeAllUserSessions,
} from '../services/auth-service';
import { requireAuth } from '../middleware/auth';

export const authRouter = Router();

/**
 * POST /api/auth/register
 * Register a new user
 */
authRouter.post('/register', async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required',
        },
      });
    }

    const result = await registerUser({ email, password, name });

    res.json({
      success: true,
      data: {
        user: result.user,
        token: result.token,
        expiresAt: result.expiresAt,
      },
      requestId: req.requestId,
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'REGISTRATION_FAILED',
          message: error.message,
        },
        requestId: req.requestId,
      });
    }
    next(error);
  }
});

/**
 * POST /api/auth/login
 * Login existing user
 */
authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required',
        },
      });
    }

    const result = await loginUser({ email, password });

    res.json({
      success: true,
      data: {
        user: result.user,
        token: result.token,
        expiresAt: result.expiresAt,
      },
      requestId: req.requestId,
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'LOGIN_FAILED',
          message: error.message,
        },
        requestId: req.requestId,
      });
    }
    next(error);
  }
});

/**
 * POST /api/auth/logout
 * Logout current session
 */
authRouter.post('/logout', requireAuth, async (req, res, next) => {
  try {
    // Extract token from header or cookie
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.substring(7)
      : req.cookies?.auth_token;

    if (token) {
      await logoutUser(token);
    }

    res.json({
      success: true,
      message: 'Logged out successfully',
      requestId: req.requestId,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
authRouter.get('/me', requireAuth, async (req, res) => {
  res.json({
    success: true,
    data: req.user,
    requestId: req.requestId,
  });
});

/**
 * GET /api/auth/sessions
 * Get user's active sessions
 */
authRouter.get('/sessions', requireAuth, async (req, res, next) => {
  try {
    const sessions = await getUserSessions(req.user!.id);

    res.json({
      success: true,
      data: sessions.map(s => ({
        id: s.id,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
      })),
      requestId: req.requestId,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/auth/sessions
 * Revoke all sessions (force logout everywhere)
 */
authRouter.delete('/sessions', requireAuth, async (req, res, next) => {
  try {
    const count = await revokeAllUserSessions(req.user!.id);

    res.json({
      success: true,
      data: {
        revokedSessions: count,
      },
      message: 'All sessions revoked successfully',
      requestId: req.requestId,
    });
  } catch (error) {
    next(error);
  }
});
