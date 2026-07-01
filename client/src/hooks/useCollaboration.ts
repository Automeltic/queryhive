import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useStore } from '../stores/appStore';

interface UserPresence {
  userId: string;
  name: string;
  email: string;
  cursor?: {
    queryId: string;
    position: { lineNumber: number; column: number };
  };
}

interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: string;
}

interface QueryResult {
  columns: { name: string; type: string }[];
  rows: any[];
  rowCount: number;
  executionTimeMs: number;
}

export function useCollaboration(workspaceId: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const { token } = useStore();
  const [isConnected, setIsConnected] = useState(false);
  const [users, setUsers] = useState<UserPresence[]>([]);
  const [cursors, setCursors] = useState<Map<string, UserPresence['cursor']>>(new Map());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [queryResults, setQueryResults] = useState<Map<string, QueryResult>>(new Map());

  useEffect(() => {
    if (!workspaceId || !token) return;

    const socket = io('/', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('join-workspace', workspaceId);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('workspace-users', (usersList: UserPresence[]) => {
      setUsers(usersList);
    });

    socket.on('user-joined', (data: { userId: string; name: string; email: string }) => {
      setUsers((prev) => {
        const exists = prev.find((u) => u.userId === data.userId);
        if (exists) return prev;
        return [...prev, { ...data, email: data.email }];
      });
    });

    socket.on('user-left', (data: { userId: string }) => {
      setUsers((prev) => prev.filter((u) => u.userId !== data.userId));
      setCursors((prev) => {
        const next = new Map(prev);
        next.delete(data.userId);
        return next;
      });
    });

    socket.on('cursor-moved', (data: { userId: string; userName: string; queryId: string; position: { lineNumber: number; column: number } }) => {
      setCursors((prev) => {
        const next = new Map(prev);
        next.set(data.userId, { queryId: data.queryId, position: data.position });
        return next;
      });
    });

    socket.on('chat-message', (message: ChatMessage) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on('query-result', (data: { queryId?: string; result: QueryResult; userId: string }) => {
      if (data.queryId) {
        setQueryResults((prev) => {
          const next = new Map(prev);
          next.set(data.queryId!, data.result);
          return next;
        });
      }
    });

    socket.on('query-updated', (_data: { queryId: string; sqlText: string; userId: string; version?: number }) => {
      // This would trigger a callback to update the query editor
    });

    return () => {
      socket.emit('leave-workspace', workspaceId);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [workspaceId, token]);

  const sendCursorPosition = useCallback((queryId: string, position: { lineNumber: number; column: number }) => {
    if (socketRef.current && workspaceId) {
      socketRef.current.emit('cursor-move', { workspaceId, queryId, position });
    }
  }, [workspaceId]);

  const sendQueryUpdate = useCallback((queryId: string, sqlText: string, version?: number) => {
    if (socketRef.current && workspaceId) {
      socketRef.current.emit('query-update', { workspaceId, queryId, sqlText, version });
    }
  }, [workspaceId]);

  const executeQuery = useCallback((connectionId: string, sqlText: string, queryId?: string) => {
    if (socketRef.current && workspaceId) {
      socketRef.current.emit('execute-query', { connectionId, sqlText, workspaceId, queryId });
    }
  }, [workspaceId]);

  const sendChatMessage = useCallback((content: string) => {
    if (socketRef.current && workspaceId) {
      socketRef.current.emit('chat-message', { workspaceId, content });
    }
  }, [workspaceId]);

  return {
    isConnected,
    users,
    cursors,
    messages,
    queryResults,
    sendCursorPosition,
    sendQueryUpdate,
    executeQuery,
    sendChatMessage,
  };
}
