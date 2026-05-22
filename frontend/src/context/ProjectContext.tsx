import React, { createContext, useState, useContext } from 'react';
import { useAuth } from './AuthContext';

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: string; // ADMIN | MEMBER
  user: {
    id: string;
    name: string;
    email: string;
    role?: string;
  };
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string; // TODO | IN_PROGRESS | REVIEW | DONE
  priority: string; // LOW | MEDIUM | HIGH
  dueDate: string | null;
  projectId: string;
  assignedToId: string | null;
  assignedTo?: {
    id: string;
    name: string;
    email: string;
  } | null;
  creatorId: string;
  creator: {
    id: string;
    name: string;
    email: string;
  };
  project?: {
    id: string;
    name: string;
  };
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  members?: ProjectMember[];
  tasks?: Task[];
  createdAt: string;
}

interface DashboardStats {
  summary: {
    total: number;
    todo: number;
    inProgress: number;
    review: number;
    done: number;
    overdue: number;
  };
  priority: {
    low: number;
    medium: number;
    high: number;
  };
  myTasks: {
    total: number;
    todo: number;
    inProgress: number;
    review: number;
    done: number;
    overdue: number;
    tasks: Task[];
  };
  overdueList: Array<{
    id: string;
    title: string;
    dueDate: string;
    projectName: string;
    assigneeName: string;
  }>;
  projectProgress: Array<{
    id: string;
    name: string;
    totalTasks: number;
    completedTasks: number;
    progress: number;
  }>;
}

interface ProjectContextType {
  projects: Project[];
  currentProject: Project | null;
  dashboardStats: DashboardStats | null;
  loading: boolean;
  fetchProjects: () => Promise<void>;
  fetchProjectById: (id: string) => Promise<void>;
  createProject: (name: string, description: string) => Promise<Project>;
  updateProject: (id: string, name: string, description: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  addProjectMember: (projectId: string, email: string, role: string) => Promise<void>;
  removeProjectMember: (projectId: string, memberId: string) => Promise<void>;
  updateProjectMemberRole: (projectId: string, memberId: string, role: string) => Promise<void>;
  createTask: (taskData: Partial<Task>) => Promise<void>;
  updateTask: (taskId: string, taskData: Partial<Task>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  fetchDashboardStats: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { apiFetch } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/projects');
      setProjects(data);
    } catch (err) {
      console.error('Error fetching projects:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjectById = async (id: string) => {
    setLoading(true);
    try {
      const data = await apiFetch(`/api/projects/${id}`);
      setCurrentProject(data);
    } catch (err) {
      console.error(`Error fetching project ${id}:`, err);
      setCurrentProject(null);
    } finally {
      setLoading(false);
    }
  };

  const createProject = async (name: string, description: string) => {
    const data = await apiFetch('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
    setProjects((prev) => [data, ...prev]);
    return data;
  };

  const updateProject = async (id: string, name: string, description: string) => {
    const data = await apiFetch(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, description }),
    });
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
    if (currentProject && currentProject.id === id) {
      setCurrentProject((prev) => (prev ? { ...prev, ...data } : null));
    }
  };

  const deleteProject = async (id: string) => {
    await apiFetch(`/api/projects/${id}`, {
      method: 'DELETE',
    });
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (currentProject && currentProject.id === id) {
      setCurrentProject(null);
    }
  };

  const addProjectMember = async (projectId: string, email: string, role: string) => {
    const data = await apiFetch(`/api/projects/${projectId}/members`, {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    });
    if (currentProject && currentProject.id === projectId) {
      setCurrentProject((prev) => {
        if (!prev) return null;
        const currentMembers = prev.members || [];
        return {
          ...prev,
          members: [...currentMembers, data],
        };
      });
    }
  };

  const removeProjectMember = async (projectId: string, memberId: string) => {
    await apiFetch(`/api/projects/${projectId}/members/${memberId}`, {
      method: 'DELETE',
    });
    if (currentProject && currentProject.id === projectId) {
      setCurrentProject((prev) => {
        if (!prev) return null;
        const currentMembers = prev.members || [];
        const currentTasks = prev.tasks || [];
        return {
          ...prev,
          members: currentMembers.filter((m) => m.userId !== memberId),
          // Unassign tasks from the removed member locally
          tasks: currentTasks.map((t) =>
            t.assignedToId === memberId ? { ...t, assignedToId: null, assignedTo: null } : t
          ),
        };
      });
    }
  };

  const updateProjectMemberRole = async (projectId: string, memberId: string, role: string) => {
    const data = await apiFetch(`/api/projects/${projectId}/members/${memberId}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
    if (currentProject && currentProject.id === projectId) {
      setCurrentProject((prev) => {
        if (!prev) return null;
        const currentMembers = prev.members || [];
        return {
          ...prev,
          members: currentMembers.map((m) => (m.userId === memberId ? data : m)),
        };
      });
    }
  };

  const createTask = async (taskData: Partial<Task>) => {
    const data = await apiFetch('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData),
    });
    if (currentProject && currentProject.id === taskData.projectId) {
      setCurrentProject((prev) => {
        if (!prev) return null;
        const currentTasks = prev.tasks || [];
        return {
          ...prev,
          tasks: [data, ...currentTasks],
        };
      });
    }
  };

  const updateTask = async (taskId: string, taskData: Partial<Task>) => {
    const data = await apiFetch(`/api/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(taskData),
    });
    if (currentProject && currentProject.id === data.projectId) {
      setCurrentProject((prev) => {
        if (!prev) return null;
        const currentTasks = prev.tasks || [];
        return {
          ...prev,
          tasks: currentTasks.map((t) => (t.id === taskId ? data : t)),
        };
      });
    }
  };

  const deleteTask = async (taskId: string) => {
    await apiFetch(`/api/tasks/${taskId}`, {
      method: 'DELETE',
    });
    if (currentProject) {
      setCurrentProject((prev) => {
        if (!prev) return null;
        const currentTasks = prev.tasks || [];
        return {
          ...prev,
          tasks: currentTasks.filter((t) => t.id !== taskId),
        };
      });
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const data = await apiFetch('/api/tasks/dashboard');
      setDashboardStats(data);
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        currentProject,
        dashboardStats,
        loading,
        fetchProjects,
        fetchProjectById,
        createProject,
        updateProject,
        deleteProject,
        addProjectMember,
        removeProjectMember,
        updateProjectMemberRole,
        createTask,
        updateTask,
        deleteTask,
        fetchDashboardStats,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProjects = () => {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProjects must be used within a ProjectProvider');
  }
  return context;
};
