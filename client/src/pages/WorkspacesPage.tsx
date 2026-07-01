import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@apollo/client';
import { GET_WORKSPACES } from '../graphql/queries';
import { CREATE_WORKSPACE } from '../graphql/mutations';
import { useStore } from '../stores/appStore';

export default function WorkspacesPage() {
  const navigate = useNavigate();
  const { user, logout } = useStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const { data, loading, refetch } = useQuery(GET_WORKSPACES);
  const [createWorkspace] = useMutation(CREATE_WORKSPACE, {
    onCompleted: () => {
      setShowCreateModal(false);
      setNewName('');
      setNewDescription('');
      refetch();
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createWorkspace({ variables: { name: newName, description: newDescription } });
  };

  return (
    <div className="app">
      <header className="top-bar">
        <div className="top-bar-title">QueryHive</div>
        <div className="top-bar-actions">
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {user?.email}
          </span>
          <button className="btn btn-secondary" onClick={logout}>Logout</button>
        </div>
      </header>

      <main style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700 }}>Workspaces</h1>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Workspace
          </button>
        </div>

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            Loading workspaces...
          </div>
        ) : data?.workspaces?.length === 0 ? (
          <div className="empty-state">
            <h3>No workspaces yet</h3>
            <p>Create your first workspace to start collaborating on SQL queries.</p>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              Create Workspace
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {data?.workspaces?.map((workspace: any) => (
              <div
                key={workspace.id}
                onClick={() => navigate(`/workspace/${workspace.id}`)}
                style={{
                  padding: '24px',
                  background: 'var(--bg-primary)',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
                  {workspace.name}
                </h3>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  {workspace.description || 'No description'}
                </p>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Created {new Date(workspace.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Workspace</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="My Workspace"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Optional description..."
                  rows={3}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
