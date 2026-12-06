import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, GraduationCap, Search } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { TiltCard3D } from '../components/TiltCard3D';
import { api } from '../utils/api';

const CATEGORIES = [
  { id: 'all', label: 'All Topics' },
  { id: 'phishing', label: 'Phishing' },
  { id: 'online_fraud', label: 'Online Fraud' },
  { id: 'safe_browsing', label: 'Safe Browsing' },
  { id: 'password_security', label: 'Passwords & MFA' },
  { id: 'digital_payments', label: 'Digital Payments' },
];

export function AwarenessPage() {
  const [articles, setArticles] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [activeArticle, setActiveArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getArticles({ category, search })
      .then((res) => {
        const list = res.items || [];
        setArticles(list);
        if (list.length > 0 && !activeArticle) {
          setActiveArticle(list[0]);
        }
      })
      .finally(() => setLoading(false));
  }, [category, search]);

  return (
    <WorkspaceLayout title="Cybersecurity Awareness Center" eyebrow="KNOWLEDGE BASE // MODULE G">
      <div className="space-y-6">
        {/* Controls */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                  category === c.id
                    ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles..."
                className="rounded-xl bg-slate-950 border border-slate-700 pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
            <Link
              to="/quiz"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-bold shrink-0"
            >
              <GraduationCap className="w-4 h-4" /> Take Quiz
            </Link>
          </div>
        </div>

        {/* Grid: Article List + Reader */}
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            {loading ? (
              <div className="glass-panel rounded-2xl p-6 text-xs font-mono-cyber text-cyan-300">
                Loading security guides...
              </div>
            ) : articles.length === 0 ? (
              <div className="glass-panel rounded-2xl p-6 text-sm text-slate-400">
                No articles match your filter.
              </div>
            ) : (
              articles.map((art, idx) => {
                const selected = activeArticle?.slug === art.slug;
                return (
                  <motion.div
                    key={art.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                  >
                    <TiltCard3D maxTilt={3.5}>
                      <button
                        type="button"
                        onClick={() => setActiveArticle(art)}
                        className={`w-full text-left glass-panel rounded-2xl p-4 transition cursor-pointer ${
                          selected ? 'border-cyan-400/60 bg-cyan-500/10' : 'hover:border-cyan-500/30'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono-cyber text-cyan-400 mb-1">
                          <span>{art.category.replace('_', ' ').toUpperCase()}</span>
                          <span className="flex items-center gap-1 text-slate-400">
                            <Clock className="w-3 h-3" /> {art.read_time_minutes} min
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-base text-white">{art.title}</h3>
                        <p className="text-xs text-slate-300 mt-1.5 line-clamp-2">{art.summary}</p>
                      </button>
                    </TiltCard3D>
                  </motion.div>
                );
              })
            )}
          </div>

          <div className="lg:col-span-7">
            {activeArticle ? (
              <motion.article
                key={activeArticle.slug}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="glass-panel cyber-hud-corners rounded-2xl p-6 sm:p-8 space-y-5 border border-cyan-500/25"
              >
                <div className="flex items-center gap-2 text-xs font-mono-cyber text-cyan-400">
                  <BookOpen className="w-4 h-4" />
                  <span>{activeArticle.category.replace('_', ' ').toUpperCase()}</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-400">{activeArticle.read_time_minutes} min read</span>
                </div>
                <h2 className="text-2xl font-display font-bold text-white">{activeArticle.title}</h2>
                <p className="text-sm text-cyan-100/90 bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-4">
                  {activeArticle.summary}
                </p>

                <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {activeArticle.content}
                </div>

                {activeArticle.key_takeaways?.length > 0 && (
                  <div className="pt-4 border-t border-slate-800 space-y-2">
                    <p className="text-xs font-mono-cyber uppercase text-emerald-400">Key Takeaways</p>
                    <ul className="space-y-2">
                      {activeArticle.key_takeaways.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-200">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </motion.article>
            ) : (
              <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
                Select an article to read.
              </div>
            )}
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
