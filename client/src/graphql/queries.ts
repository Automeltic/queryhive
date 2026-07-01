import { gql } from '@apollo/client';

export const USER_FRAGMENT = gql`
  fragment UserFields on User {
    id
    email
    name
    role
    createdAt
    updatedAt
  }
`;

export const WORKSPACE_FRAGMENT = gql`
  fragment WorkspaceFields on Workspace {
    id
    name
    description
    ownerId
    createdAt
  }
`;

export const QUERY_FRAGMENT = gql`
  fragment QueryFields on Query {
    id
    workspaceId
    connectionId
    name
    currentVersionId
    createdBy
    createdAt
    updatedAt
  }
`;

export const QUERY_VERSION_FRAGMENT = gql`
  fragment QueryVersionFields on QueryVersion {
    id
    queryId
    sqlText
    version
    createdBy
    createdAt
  }
`;

export const GET_ME = gql`
  query GetMe {
    me {
      ...UserFields
    }
  }
  ${USER_FRAGMENT}
`;

export const GET_USERS = gql`
  query GetUsers {
    users {
      ...UserFields
    }
  }
  ${USER_FRAGMENT}
`;

export const GET_WORKSPACES = gql`
  query GetWorkspaces {
    workspaces {
      ...WorkspaceFields
    }
  }
  ${WORKSPACE_FRAGMENT}
`;

export const GET_WORKSPACE = gql`
  query GetWorkspace($id: ID!) {
    workspace(id: $id) {
      ...WorkspaceFields
      members {
        userId
        user {
          ...UserFields
        }
        role
      }
      connections {
        id
        workspaceId
        name
        type
        host
        port
        database
        username
        ssl
        createdAt
      }
      queries {
        ...QueryFields
      }
    }
  }
  ${WORKSPACE_FRAGMENT}
  ${USER_FRAGMENT}
  ${QUERY_FRAGMENT}
`;

export const GET_QUERIES = gql`
  query GetQueries($workspaceId: ID!) {
    queries(workspaceId: $workspaceId) {
      ...QueryFields
    }
  }
  ${QUERY_FRAGMENT}
`;

export const GET_QUERY = gql`
  query GetQuery($id: ID!) {
    query(id: $id) {
      ...QueryFields
      currentVersion {
        ...QueryVersionFields
      }
      versions {
        ...QueryVersionFields
      }
    }
  }
  ${QUERY_FRAGMENT}
  ${QUERY_VERSION_FRAGMENT}
`;

export const GET_QUERY_VERSIONS = gql`
  query GetQueryVersions($queryId: ID!) {
    queryVersions(queryId: $queryId) {
      ...QueryVersionFields
    }
  }
  ${QUERY_VERSION_FRAGMENT}
`;

export const GET_SCHEMA_TABLES = gql`
  query GetSchemaTables($connectionId: ID!) {
    schemaTables(connectionId: $connectionId) {
      id
      connectionId
      schemaName
      tableName
      columns {
        name
        type
        nullable
      }
      refreshedAt
    }
  }
`;

export const GET_CHAT_MESSAGES = gql`
  query GetChatMessages($workspaceId: ID!, $limit: Int, $before: String) {
    chatMessages(workspaceId: $workspaceId, limit: $limit, before: $before) {
      id
      workspaceId
      userId
      content
      createdAt
      userName
      userEmail
    }
  }
`;

export const GET_CONNECTION = gql`
  query GetConnection($id: ID!) {
    connection(id: $id) {
      id
      workspaceId
      name
      type
      host
      port
      database
      username
      ssl
      createdAt
    }
  }
`;
