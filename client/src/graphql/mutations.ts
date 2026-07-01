import { gql } from '@apollo/client';

export const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user {
        id
        email
        name
        role
        createdAt
        updatedAt
      }
    }
  }
`;

export const SIGNUP = gql`
  mutation Signup($email: String!, $password: String!, $name: String!) {
    signup(email: $email, password: $password, name: $name) {
      token
      user {
        id
        email
        name
        role
        createdAt
        updatedAt
      }
    }
  }
`;

export const CREATE_WORKSPACE = gql`
  mutation CreateWorkspace($name: String!, $description: String) {
    createWorkspace(name: $name, description: $description) {
      id
      name
      description
      ownerId
      createdAt
    }
  }
`;

export const UPDATE_WORKSPACE = gql`
  mutation UpdateWorkspace($id: ID!, $name: String, $description: String) {
    updateWorkspace(id: $id, name: $name, description: $description) {
      id
      name
      description
    }
  }
`;

export const DELETE_WORKSPACE = gql`
  mutation DeleteWorkspace($id: ID!) {
    deleteWorkspace(id: $id)
  }
`;

export const ADD_CONNECTION = gql`
  mutation AddConnection($workspaceId: ID!, $input: ConnectionInput!) {
    addConnection(workspaceId: $workspaceId, input: $input) {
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

export const UPDATE_CONNECTION = gql`
  mutation UpdateConnection($id: ID!, $input: ConnectionInput!) {
    updateConnection(id: $id, input: $input) {
      id
      name
      type
    }
  }
`;

export const DELETE_CONNECTION = gql`
  mutation DeleteConnection($id: ID!) {
    deleteConnection(id: $id)
  }
`;

export const REFRESH_SCHEMA = gql`
  mutation RefreshSchema($connectionId: ID!) {
    refreshSchema(connectionId: $connectionId) {
      id
      schemaName
      tableName
      columns {
        name
        type
        nullable
      }
    }
  }
`;

export const CREATE_QUERY = gql`
  mutation CreateQuery($workspaceId: ID!, $connectionId: ID!, $name: String!, $sqlText: String!) {
    createQuery(workspaceId: $workspaceId, connectionId: $connectionId, name: $name, sqlText: $sqlText) {
      id
      workspaceId
      connectionId
      name
      currentVersionId
      createdBy
      createdAt
    }
  }
`;

export const SAVE_QUERY_VERSION = gql`
  mutation SaveQueryVersion($queryId: ID!, $sqlText: String!) {
    saveQueryVersion(queryId: $queryId, sqlText: $sqlText) {
      id
      queryId
      sqlText
      version
      createdBy
      createdAt
    }
  }
`;

export const EXECUTE_QUERY = gql`
  mutation ExecuteQuery($connectionId: ID!, $sqlText: String!) {
    executeQuery(connectionId: $connectionId, sqlText: $sqlText) {
      columns {
        name
        type
      }
      rows
      rowCount
      executionTimeMs
    }
  }
`;

export const RESTORE_QUERY_VERSION = gql`
  mutation RestoreQueryVersion($queryId: ID!, $versionId: ID!) {
    restoreQueryVersion(queryId: $queryId, versionId: $versionId) {
      id
      queryId
      sqlText
      version
      createdAt
    }
  }
`;

export const DELETE_QUERY = gql`
  mutation DeleteQuery($id: ID!) {
    deleteQuery(id: $id)
  }
`;

export const SEND_CHAT_MESSAGE = gql`
  mutation SendChatMessage($workspaceId: ID!, $content: String!) {
    sendChatMessage(workspaceId: $workspaceId, content: $content) {
      id
      workspaceId
      userId
      content
      createdAt
      userName
    }
  }
`;

export const DELETE_CHAT_MESSAGE = gql`
  mutation DeleteChatMessage($id: ID!) {
    deleteChatMessage(id: $id)
  }
`;

export const ADD_WORKSPACE_MEMBER = gql`
  mutation AddWorkspaceMember($workspaceId: ID!, $userId: ID!, $role: String!) {
    addWorkspaceMember(workspaceId: $workspaceId, userId: $userId, role: $role) {
      userId
      role
      user {
        id
        email
        name
      }
    }
  }
`;

export const UPDATE_MEMBER_ROLE = gql`
  mutation UpdateMemberRole($workspaceId: ID!, $userId: ID!, $role: String!) {
    updateMemberRole(workspaceId: $workspaceId, userId: $userId, role: $role) {
      userId
      role
    }
  }
`;

export const REMOVE_WORKSPACE_MEMBER = gql`
  mutation RemoveWorkspaceMember($workspaceId: ID!, $userId: ID!) {
    removeWorkspaceMember(workspaceId: $workspaceId, userId: $userId)
  }
`;

export const UPDATE_USER_ROLE = gql`
  mutation UpdateUserRole($userId: ID!, $role: String!) {
    updateUserRole(userId: $userId, role: $role) {
      id
      email
      name
      role
    }
  }
`;
