import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Crown, Medal, Trophy } from 'lucide-react';
import { LeaderboardEntry } from '../../types/portal';
import { computeLeaderboardScore } from '../../lib/portalService';

interface TopStudentsLeaderboardProps {
  entries: LeaderboardEntry[];
  currentStudentUid: string;
  currentStudentName: string;
  currentCompletedLessons: number;
  totalLessonsCount: number;
  onNavigate?: (tab: string) => void;
}

export function TopStudentsLeaderboard({
  entries,
  currentStudentUid,
  currentStudentName,
  currentCompletedLessons,
  totalLessonsCount,
  onNavigate,
}: TopStudentsLeaderboardProps) {
  const [showAllTop, setShowAllTop] = useState(false);

  // Merge/ensure current student appears cleanly even before first leaderboard sync settles
  const normalizedEntries: LeaderboardEntry[] = entries.some(
    (e) => e.studentUid === currentStudentUid
  )
    ? entries
    : [
        ...entries,
        {
          id: currentStudentUid,
          studentUid: currentStudentUid,
          displayName: currentStudentName,
          completedLessons: currentCompletedLessons,
          evaluatedAssignments: 0,
          totalAssignmentMarks: 0,
          avgAssignmentScore: 0,
          isActive: true,
        },
      ];

  const ranked = [...normalizedEntries]
    .filter((e) => e.isActive !== false)
    .map((e) => ({
      ...e,
      points: computeLeaderboardScore(e),
    }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.avgAssignmentScore !== a.avgAssignmentScore) {
        return b.avgAssignmentScore - a.avgAssignmentScore;
      }
      if (b.completedLessons !== a.completedLessons) {
        return b.completedLessons - a.completedLessons;
      }
      return a.displayName.localeCompare(b.displayName);
    });

  const topScore = ranked.length > 0 ? Math.max(1, ranked[0].points) : 1;
  const visibleLimit = showAllTop ? 10 : 5;
  const displayed = ranked.slice(0, visibleLimit);

  const myIndex = ranked.findIndex((e) => e.studentUid === currentStudentUid);
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const myEntry = myIndex >= 0 ? ranked[myIndex] : null;
  const showPinnedSelf = Boolean(myEntry && myIndex >= visibleLimit);

  const getRankStyle = (rank: number) => {
    if (rank === 1) {
      return {
        badgeClass: 'bg-amber-400 text-slate-950',
        Icon: Crown,
        rowAccent: 'bg-amber-50/45',
      };
    }
    if (rank === 2) {
      return {
        badgeClass: 'bg-slate-200 text-slate-800',
        Icon: Medal,
        rowAccent: 'bg-slate-50/70',
      };
    }
    if (rank === 3) {
      return {
        badgeClass: 'bg-orange-200 text-orange-950',
        Icon: Award,
        rowAccent: 'bg-orange-50/35',
      };
    }
    return {
      badgeClass: 'bg-slate-100 text-slate-600',
      Icon: null,
      rowAccent: '',
    };
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-amber-50/85 via-orange-50/40 to-white border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 truncate">Top Students</h3>
            <p className="text-xs text-slate-500 truncate">
              Ranked by lessons completed &amp; assignment scores
            </p>
          </div>
        </div>

        {myRank !== null && (
          <div className="text-right shrink-0">
            <div className="text-xs font-mono font-bold tabular-nums text-amber-800">
              Rank #{myRank}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              of {ranked.length} {ranked.length === 1 ? 'student' : 'students'}
            </div>
          </div>
        )}
      </div>

      {/* Leaderboard Rows */}
      <div className="p-6">
        {ranked.length === 0 ? (
          <div className="py-6 text-center">
            <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-800">No student rankings yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Complete lessons and submit assignments to appear on the cohort board.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayed.map((entry, idx) => {
              const rank = idx + 1;
              const isMe = entry.studentUid === currentStudentUid;
              const { badgeClass, Icon, rowAccent } = getRankStyle(rank);
              const barPct = Math.max(6, Math.round((entry.points / topScore) * 100));

              return (
                <div
                  key={entry.studentUid}
                  className={`rounded-xl border px-3.5 py-3 transition-colors ${
                    isMe
                      ? 'border-emerald-300 bg-emerald-50/55'
                      : `border-slate-100 ${rowAccent || 'bg-white'}`
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold tabular-nums shrink-0 ${badgeClass}`}
                        aria-label={`Rank ${rank}`}
                      >
                        {Icon ? <Icon className="w-3.5 h-3.5" /> : rank}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {entry.displayName}
                          </span>
                          {isMe && (
                            <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                              (You)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 mt-0.5 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="w-3 h-3 text-indigo-500" />
                            {entry.completedLessons}
                            {totalLessonsCount > 0 ? `/${totalLessonsCount}` : ''} lessons
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            {entry.evaluatedAssignments > 0
                              ? `${entry.avgAssignmentScore}% avg (${entry.evaluatedAssignments} graded)`
                              : '0 graded'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        {entry.points}
                      </div>
                      <div className="text-[11px] text-slate-500">pts</div>
                    </div>
                  </div>

                  <div className="mt-2.5 w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isMe
                          ? 'bg-emerald-500'
                          : rank === 1
                          ? 'bg-amber-400'
                          : rank === 2
                          ? 'bg-indigo-400'
                          : 'bg-sky-500'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {showPinnedSelf && myEntry && myRank !== null && (
              <div className="pt-2 mt-2 border-t border-dashed border-slate-200">
                <div className="rounded-xl border border-emerald-300 bg-emerald-50/55 px-3.5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-mono font-bold tabular-nums shrink-0">
                      #{myRank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {myEntry.displayName}{' '}
                        <span className="text-[11px] font-semibold text-emerald-700">(You)</span>
                      </div>
                      <div className="text-xs text-slate-600 tabular-nums">
                        {myEntry.completedLessons} lessons ·{' '}
                        {myEntry.evaluatedAssignments > 0
                          ? `${myEntry.avgAssignmentScore}% assignment avg`
                          : '0 graded assignments'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold font-mono tabular-nums text-emerald-800">
                      {myEntry.points}
                    </div>
                    <div className="text-[11px] text-slate-500">pts</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-500">
            10 pts per lesson + evaluated assignment marks
          </span>
          <div className="flex items-center gap-3 shrink-0">
            {ranked.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllTop((prev) => !prev)}
                className="font-semibold text-amber-700 hover:text-amber-800"
              >
                {showAllTop ? 'Show Top 5' : `Show Top ${Math.min(10, ranked.length)}`}
              </button>
            )}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Earn Points
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
