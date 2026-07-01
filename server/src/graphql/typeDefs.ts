export const typeDefs = `#graphql
  scalar JSON
  scalar DateTime

  type User {
    id: ID!
    email: String!
    name: String!
    role: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Workspace {
    id: ID!
    name: String!
    description: String
    ownerId: ID!
    createdAt: DateTime!
    members: [WorkspaceMember!]!
    connections: [Connection!]!
    queries: [QueryModel!]!
  }

  type WorkspaceMember {
    userId: ID!
    user: User!
    role: String!
  }

  type Connection {
    id: ID!
    workspaceId: ID!
    name: String!
    type: String!
    host: String!
    port: Int!
    database: String!
    username: String!
    ssl: Boolean!
    createdAt: DateTime!
  }

  type CachedTable {
    id: ID!
    connectionId: ID!
    schemaName: String!
    tableName: String!
    columns: [ColumnInfo!]!
    refreshedAt: DateTime!
  }

  type ColumnInfo {
    name: String!
    type: String!
    nullable: Boolean!
  }

  type QueryModel {
    id: ID!
    workspaceId: ID!
    connectionId: ID!
    name: String!
    currentVersionId: ID
    createdBy: ID!
    createdAt: DateTime!
    updatedAt: DateTime!
    versions: [QueryVersion!]!
    currentVersion: QueryVersion
  }

  type QueryVersion {
    id: ID!
    queryId: ID!
    sqlText: String!
    version: Int!
    createdBy: ID!
    createdAt: DateTime!
  }

  type QueryResult {
    columns: [ColumnMeta!]!
    rows: JSON!
    rowCount: Int!
    executionTimeMs: Int!
  }

  type ColumnMeta {
    name: String!
    type: String!
  }

  type ChatMessage {
    id: ID!
    workspaceId: ID!
    userId: ID!
    content: String!
    createdAt: DateTime!
    userName: String
    userEmail: String
  }

  type QueryUpdatePayload {
    queryId: ID!
    sqlText: String!
    userId: ID!
    version: Int
  }

  type QueryResultPayload {
    queryId: ID
    result: QueryResult!
    userId: ID!
  }

  type CursorPayload {
    userId: ID!
    userName: String!
    queryId: ID!
    position: CursorPosition!
  }

  type CursorPosition {
    lineNumber: Int!
    column: Int!
  }

  type UserPresence {
    userId: ID!
    name: String!
    email: String!
    cursor: CursorPayload
  }

  input ConnectionInput {
    name: String!
    type: String!
    host: String!
    port: Int!
    database: String!
    username: String!
    password: String!
    ssl: Boolean
  }

  type Query {
    me: User
    users: [User!]!
    workspace(id: ID!): Workspace
    workspaces: [Workspace!]!
    query(id: ID!): QueryModel
    queryVersions(queryId: ID!): [QueryVersion!]!
    schemaTables(connectionId: ID!): [CachedTable!]!
    chatMessages(workspaceId: ID!, limit: Int, before: String): [ChatMessage!]!
    connection(id: ID!): Connection
    testConnection(input: ConnectionInput!): TestConnectionResult!
  }

  type TestConnectionResult {
    success: Boolean!
    message: String!
  }

  type Mutation {
    login(email: String!, password: String!): AuthPayload!
    signup(email: String!, password: String!, name: String!): AuthPayload!
    
    createWorkspace(name: String!, description: String): Workspace!
    updateWorkspace(id: ID!, name: String, description: String): Workspace
    deleteWorkspace(id: ID!): Boolean!
    
    addConnection(workspaceId: ID!, input: ConnectionInput!): Connection!
    updateConnection(id: ID!, input: ConnectionInput!): Connection
    deleteConnection(id: ID!): Boolean!
    refreshSchema(connectionId: ID!): [CachedTable!]!
    
    createQuery(workspaceId: ID!, connectionId: ID!, name: String!, sqlText: String!): Query!
    saveQueryVersion(queryId: ID!, sqlText: String!): QueryVersion!
    executeQuery(connectionId: ID!, sqlText: String!): QueryResult!
    restoreQueryVersion(queryId: ID!, versionId: ID!): QueryVersion!
    deleteQuery(id: ID!): Boolean!
    
    sendChatMessage(workspaceId: ID!, content: String!): ChatMessage!
    deleteChatMessage(id: ID!): Boolean!
    
    addWorkspaceMember(workspaceId: ID!, userId: ID!, role: String!): WorkspaceMember!
    updateMemberRole(workspaceId: ID!, userId: ID!, role: String!): WorkspaceMember!
    removeWorkspaceMember(workspaceId: ID!, userId: ID!): Boolean!
    
    updateUserRole(userId: ID!, role: String!): User
  }

  type Subscription {
    queryUpdated(workspaceId: ID!): QueryUpdatePayload!
    queryResult(workspaceId: ID!): QueryResultPayload!
    chatMessageAdded(workspaceId: ID!): ChatMessage!
    cursorMoved(workspaceId: ID!): CursorPayload!
    userPresence(workspaceId: ID!): UserPresence!
  }
`;
