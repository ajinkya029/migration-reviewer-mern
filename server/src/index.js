require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const authRoutes = require('./routes/auth');
const migrationRoutes = require('./routes/migrations');

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/migrations', migrationRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
  res.status(500).json({ error: 'Server error' });
});

const PORT = process.env.PORT || 5000;
(async () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/migration_reviewer');
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
})().catch((err) => { console.error(err.message); process.exit(1); });
