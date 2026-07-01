import { v4 as uuidv4 } from 'uuid';
import knex, { Knex } from 'knex';
import db from '../models/db';

export interface Connection {
  id: string;
  workspace_id: string;
  name: string;
  type: 'postgresql' | 'mysql';
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  ssl: boolean;
  created_at: Date;
}

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-encryption-key-32ch';

function simpleEncrypt(text: string): string {
  const encrypted = Buffer.from(text).toString('base64');
  return encrypted;
}

function simpleDecrypt(encrypted: string): string {
  return Buffer.from(encrypted, 'base64').toString('utf8');
}

export async function createConnection(
  workspaceId: string,
  name: string,
  type: 'postgresql' | 'mysql',
  host: string,
  port: number,
  database: string,
  username: string,
  password: string,
  ssl: boolean
): Promise<Connection> {
  const id = uuidv4();
  const encryptedPassword = simpleEncrypt(password);
  
  const [connection] = await db('connections')
    .insert({
      id,
      workspace_id: workspaceId,
      name,
      type,
      host,
      port,
      database,
      username,
      password: encryptedPassword,
      ssl,
    })
    .returning('*');
  
  return connection;
}

export async function getConnectionById(id: string): Promise<Connection | null> {
  const connection = await db('connections').where('id', id).first();
  if (!connection) return null;
  
  connection.password = simpleDecrypt(connection.password);
  return connection;
}

export async function getConnectionsByWorkspace(workspaceId: string): Promise<Connection[]> {
  const connections = await db('connections').where('workspace_id', workspaceId).select('*');
  return connections.map(conn => {
    conn.password = simpleDecrypt(conn.password);
    return conn;
  });
}

export async function deleteConnection(id: string): Promise<void> {
  await db('connections').where('id', id).delete();
  await db('cached_tables').where('connection_id', id).delete();
}

export async function updateConnection(
  id: string,
  data: Partial<Omit<Connection, 'id' | 'password'> & { password?: string }>
): Promise<Connection | null> {
  const updateData: any = { ...data };
  
  if (data.password) {
    updateData.password = simpleEncrypt(data.password);
  }
  
  const [connection] = await db('connections')
    .where('id', id)
    .update(updateData)
    .returning('*');
  
  if (!connection) return null;
  connection.password = simpleDecrypt(connection.password);
  return connection;
}

export async function createQueryConnection(connection: Connection): Promise<Knex> {
  const config: Knex.Config = {
    client: connection.type === 'postgresql' ? 'pg' : 'mysql2',
    connection: {
      host: connection.host,
      port: connection.port,
      user: connection.username,
      password: connection.password,
      database: connection.database,
      ssl: connection.ssl ? { rejectUnauthorized: false } : undefined,
    },
    pool: { min: 0, max: 5 },
  };
  
  return knex(config);
}

export async function testConnection(connection: Connection): Promise<{ success: boolean; message: string }> {
  try {
    const dbInstance = await createQueryConnection(connection);
    await dbInstance.raw('SELECT 1');
    await dbInstance.destroy();
    return { success: true, message: 'Connection successful' };
  } catch (error: any) {
    return { success: false, message: error.message || 'Connection failed' };
  }
}
