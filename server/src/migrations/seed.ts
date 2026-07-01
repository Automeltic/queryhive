import db from '../models/db';
import bcrypt from 'bcryptjs';

async function seed() {
  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('password123', 12);

  const [adminUser] = await db('users')
    .insert({
      email: 'admin@queryhive.io',
      password: hashedPassword,
      name: 'Admin User',
      role: 'admin',
    })
    .returning('*');

  const [testUser] = await db('users')
    .insert({
      email: 'user@queryhive.io',
      password: hashedPassword,
      name: 'Test User',
      role: 'user',
    })
    .returning('*');

  console.log('Created users:', adminUser.email, testUser.email);

  const [workspace] = await db('workspaces')
    .insert({
      name: 'Demo Workspace',
      description: 'A demo workspace to showcase QueryHive features',
      owner_id: adminUser.id,
    })
    .returning('*');

  await db('workspace_members').insert({
    workspace_id: workspace.id,
    user_id: adminUser.id,
    role: 'admin',
  });

  await db('workspace_members').insert({
    workspace_id: workspace.id,
    user_id: testUser.id,
    role: 'editor',
  });

  console.log('Created workspace:', workspace.name);

  const [connection] = await db('connections')
    .insert({
      workspace_id: workspace.id,
      name: 'Demo PostgreSQL',
      type: 'postgresql',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'queryhive',
      username: process.env.DB_USER || 'queryhive',
      password: Buffer.from(process.env.DB_PASSWORD || 'queryhive_password').toString('base64'),
      ssl: false,
    })
    .returning('*');

  console.log('Created connection:', connection.name);

  console.log('Seed completed successfully!');
  console.log('\nTest credentials:');
  console.log('  Admin: admin@queryhive.io / password123');
  console.log('  User: user@queryhive.io / password123');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
