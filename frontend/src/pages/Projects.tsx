import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';
import {
  FolderPlus,
  FolderKanban,
  Edit2,
  Trash2,
  Calendar,
  Users,
  AlertTriangle
} from 'lucide-react';

export const Projects: React.FC = () => {
  const { projects, fetchProjects, createProject, updateProject, deleteProject, loading } = useProjects();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Modal States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Form States
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Project name is required');
      return;
    }

    setFormLoading(true);
    try {
      const newProj = await createProject(name, description);
      setIsCreateOpen(false);
      setName('');
      setDescription('');
      // Navigate straight to the new project board!
      navigate(`/projects/${newProj.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create project');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !selectedProjectId) {
      setError('Project name is required');
      return;
    }

    setFormLoading(true);
    try {
      await updateProject(selectedProjectId, name, description);
      setIsEditOpen(false);
      setName('');
      setDescription('');
      setSelectedProjectId(null);
    } catch (err: any) {
      setError(err.message || 'Failed to update project');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteSubmit = async () => {
    if (!selectedProjectId) return;
    setFormLoading(true);
    setError(null);
    try {
      await deleteProject(selectedProjectId);
      setIsDeleteOpen(false);
      setSelectedProjectId(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete project');
    } finally {
      setFormLoading(false);
    }
  };

  const openEditModal = (proj: any, e: React.MouseEvent) => {
    e.stopPropagation(); // Stop navigation trigger
    setSelectedProjectId(proj.id);
    setName(proj.name);
    setDescription(proj.description || '');
    setIsEditOpen(true);
  };

  const openDeleteModal = (proj: any, e: React.MouseEvent) => {
    e.stopPropagation(); // Stop navigation trigger
    setSelectedProjectId(proj.id);
    setIsDeleteOpen(true);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getInitials = (nameStr: string) => {
    return nameStr.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <div>
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>Projects Workspace</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage your workspace projects, project roles, and invite team members.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>
          <FolderPlus size={18} />
          New Project
        </button>
      </div>

      {loading && projects.length === 0 ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '40px', height: '40px', border: '3px solid var(--glass-border)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
            <p style={{ color: 'var(--text-secondary)' }}>Loading projects...</p>
          </div>
        </div>
      ) : projects.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', maxWidth: '600px', margin: '3rem auto' }}>
          <FolderKanban size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>No projects found</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            Get started by creating your very first project. You'll be automatically assigned as the project admin and can invite your team members.
          </p>
          <button className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>
            <FolderPlus size={18} />
            Create Project
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {projects.map((proj) => {
            // Check roles
            const isOwner = proj.ownerId === user?.id;
            const isSysAdmin = user?.role === 'ADMIN';
            
            // Find local role if any
            const localMember = proj.members?.find(m => m.userId === user?.id);
            const isProjectAdmin = localMember?.role === 'ADMIN';
            const canEdit = isSysAdmin || isOwner || isProjectAdmin;
            const canDelete = isSysAdmin || isOwner;

            return (
              <div
                key={proj.id}
                onClick={() => navigate(`/projects/${proj.id}`)}
                className="glass-panel glass-panel-hover"
                style={{
                  padding: '1.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  position: 'relative'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {proj.name}
                    </h3>
                    
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      {canEdit && (
                        <button
                          onClick={(e) => openEditModal(proj, e)}
                          style={{ color: 'var(--text-secondary)', padding: '0.25rem', borderRadius: '4px', cursor: 'pointer' }}
                          title="Edit Project"
                        >
                          <Edit2 size={15} />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={(e) => openDeleteModal(proj, e)}
                          style={{ color: '#ef4444', padding: '0.25rem', borderRadius: '4px', cursor: 'pointer' }}
                          title="Delete Project"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                  
                  <p style={{
                    color: 'var(--text-secondary)',
                    fontSize: '0.875rem',
                    lineHeight: 1.5,
                    minHeight: '4.5em',
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    textOverflow: 'ellipsis'
                  }}>
                    {proj.description || 'No description provided.'}
                  </p>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderTop: '1px solid var(--glass-border)',
                  paddingTop: '1rem',
                  marginTop: 'auto',
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Calendar size={14} />
                    <span>Created {formatDate(proj.createdAt)}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Users size={14} />
                    <span>{(proj.members || []).length} Members</span>
                  </div>
                </div>

                {/* Team Avatars preview list */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div className="avatar" style={{ width: '22px', height: '22px', fontSize: '0.7rem', background: 'var(--color-primary-glow)', color: 'var(--color-primary)' }}>
                      {getInitials(proj.owner.name)}
                    </div>
                    <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Owner: {isOwner ? 'You' : proj.owner.name}
                    </span>
                  </div>

                  {/* Show project members count stack */}
                  <div style={{ display: 'flex', paddingLeft: '8px' }}>
                    {(proj.members || []).slice(0, 4).map((member, idx) => (
                      <div
                        key={member.id}
                        className="avatar"
                        style={{
                          width: '20px',
                          height: '20px',
                          fontSize: '0.65rem',
                          marginLeft: idx === 0 ? '0' : '-6px',
                          border: '1px solid var(--bg-secondary)',
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: 'var(--text-secondary)'
                        }}
                        title={member.user.name}
                      >
                        {getInitials(member.user.name)}
                      </div>
                    ))}
                    {(proj.members || []).length > 4 && (
                      <div
                        className="avatar"
                        style={{
                          width: '20px',
                          height: '20px',
                          fontSize: '0.65rem',
                          marginLeft: '-6px',
                          border: '1px solid var(--bg-secondary)',
                          background: 'var(--bg-tertiary)',
                          color: 'var(--text-muted)'
                        }}
                      >
                        +{proj.members!.length - 4}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE MODAL */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create New Project">
        {error && <div className="alert alert-error"><AlertTriangle size={18} /><span>{error}</span></div>}
        <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label className="form-label">Project Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Website Redesign"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description (Optional)</label>
            <textarea
              className="form-control"
              placeholder="Provide a brief summary of the goals, links, or context."
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>
              {formLoading ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT MODAL */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Project Details">
        {error && <div className="alert alert-error"><AlertTriangle size={18} /><span>{error}</span></div>}
        <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label className="form-label">Project Name</label>
            <input
              type="text"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description (Optional)</label>
            <textarea
              className="form-control"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>
              {formLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* DELETE MODAL */}
      <Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Confirm Project Deletion">
        {error && <div className="alert alert-error"><AlertTriangle size={18} /><span>{error}</span></div>}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <AlertTriangle size={36} style={{ color: '#ef4444', flexShrink: 0 }} />
          <div>
            <p style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
              Are you absolutely sure you want to delete this project?
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
              This will permanently delete the project, all associated tasks, and remove all member associations. This action is irreversible.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-secondary" onClick={() => setIsDeleteOpen(false)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteSubmit} disabled={formLoading}>
            {formLoading ? 'Deleting...' : 'Delete Project'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
