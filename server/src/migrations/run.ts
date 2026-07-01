import db from '../models/db';

export async function runMigrations() {
  console.log('Running database migrations...');

  await db.schema.createTableIfNotExists('users', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.string('email', 255).unique().notNullable();
    table.string('password', 255).notNullable();
    table.string('name', 100).notNullable();
    table.string('role', 20).defaultTo('user');
    table.timestamp('created_at').defaultTo(db.fn.now());
    table.timestamp('updated_at').defaultTo(db.fn.now());
  });

  await db.schema.createTableIfNotExists('workspaces', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.string('name', 255).notNullable();
    table.text('description');
    table.uuid('owner_id').references('id').inTable('users').onDelete('CASCADE');
    table.timestamp('created_at').defaultTo(db.fn.now());
  });

  await db.schema.createTableIfNotExists('workspace_members', (table) => {
    table.uuid('workspace_id').references('id').inTable('workspaces').onDelete('CASCADE');
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.string('role', 20).notNullable().defaultTo('viewer');
    table.primary(['workspace_id', 'user_id']);
  });

  await db.schema.createTableIfNotExists('connections', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.uuid('workspace_id').references('id').inTable('workspaces').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.string('type', 10).notNullable();
    table.string('host', 255).notNullable();
    table.integer('port').notNullable();
    table.string('database', 255).notNullable();
    table.string('username', 255).notNullable();
    table.text('password').notNullable();
    table.boolean('ssl').defaultTo(false);
    table.timestamp('created_at').defaultTo(db.fn.now());
  });

  await db.schema.createTableIfNotExists('cached_tables', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.uuid('connection_id').references('id').inTable('connections').onDelete('CASCADE');
    table.string('schema_name', 255).notNullable();
    table.string('table_name', 255).notNullable();
    table.jsonb('columns').notNullable();
    table.timestamp('refreshed_at').defaultTo(db.fn.now());
    table.unique(['connection_id', 'schema_name', 'table_name']);
  });

  await db.schema.createTableIfNotExists('queries', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.uuid('workspace_id').references('id').inTable('workspaces').onDelete('CASCADE');
    table.uuid('connection_id').references('id').inTable('connections').onDelete('SET NULL');
    table.string('name', 255).notNullable();
    table.uuid('current_version_id');
    table.uuid('created_by').references('id').inTable('users');
    table.timestamp('created_at').defaultTo(db.fn.now());
    table.timestamp('updated_at').defaultTo(db.fn.now());
  });

  await db.schema.createTableIfNotExists('query_versions', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.uuid('query_id').references('id').inTable('queries').onDelete('CASCADE');
    table.text('sql_text').notNullable();
    table.integer('version').notNullable();
    table.uuid('created_by').references('id').inTable('users');
    table.timestamp('created_at').defaultTo(db.fn.now());
    table.unique(['query_id', 'version']);
  });

  await db.schema.createTableIfNotExists('chat_messages', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.uuid('workspace_id').references('id').inTable('workspaces').onDelete('CASCADE');
    table.uuid('user_id').references('id').inTable('users');
    table.text('content').notNullable();
    table.timestamp('created_at').defaultTo(db.fn.now());
  });

  await db.schema.raw('CREATE INDEX IF NOT EXISTS idx_chat_messages_workspace ON chat_messages(workspace_id)');
  await db.schema.raw('CREATE INDEX IF NOT EXISTS idx_queries_workspace ON queries(workspace_id)');
  await db.schema.raw('CREATE INDEX IF NOT EXISTS idx_query_versions_query ON query_versions(query_id)');

  console.log('Migrations completed successfully!');
}

runMigrations()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
