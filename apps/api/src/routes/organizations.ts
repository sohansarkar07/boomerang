/**
 * Organization Routes
 * 
 * Endpoints for organization management, membership, and role assignment.
 */

import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { requireOrganization, requireAdmin, requireMember } from '../middleware/rbac';
import {
  createOrganization,
  getUserOrganizations,
  getOrganizationMembers,
  addOrganizationMember,
  updateMemberRole,
  removeMember,
} from '../services/organization-service';
import { OrganizationMemberRole } from '@prisma/client';
import { logAuditEvent } from '../services/audit-service';

export const organizationsRouter = Router();

/**
 * POST /api/organizations
 * Create a new organization
 */
organizationsRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Organization name is required',
        },
      });
    }

    const organization = await createOrganization({
      name,
      creatorUserId: req.user!.id,
    });

    // Log audit event
    await logAuditEvent({
      organizationId: organization.id,
      userId: req.user!.id,
      action: 'organization.created',
      resourceType: 'organization',
      resourceId: organization.id,
      metadata: { name },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      success: true,
      data: organization,
      requestId: req.requestId,
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CREATE_FAILED',
          message: error.message,
        },
        requestId: req.requestId,
      });
    }
    next(error);
  }
});

/**
 * GET /api/organizations
 * Get user's organizations
 */
organizationsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const organizations = await getUserOrganizations(req.user!.id);

    res.json({
      success: true,
      data: organizations,
      requestId: req.requestId,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/organizations/:organizationId
 * Get organization details
 */
organizationsRouter.get('/:organizationId', requireAuth, requireOrganization(), requireMember(), async (req, res, next) => {
  try {
    const { organizationId } = req.params;
    const organizations = await getUserOrganizations(req.user!.id);
    const organization = organizations.find(o => o.id === organizationId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Organization not found',
        },
      });
    }

    res.json({
      success: true,
      data: organization,
      requestId: req.requestId,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/organizations/:organizationId/members
 * Get organization members
 */
organizationsRouter.get('/:organizationId/members', requireAuth, requireOrganization(), requireMember(), async (req, res, next) => {
  try {
    const { organizationId } = req.params;
    const members = await getOrganizationMembers(organizationId);

    res.json({
      success: true,
      data: members,
      requestId: req.requestId,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/organizations/:organizationId/members
 * Add member to organization
 */
organizationsRouter.post('/:organizationId/members', requireAuth, requireOrganization(), requireAdmin(), async (req, res, next) => {
  try {
    const { organizationId } = req.params;
    const { userId, role } = req.body;

    if (!userId || !role) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'userId and role are required',
        },
      });
    }

    // Validate role
    const validRoles: OrganizationMemberRole[] = ['ADMIN', 'OPERATOR', 'APPROVER', 'VIEWER'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_ROLE',
          message: `Role must be one of: ${validRoles.join(', ')}`,
        },
      });
    }

    const member = await addOrganizationMember({
      organizationId,
      userId,
      role,
      invitedBy: req.user!.id,
    });

    // Log audit event
    await logAuditEvent({
      organizationId,
      userId: req.user!.id,
      action: 'member.added',
      resourceType: 'organization_member',
      resourceId: member.id,
      metadata: { addedUserId: userId, role },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      success: true,
      data: member,
      requestId: req.requestId,
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ADD_MEMBER_FAILED',
          message: error.message,
        },
        requestId: req.requestId,
      });
    }
    next(error);
  }
});

/**
 * PATCH /api/organizations/:organizationId/members/:userId
 * Update member role
 */
organizationsRouter.patch('/:organizationId/members/:userId', requireAuth, requireOrganization(), requireAdmin(), async (req, res, next) => {
  try {
    const { organizationId, userId } = req.params;
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'role is required',
        },
      });
    }

    // Validate role
    const validRoles: OrganizationMemberRole[] = ['ADMIN', 'OPERATOR', 'APPROVER', 'VIEWER'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_ROLE',
          message: `Role must be one of: ${validRoles.join(', ')}`,
        },
      });
    }

    const member = await updateMemberRole(organizationId, userId, role);

    // Log audit event
    await logAuditEvent({
      organizationId,
      userId: req.user!.id,
      action: 'member.role_updated',
      resourceType: 'organization_member',
      resourceId: member.id,
      metadata: { updatedUserId: userId, newRole: role },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      success: true,
      data: member,
      requestId: req.requestId,
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'UPDATE_ROLE_FAILED',
          message: error.message,
        },
        requestId: req.requestId,
      });
    }
    next(error);
  }
});

/**
 * DELETE /api/organizations/:organizationId/members/:userId
 * Remove member from organization
 */
organizationsRouter.delete('/:organizationId/members/:userId', requireAuth, requireOrganization(), requireAdmin(), async (req, res, next) => {
  try {
    const { organizationId, userId } = req.params;

    await removeMember(organizationId, userId);

    // Log audit event
    await logAuditEvent({
      organizationId,
      userId: req.user!.id,
      action: 'member.removed',
      resourceType: 'organization_member',
      metadata: { removedUserId: userId },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      success: true,
      message: 'Member removed successfully',
      requestId: req.requestId,
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'REMOVE_MEMBER_FAILED',
          message: error.message,
        },
        requestId: req.requestId,
      });
    }
    next(error);
  }
});
