import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import {
  ListTodo,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Calendar,
  ChevronRight,
  FolderOpen
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { dashboardStats, fetchDashboardStats, loading } = useProjects();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  if (loading && !dashboardStats) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid var(--glass-border)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p style={{ color: 'var(--text-secondary)' }}>Loading dashboard analytics...</p>
        </div>
      </div>
    );
  }

  const stats = dashboardStats || {
    summary: { total: 0, todo: 0, inProgress: 0, review: 0, done: 0, overdue: 0 },
    priority: { low: 0, medium: 0, high: 0 },
    myTasks: { total: 0, todo: 0, inProgress: 0, review: 0, done: 0, overdue: 0, tasks: [] },
    overdueList: [],
    projectProgress: []
  };

  const getPercentage = (value: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div>
      {/* Header Welcome Banner */}
      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderLeft: '5px solid var(--color-primary)' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            Hello, {user?.name}! 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Here is a summary of your workspace activities and project timelines.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255, 255, 255, 0.05)', padding: '0.5rem 1rem', borderRadius: '20px', border: '1px solid var(--glass-border)', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          <Calendar size={16} />
          {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="metrics-grid">
        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span>Total Tasks</span>
            <ListTodo size={18} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="metric-value">{stats.summary.total}</div>
        </div>

        <div className="glass-panel metric-card progress">
          <div className="metric-header">
            <span>In Progress</span>
            <TrendingUp size={18} style={{ color: 'var(--status-progress)' }} />
          </div>
          <div className="metric-value">{stats.summary.inProgress}</div>
        </div>

        <div className="glass-panel metric-card review">
          <div className="metric-header">
            <span>In Review</span>
            <Clock size={18} style={{ color: 'var(--status-review)' }} />
          </div>
          <div className="metric-value">{stats.summary.review}</div>
        </div>

        <div className="glass-panel metric-card done">
          <div className="metric-header">
            <span>Completed</span>
            <CheckCircle2 size={18} style={{ color: 'var(--status-done)' }} />
          </div>
          <div className="metric-value">{stats.summary.done}</div>
        </div>

        <div className="glass-panel metric-card overdue">
          <div className="metric-header">
            <span>Overdue Alert</span>
            <AlertTriangle size={18} style={{ color: 'var(--color-danger)' }} />
          </div>
          <div className="metric-value" style={{ color: stats.summary.overdue > 0 ? 'var(--color-danger)' : 'inherit' }}>
            {stats.summary.overdue}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        {/* Status Breakdown & Priority distribution */}
        <div className="glass-panel chart-card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
            Workspace Metrics & Priorities
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', flexWrap: 'wrap' }}>
            {/* Status Chart */}
            <div>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '1rem' }}>Task Distribution</h4>
              <div className="bar-chart">
                <div className="bar-row">
                  <span className="bar-label">To Do</span>
                  <div className="bar-wrapper">
                    <div className="bar-fill" style={{ width: `${getPercentage(stats.summary.todo, stats.summary.total)}%`, backgroundColor: 'var(--status-todo)' }}></div>
                  </div>
                  <span className="bar-value">{stats.summary.todo}</span>
                </div>
                <div className="bar-row">
                  <span className="bar-label">In Progress</span>
                  <div className="bar-wrapper">
                    <div className="bar-fill" style={{ width: `${getPercentage(stats.summary.inProgress, stats.summary.total)}%`, backgroundColor: 'var(--status-progress)' }}></div>
                  </div>
                  <span className="bar-value">{stats.summary.inProgress}</span>
                </div>
                <div className="bar-row">
                  <span className="bar-label">In Review</span>
                  <div className="bar-wrapper">
                    <div className="bar-fill" style={{ width: `${getPercentage(stats.summary.review, stats.summary.total)}%`, backgroundColor: 'var(--status-review)' }}></div>
                  </div>
                  <span className="bar-value">{stats.summary.review}</span>
                </div>
                <div className="bar-row">
                  <span className="bar-label">Completed</span>
                  <div className="bar-wrapper">
                    <div className="bar-fill" style={{ width: `${getPercentage(stats.summary.done, stats.summary.total)}%`, backgroundColor: 'var(--status-done)' }}></div>
                  </div>
                  <span className="bar-value">{stats.summary.done}</span>
                </div>
              </div>
            </div>

            {/* Priority Chart */}
            <div>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '1rem' }}>Priority Distribution</h4>
              <div className="bar-chart">
                <div className="bar-row">
                  <span className="bar-label">High</span>
                  <div className="bar-wrapper">
                    <div className="bar-fill" style={{ width: `${getPercentage(stats.priority.high, stats.summary.total)}%`, backgroundColor: 'var(--color-danger)' }}></div>
                  </div>
                  <span className="bar-value">{stats.priority.high}</span>
                </div>
                <div className="bar-row">
                  <span className="bar-label">Medium</span>
                  <div className="bar-wrapper">
                    <div className="bar-fill" style={{ width: `${getPercentage(stats.priority.medium, stats.summary.total)}%`, backgroundColor: 'var(--color-warning)' }}></div>
                  </div>
                  <span className="bar-value">{stats.priority.medium}</span>
                </div>
                <div className="bar-row">
                  <span className="bar-label">Low</span>
                  <div className="bar-wrapper">
                    <div className="bar-fill" style={{ width: `${getPercentage(stats.priority.low, stats.summary.total)}%`, backgroundColor: 'var(--color-success)' }}></div>
                  </div>
                  <span className="bar-value">{stats.priority.low}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Project progress widget */}
        <div className="glass-panel chart-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
            Projects Status
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', overflowY: 'auto', flex: 1, maxHeight: '180px' }}>
            {stats.projectProgress.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic', fontSize: '0.9rem' }}>No projects created yet.</p>
            ) : (
              stats.projectProgress.map(p => (
                <div key={p.id} onClick={() => navigate(`/projects/${p.id}`)} style={{ cursor: 'pointer' }} className="glass-panel-hover">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                    <span style={{ color: 'var(--color-secondary)' }}>{p.progress}%</span>
                  </div>
                  <div className="progress-bar-track">
                    <div className="progress-bar-fill" style={{ width: `${p.progress}%` }}></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Lists Section: Overdue & My Tasks */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', flexWrap: 'wrap' }}>
        {/* Overdue tasks panel */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem', marginBottom: '1rem', color: 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={18} />
            Overdue Tasks ({stats.overdueList.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto' }}>
            {stats.overdueList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                <CheckCircle2 size={32} style={{ color: 'var(--color-success)', marginBottom: '0.5rem' }} />
                <p style={{ fontSize: '0.9rem' }}>All good! No tasks are overdue.</p>
              </div>
            ) : (
              stats.overdueList.map(t => (
                <div key={t.id} onClick={() => navigate(`/projects/${t.id}`)} className="glass-panel" style={{ padding: '0.75rem 1rem', background: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fca5a5' }}>{t.title}</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                      <span>Project: <strong>{t.projectName}</strong></span>
                      <span>•</span>
                      <span>Assignee: <strong>{t.assigneeName}</strong></span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--color-danger)', fontSize: '0.75rem', fontWeight: 700 }}>
                    <Clock size={12} />
                    {formatDate(t.dueDate)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* My Tasks panel */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FolderOpen size={18} style={{ color: 'var(--color-primary)' }} />
            Assigned to Me ({stats.myTasks.total})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto' }}>
            {stats.myTasks.tasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                <ListTodo size={32} style={{ color: 'var(--color-primary)', marginBottom: '0.5rem' }} />
                <p style={{ fontSize: '0.9rem' }}>No tasks assigned to you yet.</p>
              </div>
            ) : (
              stats.myTasks.tasks.map(t => (
                <div
                  key={t.id}
                  onClick={() => navigate(`/projects/${t.projectId}`)}
                  className="glass-panel glass-panel-hover"
                  style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                >
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>{t.title}</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                      Project: <strong>{t.project?.name || 'Loading...'}</strong>
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span>
                    <span className={`badge badge-${t.status.toLowerCase()}`}>{t.status.replace('_', ' ')}</span>
                    <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Simple animation keyframe mapping for custom loading spinner
const style = document.createElement('style');
style.textContent = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;
document.head.appendChild(style);
