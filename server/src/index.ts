import express from 'express';
import { createServer } from 'http';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import cors from 'cors';
import dotenv from 'dotenv';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';
import { verifyToken } from './services/auth';
import { collaborationService } from './services/collaboration';

dotenv.config();

const PORT = parseInt(process.env.PORT || '4000');

interface Context {
  user: { id: string; email: string; role: string } | null;
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);

  const apolloServer = new ApolloServer<Context>({
    typeDefs,
    resolvers,
  });

  await apolloServer.start();

  app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  }));

  app.use(express.json());

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async ({ req }): Promise<Context> => {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.replace('Bearer ', '');
        
        if (!token) {
          return { user: null };
        }
        
        try {
          const user = verifyToken(token);
          return { user };
        } catch {
          return { user: null };
        }
      },
    })
  );

  collaborationService.initialize(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`🚀 QueryHive Server running on http://localhost:${PORT}`);
    console.log(`📊 GraphQL endpoint: http://localhost:${PORT}/graphql`);
    console.log(`🔌 WebSocket server ready`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
