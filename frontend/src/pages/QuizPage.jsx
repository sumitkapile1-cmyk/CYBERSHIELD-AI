import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, GraduationCap, RotateCcw, XCircle } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { TiltCard3D } from '../components/TiltCard3D';
import { useAuth } from '../hooks/useAuth';
import { api } from '../utils/api';

export function QuizPage() {
  const { user } = useAuth();
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .getQuizzes()
      .then((res) => {
        if (res.items?.length) setQuiz(res.items[0]);
      })
      .finally(() => setLoading(false));

    if (user) {
      api.getQuizAttempts().then((res) => setAttempts(res.items || [])).catch(() => null);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!quiz) return;
    setSubmitting(true);
    try {
      const res = await api.submitQuiz({ quiz_id: quiz.id, answers });
      setResult(res);
      if (user) {
        api.getQuizAttempts().then((r) => setAttempts(r.items || [])).catch(() => null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetQuiz = () => {
    setAnswers({});
    setResult(null);
  };

  const answeredCount = Object.keys(answers).length;
  const totalCount = quiz?.questions?.length || 0;

  return (
    <WorkspaceLayout title="Interactive Cyber Quiz" eyebrow="DEFENSE ASSESSMENT // MODULE G2">
      <div className="space-y-6">
        {loading ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm font-mono-cyber text-cyan-300">
            Loading cybersecurity challenge...
          </div>
        ) : !quiz ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
            No quizzes available right now.
          </div>
        ) : !result ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            <TiltCard3D maxTilt={2.5} className="glass-panel cyber-hud-corners rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono-cyber">
                    <GraduationCap className="w-4 h-4" />
                    <span>INTERACTIVE CHALLENGE</span>
                  </div>
                  <h2 className="text-xl font-display font-bold text-white mt-1">{quiz.title}</h2>
                  <p className="text-sm text-slate-300 mt-1">{quiz.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-mono-cyber text-slate-400">PROGRESS</p>
                  <p className="text-2xl font-display font-bold text-cyan-300">
                    {answeredCount}/{totalCount}
                  </p>
                </div>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                <motion.div
                  animate={{ width: `${totalCount ? (answeredCount / totalCount) * 100 : 0}%` }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                />
              </div>
            </TiltCard3D>

            {quiz.questions.map((q, idx) => (
              <motion.div
                key={q.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.04 }}
                className="glass-panel rounded-2xl p-6 space-y-3"
              >
                <p className="text-xs font-mono-cyber text-cyan-400">QUESTION {idx + 1}</p>
                <h3 className="text-base font-semibold text-white">{q.prompt}</h3>
                <div className="space-y-2 pt-1">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.id] === optIdx;
                    return (
                      <label
                        key={optIdx}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border text-sm cursor-pointer transition ${
                          selected
                            ? 'bg-cyan-500/15 border-cyan-400/60 text-white'
                            : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={selected}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className="mt-1 accent-cyan-400"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </motion.div>
            ))}

            <button
              type="submit"
              disabled={submitting || answeredCount < totalCount}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-bold text-sm hover:shadow-[0_0_24px_rgba(34,211,238,0.4)] transition disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Grading Answers...'
                : answeredCount < totalCount
                ? `Answer all ${totalCount} questions to submit`
                : 'Submit Quiz'}
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="glass-panel rounded-2xl p-6 border border-cyan-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono-cyber">
                  <Award className="w-4 h-4" />
                  <span>QUIZ COMPLETED</span>
                </div>
                <h2 className="text-2xl font-display font-bold text-white">
                  Score: {result.score}/{result.total_questions} ({result.score_percent}%)
                </h2>
                <p className="text-sm text-slate-300">{result.feedback}</p>
              </div>
              <button
                type="button"
                onClick={resetQuiz}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-xs font-mono-cyber font-semibold hover:bg-cyan-500/25 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-4 h-4" /> Retake Quiz
              </button>
            </div>

            {result.results.map((r, idx) => (
              <div
                key={r.question_id}
                className={`glass-panel rounded-2xl p-5 border ${
                  r.is_correct ? 'border-emerald-500/35' : 'border-rose-500/35'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-mono-cyber mb-1.5">
                  {r.is_correct ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> QUESTION {idx + 1} — CORRECT
                    </span>
                  ) : (
                    <span className="text-rose-400 flex items-center gap-1">
                      <XCircle className="w-4 h-4" /> QUESTION {idx + 1} — REVIEW NEEDED
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-white">{r.prompt}</p>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{r.explanation}</p>
              </div>
            ))}
          </div>
        )}

        {user && attempts.length > 0 && (
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-white">Your Recent Quiz Attempts</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {attempts.slice(0, 6).map((a) => (
                <div key={a.id} className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                  <p className="text-xs font-mono-cyber text-cyan-300">
                    {a.score}/{a.total_questions} ({a.score_percent}%)
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {new Date(a.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
