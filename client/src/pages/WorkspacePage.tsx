import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@apollo/client';
import { GET_WORKSPACE } from '../graphql/queries';
import { ADD_CONNECTION, REFRESH_SCHEMA } from '../graphql/mutations';
import { useStore } from '../stores/appStore';
import { useCollaboration } from '../hooks/useCollaboration';
import SchemaExplorer from '../components/SchemaExplorer';
import ChatPanel from '../components/ChatPanel';
import QueryEditor from '../components/QueryEditor';

export default function WorkspacePage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const { setCurrentWorkspace, currentConnection, setCurrentConnection } = useStore();
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [connectionForm, setConnectionForm] = useState({
    name: '',
    type: 'postgresql',
    host: 'localhost',
    port: 5432,
    database: '',
    username: '',
    password: '',
    ssl: false,
  });

  const { data, loading, refetch } = useQuery(GET_WORKSPACE, {
    variables: { id: workspaceId },
    skip: !workspaceId,
  });

  const [addConnection] = useMutation(ADD_CONNECTION, {
    onCompleted: () => {
      setShowConnectionModal(false);
      refetch();
    },
  });

  const [refreshSchema] = useMutation(REFRESH_SCHEMA);

  const { isConnected, users, messages, sendChatMessage } = useCollaboration(workspaceId || null);

  useEffect(() => {
    if (data?.workspace) {
      setCurrentWorkspace({
        id: data.workspace.id,
        name: data.workspace.name,
        description: data.workspace.description,
        ownerId: data.workspace.ownerId,
      });

      if (data.workspace.connections?.length > 0 && !currentConnection) {
        setCurrentConnection({
          id: data.workspace.connections[0].id,
          name: data.workspace.connections[0].name,
          type: data.workspace.connections[0].type,
        });
      }
    }
  }, [data, setCurrentWorkspace, setCurrentConnection, currentConnection]);

  const handleAddConnection = (e: React.FormEvent) => {
    e.preventDefault();
    addConnection({
      variables: {
        workspaceId,
        input: connectionForm,
      },
    });
  };

  const handleRefreshSchema = async () => {
    if (currentConnection?.id) {
      await refreshSchema({ variables: { connectionId: currentConnection.id } });
    }
  };

  if (loading) {
    return (
      <div className="app">
        <div className="loading">
          <div className="spinner"></div>
          Loading workspace...
        </div>
      </div>
    );
  }

  if (!data?.workspace) {
    return (
      <div className="app">
        <div className="empty-state">
          <h3>Workspace not found</h3>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Back to Workspaces
          </button>
        </div>
      </div>
    );
  }

  const workspace = data.workspace;

  return (
    <div className="app">
      <header className="top-bar">
        <div className="top-bar-title">
          {workspace.name}
          {isConnected && (
            <span style={{
              marginLeft: '12px',
              fontSize: '12px',
              padding: '4px 8px',
              background: 'var(--success)',
              color: 'white',
              borderRadius: '4px',
            }}>
              Live
            </span>
          )}
        </div>
        <div className="top-bar-actions">
          <select
            value={currentConnection?.id || ''}
            onChange={(e) => {
              const conn = workspace.connections.find((c: any) => c.id === e.target.value);
              if (conn) {
                setCurrentConnection({
                  id: conn.id,
                  name: conn.name,
                  type: conn.type,
                });
              }
            }}
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              background: 'var(--bg-primary)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="">Select Connection</option>
            {workspace.connections?.map((conn: any) => (
              <option key={conn.id} value={conn.id}>
                {conn.name} ({conn.type})
              </option>
            ))}
          </select>
          <button className="btn btn-secondary" onClick={() => setShowConnectionModal(true)}>
            + Add Connection
          </button>
        </div>
      </header>

      <div className="workspace-content">
        <SchemaExplorer
          connectionId={currentConnection?.id}
          onRefresh={handleRefreshSchema}
          onSelectTable={(_schema, _table, _column) => {
            // Insert table/column into editor
          }}
        />

        <div className="query-editor-panel">
          <QueryEditor
            workspaceId={workspaceId || ''}
            connectionId={currentConnection?.id}
          />
        </div>

        <ChatPanel
          messages={messages}
          users={users}
          onSendMessage={sendChatMessage}
        />
      </div>

      {showConnectionModal && (
        <div className="modal-overlay" onClick={() => setShowConnectionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Connection</h2>
              <button className="modal-close" onClick={() => setShowConnectionModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleAddConnection}>
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={connectionForm.name}
                  onChange={(e) => setConnectionForm({ ...connectionForm, name: e.target.value })}
                  placeholder="My Database"
                  required
                />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select
                  value={connectionForm.type}
                  onChange={(e) => setConnectionForm({
                    ...connectionForm,
                    type: e.target.value,
                    port: e.target.value === 'postgresql' ? 5432 : 3306,
                  })}
                >
                  <option value="postgresql">PostgreSQL</option>
                  <option value="mysql">MySQL</option>
                </select>
              </div>
              <div className="form-group">
                <label>Host</label>
                <input
                  type="text"
                  value={connectionForm.host}
                  onChange={(e) => setConnectionForm({ ...connectionForm, host: e.target.value })}
                  placeholder="localhost"
                  required
                />
              </div>
              <div className="form-group">
                <label>Port</label>
                <input
                  type="number"
                  value={connectionForm.port}
                  onChange={(e) => setConnectionForm({ ...connectionForm, port: parseInt(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Database</label>
                <input
                  type="text"
                  value={connectionForm.database}
                  onChange={(e) => setConnectionForm({ ...connectionForm, database: e.target.value })}
                  placeholder="mydb"
                  required
                />
              </div>
              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  value={connectionForm.username}
                  onChange={(e) => setConnectionForm({ ...connectionForm, username: e.target.value })}
                  placeholder="postgres"
                  required
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  value={connectionForm.password}
                  onChange={(e) => setConnectionForm({ ...connectionForm, password: e.target.value })}
                  placeholder="********"
                  required
                />
              </div>
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={connectionForm.ssl}
                    onChange={(e) => setConnectionForm({ ...connectionForm, ssl: e.target.checked })}
                  />
                  {' '}Use SSL
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowConnectionModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Connection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
