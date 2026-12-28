const mongoose = require('mongoose');
const { analyze } = require('../lib/analyze');

const reviewSchema = new mongoose.Schema(
  {
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewerName: String,
    decision: { type: String, enum: ['comment', 'approve', 'request_changes', 'reject'], required: true },
    body: { type: String, default: '', maxlength: 5000 },
  },
  { timestamps: true }
);

const migrationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    version: { type: String, required: true, trim: true },
    database: { type: String, enum: ['postgres', 'mysql', 'mongodb', 'sqlite'], default: 'postgres' },
    description: { type: String, default: '', maxlength: 2000 },
    upSql: { type: String, required: true },
    downSql: { type: String, default: '' },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: String,
    status: {
      type: String,
      enum: ['pending', 'approved', 'changes_requested', 'rejected'],
      default: 'pending',
    },
    risk: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
    findings: [{ level: String, message: String, _id: false }],
    reviews: [reviewSchema],
  },
  { timestamps: true }
);

// Recompute risk whenever the SQL is saved.
migrationSchema.pre('validate', function (next) {
  const { risk, findings } = analyze(`${this.upSql}\n${this.downSql || ''}`);
  this.risk = risk;
  this.findings = findings;
  next();
});

module.exports = mongoose.model('Migration', migrationSchema);
