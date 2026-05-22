import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import type { Task } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';
import {
  Plus,
  Clock,
  User,
  Users,
  ShieldCheck,
  AlertTriangle,
  UserPlus,
  Trash2,
  Calendar,
  UserMinus
} from 'lucide-react';


export const Tasks: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    currentProject,
    fetchProjectById,
    createTask,
    updateTask,
    deleteTask,
    addProjectMember,
    removeProjectMember,
    updateProjectMemberRole,
    loading
  } = useProjects();

  // API Client-wide helper
  const { apiFetch } = useAuth();

  // State lists
  const [systemUsers, setSystemUsers] = useState<Array<{ id: string; name: string; email: string }>>([]);
  const [showTeamPanel, setShowTeamPanel] = useState(true);

  // Modals
  const [isTaskDetailsOpen, setIsTaskDetailsOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Task Form States
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskStatus, setTaskStatus] = useState('TODO');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAssigneeId, setTaskAssigneeId] = useState('');

  // Team Invite Form States
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');

  // Loaders & Errors
  const [error, setError] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Fetch project details and system users on load
  useEffect(() => {
    if (id) {
      fetchProjectById(id);
    }
  }, [id]);

  useEffect(() => {
    // If the active user is System Admin, load all system users for task assignment
    const loadSystemUsers = async () => {
      if (user?.role === 'ADMIN') {
        try {
          const list = await apiFetch('/api/auth/users');
          setSystemUsers(list);
        } catch (err) {
          console.error('Failed to load system users list:', err);
        }
      }
    };
    loadSystemUsers();
  }, [user]);

  if (loading && !currentProject) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', height: '80vh', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid var(--glass-border)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p style={{ color: 'var(--text-secondary)' }}>Loading project workspace...</p>
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', maxWidth: '500px', margin: '4rem auto' }}>
        <AlertTriangle size={48} style={{ color: 'var(--color-danger)', marginBottom: '1rem' }} />
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>Project not found</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          The project may have been deleted, or you might not have access permissions.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/projects')}>
          Back to Projects
        </button>
      </div>
    );
  }

  // --- Board Column Mapping ---
  const columns = [
    { id: 'TODO', title: 'To Do', color: 'var(--status-todo)' },
    { id: 'IN_PROGRESS', title: 'In Progress', color: 'var(--status-progress)' },
    { id: 'REVIEW', title: 'In Review', color: 'var(--status-review)' },
    { id: 'DONE', title: 'Completed', color: 'var(--status-done)' }
  ];

  const getTasksByStatus = (status: string) => {
    return (currentProject.tasks || []).filter((t) => t.status === status);
  };

  // --- Role Check Helpers ---
  const isOwner = currentProject.ownerId === user?.id;
  const isSysAdmin = user?.role === 'ADMIN';
  const localMembership = currentProject.members?.find((m) => m.userId === user?.id);
  const isProjectAdmin = localMembership?.role === 'ADMIN';
  const canManageProject = isSysAdmin || isOwner || isProjectAdmin;

  // --- Task Operations ---
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!taskTitle.trim()) {
      setError('Task title is required');
      return;
    }

    setFormLoading(true);
    try {
      await createTask({
        title: taskTitle,
        description: taskDesc,
        status: taskStatus,
        priority: taskPriority,
        dueDate: taskDueDate || null,
        assignedToId: taskAssigneeId || null,
        projectId: currentProject.id
      });
      setIsCreateTaskOpen(false);
      resetTaskForm();
    } catch (err: any) {
      setError(err.message || 'Failed to create task');
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    setError(null);
    if (!taskTitle.trim()) {
      setError('Task title is required');
      return;
    }

    setFormLoading(true);
    try {
      await updateTask(selectedTask.id, {
        title: taskTitle,
        description: taskDesc,
        status: taskStatus,
        priority: taskPriority,
        dueDate: taskDueDate || null,
        assignedToId: taskAssigneeId || null
      });
      setIsTaskDetailsOpen(false);
      setSelectedTask(null);
      resetTaskForm();
    } catch (err: any) {
      setError(err.message || 'Failed to update task');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    setError(null);
    try {
      await deleteTask(taskId);
      setIsTaskDetailsOpen(false);
      setSelectedTask(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete task');
    }
  };

  const resetTaskForm = () => {
    setTaskTitle('');
    setTaskDesc('');
    setTaskStatus('TODO');
    setTaskPriority('MEDIUM');
    setTaskDueDate('');
    setTaskAssigneeId('');
  };

  const openCreateTaskModal = (colId: string) => {
    resetTaskForm();
    setTaskStatus(colId);
    setIsCreateTaskOpen(true);
  };

  const openTaskDetailsModal = (task: Task) => {
    setSelectedTask(task);
    setTaskTitle(task.title);
    setTaskDesc(task.description || '');
    setTaskStatus(task.status);
    setTaskPriority(task.priority);
    setTaskDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
    setTaskAssigneeId(task.assignedToId || '');
    setIsTaskDetailsOpen(true);
  };

  // --- Team Operations ---
  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError(null);
    if (!inviteEmail.trim()) return;

    try {
      await addProjectMember(currentProject.id, inviteEmail, inviteRole);
      setInviteEmail('');
      setInviteRole('MEMBER');
    } catch (err: any) {
      setInviteError(err.message || 'Failed to invite member. Verify email exists.');
    }
  };

  const handleRemoveMember = async (memberUserId: string) => {
    if (!window.confirm('Remove this member from the project? Their assigned tasks in this project will be unassigned.')) return;
    try {
      await removeProjectMember(currentProject.id, memberUserId);
    } catch (err: any) {
      alert(err.message || 'Failed to remove member');
    }
  };

  const handleChangeMemberRole = async (memberUserId: string, currentRole: string) => {
    const newRole = currentRole === 'ADMIN' ? 'MEMBER' : 'ADMIN';
    try {
      await updateProjectMemberRole(currentProject.id, memberUserId, newRole);
    } catch (err: any) {
      alert(err.message || 'Failed to update member role');
    }
  };

  // --- UI Helpers ---
  const getInitials = (nameStr: string) => {
    return nameStr.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const getAssigneeText = (task: Task) => {
    if (task.assignedTo) return task.assignedTo.name;
    return 'Unassigned';
  };

  const isOverdue = (dueDateStr: string | null, status: string) => {
    if (!dueDateStr || status === 'DONE') return false;
    return new Date(dueDateStr) < new Date();
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 4rem)' }}>
      {/* Workspace Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem' }}>
        <div style={{ flex: 1, minWidth: '300px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{currentProject.name}</h1>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.2rem 0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', borderRadius: '20px', color: 'var(--text-secondary)' }}>
              Project ID: {currentProject.id.substring(0, 8)}...
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.4 }}>
            {currentProject.description || 'No description provided for this project.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            className="btn btn-secondary"
            onClick={() => setShowTeamPanel(!showTeamPanel)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Users size={16} />
            <span>Team ({ (currentProject.members || []).length })</span>
          </button>
          
          <button className="btn btn-secondary" onClick={() => navigate('/projects')}>
            Back to Projects
          </button>
        </div>
      </div>

      {/* Main Workspace split */}
      <div style={{ display: 'flex', gap: '1.5rem', flex: 1, overflow: 'hidden' }}>
        {/* Kanban Board */}
        <div style={{ flex: 1, overflowX: 'auto', display: 'flex', gap: '1.5rem', paddingBottom: '1rem' }}>
          {columns.map((col) => {
            const tasks = getTasksByStatus(col.id);
            return (
              <div key={col.id} className="board-column" style={{ width: '280px', flexShrink: 0 }}>
                <div className="board-column-header">
                  <span className="column-title" style={{ color: col.color }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: col.color, display: 'inline-block' }}></span>
                    {col.title}
                  </span>
                  <span className="column-badge">{tasks.length}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', flex: 1, paddingRight: '2px' }}>
                  {tasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => openTaskDetailsModal(task)}
                      className="glass-panel glass-panel-hover"
                      style={{
                        padding: '1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                        borderLeft: `3px solid ${col.color}`,
                        background: isOverdue(task.dueDate, task.status) ? 'rgba(239, 68, 68, 0.03)' : 'var(--glass-bg)',
                        borderColor: isOverdue(task.dueDate, task.status) ? 'rgba(239, 68, 68, 0.2)' : 'var(--glass-border)'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <span className={`badge badge-${task.priority.toLowerCase()}`} style={{ fontSize: '0.65rem' }}>
                            {task.priority}
                          </span>
                          
                          {isOverdue(task.dueDate, task.status) && (
                            <span style={{ color: 'var(--color-danger)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
                              <Clock size={10} />
                              Overdue
                            </span>
                          )}
                        </div>
                        
                        <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.3 }}>
                          {task.title}
                        </h4>
                      </div>

                      {task.description && (
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {task.description}
                        </p>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--glass-border)', paddingTop: '0.5rem', fontSize: '0.7rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-muted)' }}>
                          <User size={12} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '90px' }}>
                            {getAssigneeText(task)}
                          </span>
                        </span>

                        {task.dueDate && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: isOverdue(task.dueDate, task.status) ? 'var(--color-danger)' : 'var(--text-muted)', fontWeight: 600 }}>
                            <Calendar size={12} />
                            {formatDate(task.dueDate)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={() => openCreateTaskModal(col.id)}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1.5px dashed var(--glass-border)',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      transition: 'all var(--transition-fast)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--text-muted)';
                      e.currentTarget.style.color = 'var(--text-primary)';
                      e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--glass-border)';
                      e.currentTarget.style.color = 'var(--text-muted)';
                      e.currentTarget.style.background = 'none';
                    }}
                  >
                    <Plus size={16} />
                    Add Task
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sidebar Team Panel */}
        {showTeamPanel && (
          <div className="glass-panel" style={{ width: '280px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', flexShrink: 0, height: '100%', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={16} />
              Team Members
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1, overflowY: 'auto' }}>
              {/* Owner card */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem', background: 'var(--color-primary-glow)', border: '1px solid rgba(99, 102, 241, 0.2)', borderRadius: '8px' }}>
                <div className="avatar" style={{ width: '26px', height: '26px', fontSize: '0.75rem', background: 'var(--color-primary)', color: '#fff' }}>
                  {getInitials(currentProject.owner.name)}
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {currentProject.owner.name}
                  </p>
                  <p style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>Project Owner</p>
                </div>
              </div>

              {/* Members lists */}
              {(currentProject.members || []).filter(m => m.userId !== currentProject.ownerId).map((member) => {
                const isMemberAdmin = member.role === 'ADMIN';
                const canChangeRole = isOwner || isSysAdmin;
                const canRemove = canManageProject && member.userId !== currentProject.ownerId;

                return (
                  <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem', border: '1px solid var(--glass-border)', borderRadius: '8px' }}>
                    <div className="avatar" style={{ width: '26px', height: '26px', fontSize: '0.75rem' }}>
                      {getInitials(member.user.name)}
                    </div>
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {member.user.name}
                      </p>
                      <button
                        onClick={() => canChangeRole && handleChangeMemberRole(member.userId, member.role)}
                        style={{
                          fontSize: '0.65rem',
                          color: isMemberAdmin ? 'var(--color-warning)' : 'var(--text-muted)',
                          cursor: canChangeRole ? 'pointer' : 'default',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.15rem',
                          fontWeight: 700
                        }}
                      >
                        {isMemberAdmin && <ShieldCheck size={10} />}
                        {isMemberAdmin ? 'Project Admin' : 'Project Member'}
                      </button>
                    </div>

                    {canRemove && (
                      <button
                        onClick={() => handleRemoveMember(member.userId)}
                        style={{ color: 'var(--color-danger)', cursor: 'pointer', opacity: 0.7, padding: '2px' }}
                        onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                        onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
                        title="Remove Member"
                      >
                        <UserMinus size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Team Invitation Form (Only visible to Project admins / Owner / System admin) */}
            {canManageProject && (
              <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', marginTop: 'auto' }}>
                <h4 style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Invite Team Member
                </h4>
                {inviteError && <p style={{ fontSize: '0.7rem', color: 'var(--color-danger)', marginBottom: '0.5rem' }}>{inviteError}</p>}
                <form onSubmit={handleInviteMember} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <input
                    type="email"
                    placeholder="user@example.com"
                    className="form-control"
                    style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem' }}
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                  <select
                    className="form-control"
                    style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem' }}
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                  >
                    <option value="MEMBER">Member Role</option>
                    <option value="ADMIN">Project Admin</option>
                  </select>
                  <button type="submit" className="btn btn-primary" style={{ padding: '0.4rem', fontSize: '0.8rem', width: '100%' }}>
                    <UserPlus size={14} />
                    Send Invite
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* --- CREATE TASK MODAL --- */}
      <Modal isOpen={isCreateTaskOpen} onClose={() => setIsCreateTaskOpen(false)} title="Create New Task">
        {error && <div className="alert alert-error"><AlertTriangle size={18} /><span>{error}</span></div>}
        <form onSubmit={handleCreateTask} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label className="form-label">Task Title</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Design homepage UI"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              placeholder="Specify requirements, links, or expectations."
              rows={3}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-control" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-control"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
              />
            </div>
          </div>

          {/* Assigned To: Dynamic list of candidates */}
          <div className="form-group">
            <label className="form-label">Assignee</label>
            <select className="form-control" value={taskAssigneeId} onChange={(e) => setTaskAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              
              {/* If global admin, display system-wide users */}
              {isSysAdmin ? (
                systemUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))
              ) : (
                /* Otherwise, only list members of this project */
                (currentProject.members || []).map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.user.name} ({m.user.email})
                  </option>
                ))
              )}
            </select>
            {isSysAdmin && (
              <span style={{ fontSize: '0.7rem', color: 'var(--color-warning)', fontWeight: 700, marginTop: '2px' }}>
                ⭐ You are a System Admin: You can assign this task to ANY member in the system!
              </span>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsCreateTaskOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>
              {formLoading ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* --- TASK DETAILS & EDIT MODAL --- */}
      <Modal isOpen={isTaskDetailsOpen} onClose={() => setIsTaskDetailsOpen(false)} title="Task Details & Edit">
        {error && <div className="alert alert-error"><AlertTriangle size={18} /><span>{error}</span></div>}
        {selectedTask && (
          <form onSubmit={handleUpdateTask} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label">Task Title</label>
              <input
                type="text"
                className="form-control"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                rows={3}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={taskStatus} onChange={(e) => setTaskStatus(e.target.value)}>
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="REVIEW">In Review</option>
                  <option value="DONE">Completed</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-control" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-control" value={taskAssigneeId} onChange={(e) => setTaskAssigneeId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {isSysAdmin ? (
                    systemUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))
                  ) : (
                    (currentProject.members || []).map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.user.name} ({m.user.email})
                      </option>
                    ))
                  )}
                </select>
                {isSysAdmin && (
                  <span style={{ fontSize: '0.7rem', color: 'var(--color-warning)', fontWeight: 700, marginTop: '2px' }}>
                    ⭐ You are a System Admin: You can assign this task to ANY member in the system!
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--glass-border)', paddingTop: '1.25rem', marginTop: '0.5rem' }}>
              {/* Creator name indicator */}
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Created by <strong>{selectedTask.creator.name}</strong>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ padding: '0.6rem 1rem' }}
                  onClick={() => handleDeleteTask(selectedTask.id)}
                >
                  <Trash2 size={16} />
                  Delete
                </button>
                <button type="submit" className="btn btn-primary" style={{ padding: '0.6rem 1.25rem' }} disabled={formLoading}>
                  {formLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
