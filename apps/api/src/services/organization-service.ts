/**
 * Organization Service
 * 
 * Handles organization creation, membership management, and role assignment.
 */

import { OrganizationMemberRole, OrganizationMemberStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface CreateOrganizationParams {
  name: string;
  creatorUserId: string;
}

export interface InviteMemberParams {
  organizationId: string;
  userId: string;
  role: OrganizationMemberRole;
  invitedBy: string;
}

/**
 * Create a new organization with the creator as ADMIN
 */
export async function createOrganization(params: CreateOrganizationParams) {
  const { name, creatorUserId } = params;

  // Validate name
  if (!name || name.trim().length < 2) {
    throw new Error('Organization name must be at least 2 characters');
  }

  // Create organization and admin membership in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // Create organization
    const organization = await tx.organization.create({
      data: { name: name.trim() },
    });

    // Add creator as ADMIN
    const membership = await tx.organizationMember.create({
      data: {
        organizationId: organization.id,
        userId: creatorUserId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    return { organization, membership };
  });

  return result;
}

/**
 * Get user's organizations
 */
export async function getUserOrganizations(userId: string) {
  const memberships = await prisma.organizationMember.findMany({
    where: {
      userId,
      status: 'ACTIVE',
    },
    include: {
      organization: true,
    },
    orderBy: {
      joinedAt: 'desc',
    },
  });

  return memberships.map(m => ({
    ...m.organization,
    role: m.role,
    joinedAt: m.joinedAt,
  }));
}

/**
 * Get organization members
 */
export async function getOrganizationMembers(organizationId: string) {
  return prisma.organizationMember.findMany({
    where: { organizationId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
      },
    },
    orderBy: {
      joinedAt: 'asc',
    },
  });
}

/**
 * Add member to organization
 */
export async function addOrganizationMember(params: InviteMemberParams) {
  const { organizationId, userId, role, invitedBy } = params;

  // Check if already a member
  const existing = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId,
      },
    },
  });

  if (existing) {
    throw new Error('User is already a member of this organization');
  }

  // Create membership
  return prisma.organizationMember.create({
    data: {
      organizationId,
      userId,
      role,
      status: 'ACTIVE',
      invitedBy,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });
}

/**
 * Update member role
 */
export async function updateMemberRole(
  organizationId: string,
  userId: string,
  newRole: OrganizationMemberRole
) {
  // Check member exists
  const member = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId,
      },
    },
  });

  if (!member) {
    throw new Error('Member not found');
  }

  // Prevent removing last admin
  if (member.role === 'ADMIN' && newRole !== 'ADMIN') {
    const adminCount = await prisma.organizationMember.count({
      where: {
        organizationId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    if (adminCount <= 1) {
      throw new Error('Cannot remove the last admin from the organization');
    }
  }

  // Update role
  return prisma.organizationMember.update({
    where: {
      organizationId_userId: {
        organizationId,
        userId,
      },
    },
    data: { role: newRole },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });
}

/**
 * Remove member from organization
 */
export async function removeMember(organizationId: string, userId: string) {
  // Check member exists
  const member = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId,
      },
    },
  });

  if (!member) {
    throw new Error('Member not found');
  }

  // Prevent removing last admin
  if (member.role === 'ADMIN') {
    const adminCount = await prisma.organizationMember.count({
      where: {
        organizationId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    if (adminCount <= 1) {
      throw new Error('Cannot remove the last admin from the organization');
    }
  }

  // Remove membership
  await prisma.organizationMember.delete({
    where: {
      organizationId_userId: {
        organizationId,
        userId,
      },
    },
  });
}

/**
 * Get user's membership in an organization
 */
export async function getUserMembership(organizationId: string, userId: string) {
  return prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId,
      },
    },
    include: {
      organization: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });
}

/**
 * Check if user has role in organization
 */
export async function hasRole(
  organizationId: string,
  userId: string,
  requiredRole: OrganizationMemberRole | OrganizationMemberRole[]
): Promise<boolean> {
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId,
      },
    },
  });

  if (!membership || membership.status !== 'ACTIVE') {
    return false;
  }

  const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
  return roles.includes(membership.role);
}

/**
 * Check if user is admin
 */
export async function isAdmin(organizationId: string, userId: string): Promise<boolean> {
  return hasRole(organizationId, userId, 'ADMIN');
}
