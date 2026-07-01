# QueryHive

A modern collaborative SQL playground that transforms shared databases into live workspaces where multiple users can explore schemas, write queries, and view results together in real-time.

## Features

- **Real-time Collaboration**: Multiple users can simultaneously edit queries with instant updates via WebSockets
- **Visual Schema Explorer**: Drag-and-drop tables and columns into the query editor
- **SQL Query Editor**: Monaco editor with syntax highlighting and autocompletion
- **Versioned Query History**: Every query save creates a version; restore any previous version
- **Integrated Chat**: Workspace chat for team communication
- **Permission Tiers**: Role-based access control (viewer, editor, executor, admin)
- **Multi-Database Support**: Connect to PostgreSQL or MySQL databases
- **Pivot Results View**: Client-side pivot table aggregation

## Architecture

- **Frontend**: React 18 with TypeScript, Apollo Client, Monaco Editor, Zustand
- **Backend**: Node.js with Express, Apollo Server, GraphQL
- **Real-time**: Socket.IO for WebSocket communication
- **Database**: PostgreSQL for metadata, Redis for caching and pub/sub
- **ORM**: Knex.js for database operations

## Getting Started

### Prerequisites

- Node.js >= 18.0.0
- Docker and Docker Compose (for local development)
- PostgreSQL 14+ (if not using Docker)
- Redis 7+ (if not using Docker)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd queryhive
```

2. Install dependencies:
```bash
npm install
```

3. Copy the environment file:
```bash
cp .env.example .env
```

4. Start the database and Redis with Docker:
```bash
npm run docker:up
```

5. Run database migrations:
```bash
npm run db:migrate
```

6. (Optional) Seed the database with demo data:
```bash
npm run db:seed
```

7. Start the development servers:
```bash
npm run dev
```

The client will be available at http://localhost:3000
The API will be available at http://localhost:4000

### Demo Credentials

After seeding:
- **Admin**: admin@queryhive.io / password123
- **User**: user@queryhive.io / password123

## Development

### Project Structure

```
queryhive/
├── server/                 # Backend server
│   ├── src/
│   │   ├── graphql/        # GraphQL schema and resolvers
│   │   ├── services/      # Business logic services
│   │   ├── models/         # Database models
│   │   ├── migrations/     # Database migrations
│   │   └── index.ts       # Server entry point
│   └── package.json
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── stores/        # Zustand state stores
│   │   ├── hooks/         # Custom React hooks
│   │   └── graphql/       # GraphQL queries and mutations
│   └── package.json
├── docker/                 # Docker configuration
└── package.json           # Root package.json
```

### API Endpoints

- `POST /graphql` - GraphQL API endpoint
- `GET /health` - Health check endpoint
- WebSocket at `/socket.io` - Real-time collaboration

### GraphQL Operations

#### Queries
- `me` - Get current user
- `workspaces` - List user's workspaces
- `workspace(id)` - Get workspace details
- `query(id)` - Get query details
- `queryVersions(queryId)` - Get query version history
- `schemaTables(connectionId)` - Get database schema
- `chatMessages(workspaceId)` - Get chat messages

#### Mutations
- `login(email, password)` - User login
- `signup(email, password, name)` - User registration
- `createWorkspace(name, description)` - Create workspace
- `addConnection(workspaceId, input)` - Add database connection
- `createQuery(workspaceId, connectionId, name, sqlText)` - Create query
- `saveQueryVersion(queryId, sqlText)` - Save query version
- `executeQuery(connectionId, sqlText)` - Execute SQL query
- `sendChatMessage(workspaceId, content)` - Send chat message

#### Subscriptions
- `queryUpdated(workspaceId)` - Query updates
- `queryResult(workspaceId)` - Query results
- `chatMessageAdded(workspaceId)` - New chat messages
- `cursorMoved(workspaceId)` - Cursor positions
- `userPresence(workspaceId)` - User presence

## Testing

Run all tests:
```bash
npm test
```

Run server tests:
```bash
npm run test:server
```

Run client tests:
```bash
npm run test:client
```

## Docker Deployment

Start all services:
```bash
npm run docker:up
```

Stop all services:
```bash
npm run docker:down
```

## Role-Based Permissions

| Role    | View | Edit | Execute | Admin |
|---------|------|------|---------|-------|
| viewer  | ✓    |      |         |       |
| editor  | ✓    | ✓    |         |       |
| executor| ✓    | ✓    | ✓       |       |
| admin   | ✓    | ✓    | ✓       | ✓     |

## Tech Stack

### Backend
- Node.js 18+
- Express 4
- Apollo Server 4
- GraphQL 16
- Knex.js 3
- PostgreSQL / MySQL
- Redis 7
- Socket.IO 4
- JWT Authentication
- bcryptjs

### Frontend
- React 18
- TypeScript 5
- Vite 5
- Apollo Client 3
- Monaco Editor
- Socket.IO Client
- Zustand
- React Router 6

## License

Private project. All rights reserved.
