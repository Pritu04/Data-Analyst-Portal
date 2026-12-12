import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Megaphone,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type { StaffAccountSummary } from '../../lib/portalService';
import type {
  Announcement,
  Assignment,
  AssignmentSubmission,
  Certificate,
  Evaluation,
  InternshipProgram,
  Lesson,
  LessonProgress,
  Project,
  ProjectSubmission,
  QuizAttempt,
  StaffProfileSummary,
  SyllabusModule,
  UserProfile,
} from '../../types/portal';
import { ResponsiveModal, StatusTag, formatPortalDateTime } from '../ui/PortalPrimitives';

interface AdminTrackingViewProps {
  staffProfiles: StaffProfileSummary[];
  staffAccounts?: StaffAccountSummary[];
  students: UserProfile[];
  programs: InternshipProgram[];
  modules: SyllabusModule[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  projects: Project[];
  projectSubmissions: ProjectSubmission[];
  evaluations: Evaluation[];
  quizAttempts: QuizAttempt[];
  announcements: Announcement[];
  certificates: Certificate[];
  onAssignModuleFaculty: (moduleId: string, facultyUid: string) => Promise<void>;
  onAssignAssignmentFaculty: (assignmentId: string, facultyUid: string) => Promise<void>;
  onAssignStudentFaculty: (studentUid: string, facultyUid: string) => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

function getModuleTrackLabel(m: SyllabusModule): string {
  if (m.id.startsWith('excel_mod_')) return 'Excel';
  if (m.id.startsWith('sql_mod_')) return 'SQL';
  if (m.id.startsWith('stats_mod_')) return 'Statistics';
  if (m.id.startsWith('pbi_mod_')) return 'Power BI';
  if (m.id.startsWith('tab_mod_')) return 'Tableau';
  if (m.id.startsWith('py_mod_')) return 'Python';
  return 'Core';
}

function toTimestampMs(value: unknown): number {
  if (!value || typeof value !== 'string') return 0;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function AdminTrackingView({
  staffProfiles,
  staffAccounts = [],
  students,
  programs,
  modules,
  lessons,
  lessonProgress,
  assignments,
  assignmentSubmissions,
  projects,
  projectSubmissions,
  evaluations,
  quizAttempts,
  announcements,
  certificates,
  onAssignModuleFaculty,
  onAssignAssignmentFaculty,
  onAssignStudentFaculty,
  onNavigateTab,
}: AdminTrackingViewProps) {
  const [subTab, setSubTab] = useState<'faculty' | 'ownership' | 'students'>('faculty');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'super_admin'>('all');
  const [facultyFilter, setFacultyFilter] = useState<string>('all');
  const [studentStatusFilter, setStudentStatusFilter] = useState<string>('all');
  const [ownershipSection, setOwnershipSection] = useState<'all' | 'modules' | 'assignments'>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [inspectFacultyUid, setInspectFacultyUid] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const mergedStaff = useMemo(() => {
    const map = new Map<string, StaffProfileSummary>();
    staffProfiles.forEach((s) => map.set(s.uid, s));
    staffAccounts.forEach((sa) => {
      map.set(sa.uid, {
        uid: sa.uid,
        fullName: sa.fullName,
        email: sa.email,
        role: sa.role,
        degree: sa.degree,
        internshipStatus: sa.internshipStatus === 'Suspended' ? 'Suspended' : 'Active',
      });
    });
    return Array.from(map.values()).sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [staffProfiles, staffAccounts]);

  const staffMap = useMemo(() => {
    const map = new Map<string, StaffProfileSummary>();
    mergedStaff.forEach((s) => map.set(s.uid, s));
    return map;
  }, [mergedStaff]);

  const programMap = useMemo(() => {
    const map = new Map<string, InternshipProgram>();
    programs.forEach((p) => map.set(p.id, p));
    return map;
  }, [programs]);

  const moduleMap = useMemo(() => {
    const map = new Map<string, SyllabusModule>();
    modules.forEach((m) => map.set(m.id, m));
    return map;
  }, [modules]);

  const totalLessonsCount = lessons.length;

  const studentMetricsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        completedLessons: number;
        lessonPct: number;
        submittedAsgns: number;
        evaluatedAsgns: number;
        submittedProjs: number;
        evaluatedProjs: number;
        quizCount: number;
        avgQuizPct: number;
        hasCertificate: boolean;
        lastActivityIso: string | null;
      }
    >();

    students.forEach((st) => {
      const completedLessons = lessonProgress.filter(
        (lp) => lp.studentUid === st.uid && lp.completed
      ).length;
      const lessonPct =
        totalLessonsCount > 0 ? Math.round((completedLessons / totalLessonsCount) * 100) : 0;

      const stAsgns = assignmentSubmissions.filter((s) => s.studentUid === st.uid);
      const submittedAsgns = stAsgns.filter(
        (s) => s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated'
      ).length;
      const evaluatedAsgns = stAsgns.filter((s) => s.status === 'Evaluated').length;

      const stProjs = projectSubmissions.filter((s) => s.studentUid === st.uid);
      const submittedProjs = stProjs.filter(
        (s) => s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated'
      ).length;
      const evaluatedProjs = stProjs.filter((s) => s.status === 'Evaluated').length;

      const stQuizzes = quizAttempts.filter((q) => q.studentUid === st.uid);
      const avgQuizPct =
        stQuizzes.length > 0
          ? Math.round(stQuizzes.reduce((sum, q) => sum + q.percentage, 0) / stQuizzes.length)
          : 0;

      const hasCertificate = certificates.some(
        (c) => c.studentUid === st.uid && c.status !== 'Revoked'
      );

      const candidateDates: unknown[] = [
        st.updatedAt,
        ...lessonProgress
          .filter((lp) => lp.studentUid === st.uid)
          .map((lp) => lp.updatedAt || lp.completedAt),
        ...stAsgns.map((s) => s.updatedAt || s.submittedAt),
        ...stProjs.map((s) => s.updatedAt || s.submittedAt),
        ...stQuizzes.map((q) => q.completedAt),
      ];
      let maxMs = 0;
      let latestIso: string | null = null;
      candidateDates.forEach((d) => {
        const ms = toTimestampMs(d);
        if (ms > maxMs && typeof d === 'string') {
          maxMs = ms;
          latestIso = d;
        }
      });

      map.set(st.uid, {
        completedLessons,
        lessonPct,
        submittedAsgns,
        evaluatedAsgns,
        submittedProjs,
        evaluatedProjs,
        quizCount: stQuizzes.length,
        avgQuizPct,
        hasCertificate,
        lastActivityIso: latestIso,
      });
    });

    return map;
  }, [
    students,
    lessonProgress,
    totalLessonsCount,
    assignmentSubmissions,
    projectSubmissions,
    quizAttempts,
    certificates,
  ]);

  const facultySummaries = useMemo(() => {
    return mergedStaff.map((st) => {
      const ownedModules = modules.filter((m) => m.assignedFacultyUid === st.uid);
      const givenAssignments = assignments.filter(
        (a) => (a.assignedFacultyUid || a.createdByUid) === st.uid
      );
      const mentoredStudents = students.filter((s) => s.assignedFacultyUid === st.uid);
      const gradedEvaluations = evaluations.filter((e) => e.evaluatorUid === st.uid);
      const postedAnnouncements = announcements.filter((a) => a.authorUid === st.uid);
      const issuedCertificates = certificates.filter((c) => c.issuedByUid === st.uid);

      return {
        staff: st,
        ownedModules,
        givenAssignments,
        mentoredStudents,
        gradedEvaluations,
        postedAnnouncements,
        issuedCertificates,
      };
    });
  }, [mergedStaff, modules, assignments, students, evaluations, announcements, certificates]);

  const kpis = useMemo(() => {
    const assignedModules = modules.filter((m) => Boolean(m.assignedFacultyUid)).length;
    const trackedAssignments = assignments.filter((a) =>
      Boolean(a.assignedFacultyUid || a.createdByUid)
    ).length;
    const assignedStudents = students.filter((s) => Boolean(s.assignedFacultyUid)).length;
    const activeFaculty = mergedStaff.filter((s) => s.internshipStatus !== 'Suspended').length;
    return {
      totalStaff: mergedStaff.length,
      activeFaculty,
      assignedModules,
      unassignedModules: modules.length - assignedModules,
      trackedAssignments,
      unassignedAssignments: assignments.length - trackedAssignments,
      assignedStudents,
      unassignedStudents: students.length - assignedStudents,
    };
  }, [mergedStaff, modules, assignments, students]);

  const filteredFaculty = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return facultySummaries.filter(({ staff, ownedModules, givenAssignments, mentoredStudents }) => {
      if (roleFilter !== 'all' && staff.role !== roleFilter) return false;
      if (!q) return true;
      return (
        staff.fullName.toLowerCase().includes(q) ||
        staff.email.toLowerCase().includes(q) ||
        staff.degree.toLowerCase().includes(q) ||
        ownedModules.some((m) => m.title.toLowerCase().includes(q)) ||
        givenAssignments.some((a) => a.title.toLowerCase().includes(q)) ||
        mentoredStudents.some((s) => s.fullName.toLowerCase().includes(q))
      );
    });
  }, [facultySummaries, roleFilter, searchTerm]);

  const filteredModules = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return modules.filter((m) => {
      if (facultyFilter === 'unassigned' && m.assignedFacultyUid) return false;
      if (
        facultyFilter !== 'all' &&
        facultyFilter !== 'unassigned' &&
        m.assignedFacultyUid !== facultyFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.assignedFacultyName || '').toLowerCase().includes(q) ||
        getModuleTrackLabel(m).toLowerCase().includes(q)
      );
    });
  }, [modules, facultyFilter, searchTerm]);

  const filteredAssignments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return assignments.filter((a) => {
      const ownerUid = a.assignedFacultyUid || a.createdByUid || '';
      if (facultyFilter === 'unassigned' && ownerUid) return false;
      if (facultyFilter !== 'all' && facultyFilter !== 'unassigned' && ownerUid !== facultyFilter) {
        return false;
      }
      if (!q) return true;
      const modTitle = moduleMap.get(a.moduleId)?.title || '';
      return (
        a.title.toLowerCase().includes(q) ||
        modTitle.toLowerCase().includes(q) ||
        (a.assignedFacultyName || a.createdByName || '').toLowerCase().includes(q)
      );
    });
  }, [assignments, facultyFilter, searchTerm, moduleMap]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      if (studentStatusFilter !== 'all' && s.internshipStatus !== studentStatusFilter) {
        return false;
      }
      if (facultyFilter === 'unassigned' && s.assignedFacultyUid) return false;
      if (
        facultyFilter !== 'all' &&
        facultyFilter !== 'unassigned' &&
        s.assignedFacultyUid !== facultyFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.assignedFacultyName || '').toLowerCase().includes(q)
      );
    });
  }, [students, studentStatusFilter, facultyFilter, searchTerm]);

  const inspectedFaculty = useMemo(
    () => facultySummaries.find((f) => f.staff.uid === inspectFacultyUid) || null,
    [facultySummaries, inspectFacultyUid]
  );

  const handleAssignModule = async (moduleId: string, facultyUid: string) => {
    setBusyKey(`mod:${moduleId}`);
    setActionNotice(null);
    try {
      await onAssignModuleFaculty(moduleId, facultyUid);
      const name = facultyUid ? staffMap.get(facultyUid)?.fullName || 'faculty' : 'Unassigned';
      setActionNotice(`Module faculty updated to ${name}.`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleAssignAssignment = async (assignmentId: string, facultyUid: string) => {
    setBusyKey(`asgn:${assignmentId}`);
    setActionNotice(null);
    try {
      await onAssignAssignmentFaculty(assignmentId, facultyUid);
      const name = facultyUid ? staffMap.get(facultyUid)?.fullName || 'faculty' : 'Unassigned';
      setActionNotice(`Assignment owner updated to ${name}.`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleAssignStudent = async (studentUid: string, facultyUid: string) => {
    setBusyKey(`stu:${studentUid}`);
    setActionNotice(null);
    try {
      await onAssignStudentFaculty(studentUid, facultyUid);
      const name = facultyUid ? staffMap.get(facultyUid)?.fullName || 'faculty' : 'Unassigned';
      setActionNotice(`Student mentor updated to ${name}.`);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Super Admin Faculty &amp; Student Tracker
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Track which faculty owns each module, who gave each assignment, and mentor assignments
            plus live student progress across the cohort.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('students')}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            Manage Students
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('staff')}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Faculty &amp; Admins
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Faculty &amp; Admins</span>
            <GraduationCap className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {kpis.totalStaff}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">{kpis.activeFaculty} active</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Modules Assigned</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {kpis.assignedModules} / {modules.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {kpis.unassignedModules} unassigned
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Assignments Tracked</span>
            <ClipboardList className="w-4 h-4 text-violet-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {kpis.trackedAssignments} / {assignments.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {kpis.unassignedAssignments} unassigned
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Students Mentored</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {kpis.assignedStudents} / {students.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {kpis.unassignedStudents} unassigned
          </div>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {actionNotice}
        </div>
      )}

      {/* Sub-navigation & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 bg-slate-100 border border-slate-200 rounded-xl self-start">
          {(
            [
              { id: 'faculty', label: `Faculty Activity (${mergedStaff.length})` },
              {
                id: 'ownership',
                label: `Modules & Assignments (${modules.length + assignments.length})`,
              },
              { id: 'students', label: `Student Progress & Mentors (${students.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`cursor-pointer px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                subTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {subTab === 'faculty' && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | 'admin' | 'super_admin')}
              className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Roles</option>
              <option value="admin">Faculty Only</option>
              <option value="super_admin">Super Admins Only</option>
            </select>
          )}

          {subTab !== 'faculty' && (
            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Faculty</option>
              <option value="unassigned">Unassigned Only</option>
              {mergedStaff.map((st) => (
                <option key={st.uid} value={st.uid}>
                  {st.fullName}
                </option>
              ))}
            </select>
          )}

          {subTab === 'students' && (
            <select
              value={studentStatusFilter}
              onChange={(e) => setStudentStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>
          )}

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                subTab === 'faculty'
                  ? 'Search faculty, module, student...'
                  : subTab === 'ownership'
                    ? 'Search module or assignment...'
                    : 'Search student or mentor...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Sub-Tab 1: Faculty Activity & Ownership */}
      {subTab === 'faculty' && (
        <div className="space-y-4">
          {filteredFaculty.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              No matching faculty or admin members found.
            </div>
          ) : (
            filteredFaculty.map(
              ({
                staff,
                ownedModules,
                givenAssignments,
                mentoredStudents,
                gradedEvaluations,
                postedAnnouncements,
                issuedCertificates,
              }) => (
                <div
                  key={staff.uid}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 hover:border-indigo-200 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{staff.fullName}</h3>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                            staff.role === 'super_admin'
                              ? 'bg-violet-50 text-violet-800 border-violet-200'
                              : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                          }`}
                        >
                          {staff.role === 'super_admin' ? 'Super Admin' : 'Faculty'}
                        </span>
                        <StatusTag status={staff.internshipStatus} />
                      </div>
                      <div className="text-xs text-slate-500">
                        {staff.email} · {staff.degree}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setInspectFacultyUid(staff.uid)}
                      className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors self-start sm:self-center shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect Full Track
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
                    {/* Modules Owned */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between font-semibold text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-indigo-600" />
                          Modules Owned
                        </span>
                        <span className="font-mono text-indigo-700">{ownedModules.length}</span>
                      </div>
                      {ownedModules.length === 0 ? (
                        <p className="text-[11px] text-slate-400">No modules assigned yet</p>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {ownedModules.slice(0, 4).map((m) => (
                            <span
                              key={m.id}
                              className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700 truncate max-w-full"
                              title={m.title}
                            >
                              {getModuleTrackLabel(m)} M{m.weekNumber}: {m.title}
                            </span>
                          ))}
                          {ownedModules.length > 4 && (
                            <span className="text-[11px] text-indigo-700 font-medium px-1">
                              +{ownedModules.length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Assignments Given */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between font-semibold text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                          Assignments Given
                        </span>
                        <span className="font-mono text-blue-700">{givenAssignments.length}</span>
                      </div>
                      {givenAssignments.length === 0 ? (
                        <p className="text-[11px] text-slate-400">No assignments given yet</p>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {givenAssignments.slice(0, 4).map((a) => (
                            <span
                              key={a.id}
                              className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700 truncate max-w-full"
                              title={a.title}
                            >
                              {a.title}
                            </span>
                          ))}
                          {givenAssignments.length > 4 && (
                            <span className="text-[11px] text-blue-700 font-medium px-1">
                              +{givenAssignments.length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Mentored Students */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between font-semibold text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-emerald-600" />
                          Mentored Students
                        </span>
                        <span className="font-mono text-emerald-700">
                          {mentoredStudents.length}
                        </span>
                      </div>
                      {mentoredStudents.length === 0 ? (
                        <p className="text-[11px] text-slate-400">No students assigned</p>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {mentoredStudents.slice(0, 4).map((s) => {
                            const metrics = studentMetricsMap.get(s.uid);
                            return (
                              <span
                                key={s.uid}
                                className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700 truncate max-w-full"
                              >
                                {s.fullName} ({metrics?.lessonPct ?? 0}%)
                              </span>
                            );
                          })}
                          {mentoredStudents.length > 4 && (
                            <span className="text-[11px] text-emerald-700 font-medium px-1">
                              +{mentoredStudents.length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Activity Counters */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                      <div className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                        <span className="inline-flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-violet-600" />
                          Faculty Activity
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Submissions Graded
                        </span>
                        <strong className="font-mono text-slate-900">
                          {gradedEvaluations.length}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Megaphone className="w-3 h-3 text-blue-600" />
                          Announcements
                        </span>
                        <strong className="font-mono text-slate-900">
                          {postedAnnouncements.length}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Award className="w-3 h-3 text-amber-600" />
                          Certificates Issued
                        </span>
                        <strong className="font-mono text-slate-900">
                          {issuedCertificates.length}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              )
            )
          )}
        </div>
      )}

      {/* Sub-Tab 2: Modules & Assignments Ownership Matrix */}
      {subTab === 'ownership' && (
        <div className="space-y-6">
          <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-xl">
            {(
              [
                { id: 'all', label: 'Show Modules & Assignments' },
                { id: 'modules', label: `Modules Only (${filteredModules.length})` },
                { id: 'assignments', label: `Assignments Only (${filteredAssignments.length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOwnershipSection(opt.id)}
                className={`cursor-pointer px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  ownershipSection === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {(ownershipSection === 'all' || ownershipSection === 'modules') && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  Module Ownership ({filteredModules.length})
                </h3>
                <span className="text-xs text-slate-500">
                  Assign or reassign which faculty owns each module
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-3 px-4 font-semibold">Module</th>
                      <th className="py-3 px-4 font-semibold">Track / Program</th>
                      <th className="py-3 px-4 font-semibold">Chapters</th>
                      <th className="py-3 px-4 font-semibold">Tasks</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold">Assigned Faculty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredModules.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                          No modules match the active filters.
                        </td>
                      </tr>
                    ) : (
                      filteredModules.map((m) => {
                        const modLessonsCount = lessons.filter((l) => l.moduleId === m.id).length;
                        const modAsgnsCount = assignments.filter((a) => a.moduleId === m.id).length;
                        const prog = programMap.get(m.programId);
                        return (
                          <tr key={m.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">
                                M{m.weekNumber}: {m.title}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              <span className="font-medium text-indigo-700">
                                {getModuleTrackLabel(m)}
                              </span>
                              {prog ? ` · ${prog.title}` : ''}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700">
                              {modLessonsCount}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700">
                              {modAsgnsCount}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <span
                                className={
                                  m.facultyCompleted
                                    ? 'text-emerald-700 font-semibold'
                                    : m.isPublished
                                      ? 'text-blue-700 font-medium'
                                      : 'text-amber-700 font-medium'
                                }
                              >
                                {m.facultyCompleted
                                  ? 'Taught ✓'
                                  : m.isPublished
                                    ? 'Published'
                                    : 'Draft'}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={m.assignedFacultyUid || ''}
                                disabled={busyKey === `mod:${m.id}`}
                                onChange={(e) => handleAssignModule(m.id, e.target.value)}
                                aria-label={`Assign faculty for module ${m.title}`}
                                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              >
                                <option value="">Unassigned</option>
                                {mergedStaff.map((st) => (
                                  <option key={st.uid} value={st.uid}>
                                    {st.fullName} ({st.role === 'super_admin' ? 'Admin' : 'Faculty'})
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(ownershipSection === 'all' || ownershipSection === 'assignments') && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-blue-600" />
                  Assignment Ownership ("Given By") ({filteredAssignments.length})
                </h3>
                <span className="text-xs text-slate-500">
                  Track who created each assignment and submission progress
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-3 px-4 font-semibold">Assignment</th>
                      <th className="py-3 px-4 font-semibold">Module / Scope</th>
                      <th className="py-3 px-4 font-semibold">Due Date</th>
                      <th className="py-3 px-4 font-semibold">Submissions</th>
                      <th className="py-3 px-4 font-semibold">Created By</th>
                      <th className="py-3 px-4 font-semibold">Assigned Owner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredAssignments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                          No assignments match the active filters.
                        </td>
                      </tr>
                    ) : (
                      filteredAssignments.map((a) => {
                        const mod = moduleMap.get(a.moduleId);
                        const subs = assignmentSubmissions.filter((s) => s.assignmentId === a.id);
                        const evaluatedCount = subs.filter((s) => s.status === 'Evaluated').length;
                        return (
                          <tr key={a.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{a.title}</div>
                              <div className="text-[11px] text-slate-500">{a.maxMarks} marks</div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              <div>{mod ? `M${mod.weekNumber}: ${mod.title}` : `M${a.weekNumber}`}</div>
                              <div className="text-[11px] text-slate-500">
                                {a.assignmentScope === 'chapter' || a.lessonId
                                  ? `Chapter: ${a.lessonTitle || 'Lesson'}`
                                  : 'Module-wise'}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-600">
                              {a.dueDate}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700">
                              {subs.length} ({evaluatedCount} graded)
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {a.createdByName ||
                                (a.createdByUid
                                  ? staffMap.get(a.createdByUid)?.fullName
                                  : undefined) ||
                                'Curriculum Seed'}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={a.assignedFacultyUid || ''}
                                disabled={busyKey === `asgn:${a.id}`}
                                onChange={(e) => handleAssignAssignment(a.id, e.target.value)}
                                aria-label={`Assign faculty owner for assignment ${a.title}`}
                                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              >
                                <option value="">Unassigned</option>
                                {mergedStaff.map((st) => (
                                  <option key={st.uid} value={st.uid}>
                                    {st.fullName} ({st.role === 'super_admin' ? 'Admin' : 'Faculty'})
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 3: Student Progress & Mentor Track */}
      {subTab === 'students' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              Cohort Student Progress &amp; Mentor Tracking ({filteredStudents.length})
            </h3>
            <span className="text-xs text-slate-500">
              Assign mentors and track lessons, assignments, projects, quizzes, and certificates
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Faculty Mentor</th>
                  <th className="py-3 px-4 font-semibold">Lessons</th>
                  <th className="py-3 px-4 font-semibold">Assignments</th>
                  <th className="py-3 px-4 font-semibold">Projects</th>
                  <th className="py-3 px-4 font-semibold">Quizzes</th>
                  <th className="py-3 px-4 font-semibold">Certificate</th>
                  <th className="py-3 px-4 font-semibold">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-xs text-slate-500">
                      No students match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => {
                    const metrics = studentMetricsMap.get(s.uid);
                    return (
                      <tr key={s.uid} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{s.fullName}</div>
                          <div className="text-xs text-slate-500">{s.email}</div>
                        </td>
                        <td className="py-3 px-4">
                          <StatusTag status={s.internshipStatus} />
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={s.assignedFacultyUid || ''}
                            disabled={busyKey === `stu:${s.uid}`}
                            onChange={(e) => handleAssignStudent(s.uid, e.target.value)}
                            aria-label={`Assign mentor for ${s.fullName}`}
                            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="">Unassigned</option>
                            {mergedStaff.map((st) => (
                              <option key={st.uid} value={st.uid}>
                                {st.fullName}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono tabular-nums">
                          <div className="font-semibold text-slate-900">
                            {metrics?.lessonPct ?? 0}%
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {metrics?.completedLessons ?? 0}/{totalLessonsCount}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700">
                          {metrics?.evaluatedAsgns ?? 0} / {metrics?.submittedAsgns ?? 0}
                          <div className="text-[11px] text-slate-400">
                            of {assignments.length}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700">
                          {metrics?.evaluatedProjs ?? 0} / {metrics?.submittedProjs ?? 0}
                          <div className="text-[11px] text-slate-400">of {projects.length}</div>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700">
                          {metrics?.quizCount ? `${metrics.avgQuizPct}%` : '—'}
                          <div className="text-[11px] text-slate-400">
                            {metrics?.quizCount ?? 0} attempts
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {metrics?.hasCertificate ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                              <Award className="w-3 h-3" />
                              Issued
                            </span>
                          ) : (
                            <span className="text-slate-400">Not Issued</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 font-mono tabular-nums">
                          {metrics?.lastActivityIso
                            ? formatPortalDateTime(metrics.lastActivityIso)
                            : 'No activity'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Faculty Full Track Inspection Modal */}
      <ResponsiveModal
        open={Boolean(inspectedFaculty)}
        onClose={() => setInspectFacultyUid(null)}
        title={
          inspectedFaculty ? `${inspectedFaculty.staff.fullName} — Faculty Track` : 'Faculty Track'
        }
        subtitle={
          inspectedFaculty
            ? `${inspectedFaculty.staff.email} · ${inspectedFaculty.staff.degree}`
            : undefined
        }
        maxWidthClass="sm:max-w-4xl"
      >
        {inspectedFaculty && (
          <div className="space-y-6 text-xs">
            {/* Summary row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-indigo-700 font-medium">Modules Owned</div>
                <div className="text-xl font-bold text-indigo-950 mt-0.5 tabular-nums">
                  {inspectedFaculty.ownedModules.length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-blue-700 font-medium">Assignments Given</div>
                <div className="text-xl font-bold text-blue-950 mt-0.5 tabular-nums">
                  {inspectedFaculty.givenAssignments.length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-emerald-700 font-medium">Mentored Students</div>
                <div className="text-xl font-bold text-emerald-950 mt-0.5 tabular-nums">
                  {inspectedFaculty.mentoredStudents.length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                <div className="text-slate-700 font-medium">Evaluations Graded</div>
                <div className="text-xl font-bold text-slate-900 mt-0.5 tabular-nums">
                  {inspectedFaculty.gradedEvaluations.length}
                </div>
              </div>
            </div>

            {/* Assigned Modules */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                Assigned Modules ({inspectedFaculty.ownedModules.length})
              </h4>
              {inspectedFaculty.ownedModules.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500">
                  No modules are currently assigned to this faculty member.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {inspectedFaculty.ownedModules.map((m) => (
                    <div key={m.id} className="p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {getModuleTrackLabel(m)} · Module {m.weekNumber}: {m.title}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {lessons.filter((l) => l.moduleId === m.id).length} chapters ·{' '}
                          {assignments.filter((a) => a.moduleId === m.id).length} assignments
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          m.facultyCompleted
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.facultyCompleted ? 'Taught ✓' : 'In Progress'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assignments Given */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
                Assignments Given ({inspectedFaculty.givenAssignments.length})
              </h4>
              {inspectedFaculty.givenAssignments.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500">
                  No assignments created or owned by this faculty member.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {inspectedFaculty.givenAssignments.map((a) => {
                    const subs = assignmentSubmissions.filter((s) => s.assignmentId === a.id);
                    const mod = moduleMap.get(a.moduleId);
                    return (
                      <div key={a.id} className="p-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-slate-900">{a.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {mod ? `M${mod.weekNumber}: ${mod.title}` : `M${a.weekNumber}`} · Due{' '}
                            {a.dueDate}
                          </div>
                        </div>
                        <div className="text-right font-mono text-[11px] text-slate-600 tabular-nums">
                          {subs.length} submissions ·{' '}
                          {subs.filter((s) => s.status === 'Evaluated').length} graded
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mentored Students */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-600" />
                Mentored Students ({inspectedFaculty.mentoredStudents.length})
              </h4>
              {inspectedFaculty.mentoredStudents.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500">
                  No students assigned to this mentor yet.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {inspectedFaculty.mentoredStudents.map((s) => {
                    const m = studentMetricsMap.get(s.uid);
                    return (
                      <div key={s.uid} className="p-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-slate-900">{s.fullName}</div>
                          <div className="text-[11px] text-slate-500">{s.email}</div>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px] text-slate-700 tabular-nums">
                          <span>{m?.lessonPct ?? 0}% lessons</span>
                          <span>
                            {m?.evaluatedAsgns ?? 0}/{m?.submittedAsgns ?? 0} asgns
                          </span>
                          <StatusTag status={s.internshipStatus} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </ResponsiveModal>
    </div>
  );
}
