import { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Activity,
  BookOpen,
  Plus,
  Server,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { TiltCard3D } from '../components/TiltCard3D';
import { useAuth } from '../hooks/useAuth';
import { api } from '../utils/api';

export function AdminDashboardPage() {
  const { user: currentAdmin } = useAuth();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [articles, setArticles] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // New Article Form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('phishing');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, us, art, hl] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminUsers(),
        api.getArticles(),
        api.getAdminHealth(),
      ]);
      setOverview(ov);
      setUsers(us.items || []);
      setArticles(art.items || []);
      setHealth(hl);
    } catch (err) {
      setError(err.message || 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const toggleUserActive = async (targetUser) => {
    try {
      const updated = await api.updateAdminUser(targetUser.id, { is_active: !targetUser.is_active });
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? { ...u, ...updated } : u)));
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleUserRole = async (targetUser) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    try {
      const updated = await api.updateAdminUser(targetUser.id, { role: nextRole });
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? { ...u, ...updated } : u)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateArticle = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const created = await api.createAdminArticle({
        title: title.trim(),
        category,
        summary: summary.trim(),
        content: content.trim(),
        read_time_minutes: 4,
        key_takeaways: [],
      });
      setArticles((prev) => [created, ...prev]);
      setTitle('');
      setSummary('');
      setContent('');
    } catch (err) {
      setError(err.message || 'Failed to publish article.');
    }
  };

  const handleDeleteArticle = async (id) => {
    try {
      await api.deleteAdminArticle(id);
      setArticles((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <WorkspaceLayout title="Admin Command Console" eyebrow="RBAC PROTECTED // ADMINISTRATOR">
      {loading ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm font-mono-cyber text-cyan-300 animate-pulse">
          Loading platform command telemetry...
        </div>
      ) : (
        <div className="space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-mono-cyber text-rose-200">
              {error}
            </div>
          )}

          {/* Aggregate Stats */}
          {overview && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <TiltCard3D className="glass-panel rounded-2xl p-5 border border-cyan-500/25">
                <div className="flex justify-between text-cyan-400 text-xs font-mono-cyber">
                  <span>REGISTERED USERS</span>
                  <Users className="w-4 h-4" />
                </div>
                <p className="text-3xl font-display font-bold text-white mt-2">{overview.total_users}</p>
                <p className="text-[11px] text-slate-400 mt-1">{overview.active_users} active</p>
              </TiltCard3D>
              <TiltCard3D className="glass-panel rounded-2xl p-5 border border-violet-500/25">
                <div className="flex justify-between text-violet-400 text-xs font-mono-cyber">
                  <span>PLATFORM SCANS</span>
                  <Activity className="w-4 h-4" />
                </div>
                <p className="text-3xl font-display font-bold text-white mt-2">{overview.total_scans}</p>
                <p className="text-[11px] text-slate-400 mt-1">{overview.suspicious_scans} suspicious</p>
              </TiltCard3D>
              <TiltCard3D className="glass-panel rounded-2xl p-5 border border-rose-500/30">
                <div className="flex justify-between text-rose-400 text-xs font-mono-cyber">
                  <span>HIGH/CRITICAL</span>
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <p className="text-3xl font-display font-bold text-rose-400 mt-2">
                  {overview.high_critical_threats}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Severe threats flagged</p>
              </TiltCard3D>
              <TiltCard3D className="glass-panel rounded-2xl p-5 border border-emerald-500/25">
                <div className="flex justify-between text-emerald-400 text-xs font-mono-cyber">
                  <span>AWARENESS ARTICLES</span>
                  <BookOpen className="w-4 h-4" />
                </div>
                <p className="text-3xl font-display font-bold text-emerald-300 mt-2">
                  {articles.length}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">{overview.total_quiz_attempts} quiz attempts</p>
              </TiltCard3D>
            </div>
          )}

          {/* Charts + System Health */}
          <div className="grid lg:grid-cols-12 gap-5">
            {overview && (
              <div className="lg:col-span-7 glass-panel rounded-2xl p-5">
                <h2 className="font-display font-bold text-base text-white mb-4">
                  Platform-Wide Scan Distribution
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.scan_type_distribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                      <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0a101f',
                          borderColor: 'rgba(34,211,238,0.3)',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#22d3ee" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {health && (
              <div className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Server className="w-4 h-4" />
                  <h2 className="font-display font-bold text-base text-white">Application Health</h2>
                </div>
                <div className="space-y-2 text-xs font-mono-cyber">
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between">
                    <span className="text-slate-400">DATABASE</span>
                    <span className="text-emerald-300">
                      {health.database.status} ({health.database.latency_ms} ms)
                    </span>
                  </div>
                  {Object.entries(health.integrations).map(([k, v]) => (
                    <div key={k} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between">
                      <span className="text-slate-400 uppercase">{k}</span>
                      <span className="text-cyan-300">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Registered Users Management */}
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-white">Registered Accounts</h2>
              <span className="text-[11px] font-mono-cyber text-slate-400">
                PASSWORDS &amp; SENSITIVE SECRETS REDACTED
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/80 text-[11px] font-mono-cyber uppercase text-cyan-400">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Scans</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {users.map((u) => {
                    const isSelf = u.id === currentAdmin?.id;
                    return (
                      <tr key={u.id}>
                        <td className="px-4 py-3 text-white font-medium">{u.full_name}</td>
                        <td className="px-4 py-3 text-slate-300 font-mono-cyber text-xs">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-xs font-mono-cyber text-violet-200">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono-cyber text-slate-300">{u.scan_count}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-mono-cyber ${
                              u.is_active ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {u.is_active ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          {isSelf ? (
                            <span className="text-[11px] font-mono-cyber text-slate-500">CURRENT ADMIN</span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleUserRole(u)}
                                className="px-2.5 py-1 rounded-lg border border-cyan-500/30 text-xs text-cyan-300 hover:bg-cyan-500/15 cursor-pointer"
                              >
                                Make {u.role === 'admin' ? 'User' : 'Admin'}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleUserActive(u)}
                                className="px-2.5 py-1 rounded-lg border border-rose-500/30 text-xs text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                              >
                                {u.is_active ? 'Disable' : 'Enable'}
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Manage Educational Content */}
          <div className="grid lg:grid-cols-12 gap-5">
            <form onSubmit={handleCreateArticle} className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" /> Publish Awareness Article
              </h2>
              <input
                type="text"
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Article title"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-400"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-400"
              >
                <option value="phishing">Phishing</option>
                <option value="online_fraud">Online Fraud</option>
                <option value="safe_browsing">Safe Browsing</option>
                <option value="password_security">Password Security</option>
                <option value="digital_payments">Digital Payments</option>
              </select>
              <input
                type="text"
                required
                minLength={10}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short summary (min 10 chars)"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-400"
              />
              <textarea
                rows={4}
                required
                minLength={30}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Full educational content (min 30 chars)"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-bold text-sm hover:bg-cyan-300 transition cursor-pointer"
              >
                Publish Article
              </button>
            </form>

            <div className="lg:col-span-7 glass-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-white">
                Manage Awareness Articles ({articles.length})
              </h2>
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {articles.map((art) => (
                  <div
                    key={art.id}
                    className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono-cyber text-cyan-400 uppercase">
                        {art.category.replace('_', ' ')}
                      </span>
                      <p className="text-sm font-medium text-white truncate">{art.title}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteArticle(art.id)}
                      className="p-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/15 shrink-0 cursor-pointer"
                      aria-label={`Delete ${art.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
