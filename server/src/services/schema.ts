import { v4 as uuidv4 } from 'uuid';
import db from '../models/db';
import { getConnectionById, createQueryConnection } from './connection';

export interface CachedTable {
  id: string;
  connection_id: string;
  schema_name: string;
  table_name: string;
  columns: ColumnInfo[];
  refreshed_at: Date;
}

export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
}

export async function refreshSchema(connectionId: string): Promise<CachedTable[]> {
  const connection = await getConnectionById(connectionId);
  if (!connection) {
    throw new Error('Connection not found');
  }
  
  const dbInstance = await createQueryConnection(connection);
  
  let tables: any[] = [];
  
  if (connection.type === 'postgresql') {
    const result: any = await dbInstance.raw(`
      SELECT
        table_schema as schema_name,
        table_name
      FROM information_schema.tables
      WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY table_schema, table_name
    `);
    tables = result.rows || result;
  } else {
    tables = await dbInstance.raw(`
      SELECT 
        TABLE_SCHEMA as schema_name,
      TABLE_NAME as table_name
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA NOT IN ('mysql', 'information_schema', 'performance_schema', 'sys')
      ORDER BY TABLE_SCHEMA, TABLE_NAME
    `);
  }
  
  const cachedTables: CachedTable[] = [];
  
  for (const table of tables) {
    const schemaName = table.schema_name;
    const tableName = table.table_name;
    
    let columns: any[] = [];
    
    if (connection.type === 'postgresql') {
      const cols = await dbInstance.raw(`
        SELECT 
          column_name as name,
          data_type as type,
          is_nullable = 'YES' as nullable
        FROM information_schema.columns
        WHERE table_schema = $1 AND table_name = $2
        ORDER BY ordinal_position
      `, [schemaName, tableName]);
      columns = cols.rows || cols;
    } else {
      const cols = await dbInstance.raw(`
        SELECT 
          COLUMN_NAME as name,
          DATA_TYPE as type,
          IS_NULLABLE = 'YES' as nullable
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
        ORDER BY ORDINAL_POSITION
      `, [schemaName, tableName]);
      columns = cols[0] || cols;
    }
    
    const columnInfos: ColumnInfo[] = columns.map((col: any) => ({
      name: col.name,
      type: col.type,
      nullable: col.nullable === true || col.nullable === 'YES',
    }));
    
    await db('cached_tables')
      .insert({
        id: uuidv4(),
        connection_id: connectionId,
        schema_name: schemaName,
        table_name: tableName,
        columns: JSON.stringify(columnInfos),
        refreshed_at: new Date(),
      })
      .onConflict(['connection_id', 'schema_name', 'table_name'])
      .merge({
        columns: JSON.stringify(columnInfos),
        refreshed_at: new Date(),
      });
    
    cachedTables.push({
      id: uuidv4(),
      connection_id: connectionId,
      schema_name: schemaName,
      table_name: tableName,
      columns: columnInfos,
      refreshed_at: new Date(),
    });
  }
  
  await dbInstance.destroy();
  
  return cachedTables;
}

export async function getCachedTables(connectionId: string): Promise<CachedTable[]> {
  const tables = await db('cached_tables')
    .where('connection_id', connectionId)
    .select('*')
    .orderBy('schema_name')
    .orderBy('table_name');
  
  return tables.map(table => ({
    ...table,
    columns: JSON.parse(table.columns),
  }));
}

export async function getTableByName(connectionId: string, schemaName: string, tableName: string): Promise<CachedTable | null> {
  const table = await db('cached_tables')
    .where({
      connection_id: connectionId,
      schema_name: schemaName,
      table_name: tableName,
    })
    .first();
  
  if (!table) return null;
  
  return {
    ...table,
    columns: JSON.parse(table.columns),
  };
}

export async function clearSchemaCache(connectionId: string): Promise<void> {
  await db('cached_tables').where('connection_id', connectionId).delete();
}
