import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { verifyToken } from './auth';
import { executeQuery } from './query';

interface CursorPosition {
  queryId: string;
  userId: string;
  userName: string;
  position: { lineNumber: number; column: number };
}

interface UserPresence {
  id: string;
  name: string;
  email: string;
  socketId: string;
  cursor?: CursorPosition;
}

class CollaborationService {
  private io: SocketIOServer | null = null;
  private userSockets: Map<string, Map<string, string>> = new Map();
  private workspaceUsers: Map<string, Map<string, UserPresence>> = new Map();
  private cursorPositions: Map<string, CursorPosition> = new Map();

  initialize(httpServer: HTTPServer): void {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    this.io.use((socket, next) => {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }
      
      try {
        const user = verifyToken(token);
        (socket as any).user = user;
        next();
      } catch (error) {
        next(new Error('Invalid token'));
      }
    });

    this.io.on('connection', (socket: Socket) => {
      const user = (socket as any).user;
      console.log(`User connected: ${user.email} (${socket.id})`);

      socket.on('join-workspace', async (workspaceId: string) => {
        await socket.join(`workspace:${workspaceId}`);
        
        if (!this.workspaceUsers.has(workspaceId)) {
          this.workspaceUsers.set(workspaceId, new Map());
        }
        
        const userPresence: UserPresence = {
          id: user.id,
          name: user.email.split('@')[0],
          email: user.email,
          socketId: socket.id,
        };
        
        this.workspaceUsers.get(workspaceId)!.set(user.id, userPresence);
        
        socket.to(`workspace:${workspaceId}`).emit('user-joined', {
          userId: user.id,
          name: userPresence.name,
          email: user.email,
        });
        
        const usersInWorkspace = Array.from(this.workspaceUsers.get(workspaceId)!.values());
        socket.emit('workspace-users', usersInWorkspace);
      });

      socket.on('leave-workspace', async (workspaceId: string) => {
        await socket.leave(`workspace:${workspaceId}`);
        
        if (this.workspaceUsers.has(workspaceId)) {
          this.workspaceUsers.get(workspaceId)!.delete(user.id);
        }
        
        socket.to(`workspace:${workspaceId}`).emit('user-left', {
          userId: user.id,
        });
      });

      socket.on('cursor-move', (data: { workspaceId: string; queryId: string; position: { lineNumber: number; column: number } }) => {
        const cursor: CursorPosition = {
          queryId: data.queryId,
          userId: user.id,
          userName: user.email.split('@')[0],
          position: data.position,
        };
        
        this.cursorPositions.set(`${data.workspaceId}:${user.id}`, cursor);
        
        socket.to(`workspace:${data.workspaceId}`).emit('cursor-moved', {
          userId: user.id,
          userName: cursor.userName,
          queryId: data.queryId,
          position: data.position,
        });
      });

      socket.on('query-update', async (data: { workspaceId: string; queryId: string; sqlText: string; version?: number }) => {
        socket.to(`workspace:${data.workspaceId}`).emit('query-updated', {
          queryId: data.queryId,
          sqlText: data.sqlText,
          userId: user.id,
          version: data.version,
        });
      });

      socket.on('execute-query', async (data: { connectionId: string; sqlText: string; workspaceId: string; queryId?: string }) => {
        try {
          const result = await executeQuery(data.connectionId, data.sqlText);
          
          this.io!.to(`workspace:${data.workspaceId}`).emit('query-result', {
            queryId: data.queryId,
            result,
            userId: user.id,
          });
        } catch (error: any) {
          socket.emit('query-error', {
            queryId: data.queryId,
            error: error.message,
            userId: user.id,
          });
        }
      });

      socket.on('chat-message', (data: { workspaceId: string; content: string }) => {
        this.io!.to(`workspace:${data.workspaceId}`).emit('chat-message', {
          userId: user.id,
          userName: user.email.split('@')[0],
          content: data.content,
          timestamp: new Date().toISOString(),
        });
      });

      socket.on('disconnect', () => {
        console.log(`User disconnected: ${user.email} (${socket.id})`);
        
        for (const [workspaceId, users] of this.workspaceUsers.entries()) {
          if (users.has(user.id)) {
            users.delete(user.id);
            socket.to(`workspace:${workspaceId}`).emit('user-left', {
              userId: user.id,
            });
          }
        }
        
        for (const key of this.cursorPositions.keys()) {
          if (key.startsWith(user.id)) {
            this.cursorPositions.delete(key);
          }
        }
      });
    });
  }

  broadcastQueryUpdate(workspaceId: string, queryId: string, sqlText: string, version?: number): void {
    if (this.io) {
      this.io.to(`workspace:${workspaceId}`).emit('query-updated', {
        queryId,
        sqlText,
        version,
      });
    }
  }

  broadcastQueryResult(workspaceId: string, queryId: string, result: any): void {
    if (this.io) {
      this.io.to(`workspace:${workspaceId}`).emit('query-result', { queryId, result });
    }
  }

  broadcastChatMessage(workspaceId: string, message: any): void {
    if (this.io) {
      this.io.to(`workspace:${workspaceId}`).emit('chat-message', message);
    }
  }

  broadcastUserPresence(workspaceId: string, user: any, action: 'joined' | 'left'): void {
    if (this.io) {
      this.io.to(`workspace:${workspaceId}`).emit(action === 'joined' ? 'user-joined' : 'user-left', user);
    }
  }

  getUsersInWorkspace(workspaceId: string): UserPresence[] {
    const users = this.workspaceUsers.get(workspaceId);
    return users ? Array.from(users.values()) : [];
  }

  getCursorPosition(workspaceId: string, userId: string): CursorPosition | undefined {
    return this.cursorPositions.get(`${workspaceId}:${userId}`);
  }
}

export const collaborationService = new CollaborationService();
