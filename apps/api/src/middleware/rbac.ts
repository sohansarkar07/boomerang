/**
 * Role-Based Access Control (RBAC) Middleware
 * 
 * Enforces organization membership and role-based permissions.
 */

import { Request, Response, NextFunction } from 'express';
import { OrganizationMemberRole } from '@prisma/client';
import { getUserMembership, hasRole } from '../services/organization-service';

// Extend Express Request to include organization context
declare global {
  namespace Express {
    interface Request {
      organization?: {
        id: string;
        role: OrganizationMemberRole;
      };
    }
  }
}

/**
 * Require organization membership
 * Looks for organizationId in params, query, or body
 */
export function requireOrganization() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
      }

      // Extract organizationId from request
      const organizationId = 
        req.params.organizationId || 
        req.query.organizationId as string || 
        req.body.organizationId ||
        req.headers['x-organization-id'] as string;

      if (!organizationId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_ORGANIZATION',
            message: 'Organization ID is required',
          },
        });
      }

      // Check membership
      const membership = await getUserMembership(organizationId, req.user.id);

      if (!membership || membership.status !== 'ACTIVE') {
        return res.status(403).json({
          success: false,
          error: {
            code: 'NOT_MEMBER',
            message: 'You are not a member of this organization',
          },
        });
      }

      // Attach organization context to request
      req.organization = {
        id: organizationId,
        role: membership.role,
      };

      next();
    } catch (error) {
      console.error('[rbac-middleware] Error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'AUTHORIZATION_ERROR',
          message: 'Authorization error',
        },
      });
    }
  };
}

/**
 * Require specific role(s)
 * Must be used after requireOrganization()
 */
export function requireRole(...roles: OrganizationMemberRole[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
      }

      if (!req.organization) {
        return res.status(500).json({
          success: false,
          error: {
            code: 'MISSING_ORGANIZATION_CONTEXT',
            message: 'Organization context not found. Use requireOrganization() first.',
          },
        });
      }

      // Check if user has required role
      const hasRequiredRole = roles.includes(req.organization.role);

      if (!hasRequiredRole) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'INSUFFICIENT_PERMISSIONS',
            message: `This action requires ${roles.join(' or ')} role`,
            requiredRoles: roles,
            currentRole: req.organization.role,
          },
        });
      }

      next();
    } catch (error) {
      console.error('[rbac-middleware] Error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'AUTHORIZATION_ERROR',
          message: 'Authorization error',
        },
      });
    }
  };
}

/**
 * Require ADMIN role
 */
export function requireAdmin() {
  return requireRole('ADMIN');
}

/**
 * Require ADMIN or OPERATOR role
 */
export function requireOperator() {
  return requireRole('ADMIN', 'OPERATOR');
}

/**
 * Require ADMIN, OPERATOR, or APPROVER role
 */
export function requireApprover() {
  return requireRole('ADMIN', 'OPERATOR', 'APPROVER');
}

/**
 * Any organization member (including VIEWER)
 */
export function requireMember() {
  return requireRole('ADMIN', 'OPERATOR', 'APPROVER', 'VIEWER');
}
