import { useEffect, useState } from 'react';
import { api, getToken, setToken, timeAgo } from './api.js';

const STATUS_LABEL = {
  pending: 'Pending',
  approved: 'Approved',
  changes_requested: 'Changes requested',
  rejected: 'Rejected',
};
const DECISION_LABEL = {
  comment: 'Commented',
  approve: 'Approved',
  request_changes: 'Requested changes',
  reject: 'Rejected',
};

const Badge = ({ kind, children }) => <span className={`badge ${kind}`}>{children}</span>;
const StatusBadge = ({ status }) => <Badge kind={`s-${status}`}>{STATUS_LABEL[status] || status}</Badge>;
const RiskBadge = ({ risk }) => <Badge kind={`r-${risk}`}>{risk} risk</Badge>;

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setBooting(false);
      return;
    }
    api('/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setBooting(false));
  }, []);

  if (booting) return <div className="center"><div className="spinner" /></div>;
  if (!user) return <AuthPage onAuth={setUser} />;
  return <Dashboard user={user} onLogout={() => { setToken(null); setUser(null); }} />;
}

/* ---------------- Auth ---------------- */

function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'author' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login' ? { email: form.email, password: form.password } : form;
      const res = await api(path, { method: 'POST', body });
      setToken(res.token);
      onAuth(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card glass">
        <div className="logo-mark">⛁</div>
        <h1>Migration Reviewer</h1>
        <p className="muted">Review database changes before they reach production.</p>

        <div className="tabs">
          <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Sign in</button>
          <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Create account</button>
        </div>

        <form onSubmit={submit} className="stack">
          {mode === 'register' && (
            <>
              <label>Name<input required value={form.name} onChange={set('name')} placeholder="Jane Doe" /></label>
              <label>Role
                <select value={form.role} onChange={set('role')}>
                  <option value="author">Author (submits migrations)</option>
                  <option value="reviewer">Reviewer (reviews migrations)</option>
                </select>
              </label>
            </>
          )}
          <label>Email<input type="email" required value={form.email} onChange={set('email')} placeholder="you@company.com" /></label>
          <label>Password<input type="password" required minLength={mode === 'register' ? 8 : 1} value={form.password} onChange={set('password')} placeholder="••••••••" /></label>
          {error && <div className="error">{error}</div>}
          <button className="btn primary wide" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="demo-hint">
          Demo: <code>bob@example.com</code> / <code>password123</code>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Dashboard ---------------- */

const FILTERS = [
  ['', 'All'],
  ['pending', 'Pending'],
  ['changes_requested', 'Changes'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
];

function Dashboard({ user, onLogout }) {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const loadList = async () => {
    setLoading(true);
    try {
      const qs = filter ? `?status=${filter}` : '';
      setItems(await api(`/migrations${qs}`));
    } catch (e) { notify(e.message); }
    finally { setLoading(false); }
  };
  const loadStats = () => api('/migrations/stats').then(setStats).catch(() => {});

  useEffect(() => { loadList(); }, [filter]);
  useEffect(() => { loadStats(); }, []);

  const refresh = () => { loadList(); loadStats(); };

  return (
    <div className="app">
      <header className="topbar glass">
        <div className="brand"><span className="logo-mark sm">⛁</span> Migration Reviewer</div>
        <div className="userbox">
          <div className="avatar">{user.name[0]}</div>
          <div>
            <div className="uname">{user.name}</div>
            <div className="muted small">{user.role}</div>
          </div>
          <button className="btn ghost" onClick={onLogout}>Log out</button>
        </div>
      </header>

      <section className="stats">
        <StatCard label="Total" value={stats?.total ?? '–'} accent="indigo" />
        <StatCard label="Pending" value={stats?.status?.pending ?? 0} accent="amber" />
        <StatCard label="Changes requested" value={stats?.status?.changes_requested ?? 0} accent="orange" />
        <StatCard label="High risk" value={stats?.risk?.high ?? 0} accent="rose" />
        <StatCard label="Approved" value={stats?.status?.approved ?? 0} accent="emerald" />
      </section>

      <main className="layout">
        <aside className="list glass">
          <div className="list-head">
            <div className="chips">
              {FILTERS.map(([v, l]) => (
                <button key={v} className={`chip ${filter === v ? 'on' : ''}`} onClick={() => setFilter(v)}>{l}</button>
              ))}
            </div>
            <button className="btn primary" onClick={() => setShowNew(true)}>+ New</button>
          </div>

          <div className="items">
            {loading && <div className="muted pad">Loading…</div>}
            {!loading && items.length === 0 && <div className="empty">No migrations here yet.</div>}
            {items.map((m) => (
              <button key={m._id} className={`item ${selectedId === m._id ? 'selected' : ''}`} onClick={() => setSelectedId(m._id)}>
                <div className="item-top">
                  <span className="item-title">{m.title}</span>
                  <RiskBadge risk={m.risk} />
                </div>
                <div className="item-meta">
                  <code>{m.version}</code> · {m.database} · {m.authorName}
                </div>
                <div className="item-bottom">
                  <StatusBadge status={m.status} />
                  <span className="muted small">{timeAgo(m.createdAt)}</span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="detail">
          {selectedId ? (
            <MigrationDetail
              key={selectedId}
              id={selectedId}
              user={user}
              notify={notify}
              onChanged={refresh}
              onDeleted={() => { setSelectedId(null); refresh(); }}
            />
          ) : (
            <div className="glass placeholder">
              <div className="ph-icon">⌘</div>
              <h3>Select a migration</h3>
              <p className="muted">Review SQL, risk findings and the discussion thread.</p>
            </div>
          )}
        </section>
      </main>

      {showNew && (
        <NewMigrationModal
          onClose={() => setShowNew(false)}
          onCreated={(m) => { setShowNew(false); notify('Migration submitted'); setSelectedId(m._id); refresh(); }}
          onError={(msg) => notify(msg)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className={`stat glass accent-${accent}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

/* ---------------- Detail + review ---------------- */

function MigrationDetail({ id, user, notify, onChanged, onDeleted }) {
  const [m, setM] = useState(null);
  const [error, setError] = useState('');
  const [decision, setDecision] = useState('comment');
  const [body, setBody] = useState('');
  const [tab, setTab] = useState('up');
  const [busy, setBusy] = useState(false);

  const load = () => api(`/migrations/${id}`).then(setM).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]);

  if (error) return <div className="glass placeholder"><p className="error">{error}</p></div>;
  if (!m) return <div className="glass placeholder"><div className="spinner" /></div>;

  const isAuthor = m.author === user.id || m.author?._id === user.id;
  const canDecide = !isAuthor && user.role !== 'author';
  const canManage = isAuthor || user.role === 'admin';

  const submitReview = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const updated = await api(`/migrations/${id}/reviews`, { method: 'POST', body: { decision, body } });
      setM(updated);
      setBody('');
      setDecision('comment');
      notify('Review posted');
      onChanged();
    } catch (err) {
      notify(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm('Delete this migration? This cannot be undone.')) return;
    try {
      await api(`/migrations/${id}`, { method: 'DELETE' });
      notify('Migration deleted');
      onDeleted();
    } catch (err) { notify(err.message); }
  };

  return (
    <div className="detail-inner">
      <div className="glass card">
        <div className="detail-head">
          <div>
            <h2>{m.title}</h2>
            <div className="muted">
              <code>{m.version}</code> · {m.database} · by {m.authorName} · {timeAgo(m.createdAt)}
            </div>
          </div>
          <div className="badges"><StatusBadge status={m.status} /><RiskBadge risk={m.risk} /></div>
        </div>
        {m.description && <p className="desc">{m.description}</p>}

        {m.findings?.length > 0 ? (
          <div className="findings">
            <h4>Risk findings</h4>
            {m.findings.map((f, i) => (
              <div key={i} className={`finding f-${f.level}`}>
                <span className="dot" /> {f.message}
              </div>
            ))}
          </div>
        ) : (
          <div className="findings ok">✓ No risky patterns detected by automated analysis.</div>
        )}
      </div>

      <div className="glass card">
        <div className="tabs small">
          <button className={tab === 'up' ? 'active' : ''} onClick={() => setTab('up')}>Up migration</button>
          <button className={tab === 'down' ? 'active' : ''} onClick={() => setTab('down')}>Down (rollback)</button>
        </div>
        <pre className="code">{(tab === 'up' ? m.upSql : m.downSql) || '-- no rollback provided'}</pre>
      </div>

      <div className="glass card">
        <h4>Review thread <span className="muted">({m.reviews.length})</span></h4>
        {m.reviews.length === 0 && <p className="muted">No reviews yet.</p>}
        <ol className="timeline">
          {m.reviews.map((r) => (
            <li key={r._id} className={`tl d-${r.decision}`}>
              <div className="tl-head">
                <strong>{r.reviewerName}</strong>
                <span className="muted small">{DECISION_LABEL[r.decision]} · {timeAgo(r.createdAt)}</span>
              </div>
              {r.body && <p>{r.body}</p>}
            </li>
          ))}
        </ol>

        {canDecide && (
          <form className="review-form" onSubmit={submitReview}>
            <div className="decisions">
              {['comment', 'approve', 'request_changes', 'reject'].map((d) => (
                <button type="button" key={d} className={`dec d-${d} ${decision === d ? 'on' : ''}`} onClick={() => setDecision(d)}>
                  {DECISION_LABEL[d]}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              placeholder={decision === 'approve' ? 'Optional note…' : 'Share your feedback…'}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="row-end">
              <button className="btn primary" disabled={busy}>{busy ? 'Posting…' : 'Post review'}</button>
            </div>
          </form>
        )}
        {isAuthor && <p className="muted small">You authored this migration, so you can't review it. Address feedback and re-save to resubmit.</p>}
      </div>

      {canManage && (
        <div className="danger-zone">
          <button className="btn danger" onClick={remove}>Delete migration</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- New migration ---------------- */

function NewMigrationModal({ onClose, onCreated, onError }) {
  const [form, setForm] = useState({
    title: '', version: '', database: 'postgres', description: '', upSql: '', downSql: '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      onCreated(await api('/migrations', { method: 'POST', body: form }));
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <form className="modal glass" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="detail-head">
          <h2>Submit migration</h2>
          <button type="button" className="btn ghost" onClick={onClose}>✕</button>
        </div>
        <div className="grid2">
          <label>Title<input required value={form.title} onChange={set('title')} placeholder="Add invoices table" /></label>
          <label>Version<input required value={form.version} onChange={set('version')} placeholder="20260301_006" /></label>
          <label>Database
            <select value={form.database} onChange={set('database')}>
              <option value="postgres">PostgreSQL</option>
              <option value="mysql">MySQL</option>
              <option value="mongodb">MongoDB</option>
              <option value="sqlite">SQLite</option>
            </select>
          </label>
        </div>
        <label>Description<input value={form.description} onChange={set('description')} placeholder="What and why" /></label>
        <label>Up SQL<textarea required rows={6} className="mono" value={form.upSql} onChange={set('upSql')} /></label>
        <label>Down SQL (rollback)<textarea rows={4} className="mono" value={form.downSql} onChange={set('downSql')} /></label>
        <div className="row-end">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'}</button>
        </div>
      </form>
    </div>
  );
}
