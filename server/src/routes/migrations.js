const express = require('express');
const mongoose = require('mongoose');
const Migration = require('../models/Migration');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const DECISION_STATUS = {
  approve: 'approved',
  request_changes: 'changes_requested',
  reject: 'rejected',
};

const validId = (id) => mongoose.Types.ObjectId.isValid(id);
const canManage = (req, m) => req.user.role === 'admin' || m.author.toString() === req.user.id;

// Stats must be registered before "/:id"
router.get('/stats', async (req, res, next) => {
  try {
    const [byStatus, byRisk] = await Promise.all([
      Migration.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Migration.aggregate([{ $group: { _id: '$risk', count: { $sum: 1 } } }]),
    ]);
    const toMap = (arr) => Object.fromEntries(arr.map((x) => [x._id, x.count]));
    const status = toMap(byStatus);
    const total = Object.values(status).reduce((a, b) => a + b, 0);
    res.json({ total, status, risk: toMap(byRisk) });
  } catch (err) { next(err); }
});

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.mine === 'true') filter.author = req.user.id;
    const items = await Migration.find(filter)
      .select('-upSql -downSql -reviews')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json(items);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, version, database, description, upSql, downSql } = req.body;
    if (!title || !version || !upSql) return res.status(400).json({ error: 'title, version and upSql are required' });
    const m = await Migration.create({
      title, version, database, description, upSql, downSql,
      author: req.user.id,
      authorName: req.user.name,
    });
    res.status(201).json(m);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
    const m = await Migration.findById(req.params.id);
    if (!m) return res.status(404).json({ error: 'Migration not found' });
    res.json(m);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
    const m = await Migration.findById(req.params.id);
    if (!m) return res.status(404).json({ error: 'Migration not found' });
    if (!canManage(req, m)) return res.status(403).json({ error: 'Not allowed' });

    const editable = ['title', 'version', 'database', 'description', 'upSql', 'downSql'];
    const sqlChanged = ['upSql', 'downSql'].some((k) => req.body[k] !== undefined && req.body[k] !== m[k]);
    editable.forEach((k) => { if (req.body[k] !== undefined) m[k] = req.body[k]; });
    if (sqlChanged) m.status = 'pending'; // re-review after SQL changes
    await m.save();
    res.json(m);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
    const m = await Migration.findById(req.params.id);
    if (!m) return res.status(404).json({ error: 'Migration not found' });
    if (!canManage(req, m)) return res.status(403).json({ error: 'Not allowed' });
    await m.deleteOne();
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.post('/:id/reviews', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
    const { decision, body = '' } = req.body;
    if (!['comment', 'approve', 'request_changes', 'reject'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid decision' });
    }
    if (decision !== 'comment' && req.user.role === 'author') {
      return res.status(403).json({ error: 'Only reviewers or admins can make decisions' });
    }
    const m = await Migration.findById(req.params.id);
    if (!m) return res.status(404).json({ error: 'Migration not found' });
    if (m.author.toString() === req.user.id) {
      return res.status(403).json({ error: 'You cannot review your own migration' });
    }
    if (decision !== 'comment' && !body.trim() && decision !== 'approve') {
      return res.status(400).json({ error: 'Please explain your decision' });
    }

    m.reviews.push({ reviewer: req.user.id, reviewerName: req.user.name, decision, body });
    if (DECISION_STATUS[decision]) m.status = DECISION_STATUS[decision];
    await m.save();
    res.status(201).json(m);
  } catch (err) { next(err); }
});

module.exports = router;
