import { useState, useRef, useCallback, useEffect } from 'react';
import { useMutation } from '@apollo/client';
import Editor, { OnMount, OnChange } from '@monaco-editor/react';
import { CREATE_QUERY, SAVE_QUERY_VERSION, EXECUTE_QUERY, DELETE_QUERY } from '../graphql/mutations';
import { useCollaboration } from '../hooks/useCollaboration';

interface Query {
  id: string;
  name: string;
  currentVersionId: string;
  currentVersion?: {
    sqlText: string;
    version: number;
  };
}

interface Version {
  id: string;
  version: number;
  sqlText: string;
  createdAt: string;
  createdBy: string;
}

interface QueryEditorProps {
  workspaceId: string;
  connectionId: string | undefined;
  currentQuery?: Query;
  versions?: Version[];
}

interface QueryResult {
  columns: { name: string; type: string }[];
  rows: any[];
  rowCount: number;
  executionTimeMs: number;
}

export default function QueryEditor({
  workspaceId,
  connectionId,
  currentQuery,
  versions = [],
}: QueryEditorProps) {
  const [sql, setSql] = useState('');
  const [queryName, setQueryName] = useState('');
  const [activeResultTab, setActiveResultTab] = useState<'table' | 'pivot'>('table');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null);

  const editorRef = useRef<any>(null);

  const { sendCursorPosition, sendQueryUpdate } = useCollaboration(workspaceId);

  const [createQuery] = useMutation(CREATE_QUERY);
  const [saveQueryVersion] = useMutation(SAVE_QUERY_VERSION);
  const [executeQuery] = useMutation(EXECUTE_QUERY);
  const [deleteQuery] = useMutation(DELETE_QUERY);

  useEffect(() => {
    if (currentQuery?.currentVersion?.sqlText) {
      setSql(currentQuery.currentVersion.sqlText);
      setQueryName(currentQuery.name);
    }
  }, [currentQuery]);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;

    monaco.editor.defineTheme('queryhive-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#1e293b',
      },
    });

    editor.onDidChangeCursorPosition((e) => {
      sendCursorPosition(currentQuery?.id || 'new', {
        lineNumber: e.position.lineNumber,
        column: e.position.column,
      });
    });
  };

  const handleEditorChange: OnChange = (value) => {
    setSql(value || '');
    if (currentQuery) {
      sendQueryUpdate(currentQuery.id, value || '');
    }
  };

  const handleExecute = async () => {
    if (!connectionId || !sql.trim()) return;

    setIsExecuting(true);
    setError(null);

    try {
      const { data } = await executeQuery({
        variables: { connectionId, sqlText: sql },
      });

      if (data?.executeQuery) {
        setResult(data.executeQuery);
      }
    } catch (err: any) {
      setError(err.message || 'Query execution failed');
      setResult(null);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSave = async () => {
    if (!currentQuery || !sql.trim()) return;

    try {
      await saveQueryVersion({
        variables: { queryId: currentQuery.id, sqlText: sql },
      });
    } catch (err: any) {
      setError(err.message || 'Failed to save query');
    }
  };

  const handleCreateQuery = async () => {
    if (!connectionId || !sql.trim() || !queryName.trim()) return;

    try {
      const { data } = await createQuery({
        variables: {
          workspaceId,
          connectionId,
          name: queryName,
          sqlText: sql,
        },
      });

      if (data?.createQuery) {
        setQueryName(data.createQuery.name);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create query');
    }
  };

  const handleDeleteQuery = async () => {
    if (!currentQuery) return;

    if (window.confirm('Are you sure you want to delete this query?')) {
      try {
        await deleteQuery({ variables: { id: currentQuery.id } });
        window.location.reload();
      } catch (err: any) {
        setError(err.message || 'Failed to delete query');
      }
    }
  };

  const handleRestoreVersion = (version: Version) => {
    setSql(version.sqlText);
    setSelectedVersion(version);
    setShowHistory(false);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('text/plain');
    if (!data || !editorRef.current) return;

    const editor = editorRef.current;
    const position = editor.getPosition();
    
    let insertText = data;
    if (data.includes('.')) {
      const parts = data.split('.');
      if (parts.length === 3) {
        insertText = `"${parts[0]}"."${parts[1]}"."${parts[2]}"`;
      } else if (parts.length === 2) {
        insertText = `"${parts[0]}"."${parts[1]}"`;
      }
    }

    editor.executeEdits('drag-drop', [{
      range: {
        startLineNumber: position.lineNumber,
        startColumn: position.column,
        endLineNumber: position.lineNumber,
        endColumn: position.column,
      },
      text: insertText,
    }]);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  return (
    <div className="query-editor-panel" onDrop={handleDrop} onDragOver={handleDragOver}>
      <div className="editor-toolbar">
        <div className="editor-toolbar-left">
          <input
            type="text"
            className="query-name-input"
            value={queryName}
            onChange={(e) => setQueryName(e.target.value)}
            placeholder="Query name..."
          />
          {currentQuery && (
            <button className="btn btn-secondary" onClick={() => setShowHistory(!showHistory)}>
              History
            </button>
          )}
        </div>
        <div className="editor-toolbar-right">
          {!currentQuery && (
            <button
              className="btn btn-primary"
              onClick={handleCreateQuery}
              disabled={!connectionId || !sql.trim() || !queryName.trim()}
            >
              Create
            </button>
          )}
          {currentQuery && (
            <button className="btn btn-secondary" onClick={handleSave}>
              Save
            </button>
          )}
          <button
            className="btn btn-success"
            onClick={handleExecute}
            disabled={!connectionId || !sql.trim() || isExecuting}
          >
            {isExecuting ? 'Executing...' : 'Execute'}
          </button>
          {currentQuery && (
            <button className="btn btn-danger" onClick={handleDeleteQuery}>
              Delete
            </button>
          )}
        </div>
      </div>

      {showHistory && versions.length > 0 && (
        <div style={{
          padding: '12px',
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
            Version History
          </div>
          <div className="version-history">
            {versions.map((version) => (
              <div
                key={version.id}
                className="version-item"
                onClick={() => handleRestoreVersion(version)}
                style={{
                  border: selectedVersion?.id === version.id ? '2px solid var(--primary)' : undefined,
                }}
              >
                <div className="version-info">
                  <span className="version-number">Version {version.version}</span>
                  <span className="version-date">
                    {new Date(version.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="version-actions">
                  <button className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '11px' }}>
                    Restore
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="editor-container">
        <Editor
          height="100%"
          defaultLanguage="sql"
          value={sql}
          onChange={handleEditorChange}
          onMount={handleEditorMount}
          theme="queryhive-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
            padding: { top: 16 },
          }}
        />
      </div>

      {error && (
        <div className="error-message" style={{ margin: '16px' }}>
          {error}
        </div>
      )}

      {result && (
        <div className="result-panel">
          <div className="result-tabs">
            <div
              className={`result-tab ${activeResultTab === 'table' ? 'active' : ''}`}
              onClick={() => setActiveResultTab('table')}
            >
              Table
            </div>
            <div
              className={`result-tab ${activeResultTab === 'pivot' ? 'active' : ''}`}
              onClick={() => setActiveResultTab('pivot')}
            >
              Pivot View
            </div>
          </div>

          <div className="result-content">
            {activeResultTab === 'table' ? (
              <div style={{ overflow: 'auto' }}>
                <table className="result-table">
                  <thead>
                    <tr>
                      {result.columns.map((col) => (
                        <th key={col.name}>{col.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, i) => (
                      <tr key={i}>
                        {result.columns.map((col) => (
                          <td key={col.name}>
                            {row[col.name] === null ? (
                              <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>null</span>
                            ) : (
                              String(row[col.name])
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="pivot-table">
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${result.columns.length}, 1fr)`,
                  gap: '1px',
                  background: 'var(--border)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                }}>
                  {result.columns.map((col) => (
                    <div key={col.name} className="pivot-cell col-header">
                      {col.name}
                    </div>
                  ))}
                  {result.rows.slice(0, 10).map((row, i) => (
                    result.columns.map((col) => (
                      <div key={`${i}-${col.name}`} className="pivot-cell value-cell">
                        {row[col.name] === null ? (
                          <span style={{ color: 'var(--text-muted)' }}>-</span>
                        ) : (
                          String(row[col.name])
                        )}
                      </div>
                    ))
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="result-meta">
            <span>Rows: {result.rowCount}</span>
            <span>Execution time: {result.executionTimeMs}ms</span>
            <span>Columns: {result.columns.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}
