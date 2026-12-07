import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Quiz, QuizAttempt, QuizQuestion } from '../../types/portal';
import { EmptyState, StatusTag } from '../ui/PortalPrimitives';

interface StudentAssessmentsViewProps {
  quizzes: Quiz[];
  questions: QuizQuestion[];
  attempts: QuizAttempt[];
  onSubmitAttempt: (params: {
    quizId: string;
    quizTitle: string;
    answers: number[];
    score: number;
    totalPoints: number;
    percentage: number;
    passed: boolean;
    timeSpentSeconds: number;
  }) => Promise<void>;
}

export function StudentAssessmentsView({
  quizzes,
  questions,
  attempts,
  onSubmitAttempt,
}: StudentAssessmentsViewProps) {
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [reviewResult, setReviewResult] = useState<{
    quiz: Quiz;
    quizQuestions: QuizQuestion[];
    selectedAnswers: number[];
    score: number;
    totalPoints: number;
    percentage: number;
    passed: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) || null;
  const activeQuestions = useMemo(
    () =>
      activeQuiz
        ? questions
            .filter((qq) => qq.quizId === activeQuiz.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activeQuiz, questions]
  );

  useEffect(() => {
    if (!activeQuiz || reviewResult) return;
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeQuiz, reviewResult, secondsLeft]);

  const startQuiz = (quiz: Quiz) => {
    setErrorMsg('');
    setReviewResult(null);
    setAnswers({});
    setActiveQuizId(quiz.id);
    setSecondsLeft(quiz.durationMinutes * 60);
    setStartedAt(Date.now());
  };

  const finishQuiz = async () => {
    if (!activeQuiz || activeQuestions.length === 0) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const selectedAnswers = activeQuestions.map((_, idx) =>
        typeof answers[idx] === 'number' ? answers[idx] : -1
      );
      let score = 0;
      let totalPoints = 0;
      activeQuestions.forEach((q, idx) => {
        totalPoints += q.points;
        if (selectedAnswers[idx] === q.correctIndex) {
          score += q.points;
        }
      });
      const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
      const passed = percentage >= activeQuiz.passingPercentage;
      const timeSpentSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));

      await onSubmitAttempt({
        quizId: activeQuiz.id,
        quizTitle: activeQuiz.title,
        answers: selectedAnswers,
        score,
        totalPoints,
        percentage,
        passed,
        timeSpentSeconds,
      });

      setReviewResult({
        quiz: activeQuiz,
        quizQuestions: activeQuestions,
        selectedAnswers,
        score,
        totalPoints,
        percentage,
        passed,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save quiz attempt.');
    } finally {
      setSubmitting(false);
    }
  };

  if (quizzes.length === 0) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="No Assessments Published"
        description="Technical quizzes and the Module 10 Final Job-Ready Assessment will appear here once published."
      />
    );
  }

  // Active Quiz Runner or Review Screen
  if (activeQuiz) {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;

    if (reviewResult) {
      return (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-mono text-slate-500">Assessment Results</span>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                {reviewResult.quiz.title}
              </h2>
              <p className="text-sm text-slate-600 mt-1 tabular-nums">
                Score: <strong>{reviewResult.score} / {reviewResult.totalPoints}</strong> (
                {reviewResult.percentage}%) · Passing: {reviewResult.quiz.passingPercentage}%
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusTag status={reviewResult.passed ? 'Passed' : 'Resubmission Required'} />
              <button
                type="button"
                onClick={() => {
                  setActiveQuizId(null);
                  setReviewResult(null);
                }}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Back to Assessments
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {reviewResult.quizQuestions.map((q, idx) => {
              const userChoice = reviewResult.selectedAnswers[idx];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {idx + 1}. {q.prompt}
                    </h3>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" /> +{q.points} pts
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 shrink-0">
                        <XCircle className="w-4 h-4" /> 0 / {q.points} pts
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-sm">
                    {q.options.map((opt, optIdx) => {
                      const isRightOpt = optIdx === q.correctIndex;
                      const isUserOpt = optIdx === userChoice;
                      return (
                        <div
                          key={optIdx}
                          className={`px-3 py-2 rounded-lg border text-xs ${
                            isRightOpt
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium'
                              : isUserOpt
                              ? 'bg-rose-50 border-rose-200 text-rose-900'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          {opt}
                          {isRightOpt && ' (Correct Answer)'}
                          {isUserOpt && !isRightOpt && ' (Your Selection)'}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                      <strong>Explanation:</strong> {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4 sticky top-20 z-20">
          <div>
            <span className="text-xs font-mono text-slate-500">
              Module {activeQuiz.weekNumber} Assessment
            </span>
            <h2 className="text-lg font-bold text-slate-900">{activeQuiz.title}</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-sm font-mono font-semibold text-slate-900 tabular-nums">
              <Clock className="w-4 h-4 text-blue-600" />
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
            <button
              type="button"
              onClick={() => setActiveQuizId(null)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Exit
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}

        {activeQuestions.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No Questions in This Quiz"
            description="Questions have not been added to this assessment yet."
          />
        ) : (
          <div className="space-y-4">
            {activeQuestions.map((q, idx) => (
              <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-mono">
                    Question {idx + 1} of {activeQuestions.length}
                  </span>
                  <span className="tabular-nums">{q.points} pts</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mb-4">{q.prompt}</p>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const checked = answers[idx] === optIdx;
                    return (
                      <label
                        key={optIdx}
                        className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'border-blue-600 bg-blue-50/60'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q_${q.id}`}
                          checked={checked}
                          onChange={() => setAnswers((prev) => ({ ...prev, [idx]: optIdx }))}
                          className="text-blue-600"
                        />
                        <span className="text-sm text-slate-800">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={finishQuiz}
                className="px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
              >
                {submitting ? 'Scoring Assessment...' : 'Submit & View Results'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {quizzes.map((qz) => {
          const qCount = questions.filter((qq) => qq.quizId === qz.id).length;
          const qzAttempts = attempts.filter((a) => a.quizId === qz.id);
          const bestAttempt = qzAttempts.reduce<QuizAttempt | null>(
            (best, cur) => (!best || cur.percentage > best.percentage ? cur : best),
            null
          );

          return (
            <div
              key={qz.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-mono">Module {qz.weekNumber}</span>
                  <span className="tabular-nums">
                    {qz.durationMinutes} min · {qCount} questions
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{qz.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">{qz.description}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="text-xs">
                  {bestAttempt ? (
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      Best: {bestAttempt.percentage}%
                    </span>
                  ) : (
                    <span className="text-slate-500">Not attempted</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={qCount === 0}
                  onClick={() => startQuiz(qz)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors"
                >
                  {bestAttempt ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {bestAttempt ? 'Retake Quiz' : 'Start Test'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quiz Attempt History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Assessment History</h3>
        </div>
        {attempts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Completed quizzes and automatic scores will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 font-medium">Assessment</th>
                  <th className="px-6 py-3 font-medium text-right">Score</th>
                  <th className="px-6 py-3 font-medium text-right">Percentage</th>
                  <th className="px-6 py-3 font-medium text-right">Duration</th>
                  <th className="px-6 py-3 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-medium text-slate-900">{a.quizTitle}</td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                      {a.score} / {a.totalPoints}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">
                      {a.percentage}%
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-slate-500 tabular-nums">
                      {Math.floor(a.timeSpentSeconds / 60)}m {a.timeSpentSeconds % 60}s
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusTag status={a.passed ? 'Passed' : 'Resubmission Required'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
