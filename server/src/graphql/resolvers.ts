import { GraphQLError } from 'graphql';
import * as authService from '../services/auth';
import * as workspaceService from '../services/workspace';
import * as connectionService from '../services/connection';
import * as schemaService from '../services/schema';
import * as queryService from '../services/query';
import * as chatService from '../services/chat';
import db from '../models/db';

interface Context {
  user: { id: string; email: string; role: string } | null;
}

function requireAuth(context: Context): { id: string; email: string; role: string } {
  if (!context.user) {
    throw new GraphQLError('Authentication required', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return context.user;
}

async function checkWorkspacePermission(context: Context, workspaceId: string, requiredRoles: string[]): Promise<void> {
  const user = requireAuth(context);
  const membership = await workspaceService.getMemberRole(workspaceId, user.id);
  
  if (!membership && user.role !== 'admin') {
    throw new GraphQLError('Not a member of this workspace', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
  
  if (membership && !requiredRoles.includes(membership) && user.role !== 'admin') {
    throw new GraphQLError('Insufficient workspace permissions', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
}

export const resolvers = {
  Query: {
    me: async (_: any, __: any, context: Context) => {
      const user = requireAuth(context);
      return authService.findUserById(user.id);
    },
    
    users: async (_: any, __: any, context: Context) => {
      requireAuth(context);
      return authService.getAllUsers();
    },
    
    workspace: async (_: any, { id }: { id: string }, context: Context) => {
      const user = requireAuth(context);
      const workspace = await workspaceService.getWorkspaceById(id);
      if (!workspace) return null;
      
      const role = await workspaceService.getMemberRole(id, user.id);
      if (!role && user.role !== 'admin') {
        throw new GraphQLError('Not authorized to view this workspace');
      }
      return workspace;
    },
    
    workspaces: async (_: any, __: any, context: Context) => {
      const user = requireAuth(context);
      return workspaceService.getWorkspacesByUserId(user.id);
    },
    
    query: async (_: any, { id }: { id: string }, context: Context) => {
      const user = requireAuth(context);
      const query = await queryService.getQueryById(id);
      if (!query) return null;
      
      await checkWorkspacePermission(context, query.workspace_id, ['viewer', 'editor', 'executor', 'admin']);
      return query;
    },
    
    queryVersions: async (_: any, { queryId }: { queryId: string }, context: Context) => {
      const user = requireAuth(context);
      const query = await queryService.getQueryById(queryId);
      if (!query) return [];
      
      await checkWorkspacePermission(context, query.workspace_id, ['viewer', 'editor', 'executor', 'admin']);
      return queryService.getQueryVersions(queryId);
    },
    
    schemaTables: async (_: any, { connectionId }: { connectionId: string }, context: Context) => {
      requireAuth(context);
      return schemaService.getCachedTables(connectionId);
    },
    
    chatMessages: async (_: any, { workspaceId, limit, before }: { workspaceId: string; limit?: number; before?: string }, context: Context) => {
      const user = requireAuth(context);
      await checkWorkspacePermission(context, workspaceId, ['viewer', 'editor', 'executor', 'admin']);
      return chatService.getMessages(workspaceId, limit || 50, before);
    },
    
    connection: async (_: any, { id }: { id: string }, context: Context) => {
      requireAuth(context);
      return connectionService.getConnectionById(id);
    },
    
    testConnection: async (_: any, { input }: { input: any }, context: Context) => {
      requireAuth(context);
      const connection: any = {
        type: input.type,
        host: input.host,
        port: input.port,
        database: input.database,
        username: input.username,
        password: input.password,
        ssl: input.ssl || false,
      };
      return connectionService.testConnection(connection);
    },
  },
  
  Mutation: {
    login: async (_: any, { email, password }: { email: string; password: string }) => {
      return authService.login(email, password);
    },
    
    signup: async (_: any, { email, password, name }: { email: string; password: string; name: string }) => {
      return authService.signup(email, password, name);
    },
    
    createWorkspace: async (_: any, { name, description }: { name: string; description?: string }, context: Context) => {
      const user = requireAuth(context);
      return workspaceService.createWorkspace(name, description || '', user.id);
    },
    
    updateWorkspace: async (_: any, { id, name, description }: { id: string; name?: string; description?: string }, context: Context) => {
      requireAuth(context);
      await checkWorkspacePermission(context, id, ['admin']);
      const workspace = await workspaceService.getWorkspaceById(id);
      if (!workspace) throw new GraphQLError('Workspace not found');
      
      await db('workspaces').where('id', id).update({
        name: name || workspace.name,
        description: description !== undefined ? description : workspace.description,
      });
      return workspaceService.getWorkspaceById(id);
    },
    
    deleteWorkspace: async (_: any, { id }: { id: string }, context: Context) => {
      requireAuth(context);
      await checkWorkspacePermission(context, id, ['admin']);
      await workspaceService.deleteWorkspace(id);
      return true;
    },
    
    addConnection: async (_: any, { workspaceId, input }: { workspaceId: string; input: any }, context: Context) => {
      const user = requireAuth(context);
      await checkWorkspacePermission(context, workspaceId, ['editor', 'executor', 'admin']);
      return connectionService.createConnection(
        workspaceId,
        input.name,
        input.type,
        input.host,
        input.port,
        input.database,
        input.username,
        input.password,
        input.ssl || false
      );
    },
    
    updateConnection: async (_: any, { id, input }: { id: string; input: any }, context: Context) => {
      requireAuth(context);
      return connectionService.updateConnection(id, input);
    },
    
    deleteConnection: async (_: any, { id }: { id: string }, context: Context) => {
      const user = requireAuth(context);
      const connection = await connectionService.getConnectionById(id);
      if (!connection) throw new GraphQLError('Connection not found');
      await checkWorkspacePermission(context, connection.workspace_id, ['admin']);
      await connectionService.deleteConnection(id);
      return true;
    },
    
    refreshSchema: async (_: any, { connectionId }: { connectionId: string }, context: Context) => {
      requireAuth(context);
      return schemaService.refreshSchema(connectionId);
    },
    
    createQuery: async (_: any, { workspaceId, connectionId, name, sqlText }: { workspaceId: string; connectionId: string; name: string; sqlText: string }, context: Context) => {
      const user = requireAuth(context);
      await checkWorkspacePermission(context, workspaceId, ['editor', 'executor', 'admin']);
      return queryService.createQuery(workspaceId, connectionId, name, sqlText, user.id);
    },
    
    saveQueryVersion: async (_: any, { queryId, sqlText }: { queryId: string; sqlText: string }, context: Context) => {
      const user = requireAuth(context);
      const query = await queryService.getQueryById(queryId);
      if (!query) throw new GraphQLError('Query not found');
      
      await checkWorkspacePermission(context, query.workspace_id, ['editor', 'executor', 'admin']);
      return queryService.saveQueryVersion(queryId, sqlText, user.id);
    },
    
    executeQuery: async (_: any, { connectionId, sqlText }: { connectionId: string; sqlText: string }, context: Context) => {
      requireAuth(context);
      return queryService.executeQuery(connectionId, sqlText);
    },
    
    restoreQueryVersion: async (_: any, { queryId, versionId }: { queryId: string; versionId: string }, context: Context) => {
      const user = requireAuth(context);
      const query = await queryService.getQueryById(queryId);
      if (!query) throw new GraphQLError('Query not found');
      
      await checkWorkspacePermission(context, query.workspace_id, ['editor', 'executor', 'admin']);
      return queryService.restoreVersion(queryId, versionId, user.id);
    },
    
    deleteQuery: async (_: any, { id }: { id: string }, context: Context) => {
      requireAuth(context);
      const query = await queryService.getQueryById(id);
      if (!query) throw new GraphQLError('Query not found');
      
      await checkWorkspacePermission(context, query.workspace_id, ['admin']);
      await queryService.deleteQuery(id);
      return true;
    },
    
    sendChatMessage: async (_: any, { workspaceId, content }: { workspaceId: string; content: string }, context: Context) => {
      const user = requireAuth(context);
      await checkWorkspacePermission(context, workspaceId, ['viewer', 'editor', 'executor', 'admin']);
      return chatService.sendMessage(workspaceId, user.id, content);
    },
    
    deleteChatMessage: async (_: any, { id }: { id: string }, context: Context) => {
      requireAuth(context);
      await chatService.deleteMessage(id);
      return true;
    },
    
    addWorkspaceMember: async (_: any, { workspaceId, userId, role }: { workspaceId: string; userId: string; role: string }, context: Context) => {
      requireAuth(context);
      await checkWorkspacePermission(context, workspaceId, ['admin']);
      await workspaceService.addMemberToWorkspace(workspaceId, userId, role);
      const user = await authService.findUserById(userId);
      return { userId, user, role };
    },
    
    updateMemberRole: async (_: any, { workspaceId, userId, role }: { workspaceId: string; userId: string; role: string }, context: Context) => {
      requireAuth(context);
      await checkWorkspacePermission(context, workspaceId, ['admin']);
      await workspaceService.updateMemberRole(workspaceId, userId, role);
      const user = await authService.findUserById(userId);
      return { userId, user, role };
    },
    
    removeWorkspaceMember: async (_: any, { workspaceId, userId }: { workspaceId: string; userId: string }, context: Context) => {
      requireAuth(context);
      await checkWorkspacePermission(context, workspaceId, ['admin']);
      await workspaceService.removeMemberFromWorkspace(workspaceId, userId);
      return true;
    },
    
    updateUserRole: async (_: any, { userId, role }: { userId: string; role: string }, context: Context) => {
      requireAuth(context);
      return authService.updateUserRole(userId, role);
    },
  },
  
  User: {
    createdAt: (user: any) => user.created_at,
    updatedAt: (user: any) => user.updated_at,
  },
  
  Workspace: {
    ownerId: (workspace: any) => workspace.owner_id,
    createdAt: (workspace: any) => workspace.created_at,
    members: async (workspace: any) => {
      const members = await workspaceService.getWorkspaceMembers(workspace.id);
      return members.map((m: any) => ({
        userId: m.id,
        user: { id: m.id, email: m.email, name: m.name, role: m.role },
        role: m.role,
      }));
    },
    connections: async (workspace: any) => {
      return connectionService.getConnectionsByWorkspace(workspace.id);
    },
    queries: async (workspace: any) => {
      return queryService.getQueriesByWorkspace(workspace.id);
    },
  },
  
  Connection: {
    workspaceId: (connection: any) => connection.workspace_id,
    createdAt: (connection: any) => connection.created_at,
  },
  
  CachedTable: {
    connectionId: (table: any) => table.connection_id,
    schemaName: (table: any) => table.schema_name,
    tableName: (table: any) => table.table_name,
    refreshedAt: (table: any) => table.refreshed_at,
  },
  
  QueryModel: {
    workspaceId: (query: any) => query.workspace_id,
    connectionId: (query: any) => query.connection_id,
    currentVersionId: (query: any) => query.current_version_id,
    createdBy: (query: any) => query.created_by,
    createdAt: (query: any) => query.created_at,
    updatedAt: (query: any) => query.updated_at,
    versions: async (query: any) => {
      return queryService.getQueryVersions(query.id);
    },
    currentVersion: async (query: any) => {
      if (!query.current_version_id) return null;
      return queryService.getQueryVersion(query.current_version_id);
    },
  },
  
  QueryVersion: {
    queryId: (version: any) => version.query_id,
    createdBy: (version: any) => version.created_by,
    createdAt: (version: any) => version.created_at,
  },
  
  ChatMessage: {
    workspaceId: (message: any) => message.workspace_id,
    userId: (message: any) => message.user_id,
    createdAt: (message: any) => message.created_at,
    userName: (message: any) => message.user_name,
    userEmail: (message: any) => message.user_email,
  },
};
