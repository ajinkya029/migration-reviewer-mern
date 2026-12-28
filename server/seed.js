require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');
const Migration = require('./src/models/Migration');

const PASSWORD = 'password123';

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/migration_reviewer');
  console.log('Clearing users and migrations...');
  await Promise.all([User.deleteMany({}), Migration.deleteMany({})]);

  const make = async (name, email, role) => {
    const u = new User({ name, email, role });
    await u.setPassword(PASSWORD);
    return u.save();
  };
  const admin = await make('Ada Admin', 'admin@example.com', 'admin');
  const alice = await make('Alice Author', 'alice@example.com', 'author');
  const bob = await make('Bob Reviewer', 'bob@example.com', 'reviewer');
  console.log('Users created');

  const samples = [
    {
      title: 'Create users table',
      version: '20260101_001',
      database: 'postgres',
      description: 'Initial users table with unique email.',
      upSql: 'CREATE TABLE users (\n  id SERIAL PRIMARY KEY,\n  email TEXT NOT NULL UNIQUE,\n  created_at TIMESTAMP DEFAULT NOW()\n);',
      downSql: 'DROP TABLE users;',
      author: alice, status: 'approved',
      reviews: [{ reviewer: bob._id, reviewerName: bob.name, decision: 'approve', body: 'Looks good.' }],
    },
    {
      title: 'Add phone column to users',
      version: '20260115_002',
      database: 'postgres',
      description: 'Optional phone number for SMS notifications.',
      upSql: 'ALTER TABLE users ADD COLUMN phone VARCHAR(20);',
      downSql: 'ALTER TABLE users DROP COLUMN phone;',
      author: alice, status: 'pending',
    },
    {
      title: 'Cleanup inactive orders',
      version: '20260201_003',
      database: 'mysql',
      description: 'Remove orders older than 2 years to free space.',
      upSql: 'DELETE FROM orders WHERE created_at < NOW() - INTERVAL 2 YEAR;\nTRUNCATE TABLE order_audit_log;',
      downSql: '',
      author: alice, status: 'changes_requested',
      reviews: [{ reviewer: bob._id, reviewerName: bob.name, decision: 'request_changes', body: 'Please batch the delete and back up the audit log first.' }],
    },
    {
      title: 'Index on orders.user_id',
      version: '20260210_004',
      database: 'postgres',
      description: 'Speed up order lookups per user.',
      upSql: 'CREATE INDEX idx_orders_user_id ON orders (user_id);',
      downSql: 'DROP INDEX idx_orders_user_id;',
      author: alice, status: 'pending',
    },
    {
      title: 'Rename products.price to unit_price',
      version: '20260218_005',
      database: 'postgres',
      description: 'Clarify price semantics.',
      upSql: 'ALTER TABLE products RENAME COLUMN price TO unit_price;',
      downSql: 'ALTER TABLE products RENAME COLUMN unit_price TO price;',
      author: admin, authorName: admin.name, status: 'pending',
    },
  ];

  for (const s of samples) {
    const { author, reviews = [], ...rest } = s;
    const m = new Migration({ ...rest, author: author._id, authorName: author.name, reviews });
    await m.save();
  }
  console.log(`Seeded ${samples.length} migrations`);
  console.log(`\nDemo login (password: ${PASSWORD}):`);
  console.log('  admin@example.com  (admin)');
  console.log('  alice@example.com  (author)');
  console.log('  bob@example.com    (reviewer)');
  await mongoose.disconnect();
}

run().catch((err) => { console.error(err); process.exit(1); });
