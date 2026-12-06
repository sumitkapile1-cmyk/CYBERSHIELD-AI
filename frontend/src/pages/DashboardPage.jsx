import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Link2,
  MessageSquareWarning,
  ShieldAlert,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { TiltCard3D } from '../components/TiltCard3D';
import { api } from '../utils/api';

const PIE_COLORS = ['#10b981', '#f59e0b', '#f97316', '#f43f5e'];

export function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getDashboardStats()
      .then(setStats)
      .catch((err) => setError(err.message || 'Failed to load dashboard telemetry.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <WorkspaceLayout title="Security Dashboard" eyebrow="REAL-TIME TELEMETRY // USER">
      {loading ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm font-mono-cyber text-cyan-300 animate-pulse">
          Querying live MongoDB threat metrics...
        </div>
      ) : error ? (
        <div className="glass-panel rounded-2xl p-6 border border-rose-500/40 text-rose-300 text-sm">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <TiltCard3D className="glass-panel rounded-2xl p-5 border border-cyan-500/25">
              <div className="flex items-center justify-between text-cyan-400">
                <span className="text-xs font-mono-cyber">TOTAL SCANS</span>
                <Activity className="w-4 h-4" />
              </div>
              <p className="text-3xl font-display font-bold text-white mt-2">{stats.total_scans}</p>
              <p className="text-[11px] text-slate-400 mt-1">Persisted in your history</p>
            </TiltCard3D>

            <TiltCard3D className="glass-panel rounded-2xl p-5 border border-amber-500/25">
              <div className="flex items-center justify-between text-amber-400">
                <span className="text-xs font-mono-cyber">SUSPICIOUS MSGS</span>
                <MessageSquareWarning className="w-4 h-4" />
              </div>
              <p className="text-3xl font-display font-bold text-amber-300 mt-2">
                {stats.suspicious_messages}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Flagged SMS / emails</p>
            </TiltCard3D>

            <TiltCard3D className="glass-panel rounded-2xl p-5 border border-violet-500/25">
              <div className="flex items-center justify-between text-violet-400">
                <span className="text-xs font-mono-cyber">SUSPICIOUS URLS</span>
                <Link2 className="w-4 h-4" />
              </div>
              <p className="text-3xl font-display font-bold text-violet-300 mt-2">
                {stats.suspicious_urls}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Flagged links & domains</p>
            </TiltCard3D>

            <TiltCard3D className="glass-panel rounded-2xl p-5 border border-rose-500/30">
              <div className="flex items-center justify-between text-rose-400">
                <span className="text-xs font-mono-cyber">HIGH-RISK THREATS</span>
                <ShieldAlert className="w-4 h-4" />
              </div>
              <p className="text-3xl font-display font-bold text-rose-400 mt-2">
                {stats.high_risk_threats}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">High or Critical severity</p>
            </TiltCard3D>
          </div>

          {/* Charts Row */}
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display font-bold text-base text-white">7-Day Scan Activity</h2>
                  <p className="text-xs text-slate-400">Total scans vs detected suspicious items</p>
                </div>
                <span className="text-[11px] font-mono-cyber text-cyan-400">LIVE DB DATA</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.activity_timeline}>
                    <defs>
                      <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="threatGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0a101f',
                        borderColor: 'rgba(34,211,238,0.3)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total Scans"
                      stroke="#22d3ee"
                      fill="url(#totalGrad)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="threats"
                      name="Threats"
                      stroke="#f43f5e"
                      fill="url(#threatGrad)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 glass-panel rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <h2 className="font-display font-bold text-base text-white">Risk Distribution</h2>
                <p className="text-xs text-slate-400">Breakdown by severity level</p>
              </div>
              {stats.total_scans > 0 ? (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.risk_distribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={76}
                        paddingAngle={3}
                      >
                        {stats.risk_distribution.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0a101f',
                          borderColor: 'rgba(34,211,238,0.3)',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-52 flex items-center justify-center text-xs text-slate-500 font-mono-cyber">
                  Run a scan to populate chart
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 text-xs">
                {stats.risk_distribution.map((item, idx) => (
                  <div key={item.name} className="flex items-center gap-2 text-slate-300">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span>{item.name}:</span>
                    <strong className="text-white">{item.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recommendations & Recent Activity */}
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-cyan-400" />
                Security Recommendations
              </h2>
              <ul className="space-y-2.5">
                {stats.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  to="/scam-detector"
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  + New Scam Scan
                </Link>
                <Link
                  to="/url-scanner"
                  className="px-3.5 py-2 rounded-xl bg-violet-500/15 border border-violet-400/35 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
                >
                  + New URL Scan
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-base text-white">Recent Scan Activity</h2>
                <Link to="/history" className="text-xs font-mono-cyber text-cyan-400 hover:underline flex items-center gap-1">
                  View All <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {stats.recent_scans.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">
                  No scans recorded yet. Use any scanner tool to analyze messages, links, or domains.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {stats.recent_scans.map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/90 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono-cyber uppercase text-cyan-400">
                          {s.scan_type.replace('_', ' ')}
                        </span>
                        <p className="text-sm text-slate-100 truncate">{s.target_summary}</p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(s.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-mono-cyber font-bold text-white block">
                          {s.risk_score}/100
                        </span>
                        <span
                          className={`text-[11px] font-mono-cyber ${
                            s.risk_level === 'Critical' || s.risk_level === 'High'
                              ? 'text-rose-400'
                              : s.risk_level === 'Medium'
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                          }`}
                        >
                          {s.risk_level}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
