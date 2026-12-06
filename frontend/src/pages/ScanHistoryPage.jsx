import { useCallback, useEffect, useState } from 'react';
import { Eye, History, Trash2, X } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { ScanReportView } from '../components/ScanReportView';
import { TiltCard3D } from '../components/TiltCard3D';
import { api } from '../utils/api';

export function ScanHistoryPage() {
  const [items, setItems] = useState([]);
  const [scanType, setScanType] = useState('');
  const [riskLevel, setRiskLevel] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getHistory({
        scan_type: scanType || undefined,
        risk_level: riskLevel || undefined,
      });
      setItems(res.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load scan history.');
    } finally {
      setLoading(false);
    }
  }, [scanType, riskLevel]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDelete = async (id) => {
    try {
      await api.deleteScan(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selectedReport?.id === id) setSelectedReport(null);
    } catch (err) {
      setError(err.message || 'Could not delete scan.');
    }
  };

  return (
    <WorkspaceLayout title="Scan History" eyebrow="ENCRYPTED ARCHIVE // MODULE H">
      <div className="space-y-6">
        <TiltCard3D maxTilt={2} className="glass-panel cyber-hud-corners rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <History className="w-4 h-4 text-cyan-400" />
            <span>Showing {items.length} saved scan report(s). Passwords are never stored here.</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              value={scanType}
              onChange={(e) => setScanType(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-200 outline-none focus:border-cyan-400"
            >
              <option value="">All Scan Types</option>
              <option value="scam_message">Scam Message</option>
              <option value="url_scan">URL Scan</option>
              <option value="phishing_check">Phishing Check</option>
            </select>
            <select
              value={riskLevel}
              onChange={(e) => setRiskLevel(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-200 outline-none focus:border-cyan-400"
            >
              <option value="">All Risk Levels</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </TiltCard3D>

        {error && <p className="text-xs font-mono-cyber text-rose-400">{error}</p>}

        {loading ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-sm font-mono-cyber text-cyan-300 animate-pulse">
            Loading scan archive...
          </div>
        ) : items.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
            No matching scan reports found.
          </div>
        ) : (
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/90 border-b border-slate-800 text-[11px] font-mono-cyber uppercase text-cyan-400">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Type</th>
                    <th className="px-4 py-3.5">Target Summary</th>
                    <th className="px-4 py-3.5">Score</th>
                    <th className="px-4 py-3.5">Risk</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-900/40 transition">
                      <td className="px-4 py-3.5 text-xs font-mono-cyber text-slate-400 whitespace-nowrap">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-mono-cyber text-cyan-300 whitespace-nowrap">
                        {item.scan_type.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3.5 text-slate-200 max-w-xs truncate">
                        {item.target_summary}
                      </td>
                      <td className="px-4 py-3.5 font-mono-cyber font-bold text-white">
                        {item.risk_score}/100
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-cyber border ${
                            item.risk_level === 'Critical' || item.risk_level === 'High'
                              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                              : item.risk_level === 'Medium'
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          }`}
                        >
                          {item.risk_level}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedReport(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-xs text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedReport && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-cyber text-cyan-400">SELECTED REPORT DETAIL</span>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" /> Close Detail
              </button>
            </div>
            <ScanReportView report={selectedReport} />
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
