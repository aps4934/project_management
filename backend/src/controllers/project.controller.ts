import { Response } from 'express';
import prisma from '../prisma';
import { AuthenticatedRequest } from '../middleware/auth';

// Helper to check if a user is a project member or if they are a system admin
async function checkProjectAccess(projectId: string, userId: string, isSystemAdmin: boolean) {
  if (isSystemAdmin) return { hasAccess: true, isProjectAdmin: true, isOwner: true };

  const project = await prisma.project.findUnique({
    where: { id: projectId },
  });

  if (!project) return { hasAccess: false, isProjectAdmin: false, isOwner: false };

  if (project.ownerId === userId) {
    return { hasAccess: true, isProjectAdmin: true, isOwner: true };
  }

  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: { projectId, userId },
    },
  });

  if (!membership) {
    return { hasAccess: false, isProjectAdmin: false, isOwner: false };
  }

  return {
    hasAccess: true,
    isProjectAdmin: membership.role === 'ADMIN',
    isOwner: false,
  };
}

export async function createProject(req: AuthenticatedRequest, res: Response) {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const userId = req.user!.id;

    // Create project and automatically add the creator as a project member with ADMIN role
    const project = await prisma.project.create({
      data: {
        name,
        description,
        ownerId: userId,
        members: {
          create: {
            userId: userId,
            role: 'ADMIN',
          },
        },
      },
      include: {
        owner: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return res.status(201).json(project);
  } catch (error: any) {
    console.error('Create project error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getProjects(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    let projects;

    if (isSystemAdmin) {
      // System admin sees all projects
      projects = await prisma.project.findMany({
        include: {
          owner: {
            select: { id: true, name: true, email: true },
          },
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else {
      // Members see projects they own or are members of
      projects = await prisma.project.findMany({
        where: {
          OR: [
            { ownerId: userId },
            {
              members: {
                some: { userId: userId },
              },
            },
          ],
        },
        include: {
          owner: {
            select: { id: true, name: true, email: true },
          },
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    return res.json(projects);
  } catch (error: any) {
    console.error('Get projects error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getProjectById(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const access = await checkProjectAccess(id, userId, isSystemAdmin);
    if (!access.hasAccess) {
      return res.status(403).json({ message: 'Access denied to this project' });
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        owner: {
          select: { id: true, name: true, email: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
        },
        tasks: {
          include: {
            assignedTo: {
              select: { id: true, name: true, email: true },
            },
            creator: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.json(project);
  } catch (error: any) {
    console.error('Get project by id error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateProject(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const access = await checkProjectAccess(id, userId, isSystemAdmin);
    if (!access.isProjectAdmin && !access.isOwner) {
      return res.status(403).json({ message: 'Only project administrators can update project details' });
    }

    const updatedProject = await prisma.project.update({
      where: { id },
      data: {
        name,
        description,
      },
    });

    return res.json(updatedProject);
  } catch (error: any) {
    console.error('Update project error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function deleteProject(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const access = await checkProjectAccess(id, userId, isSystemAdmin);
    if (!access.isOwner && !isSystemAdmin) {
      return res.status(403).json({ message: 'Only the project owner or system admins can delete projects' });
    }

    await prisma.project.delete({
      where: { id },
    });

    return res.json({ message: 'Project deleted successfully' });
  } catch (error: any) {
    console.error('Delete project error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function addProjectMember(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params; // Project ID
    const { email, role } = req.body; // Invitee email and project role

    if (!email) {
      return res.status(400).json({ message: 'User email is required' });
    }

    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const access = await checkProjectAccess(id, userId, isSystemAdmin);
    if (!access.isProjectAdmin && !access.isOwner) {
      return res.status(403).json({ message: 'Only project administrators can invite team members' });
    }

    // Find the user by email
    const targetUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!targetUser) {
      return res.status(404).json({ message: 'User with this email not found' });
    }

    // Check if already a member
    const existingMember = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: id,
          userId: targetUser.id,
        },
      },
    });

    if (existingMember) {
      return res.status(400).json({ message: 'User is already a member of this project' });
    }

    const memberRole = role === 'ADMIN' ? 'ADMIN' : 'MEMBER';

    const newMember = await prisma.projectMember.create({
      data: {
        projectId: id,
        userId: targetUser.id,
        role: memberRole,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return res.status(201).json(newMember);
  } catch (error: any) {
    console.error('Add project member error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function removeProjectMember(req: AuthenticatedRequest, res: Response) {
  try {
    const { id, memberId } = req.params; // Project ID & target user's user ID (or member ID)
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const access = await checkProjectAccess(id, userId, isSystemAdmin);
    if (!access.isProjectAdmin && !access.isOwner && userId !== memberId) {
      // User can remove themselves, otherwise must be project admin
      return res.status(403).json({ message: 'Only project administrators can remove members' });
    }

    // Prevent removing the project owner
    const project = await prisma.project.findUnique({
      where: { id },
    });

    if (project && project.ownerId === memberId) {
      return res.status(400).json({ message: 'The project owner cannot be removed from the project' });
    }

    await prisma.projectMember.delete({
      where: {
        projectId_userId: {
          projectId: id,
          userId: memberId,
        },
      },
    });

    // Also unassign all tasks in this project assigned to the removed member
    await prisma.task.updateMany({
      where: {
        projectId: id,
        assignedToId: memberId,
      },
      data: {
        assignedToId: null,
      },
    });

    return res.json({ message: 'Member removed successfully' });
  } catch (error: any) {
    console.error('Remove project member error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateProjectMemberRole(req: AuthenticatedRequest, res: Response) {
  try {
    const { id, memberId } = req.params; // Project ID & target user ID
    const { role } = req.body;

    if (!role || (role !== 'ADMIN' && role !== 'MEMBER')) {
      return res.status(400).json({ message: 'Valid role (ADMIN or MEMBER) is required' });
    }

    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const access = await checkProjectAccess(id, userId, isSystemAdmin);
    if (!access.isOwner && !isSystemAdmin) {
      // Only project owner or system admin can change member roles
      return res.status(403).json({ message: 'Only the project owner can update member roles' });
    }

    const updatedMember = await prisma.projectMember.update({
      where: {
        projectId_userId: {
          projectId: id,
          userId: memberId,
        },
      },
      data: {
        role,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return res.json(updatedMember);
  } catch (error: any) {
    console.error('Update member role error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}
