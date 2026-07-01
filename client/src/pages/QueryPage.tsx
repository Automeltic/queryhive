import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import { GET_QUERY, GET_QUERY_VERSIONS } from '../graphql/queries';
import { useStore } from '../stores/appStore';
import { useCollaboration } from '../hooks/useCollaboration';
import QueryEditor from '../components/QueryEditor';

export default function QueryPage() {
  const { workspaceId, queryId } = useParams<{ workspaceId: string; queryId: string }>();
  const navigate = useNavigate();
  const { currentConnection } = useStore();

  const { data, loading } = useQuery(GET_QUERY, {
    variables: { id: queryId },
    skip: !queryId,
  });

  const { data: versionsData } = useQuery(GET_QUERY_VERSIONS, {
    variables: { queryId },
    skip: !queryId,
  });

  const { isConnected } = useCollaboration(workspaceId || null);

  useEffect(() => {
    if (data?.query && !currentConnection) {
      // Set connection from query
    }
  }, [data, currentConnection]);

  if (loading) {
    return (
      <div className="app">
        <div className="loading">
          <div className="spinner"></div>
          Loading query...
        </div>
      </div>
    );
  }

  if (!data?.query) {
    return (
      <div className="app">
        <div className="empty-state">
          <h3>Query not found</h3>
          <button className="btn btn-primary" onClick={() => navigate(`/workspace/${workspaceId}`)}>
            Back to Workspace
          </button>
        </div>
      </div>
    );
  }

  const query = data.query;

  return (
    <div className="app">
      <header className="top-bar">
        <div className="top-bar-title">
          {query.name}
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
          <button className="btn btn-secondary" onClick={() => navigate(`/workspace/${workspaceId}`)}>
            Back
          </button>
        </div>
      </header>

      <div className="workspace-content">
        <div className="query-editor-panel">
          <QueryEditor
            workspaceId={workspaceId || ''}
            connectionId={query.connectionId}
            currentQuery={query}
            versions={versionsData?.queryVersions || []}
          />
        </div>
      </div>
    </div>
  );
}
