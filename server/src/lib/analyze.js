// Heuristic risk analysis for SQL migrations.
const RULES = [
  { re: /\bDROP\s+(TABLE|DATABASE|SCHEMA)\b/i, level: 'high', message: 'Destructive DROP statement: data will be permanently removed' },
  { re: /\bTRUNCATE\b/i, level: 'high', message: 'TRUNCATE removes all rows from a table' },
  { re: /\bDELETE\s+FROM\b(?![\s\S]*\bWHERE\b)/i, level: 'high', message: 'DELETE without a WHERE clause' },
  { re: /\bDROP\s+COLUMN\b/i, level: 'medium', message: 'Column removal may break running application code' },
  { re: /\bALTER\s+(COLUMN\s+)?\S+\s+(SET\s+DATA\s+)?TYPE\b/i, level: 'medium', message: 'Column type change may lock the table or lose data' },
  { re: /\bRENAME\b/i, level: 'medium', message: 'Rename can break queries still using the old name' },
  { re: /\bCREATE\s+(UNIQUE\s+)?INDEX\b(?![\s\S]*CONCURRENTLY)/i, level: 'low', message: 'Index creation may lock writes (consider CONCURRENTLY)' },
  { re: /\bNOT\s+NULL\b/i, level: 'low', message: 'NOT NULL may fail if existing rows contain nulls' },
];
const ORDER = { low: 1, medium: 2, high: 3 };

function analyze(sql = '') {
  const findings = RULES.filter((r) => r.re.test(sql)).map(({ level, message }) => ({ level, message }));
  const risk = findings.reduce((max, f) => (ORDER[f.level] > ORDER[max] ? f.level : max), 'low');
  return { risk, findings };
}
module.exports = { analyze };
