import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { GET_SCHEMA_TABLES } from '../graphql/queries';

interface Column {
  name: string;
  type: string;
  nullable: boolean;
}

interface Table {
  id: string;
  schemaName: string;
  tableName: string;
  columns: Column[];
}

interface SchemaExplorerProps {
  connectionId: string | undefined;
  onRefresh: () => void;
  onSelectTable: (schema: string, table: string, column: string | null) => void;
}

export default function SchemaExplorer({ connectionId, onRefresh, onSelectTable }: SchemaExplorerProps) {
  const [expandedTables, setExpandedTables] = useState<Set<string>>(new Set());

  const { data, loading } = useQuery(GET_SCHEMA_TABLES, {
    variables: { connectionId },
    skip: !connectionId,
    fetchPolicy: 'cache-and-network',
  });

  const toggleTable = (tableId: string) => {
    setExpandedTables((prev) => {
      const next = new Set(prev);
      if (next.has(tableId)) {
        next.delete(tableId);
      } else {
        next.add(tableId);
      }
      return next;
    });
  };

  const handleDragStart = (e: React.DragEvent, schema: string, table: string, column: string) => {
    e.dataTransfer.setData('text/plain', `${schema}.${table}.${column}`);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragEnd = () => {
  };

  const handleColumnClick = (schema: string, table: string, column: string) => {
    onSelectTable(schema, table, column);
  };

  if (!connectionId) {
    return (
      <div className="schema-explorer">
        <div className="schema-explorer-header">
          <h3>Schema Explorer</h3>
        </div>
        <div className="empty-state" style={{ padding: '40px 20px' }}>
          <p style={{ fontSize: '13px' }}>Select a connection to view schema</p>
        </div>
      </div>
    );
  }

  const tables: Table[] = data?.schemaTables || [];
  const groupedTables = tables.reduce((acc: Record<string, Table[]>, table) => {
    const schema = table.schemaName;
    if (!acc[schema]) acc[schema] = [];
    acc[schema].push(table);
    return acc;
  }, {});

  return (
    <div className="schema-explorer">
      <div className="schema-explorer-header">
        <h3>Schema Explorer</h3>
        <button
          className="btn btn-secondary"
          onClick={onRefresh}
          style={{ padding: '6px 10px', fontSize: '12px' }}
          disabled={loading}
        >
          {loading ? '...' : 'Refresh'}
        </button>
      </div>

      <div className="schema-tree">
        {loading && tables.length === 0 ? (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        ) : tables.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <p style={{ fontSize: '13px' }}>No tables found. Click Refresh to load schema.</p>
          </div>
        ) : (
          Object.entries(groupedTables).map(([schema, schemaTables]) => (
            <div key={schema} className="schema-section" style={{ marginBottom: '16px' }}>
              <div style={{
                fontSize: '11px',
                fontWeight: 600,
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                padding: '8px 0',
                letterSpacing: '0.5px',
              }}>
                {schema}
              </div>
              {schemaTables.map((table) => {
                const isExpanded = expandedTables.has(table.tableName);
                return (
                  <div key={table.tableName} className="schema-table">
                    <div
                      className="table-header"
                      onClick={() => toggleTable(table.tableName)}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', `${table.schemaName}.${table.tableName}`);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                    >
                      <span style={{ fontSize: '12px' }}>
                        {isExpanded ? '▼' : '▶'}
                      </span>
                      <span className="table-icon">📋</span>
                      <span className="table-name">{table.tableName}</span>
                    </div>
                    {isExpanded && (
                      <div className="table-columns">
                        {table.columns.map((column) => (
                          <div
                            key={column.name}
                            className="column-item"
                            draggable
                            onDragStart={(e) => handleDragStart(e, table.schemaName, table.tableName, column.name)}
                            onDragEnd={handleDragEnd}
                            onClick={() => handleColumnClick(table.schemaName, table.tableName, column.name)}
                          >
                            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                              {column.nullable ? '○' : '●'}
                            </span>
                            <span>{column.name}</span>
                            <span className="column-type">{column.type}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
