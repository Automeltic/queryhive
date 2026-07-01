import { v4 as uuidv4 } from 'uuid';
import db from '../models/db';
import { getConnectionById, createQueryConnection } from './connection';

export interface Query {
  id: string;
  workspace_id: string;
  connection_id: string;
  name: string;
  current_version_id: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface QueryVersion {
  id: string;
  query_id: string;
  sql_text: string;
  version: number;
  created_by: string;
  created_at: Date;
}

export interface QueryResult {
  columns: { name: string; type: string }[];
  rows: any[];
  rowCount: number;
  executionTimeMs: number;
}

export async function createQuery(
  workspaceId: string,
  connectionId: string,
  name: string,
  sqlText: string,
  userId: string
): Promise<Query> {
  const queryId = uuidv4();
  const versionId = uuidv4();
  
  await db.transaction(async (trx) => {
    const [query] = await trx('queries')
      .insert({
        id: queryId,
        workspace_id: workspaceId,
        connection_id: connectionId,
        name,
        current_version_id: versionId,
        created_by: userId,
      })
      .returning('*');
    
    await trx('query_versions')
      .insert({
        id: versionId,
        query_id: queryId,
        sql_text: sqlText,
        version: 1,
        created_by: userId,
      });
    
    return query;
  });
  
  return getQueryById(queryId) as Promise<Query>;
}

export async function getQueryById(id: string): Promise<Query | null> {
  const query = await db('queries').where('id', id).first();
  return query || null;
}

export async function getQueriesByWorkspace(workspaceId: string): Promise<Query[]> {
  return db('queries')
    .where('workspace_id', workspaceId)
    .orderBy('updated_at', 'desc');
}

export async function getQueryVersions(queryId: string): Promise<QueryVersion[]> {
  return db('query_versions')
    .where('query_id', queryId)
    .orderBy('version', 'desc');
}

export async function getQueryVersion(versionId: string): Promise<QueryVersion | null> {
  const version = await db('query_versions').where('id', versionId).first();
  return version || null;
}

export async function getCurrentVersion(queryId: string): Promise<QueryVersion | null> {
  const query = await getQueryById(queryId);
  if (!query || !query.current_version_id) return null;
  return getQueryVersion(query.current_version_id);
}

export async function saveQueryVersion(
  queryId: string,
  sqlText: string,
  userId: string
): Promise<QueryVersion> {
  const versions = await getQueryVersions(queryId);
  const nextVersion = versions.length > 0 ? versions[0].version + 1 : 1;
  const versionId = uuidv4();
  
  await db.transaction(async (trx) => {
    await trx('query_versions')
      .insert({
        id: versionId,
        query_id: queryId,
        sql_text: sqlText,
        version: nextVersion,
        created_by: userId,
      });
    
    await trx('queries')
      .where('id', queryId)
      .update({
        current_version_id: versionId,
        updated_at: new Date(),
      });
  });
  
  return {
    id: versionId,
    query_id: queryId,
    sql_text: sqlText,
    version: nextVersion,
    created_by: userId,
    created_at: new Date(),
  };
}

export async function executeQuery(
  connectionId: string,
  sqlText: string
): Promise<QueryResult> {
  const connection = await getConnectionById(connectionId);
  if (!connection) {
    throw new Error('Connection not found');
  }
  
  const startTime = Date.now();
  const dbInstance = await createQueryConnection(connection);
  
  try {
    let result: any;
    
    if (connection.type === 'postgresql') {
      result = await dbInstance.raw(sqlText);
      result = {
        columns: result.fields?.map((f: any) => ({ name: f.name, type: f.dataTypeName || 'unknown' })) || [],
        rows: result.rows || [],
        rowCount: result.rowCount || 0,
      };
    } else {
      result = await dbInstance.raw(sqlText);
      const [rows, fields] = [result[0], result[1]];
      result = {
        columns: fields?.map((f: any) => ({ name: f.name, type: f.type || 'unknown' })) || [],
        rows: rows || [],
        rowCount: Array.isArray(rows) ? rows.length : 0,
      };
    }
    
    const executionTimeMs = Date.now() - startTime;
    
    return {
      columns: result.columns,
      rows: result.rows,
      rowCount: result.rowCount,
      executionTimeMs,
    };
  } finally {
    await dbInstance.destroy();
  }
}

export async function restoreVersion(queryId: string, versionId: string, userId: string): Promise<QueryVersion> {
  const version = await getQueryVersion(versionId);
  if (!version) {
    throw new Error('Version not found');
  }
  
  return saveQueryVersion(queryId, version.sql_text, userId);
}

export async function deleteQuery(id: string): Promise<void> {
  await db('queries').where('id', id).delete();
}
