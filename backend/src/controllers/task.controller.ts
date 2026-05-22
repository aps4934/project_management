import { Response } from 'express';
import prisma from '../prisma';
import { AuthenticatedRequest } from '../middleware/auth';

// Helper to verify user's access to a project
async function checkProjectAccess(projectId: string, userId: string, isSystemAdmin: boolean) {
  if (isSystemAdmin) return { hasAccess: true, isProjectAdmin: true };

  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: { projectId, userId },
    },
  });

  if (membership) {
    return { hasAccess: true, isProjectAdmin: membership.role === 'ADMIN' };
  }

  // Also check if they are the owner of the project
  const project = await prisma.project.findUnique({
    where: { id: projectId },
  });

  if (project && project.ownerId === userId) {
    return { hasAccess: true, isProjectAdmin: true };
  }

  return { hasAccess: false, isProjectAdmin: false };
}

export async function createTask(req: AuthenticatedRequest, res: Response) {
  try {
    const { title, description, status, priority, dueDate, projectId, assignedToId } = req.body;
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    if (!title || !projectId) {
      return res.status(400).json({ message: 'Title and Project ID are required' });
    }

    // Verify project exists & user has access
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const access = await checkProjectAccess(projectId, userId, isSystemAdmin);
    if (!access.hasAccess) {
      return res.status(403).json({ message: 'Access denied: You are not a member of this project' });
    }

    // Verify task assignment constraints
    if (assignedToId) {
      if (isSystemAdmin) {
        // System admin can assign tasks to ANY registered user
        const targetUser = await prisma.user.findUnique({ where: { id: assignedToId } });
        if (!targetUser) {
          return res.status(404).json({ message: 'Assignee not found in the system' });
        }
      } else {
        // Normal members can only assign tasks to users who are members of this project
        const memberCount = await prisma.projectMember.count({
          where: { projectId, userId: assignedToId },
        });

        const isOwner = project.ownerId === assignedToId;

        if (memberCount === 0 && !isOwner) {
          return res.status(400).json({ message: 'Assignee must be a member of the project' });
        }
      }
    }

    const parsedDueDate = dueDate ? new Date(dueDate) : null;

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        dueDate: parsedDueDate,
        projectId,
        assignedToId: assignedToId || null,
        creatorId: userId,
      },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    return res.status(201).json(task);
  } catch (error: any) {
    console.error('Create task error:', error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
}

export async function getTasks(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    let tasks;

    if (isSystemAdmin) {
      tasks = await prisma.task.findMany({
        include: {
          assignedTo: { select: { id: true, name: true, email: true } },
          creator: { select: { id: true, name: true, email: true } },
          project: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else {
      // Members see tasks in projects they own or are members of
      tasks = await prisma.task.findMany({
        where: {
          project: {
            OR: [
              { ownerId: userId },
              {
                members: {
                  some: { userId: userId },
                },
              },
            ],
          },
        },
        include: {
          assignedTo: { select: { id: true, name: true, email: true } },
          creator: { select: { id: true, name: true, email: true } },
          project: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    return res.json(tasks);
  } catch (error: any) {
    console.error('Get tasks error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getTaskById(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true, ownerId: true } },
      },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const access = await checkProjectAccess(task.projectId, userId, isSystemAdmin);
    if (!access.hasAccess) {
      return res.status(403).json({ message: 'Access denied to this task' });
    }

    return res.json(task);
  } catch (error: any) {
    console.error('Get task by id error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateTask(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { title, description, status, priority, dueDate, assignedToId } = req.body;
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const task = await prisma.task.findUnique({
      where: { id },
      include: { project: true },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const access = await checkProjectAccess(task.projectId, userId, isSystemAdmin);
    if (!access.hasAccess) {
      return res.status(403).json({ message: 'Access denied: You cannot edit tasks in this project' });
    }

    // Verify task assignment constraints if being modified
    if (assignedToId && assignedToId !== task.assignedToId) {
      if (isSystemAdmin) {
        // System admin can assign tasks to ANY registered user
        const targetUser = await prisma.user.findUnique({ where: { id: assignedToId } });
        if (!targetUser) {
          return res.status(404).json({ message: 'Assignee not found in the system' });
        }
      } else {
        // Normal members can only assign tasks to users who are members of this project
        const memberCount = await prisma.projectMember.count({
          where: { projectId: task.projectId, userId: assignedToId },
        });

        const isOwner = task.project.ownerId === assignedToId;

        if (memberCount === 0 && !isOwner) {
          return res.status(400).json({ message: 'Assignee must be a member of the project' });
        }
      }
    }

    const parsedDueDate = dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined;

    const updatedTask = await prisma.task.update({
      where: { id },
      data: {
        title: title !== undefined ? title : task.title,
        description: description !== undefined ? description : task.description,
        status: status !== undefined ? status : task.status,
        priority: priority !== undefined ? priority : task.priority,
        dueDate: parsedDueDate,
        assignedToId: assignedToId !== undefined ? (assignedToId || null) : task.assignedToId,
      },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    return res.json(updatedTask);
  } catch (error: any) {
    console.error('Update task error:', error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
}

export async function deleteTask(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    const task = await prisma.task.findUnique({
      where: { id },
      include: { project: true },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const access = await checkProjectAccess(task.projectId, userId, isSystemAdmin);
    const isCreator = task.creatorId === userId;
    const isProjectOwner = task.project.ownerId === userId;

    if (!access.isProjectAdmin && !isCreator && !isProjectOwner && !isSystemAdmin) {
      return res.status(403).json({ message: 'You do not have permission to delete this task' });
    }

    await prisma.task.delete({ where: { id } });

    return res.json({ message: 'Task deleted successfully' });
  } catch (error: any) {
    console.error('Delete task error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getDashboardStats(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const isSystemAdmin = req.user!.role === 'ADMIN';

    let projectsFilter: any = {};
    if (!isSystemAdmin) {
      projectsFilter = {
        project: {
          OR: [
            { ownerId: userId },
            {
              members: {
                some: { userId: userId },
              },
            },
          ],
        },
      };
    }

    // Fetch tasks based on filter
    const tasks = await prisma.task.findMany({
      where: projectsFilter,
      include: {
        project: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    // Total counts
    const total = tasks.length;
    const todo = tasks.filter(t => t.status === 'TODO').length;
    const inProgress = tasks.filter(t => t.status === 'IN_PROGRESS').length;
    const review = tasks.filter(t => t.status === 'REVIEW').length;
    const done = tasks.filter(t => t.status === 'DONE').length;

    // Overdue tasks: dueDate exists, is in the past, and status is not DONE
    const now = new Date();
    const overdueTasks = tasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== 'DONE');
    const overdue = overdueTasks.length;

    // Priority counts
    const low = tasks.filter(t => t.priority === 'LOW').length;
    const medium = tasks.filter(t => t.priority === 'MEDIUM').length;
    const high = tasks.filter(t => t.priority === 'HIGH').length;

    // User's assigned tasks
    const assignedTasks = tasks.filter(t => t.assignedToId === userId);
    const myTotal = assignedTasks.length;
    const myDone = assignedTasks.filter(t => t.status === 'DONE').length;
    const myTodo = assignedTasks.filter(t => t.status === 'TODO').length;
    const myInProgress = assignedTasks.filter(t => t.status === 'IN_PROGRESS').length;
    const myReview = assignedTasks.filter(t => t.status === 'REVIEW').length;
    const myOverdue = assignedTasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== 'DONE').length;

    // Group progress by projects
    const projects = await prisma.project.findMany({
      where: isSystemAdmin ? {} : {
        OR: [
          { ownerId: userId },
          { members: { some: { userId: userId } } },
        ],
      },
      include: {
        tasks: { select: { status: true } },
      },
    });

    const projectProgress = projects.map(p => {
      const totalT = p.tasks.length;
      const completedT = p.tasks.filter(t => t.status === 'DONE').length;
      const percentage = totalT > 0 ? Math.round((completedT / totalT) * 100) : 0;
      return {
        id: p.id,
        name: p.name,
        totalTasks: totalT,
        completedTasks: completedT,
        progress: percentage,
      };
    });

    return res.json({
      summary: {
        total,
        todo,
        inProgress,
        review,
        done,
        overdue,
      },
      priority: {
        low,
        medium,
        high,
      },
      myTasks: {
        total: myTotal,
        todo: myTodo,
        inProgress: myInProgress,
        review: myReview,
        done: myDone,
        overdue: myOverdue,
        tasks: assignedTasks.slice(0, 10), // Limit dashboard preview
      },
      overdueList: overdueTasks.map(t => ({
        id: t.id,
        title: t.title,
        dueDate: t.dueDate,
        projectName: t.project.name,
        assigneeName: t.assignedTo?.name || 'Unassigned',
      })),
      projectProgress,
    });
  } catch (error: any) {
    console.error('Get dashboard stats error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}
