import React, { useMemo, useState } from 'react';
import { GraduationCap, Plus, Search, Users } from 'lucide-react';
import {
  AssignmentSubmission,
  InternshipProgram,
  Lesson,
  LessonProgress,
  QuizAttempt,
  UserProfile,
} from '../../types/portal';
import { EmptyState, StatusTag } from '../ui/PortalPrimitives';

export function AdminStudentsView({
  students,
  lessons,
  lessonProgress,
  assignmentSubmissions,
  quizAttempts,
  onChangeStatus,
}: {
  students: UserProfile[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignmentSubmissions: AssignmentSubmission[];
  quizAttempts: QuizAttempt[];
  onChangeStatus: (uid: string, status: UserProfile['internshipStatus']) => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesQuery =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.collegeName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || s.internshipStatus === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [students, search, statusFilter]);

  const handleStatusChange = async (uid: string, nextStatus: UserProfile['internshipStatus']) => {
    setUpdatingUid(uid);
    try {
      await onChangeStatus(uid, nextStatus);
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, email, or college..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {['all', 'Active', 'Completed', 'Pending', 'Suspended'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'all' ? 'All' : st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Students Found"
          description="Registered students will appear here once they create an account."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Student</th>
                  <th className="px-5 py-3.5 font-medium">Academic Details</th>
                  <th className="px-5 py-3.5 font-medium text-right">Lessons</th>
                  <th className="px-5 py-3.5 font-medium text-right">Submissions</th>
                  <th className="px-5 py-3.5 font-medium text-right">Quiz Avg</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((stu) => {
                  const doneLessons = lessonProgress.filter(
                    (p) => p.studentUid === stu.uid && p.completed
                  ).length;
                  const lessonPct =
                    lessons.length > 0 ? Math.round((doneLessons / lessons.length) * 100) : 0;
                  const subsCount = assignmentSubmissions.filter(
                    (s) => s.studentUid === stu.uid && s.status !== 'Not Started'
                  ).length;
                  const stuQuizzes = quizAttempts.filter((q) => q.studentUid === stu.uid);
                  const avgScore =
                    stuQuizzes.length > 0
                      ? Math.round(
                          stuQuizzes.reduce((sum, q) => sum + q.percentage, 0) / stuQuizzes.length
                        )
                      : null;

                  return (
                    <tr key={stu.uid} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{stu.fullName}</div>
                        <div className="text-xs text-slate-500">{stu.email}</div>
                        <div className="text-xs text-slate-400 font-mono">{stu.phoneNumber}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-slate-800">{stu.collegeName}</div>
                        <div className="text-xs text-slate-500">
                          {stu.degree} · {stu.graduationYear}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {lessonPct}%
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {subsCount}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {avgScore !== null ? `${avgScore}%` : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusTag status={stu.internshipStatus} />
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`Update status for ${stu.fullName}`}
                          disabled={updatingUid === stu.uid}
                          value={stu.internshipStatus}
                          onChange={(e) =>
                            handleStatusChange(
                              stu.uid,
                              e.target.value as UserProfile['internshipStatus']
                            )
                          }
                          className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                        >
                          <option value="Active">Active</option>
                          <option value="Completed">Completed</option>
                          <option value="Pending">Pending</option>
                          <option value="Suspended">Suspended</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminProgramsView({
  programs,
  onSaveProgram,
}: {
  programs: InternshipProgram[];
  onSaveProgram: (
    program: Omit<InternshipProgram, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationWeeks, setDurationWeeks] = useState('12');
  const [organizationName, setOrganizationName] = useState('DataCraft Analytics Academy');
  const [authorizedSignatory, setAuthorizedSignatory] = useState(
    'Priti Gaikwad, Lead Analytics Director'
  );
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadForEdit = (p: InternshipProgram) => {
    setEditingId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setDurationWeeks(String(p.durationWeeks));
    setOrganizationName(p.organizationName);
    setAuthorizedSignatory(p.authorizedSignatory);
    setIsActive(p.isActive);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setDurationWeeks('12');
    setOrganizationName('DataCraft Analytics Academy');
    setAuthorizedSignatory('Priti Gaikwad, Lead Analytics Director');
    setIsActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProgram(
        {
          title,
          description,
          durationWeeks: Number(durationWeeks) || 12,
          organizationName,
          authorizedSignatory,
          isActive,
        },
        editingId
      );
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-4">
        {programs.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No Internship Programs"
            description="Create an internship cohort configuration on the right."
          />
        ) : (
          programs.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <span className="text-xs font-mono text-slate-500">
                    {p.durationWeeks} Weeks · {p.organizationName}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{p.title}</h3>
                </div>
                <StatusTag status={p.isActive ? 'Active' : 'Suspended'} />
              </div>
              <p className="text-sm text-slate-600 mb-4">{p.description}</p>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                <span>Signatory: {p.authorizedSignatory}</span>
                <button
                  type="button"
                  onClick={() => loadForEdit(p)}
                  className="font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Edit Program
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            {editingId ? 'Edit Program' : 'Create Internship Program'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Program Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Data Analyst Internship Program"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Duration (Weeks)
            </label>
            <input
              type="number"
              min={1}
              max={52}
              required
              value={durationWeeks}
              onChange={(e) => setDurationWeeks(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Program Active
            </label>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Organization Name
          </label>
          <input
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Authorized Signatory (for Certificates)
          </label>
          <input
            type="text"
            required
            value={authorizedSignatory}
            onChange={(e) => setAuthorizedSignatory(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
        >
          {saving ? 'Saving...' : editingId ? 'Update Program' : 'Create Program'}
        </button>
      </form>
    </div>
  );
}
