import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthPortal } from './components/AuthPortal';
import { CertificateVerificationView } from './components/CertificateVerificationView';
import {
  ADMIN_NAV_ITEMS,
  PortalLayout,
  STUDENT_NAV_ITEMS,
} from './components/PortalLayout';
import { StudentDashboardHome } from './components/student/StudentDashboardHome';
import { StudentExcelCourseView } from './components/student/StudentExcelCourseView';
import { StudentPowerBICourseView } from './components/student/StudentPowerBICourseView';
import { StudentPythonCourseView } from './components/student/StudentPythonCourseView';
import { StudentSqlCourseView } from './components/student/StudentSqlCourseView';
import { StudentStatisticsCourseView } from './components/student/StudentStatisticsCourseView';
import { StudentTableauCourseView } from './components/student/StudentTableauCourseView';
import { StudentAssignmentsView } from './components/student/StudentAssignmentsView';
import { StudentProjectsView } from './components/student/StudentProjectsView';
import { StudentAssessmentsView } from './components/student/StudentAssessmentsView';
import {
  StudentAnnouncementsView,
  StudentCertificateView,
  StudentProfileView,
  StudentProgressView,
} from './components/student/StudentExtrasViews';
import { AdminDashboardHome } from './components/admin/AdminDashboardHome';
import {
  AdminProgramsView,
  AdminStudentsView,
} from './components/admin/AdminStudentsProgramsView';
import {
  AdminLessonsView,
  AdminSyllabusView,
} from './components/admin/AdminSyllabusLessonsView';
import { AdminTeachingReaderView } from './components/admin/AdminTeachingReaderView';
import {
  AdminAssignmentsView,
  AdminSubmissionsView,
} from './components/admin/AdminAssignmentsSubmissionsView';
import {
  AdminAssessmentsView,
  AdminProjectsView,
} from './components/admin/AdminProjectsAssessmentsView';
import {
  AdminAnnouncementsView,
  AdminCertificatesView,
  AdminReportsView,
  AdminSettingsView,
} from './components/admin/AdminGovernanceViews';
import { AdminStaffView } from './components/admin/AdminStaffView';
import { AdminTrackingView } from './components/admin/AdminTrackingView';
import { AdminCredentialsApprovalsView } from './components/admin/AdminCredentialsApprovalsView';
import * as portalService from './lib/portalService';
import type { StaffAccountSummary } from './lib/portalService';
import { syncDetailedTextCurriculum } from './lib/seedData';
import {
  Announcement,
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  Certificate,
  Evaluation,
  InternshipProgram,
  LeaderboardEntry,
  Lesson,
  LessonNote,
  LessonProgress,
  LessonResource,
  ManagedAccountSummary,
  PasswordResetRequest,
  Project,
  ProjectSubmission,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  StaffProfileSummary,
  SyllabusModule,
  UserProfile,
} from './types/portal';

function PortalWorkspace() {
  const { currentUser, profile, authReady, isAdmin, isSuperAdmin, refreshProfile } = useAuth();

  const urlParams = new URLSearchParams(window.location.search);
  const initialVerifyId = urlParams.get('verify') || '';

  const [showVerifyPage, setShowVerifyPage] = useState(Boolean(initialVerifyId));
  const [activeTab, setActiveTab] = useState('dashboard');
  const [tabHistory, setTabHistory] = useState<string[]>([]);
  const [teachingTarget, setTeachingTarget] = useState<{
    moduleId?: string;
    lessonId?: string;
  } | null>(null);

  const navigateToTab = useCallback(
    (nextTab: string) => {
      if (nextTab === activeTab) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setTabHistory((prev) => [...prev, activeTab]);
      setActiveTab(nextTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeTab]
  );

  const goBack = useCallback(() => {
    if (tabHistory.length === 0) {
      setActiveTab('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const previous = tabHistory[tabHistory.length - 1];
    setTabHistory((prev) => prev.slice(0, -1));
    setActiveTab(previous);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tabHistory]);

  useEffect(() => {
    setActiveTab('dashboard');
    setTabHistory([]);
  }, [currentUser?.uid]);

  // Portal Data State
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [programs, setPrograms] = useState<InternshipProgram[]>([]);
  const [modules, setModules] = useState<SyllabusModule[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [resources, setResources] = useState<LessonResource[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  const [lessonNotes, setLessonNotes] = useState<LessonNote[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [assignmentFiles, setAssignmentFiles] = useState<AssignmentFile[]>([]);
  const [assignmentSubmissions, setAssignmentSubmissions] = useState<AssignmentSubmission[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectSubmissions, setProjectSubmissions] = useState<ProjectSubmission[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [staffProfiles, setStaffProfiles] = useState<StaffProfileSummary[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccountSummary[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [managedAccounts, setManagedAccounts] = useState<ManagedAccountSummary[]>([]);
  const [passwordResetRequests, setPasswordResetRequests] = useState<PasswordResetRequest[]>([]);
  const [loadingCredentials, setLoadingCredentials] = useState(false);

  const loadStaffAccounts = useCallback(async () => {
    if (!currentUser || !isSuperAdmin) {
      setStaffAccounts([]);
      return;
    }
    setLoadingStaff(true);
    try {
      const list = await portalService.fetchStaffAccounts();
      setStaffAccounts(list);
    } finally {
      setLoadingStaff(false);
    }
  }, [currentUser, isSuperAdmin]);

  const loadSuperAdminCredentials = useCallback(async () => {
    if (!currentUser || !isSuperAdmin) {
      setManagedAccounts([]);
      setPasswordResetRequests([]);
      return;
    }
    setLoadingCredentials(true);
    try {
      const vault = await portalService.fetchManagedCredentials();
      setManagedAccounts(vault.accounts || []);
      setPasswordResetRequests(vault.resetRequests || []);
    } finally {
      setLoadingCredentials(false);
    }
  }, [currentUser, isSuperAdmin]);

  const loadPortalData = useCallback(async () => {
    if (!currentUser || !profile) return;
    setLoadingData(true);
    setDataError('');
    try {
      const data = await portalService.fetchPortalBootstrap();
      setPrograms(data.programs);
      setModules(data.modules);
      setLessons(data.lessons);
      setResources(data.resources);
      setLessonProgress(data.lessonProgress);
      setLessonNotes(data.lessonNotes || []);
      setAssignments(data.assignments);
      setAssignmentFiles(data.assignmentFiles);
      setAssignmentSubmissions(data.assignmentSubmissions);
      setEvaluations(data.evaluations);
      setProjects(data.projects);
      setProjectSubmissions(data.projectSubmissions);
      setQuizzes(data.quizzes);
      setQuizQuestions(data.quizQuestions);
      setQuizAttempts(data.quizAttempts);
      setAnnouncements(data.announcements);
      setCertificates(data.certificates);
      setStudents(data.students);
      setLeaderboard(data.leaderboard);
      setStaffProfiles(data.staffProfiles || []);
      if (isSuperAdmin) {
        const [staffList, vault] = await Promise.all([
          portalService.fetchStaffAccounts().catch(() => []),
          portalService
            .fetchManagedCredentials()
            .catch(() => ({ accounts: [], resetRequests: [] })),
        ]);
        setStaffAccounts(staffList);
        setManagedAccounts(vault.accounts || []);
        setPasswordResetRequests(vault.resetRequests || []);
      } else {
        setStaffAccounts([]);
        setManagedAccounts([]);
        setPasswordResetRequests([]);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load portal data.');
    } finally {
      setLoadingData(false);
    }
  }, [currentUser, profile, isSuperAdmin]);

  const handleSaveLessonNote = useCallback(
    async (params: {
      lessonId: string;
      moduleId: string;
      title: string;
      contentHtml: string;
    }): Promise<LessonNote | null> => {
      const res = await portalService.saveLessonNote(params);
      setLessonNotes((prev) => {
        if (!res.lessonNote) {
          return prev.filter((n) => n.lessonId !== params.lessonId);
        }
        const idx = prev.findIndex((n) => n.lessonId === params.lessonId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = res.lessonNote;
          return next;
        }
        return [...prev, res.lessonNote];
      });
      return res.lessonNote;
    },
    []
  );

  const handleDeleteLessonNote = useCallback(async (lessonId: string): Promise<void> => {
    await portalService.deleteLessonNote(lessonId);
    setLessonNotes((prev) => prev.filter((n) => n.lessonId !== lessonId));
  }, []);

  useEffect(() => {
    if (authReady && currentUser && profile) {
      loadPortalData();
    }
  }, [authReady, currentUser, profile, loadPortalData]);

  if (showVerifyPage) {
    return (
      <CertificateVerificationView
        initialCertId={initialVerifyId}
        onBack={() => setShowVerifyPage(false)}
      />
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-600 font-medium">Loading Data Analyst Portal...</p>
        </div>
      </div>
    );
  }

  if (!currentUser || !profile) {
    return <AuthPortal onOpenVerify={() => setShowVerifyPage(true)} />;
  }

  const navItems = isAdmin
    ? ADMIN_NAV_ITEMS.filter((item) => item.minRole !== 'super_admin' || isSuperAdmin)
    : STUDENT_NAV_ITEMS;

  // Derived student metrics for Certificate eligibility view
  const completedLessonIds = new Set(
    lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)
  );
  const completedLessonsCount = lessons.filter((l) => completedLessonIds.has(l.id)).length;
  const evaluatedAsgnsCount = assignmentSubmissions.filter((s) => s.status === 'Evaluated').length;
  const evaluatedProjsCount = projectSubmissions.filter((s) => s.status === 'Evaluated').length;

  const studentPasswordsMap = isSuperAdmin
    ? Object.fromEntries(
        managedAccounts
          .filter((a) => a.role === 'student')
          .map((a) => [a.uid, a.visiblePassword ?? null])
      )
    : {};
  const pendingApprovalsCount = managedAccounts.filter(
    (a) => a.internshipStatus === 'Pending'
  ).length;
  const openResetRequestsCount = passwordResetRequests.filter(
    (r) => r.status !== 'Completed'
  ).length;

  const previousTab =
    tabHistory.length > 0
      ? tabHistory[tabHistory.length - 1]
      : activeTab !== 'dashboard'
        ? 'dashboard'
        : undefined;

  return (
    <PortalLayout
      activeTab={activeTab}
      previousTab={previousTab}
      onSelectTab={navigateToTab}
      onGoBack={previousTab ? goBack : undefined}
      navItems={navItems}
    >
      {dataError && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="break-all">{dataError}</span>
          </div>
          <button
            type="button"
            onClick={loadPortalData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-800 bg-white border border-rose-300 rounded-md hover:bg-rose-100"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {loadingData && modules.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : isAdmin ? (
        <>
          {activeTab === 'dashboard' && (
            <AdminDashboardHome
              students={students}
              modules={modules}
              lessons={lessons}
              lessonProgress={lessonProgress}
              assignments={assignments}
              assignmentSubmissions={assignmentSubmissions}
              projectSubmissions={projectSubmissions}
              evaluations={evaluations}
              quizAttempts={quizAttempts}
              pendingApprovalsCount={pendingApprovalsCount}
              openResetRequestsCount={openResetRequestsCount}
              onNavigate={navigateToTab}
            />
          )}
          {activeTab === 'students' && (
            <AdminStudentsView
              students={students}
              lessons={lessons}
              lessonProgress={lessonProgress}
              assignments={assignments}
              assignmentSubmissions={assignmentSubmissions}
              evaluations={evaluations}
              certificates={certificates}
              quizAttempts={quizAttempts}
              staffProfiles={staffProfiles}
              programs={programs}
              isSuperAdmin={isSuperAdmin}
              studentPasswords={studentPasswordsMap}
              onChangeStatus={async (uid, status) => {
                await portalService.adminUpdateStudentStatus(uid, status);
                await loadPortalData();
              }}
              onRegeneratePassword={
                isSuperAdmin
                  ? async (uid) => {
                      const res = await portalService.regenerateAccountPassword(uid);
                      await loadPortalData();
                      return res;
                    }
                  : undefined
              }
              onUpdateCertificate={async (certId, updates) => {
                const updated = await portalService.updateCertificateDetails(certId, updates);
                await loadPortalData();
                return updated;
              }}
              onCreateStudent={
                isSuperAdmin
                  ? async (params) => {
                      await portalService.createStudentBySuperAdmin(params);
                      await loadPortalData();
                    }
                  : undefined
              }
              onUpdateStudent={
                isSuperAdmin
                  ? async (uid, updates) => {
                      await portalService.updateStudentBySuperAdmin(uid, updates);
                      await loadPortalData();
                    }
                  : undefined
              }
              onDeleteStudent={
                isSuperAdmin
                  ? async (uid) => {
                      await portalService.deleteStudentBySuperAdmin(uid);
                      await loadPortalData();
                    }
                  : undefined
              }
            />
          )}
          {activeTab === 'programs' && isSuperAdmin && (
            <AdminProgramsView
              programs={programs}
              onSaveProgram={async (prog, id) => {
                await portalService.saveProgram(prog, id);
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'teaching' && (
            <AdminTeachingReaderView
              modules={modules}
              lessons={lessons}
              resources={resources}
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              students={students}
              initialModuleId={teachingTarget?.moduleId}
              initialLessonId={teachingTarget?.lessonId}
              onSaveModule={async (mod, id) => {
                await portalService.saveModule(mod, id);
                await loadPortalData();
              }}
              onSaveAssignment={async (asgn, id) => {
                const savedId = await portalService.saveAssignment(asgn, id);
                await loadPortalData();
                return savedId;
              }}
              onAttachAssignmentFile={async (file) => {
                await portalService.createAssignmentFile(file);
                await loadPortalData();
              }}
              onOpenManageSyllabus={() => navigateToTab('syllabus')}
              onOpenLessonEditor={() => navigateToTab('lessons')}
            />
          )}
          {activeTab === 'syllabus' && (
            <AdminSyllabusView
              modules={modules}
              lessons={lessons}
              assignments={assignments}
              students={students}
              staffProfiles={staffProfiles}
              isSuperAdmin={isSuperAdmin}
              onSaveModule={async (mod, id) => {
                await portalService.saveModule(mod, id);
                await loadPortalData();
              }}
              onDeleteModule={async (id) => {
                await portalService.deleteModule(id);
                await loadPortalData();
              }}
              onAssignModuleFaculty={
                isSuperAdmin
                  ? async (moduleId, facultyUid) => {
                      await portalService.assignModuleFaculty(moduleId, facultyUid);
                      await loadPortalData();
                    }
                  : undefined
              }
              onSaveLesson={async (les, id) => {
                await portalService.saveLesson(les, id);
                await loadPortalData();
              }}
              onDeleteLesson={async (id) => {
                await portalService.deleteLesson(id);
                await loadPortalData();
              }}
              onSaveAssignment={async (asgn, id) => {
                const savedId = await portalService.saveAssignment(asgn, id);
                await loadPortalData();
                return savedId;
              }}
              onDeleteAssignment={async (id) => {
                await portalService.deleteAssignment(id);
                await loadPortalData();
              }}
              onAttachAssignmentFile={async (file) => {
                await portalService.createAssignmentFile(file);
                await loadPortalData();
              }}
              onOpenTeachingMode={(moduleId, lessonId) => {
                setTeachingTarget({ moduleId, lessonId });
                navigateToTab('teaching');
              }}
            />
          )}
          {activeTab === 'lessons' && (
            <AdminLessonsView
              modules={modules}
              lessons={lessons}
              resources={resources}
              onSaveLesson={async (les, id) => {
                await portalService.saveLesson(les, id);
                await loadPortalData();
              }}
              onDeleteLesson={async (id) => {
                await portalService.deleteLesson(id);
                await loadPortalData();
              }}
              onAddResource={async (res) => {
                await portalService.createLessonResource(res);
                await loadPortalData();
              }}
              onDeleteResource={async (id) => {
                await portalService.deleteLessonResource(id);
                await loadPortalData();
              }}
              onOpenTeachingMode={(moduleId, lessonId) => {
                setTeachingTarget({ moduleId, lessonId });
                navigateToTab('teaching');
              }}
            />
          )}
          {activeTab === 'assignments' && (
            <AdminAssignmentsView
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              modules={modules}
              lessons={lessons}
              students={students}
              staffProfiles={staffProfiles}
              isSuperAdmin={isSuperAdmin}
              onSaveAssignment={async (asgn, id) => {
                const savedId = await portalService.saveAssignment(asgn, id);
                await loadPortalData();
                return savedId;
              }}
              onDeleteAssignment={async (id) => {
                await portalService.deleteAssignment(id);
                await loadPortalData();
              }}
              onAttachFile={async (file) => {
                await portalService.createAssignmentFile(file);
                await loadPortalData();
              }}
              onAssignAssignmentFaculty={
                isSuperAdmin
                  ? async (assignmentId, facultyUid) => {
                      await portalService.assignAssignmentFaculty(assignmentId, facultyUid);
                      await loadPortalData();
                    }
                  : undefined
              }
            />
          )}
          {activeTab === 'submissions' && (
            <AdminSubmissionsView
              assignments={assignments}
              projects={projects}
              assignmentSubmissions={assignmentSubmissions}
              projectSubmissions={projectSubmissions}
              evaluations={evaluations}
              staffProfiles={staffProfiles}
              onEvaluate={async (params) => {
                await portalService.adminEvaluateSubmission({
                  ...params,
                  evaluatorUid: currentUser.uid,
                });
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'projects' && (
            <AdminProjectsView
              projects={projects}
              onSaveProject={async (proj, id) => {
                await portalService.saveProject(proj, id);
                await loadPortalData();
              }}
              onDeleteProject={async (id) => {
                await portalService.deleteProject(id);
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'assessments' && (
            <AdminAssessmentsView
              modules={modules}
              quizzes={quizzes}
              questions={quizQuestions}
              onSaveQuiz={async (quiz, id) => {
                await portalService.saveQuiz(quiz, id);
                await loadPortalData();
              }}
              onDeleteQuiz={async (id) => {
                await portalService.deleteQuiz(id);
                await loadPortalData();
              }}
              onSaveQuestion={async (qq, id) => {
                await portalService.saveQuizQuestion(qq, id);
                await loadPortalData();
              }}
              onDeleteQuestion={async (id) => {
                await portalService.deleteQuizQuestion(id);
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'announcements' && (
            <AdminAnnouncementsView
              announcements={announcements}
              authorUid={currentUser.uid}
              onSaveAnnouncement={async (ann, id) => {
                await portalService.saveAnnouncement(ann, id);
                await loadPortalData();
              }}
              onDeleteAnnouncement={async (id) => {
                await portalService.deleteAnnouncement(id);
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'certificates' && (
            <AdminCertificatesView
              students={students}
              programs={programs}
              lessons={lessons}
              lessonProgress={lessonProgress}
              assignments={assignments}
              assignmentSubmissions={assignmentSubmissions}
              projects={projects}
              projectSubmissions={projectSubmissions}
              certificates={certificates}
              adminUid={currentUser.uid}
              canManageStatus={isSuperAdmin}
              onIssueCertificate={async (params) => {
                await portalService.issueCertificate(params);
                await loadPortalData();
              }}
              onToggleCertificateStatus={async (certId, status) => {
                await portalService.updateCertificateStatus(certId, status);
                await loadPortalData();
              }}
              onUpdateCertificate={async (certId, updates) => {
                const updated = await portalService.updateCertificateDetails(certId, updates);
                await loadPortalData();
                return updated;
              }}
            />
          )}
          {activeTab === 'reports' && (
            <AdminReportsView
              students={students}
              modules={modules}
              lessons={lessons}
              lessonProgress={lessonProgress}
              assignments={assignments}
              assignmentSubmissions={assignmentSubmissions}
              projects={projects}
              projectSubmissions={projectSubmissions}
              evaluations={evaluations}
              quizAttempts={quizAttempts}
            />
          )}
          {activeTab === 'credentials' && isSuperAdmin && (
            <AdminCredentialsApprovalsView
              currentUserUid={currentUser.uid}
              accounts={managedAccounts}
              resetRequests={passwordResetRequests}
              loading={loadingCredentials}
              onRefresh={loadSuperAdminCredentials}
              onApproveAccount={async (uid) => {
                await portalService.approvePendingAccount(uid);
                await loadPortalData();
              }}
              onDeclineAccount={async (uid) => {
                await portalService.declinePendingAccount(uid);
                await loadPortalData();
              }}
              onRegeneratePassword={async (uid) => {
                const res = await portalService.regenerateAccountPassword(uid);
                await loadPortalData();
                return res;
              }}
              onChangePassword={async (uid, newPassword) => {
                const res = await portalService.changeAccountPassword(uid, newPassword);
                await loadPortalData();
                return res;
              }}
              onIssueResetCode={async (requestId) => {
                const res = await portalService.issuePasswordResetCode(requestId);
                await loadSuperAdminCredentials();
                return res;
              }}
              onDismissResetRequest={async (requestId) => {
                await portalService.dismissPasswordResetRequest(requestId);
                await loadSuperAdminCredentials();
              }}
            />
          )}
          {activeTab === 'staff' && isSuperAdmin && (
            <AdminStaffView
              currentUserUid={currentUser.uid}
              staff={staffAccounts}
              loading={loadingStaff}
              modules={modules}
              assignments={assignments}
              students={students}
              evaluations={evaluations}
              onOpenTracker={() => navigateToTab('tracking')}
              onCreateStaff={async (params) => {
                await portalService.createStaffAccount(params);
                await Promise.all([loadStaffAccounts(), loadSuperAdminCredentials(), loadPortalData()]);
              }}
              onUpdateStaff={async (uid, updates) => {
                await portalService.updateStaffAccount(uid, updates);
                await Promise.all([loadStaffAccounts(), loadSuperAdminCredentials(), loadPortalData()]);
              }}
              onRegeneratePassword={async (uid) => {
                const res = await portalService.regenerateAccountPassword(uid);
                await Promise.all([loadStaffAccounts(), loadSuperAdminCredentials(), loadPortalData()]);
                return res;
              }}
              onDeleteStaff={async (uid) => {
                await portalService.deleteStaffAccount(uid);
                await Promise.all([loadStaffAccounts(), loadSuperAdminCredentials(), loadPortalData()]);
              }}
            />
          )}
          {activeTab === 'tracking' && isSuperAdmin && (
            <AdminTrackingView
              staffProfiles={staffProfiles}
              staffAccounts={staffAccounts}
              students={students}
              programs={programs}
              modules={modules}
              lessons={lessons}
              lessonProgress={lessonProgress}
              assignments={assignments}
              assignmentSubmissions={assignmentSubmissions}
              projects={projects}
              projectSubmissions={projectSubmissions}
              evaluations={evaluations}
              quizAttempts={quizAttempts}
              announcements={announcements}
              certificates={certificates}
              onAssignModuleFaculty={async (moduleId, facultyUid) => {
                await portalService.assignModuleFaculty(moduleId, facultyUid);
                await loadPortalData();
              }}
              onAssignAssignmentFaculty={async (assignmentId, facultyUid) => {
                await portalService.assignAssignmentFaculty(assignmentId, facultyUid);
                await loadPortalData();
              }}
              onAssignStudentFaculty={async (studentUid, facultyUid) => {
                await portalService.updateStudentBySuperAdmin(studentUid, {
                  assignedFacultyUid: facultyUid,
                });
                await loadPortalData();
              }}
              onNavigateTab={navigateToTab}
            />
          )}
          {activeTab === 'settings' && isSuperAdmin && (
            <AdminSettingsView
              onSeedCurriculum={async () => {
                const res = await syncDetailedTextCurriculum(currentUser.uid);
                await loadPortalData();
                return res.message;
              }}
            />
          )}
          {activeTab === 'profile' && (
            <StudentProfileView
              profile={profile}
              onSaveProfile={async (updates) => {
                await portalService.updateStudentProfileDetails(currentUser.uid, updates);
                await refreshProfile();
              }}
            />
          )}
        </>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <StudentDashboardHome
              profile={profile}
              modules={modules}
              lessons={lessons}
              lessonProgress={lessonProgress}
              assignments={assignments}
              assignmentSubmissions={assignmentSubmissions}
              evaluations={evaluations}
              projects={projects}
              projectSubmissions={projectSubmissions}
              quizAttempts={quizAttempts}
              announcements={announcements}
              leaderboard={leaderboard}
              onNavigate={navigateToTab}
            />
          )}
          {activeTab === 'excel-course' && (
            <StudentExcelCourseView
              modules={modules}
              lessons={lessons}
              resources={resources}
              lessonProgress={lessonProgress}
              lessonNotes={lessonNotes}
              quizzes={quizzes}
              quizQuestions={quizQuestions}
              quizAttempts={quizAttempts}
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              assignmentSubmissions={assignmentSubmissions}
              evaluations={evaluations}
              projects={projects}
              onToggleLesson={async (lesson, completed) => {
                await portalService.toggleLessonCompletion(
                  currentUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSaveLessonNote={handleSaveLessonNote}
              onDeleteLessonNote={handleDeleteLessonNote}
              onOpenProjects={() => navigateToTab('projects')}
              onBackToDashboard={() => navigateToTab('dashboard')}
            />
          )}
          {activeTab === 'powerbi-course' && (
            <StudentPowerBICourseView
              modules={modules}
              lessons={lessons}
              resources={resources}
              lessonProgress={lessonProgress}
              lessonNotes={lessonNotes}
              quizzes={quizzes}
              quizQuestions={quizQuestions}
              quizAttempts={quizAttempts}
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              assignmentSubmissions={assignmentSubmissions}
              evaluations={evaluations}
              projects={projects}
              onToggleLesson={async (lesson, completed) => {
                await portalService.toggleLessonCompletion(
                  currentUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSaveLessonNote={handleSaveLessonNote}
              onDeleteLessonNote={handleDeleteLessonNote}
              onOpenProjects={() => navigateToTab('projects')}
              onBackToDashboard={() => navigateToTab('dashboard')}
            />
          )}
          {activeTab === 'python-course' && (
            <StudentPythonCourseView
              modules={modules}
              lessons={lessons}
              resources={resources}
              lessonProgress={lessonProgress}
              lessonNotes={lessonNotes}
              quizzes={quizzes}
              quizQuestions={quizQuestions}
              quizAttempts={quizAttempts}
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              assignmentSubmissions={assignmentSubmissions}
              evaluations={evaluations}
              projects={projects}
              onToggleLesson={async (lesson, completed) => {
                await portalService.toggleLessonCompletion(
                  currentUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSaveLessonNote={handleSaveLessonNote}
              onDeleteLessonNote={handleDeleteLessonNote}
              onOpenProjects={() => navigateToTab('projects')}
              onBackToDashboard={() => navigateToTab('dashboard')}
            />
          )}
          {activeTab === 'sql-course' && (
            <StudentSqlCourseView
              modules={modules}
              lessons={lessons}
              resources={resources}
              lessonProgress={lessonProgress}
              lessonNotes={lessonNotes}
              quizzes={quizzes}
              quizQuestions={quizQuestions}
              quizAttempts={quizAttempts}
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              assignmentSubmissions={assignmentSubmissions}
              evaluations={evaluations}
              projects={projects}
              onToggleLesson={async (lesson, completed) => {
                await portalService.toggleLessonCompletion(
                  currentUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSaveLessonNote={handleSaveLessonNote}
              onDeleteLessonNote={handleDeleteLessonNote}
              onOpenProjects={() => navigateToTab('projects')}
              onBackToDashboard={() => navigateToTab('dashboard')}
            />
          )}
          {activeTab === 'statistics-course' && (
            <StudentStatisticsCourseView
              modules={modules}
              lessons={lessons}
              resources={resources}
              lessonProgress={lessonProgress}
              lessonNotes={lessonNotes}
              quizzes={quizzes}
              quizQuestions={quizQuestions}
              quizAttempts={quizAttempts}
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              assignmentSubmissions={assignmentSubmissions}
              evaluations={evaluations}
              projects={projects}
              onToggleLesson={async (lesson, completed) => {
                await portalService.toggleLessonCompletion(
                  currentUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSaveLessonNote={handleSaveLessonNote}
              onDeleteLessonNote={handleDeleteLessonNote}
              onOpenProjects={() => navigateToTab('projects')}
              onBackToDashboard={() => navigateToTab('dashboard')}
            />
          )}
          {activeTab === 'tableau-course' && (
            <StudentTableauCourseView
              modules={modules}
              lessons={lessons}
              resources={resources}
              lessonProgress={lessonProgress}
              lessonNotes={lessonNotes}
              quizzes={quizzes}
              quizQuestions={quizQuestions}
              quizAttempts={quizAttempts}
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              assignmentSubmissions={assignmentSubmissions}
              evaluations={evaluations}
              projects={projects}
              onToggleLesson={async (lesson, completed) => {
                await portalService.toggleLessonCompletion(
                  currentUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSaveLessonNote={handleSaveLessonNote}
              onDeleteLessonNote={handleDeleteLessonNote}
              onOpenProjects={() => navigateToTab('projects')}
              onBackToDashboard={() => navigateToTab('dashboard')}
            />
          )}
          {activeTab === 'assignments' && (
            <StudentAssignmentsView
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              submissions={assignmentSubmissions}
              evaluations={evaluations}
              lessons={lessons}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'projects' && (
            <StudentProjectsView
              projects={projects}
              submissions={projectSubmissions}
              evaluations={evaluations}
              onSubmitProject={async (params) => {
                await portalService.submitProjectWork({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'assessments' && (
            <StudentAssessmentsView
              quizzes={quizzes}
              questions={quizQuestions}
              attempts={quizAttempts}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: currentUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'progress' && (
            <StudentProgressView
              modules={modules}
              lessons={lessons}
              lessonProgress={lessonProgress}
              assignments={assignments}
              assignmentSubmissions={assignmentSubmissions}
              projects={projects}
              projectSubmissions={projectSubmissions}
              quizAttempts={quizAttempts}
            />
          )}
          {activeTab === 'announcements' && (
            <StudentAnnouncementsView announcements={announcements} />
          )}
          {activeTab === 'certificate' && (
            <StudentCertificateView
              certificates={certificates}
              lessonsCount={lessons.length}
              completedLessonsCount={completedLessonsCount}
              assignmentsCount={assignments.length}
              completedAssignmentsCount={evaluatedAsgnsCount}
              projectsCount={projects.length}
              completedProjectsCount={evaluatedProjsCount}
            />
          )}
          {activeTab === 'profile' && (
            <StudentProfileView
              profile={profile}
              onSaveProfile={async (updates) => {
                await portalService.updateStudentProfileDetails(currentUser.uid, updates);
                await refreshProfile();
              }}
            />
          )}
        </>
      )}
    </PortalLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PortalWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
