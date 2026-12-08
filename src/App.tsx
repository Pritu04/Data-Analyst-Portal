import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import * as portalService from './lib/portalService';
import {
  seedExcelCourseCurriculum,
  seedPowerBICourseCurriculum,
  seedPythonCourseCurriculum,
  seedSqlCourseCurriculum,
  seedStatisticsCourseCurriculum,
  seedTableauCourseCurriculum,
  syncDetailedTextCurriculum,
} from './lib/seedData';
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
  LessonProgress,
  LessonResource,
  Project,
  ProjectSubmission,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  SyllabusModule,
  UserProfile,
} from './types/portal';

function PortalWorkspace() {
  const { firebaseUser, profile, authReady, isAdmin, emailVerified, refreshProfile } = useAuth();

  const urlParams = new URLSearchParams(window.location.search);
  const initialVerifyId = urlParams.get('verify') || '';
  const resetMode = urlParams.get('mode') === 'resetPassword';
  const resetOobCode = resetMode ? urlParams.get('oobCode') || '' : '';

  const [showVerifyPage, setShowVerifyPage] = useState(Boolean(initialVerifyId));
  const [activeTab, setActiveTab] = useState('dashboard');
  const [tabHistory, setTabHistory] = useState<string[]>([]);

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
  }, [firebaseUser?.uid]);

  // Portal Data State
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [programs, setPrograms] = useState<InternshipProgram[]>([]);
  const [modules, setModules] = useState<SyllabusModule[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [resources, setResources] = useState<LessonResource[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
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
  const excelAutoSeededRef = useRef(false);
  const pbiAutoSeededRef = useRef(false);
  const pyAutoSeededRef = useRef(false);
  const sqlAutoSeededRef = useRef(false);
  const statsAutoSeededRef = useRef(false);
  const tabAutoSeededRef = useRef(false);

  const loadPortalData = useCallback(async () => {
    if (!firebaseUser || !profile) return;
    setLoadingData(true);
    setDataError('');
    try {
      const uid = firebaseUser.uid;
      const [
        progList,
        modList,
        lesList,
        resList,
        lpList,
        asgnList,
        afList,
        asubList,
        evalList,
        projList,
        psubList,
        quizList,
        qqList,
        qaList,
        annList,
        certList,
        allProfiles,
        lbList,
      ] = await Promise.all([
        portalService.fetchPrograms(isAdmin),
        portalService.fetchModules(isAdmin),
        portalService.fetchLessons(isAdmin),
        portalService.fetchLessonResources(isAdmin),
        portalService.fetchLessonProgress(uid, isAdmin),
        portalService.fetchAssignments(uid, isAdmin),
        portalService.fetchAssignmentFiles(isAdmin),
        portalService.fetchAssignmentSubmissions(uid, isAdmin),
        portalService.fetchEvaluations(uid, isAdmin),
        portalService.fetchProjects(isAdmin),
        portalService.fetchProjectSubmissions(uid, isAdmin),
        portalService.fetchQuizzes(isAdmin),
        portalService.fetchQuizQuestions(isAdmin),
        portalService.fetchQuizAttempts(uid, isAdmin),
        portalService.fetchAnnouncements(isAdmin),
        portalService.fetchCertificates(uid, isAdmin),
        isAdmin ? portalService.fetchAllProfiles() : Promise.resolve([]),
        portalService.fetchLeaderboard(isAdmin),
      ]);

      setPrograms(progList);
      setModules(modList);
      setLessons(lesList);
      setResources(resList);
      setLessonProgress(lpList);
      setAssignments(asgnList);
      setAssignmentFiles(afList);
      setAssignmentSubmissions(asubList);
      setEvaluations(evalList);
      setProjects(projList);
      setProjectSubmissions(psubList);
      setQuizzes(quizList);
      setQuizQuestions(qqList);
      setQuizAttempts(qaList);
      setAnnouncements(annList);
      setCertificates(certList);
      const studentProfiles = allProfiles.filter((p) => p.role === 'student');
      setStudents(studentProfiles);

      if (isAdmin && studentProfiles.length > 0) {
        try {
          const syncedLb = await portalService.syncCohortLeaderboardFromAdmin({
            students: studentProfiles,
            lessonProgress: lpList,
            evaluations: evalList,
            existingEntries: lbList,
          });
          setLeaderboard(syncedLb);
        } catch {
          setLeaderboard(lbList);
        }
      } else if (!isAdmin && emailVerified) {
        const publishedLessonIds = new Set(lesList.map((l) => l.id));
        const completedCount = lpList.filter(
          (lp) => lp.completed && publishedLessonIds.has(lp.lessonId)
        ).length;
        const existingOwn = lbList.find((e) => e.studentUid === uid);
        if (
          !existingOwn ||
          existingOwn.completedLessons !== completedCount ||
          existingOwn.displayName !== profile.fullName
        ) {
          try {
            await portalService.syncOwnLeaderboardLessons({
              studentUid: uid,
              displayName: profile.fullName,
              completedLessons: completedCount,
              emailVerified,
            });
            const refreshedLb = await portalService.fetchLeaderboard(false);
            setLeaderboard(refreshedLb);
          } catch {
            setLeaderboard(lbList);
          }
        } else {
          setLeaderboard(lbList);
        }
      } else {
        setLeaderboard(lbList);
      }

      // Ensure Firestore has 8-module Excel, Power BI, Python, SQL, Statistics & Tableau courses seeded when an Admin signs in
      if (
        isAdmin &&
        (!excelAutoSeededRef.current ||
          !pbiAutoSeededRef.current ||
          !pyAutoSeededRef.current ||
          !sqlAutoSeededRef.current ||
          !statsAutoSeededRef.current ||
          !tabAutoSeededRef.current)
      ) {
        const shouldSeedExcel = !excelAutoSeededRef.current;
        const shouldSeedPbi = !pbiAutoSeededRef.current;
        const shouldSeedPy = !pyAutoSeededRef.current;
        const shouldSeedSql = !sqlAutoSeededRef.current;
        const shouldSeedStats = !statsAutoSeededRef.current;
        const shouldSeedTab = !tabAutoSeededRef.current;
        excelAutoSeededRef.current = true;
        pbiAutoSeededRef.current = true;
        pyAutoSeededRef.current = true;
        sqlAutoSeededRef.current = true;
        statsAutoSeededRef.current = true;
        tabAutoSeededRef.current = true;
        try {
          const [
            excelSeedRes,
            pbiSeedRes,
            pySeedRes,
            sqlSeedRes,
            statsSeedRes,
            tabSeedRes,
          ] = await Promise.all([
            shouldSeedExcel
              ? seedExcelCourseCurriculum(uid)
              : Promise.resolve({ seeded: false }),
            shouldSeedPbi
              ? seedPowerBICourseCurriculum(uid)
              : Promise.resolve({ seeded: false }),
            shouldSeedPy
              ? seedPythonCourseCurriculum(uid)
              : Promise.resolve({ seeded: false }),
            shouldSeedSql
              ? seedSqlCourseCurriculum(uid)
              : Promise.resolve({ seeded: false }),
            shouldSeedStats
              ? seedStatisticsCourseCurriculum(uid)
              : Promise.resolve({ seeded: false }),
            shouldSeedTab
              ? seedTableauCourseCurriculum(uid)
              : Promise.resolve({ seeded: false }),
          ]);
          if (
            excelSeedRes.seeded ||
            pbiSeedRes.seeded ||
            pySeedRes.seeded ||
            sqlSeedRes.seeded ||
            statsSeedRes.seeded ||
            tabSeedRes.seeded
          ) {
            const [
              freshProgs,
              freshMods,
              freshLessons,
              freshRes,
              freshAsgns,
              freshFiles,
              freshProjs,
              freshQuizzes,
              freshQqs,
            ] = await Promise.all([
              portalService.fetchPrograms(true),
              portalService.fetchModules(true),
              portalService.fetchLessons(true),
              portalService.fetchLessonResources(true),
              portalService.fetchAssignments(uid, true),
              portalService.fetchAssignmentFiles(true),
              portalService.fetchProjects(true),
              portalService.fetchQuizzes(true),
              portalService.fetchQuizQuestions(true),
            ]);
            setPrograms(freshProgs);
            setModules(freshMods);
            setLessons(freshLessons);
            setResources(freshRes);
            setAssignments(freshAsgns);
            setAssignmentFiles(freshFiles);
            setProjects(freshProjs);
            setQuizzes(freshQuizzes);
            setQuizQuestions(freshQqs);
          }
        } catch {
          // Non-blocking background sync; admin can also trigger from Settings
        }
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load portal data.');
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, profile, isAdmin, emailVerified]);

  useEffect(() => {
    if (authReady && firebaseUser && profile) {
      loadPortalData();
    }
  }, [authReady, firebaseUser, profile, loadPortalData]);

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

  if (!firebaseUser || !profile) {
    return (
      <AuthPortal
        onOpenVerify={() => setShowVerifyPage(true)}
        resetOobCode={resetOobCode}
      />
    );
  }

  const navItems = isAdmin ? ADMIN_NAV_ITEMS : STUDENT_NAV_ITEMS;

  // Derived student metrics for Certificate eligibility view
  const completedLessonIds = new Set(
    lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)
  );
  const completedLessonsCount = lessons.filter((l) => completedLessonIds.has(l.id)).length;
  const evaluatedAsgnsCount = assignmentSubmissions.filter((s) => s.status === 'Evaluated').length;
  const evaluatedProjsCount = projectSubmissions.filter((s) => s.status === 'Evaluated').length;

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
              onNavigate={navigateToTab}
            />
          )}
          {activeTab === 'students' && (
            <AdminStudentsView
              students={students}
              lessons={lessons}
              lessonProgress={lessonProgress}
              assignmentSubmissions={assignmentSubmissions}
              quizAttempts={quizAttempts}
              onChangeStatus={async (uid, status) => {
                await portalService.adminUpdateStudentStatus(uid, status);
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'programs' && (
            <AdminProgramsView
              programs={programs}
              onSaveProgram={async (prog, id) => {
                await portalService.saveProgram(prog, id);
                await loadPortalData();
              }}
            />
          )}
          {activeTab === 'syllabus' && (
            <AdminSyllabusView
              modules={modules}
              onSaveModule={async (mod, id) => {
                await portalService.saveModule(mod, id);
                await loadPortalData();
              }}
              onDeleteModule={async (id) => {
                await portalService.deleteModule(id);
                await loadPortalData();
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
            />
          )}
          {activeTab === 'assignments' && (
            <AdminAssignmentsView
              assignments={assignments}
              assignmentFiles={assignmentFiles}
              modules={modules}
              students={students}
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
            />
          )}
          {activeTab === 'submissions' && (
            <AdminSubmissionsView
              assignments={assignments}
              projects={projects}
              assignmentSubmissions={assignmentSubmissions}
              projectSubmissions={projectSubmissions}
              evaluations={evaluations}
              onEvaluate={async (params) => {
                await portalService.adminEvaluateSubmission({
                  ...params,
                  evaluatorUid: firebaseUser.uid,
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
              authorUid={firebaseUser.uid}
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
              adminUid={firebaseUser.uid}
              onIssueCertificate={async (params) => {
                await portalService.issueCertificate(params);
                await loadPortalData();
              }}
              onToggleCertificateStatus={async (certId, status) => {
                await portalService.updateCertificateStatus(certId, status);
                await loadPortalData();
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
          {activeTab === 'settings' && (
            <AdminSettingsView
              onSeedCurriculum={async () => {
                const res = await syncDetailedTextCurriculum(firebaseUser.uid);
                await loadPortalData();
                return res.message;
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
                  firebaseUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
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
                  firebaseUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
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
                  firebaseUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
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
                  firebaseUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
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
                  firebaseUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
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
                  firebaseUser.uid,
                  lesson.id,
                  lesson.moduleId,
                  completed
                );
                await loadPortalData();
              }}
              onSubmitAttempt={async (params) => {
                await portalService.submitQuizAttempt({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: firebaseUser.uid,
                  studentName: profile.fullName,
                });
                await loadPortalData();
              }}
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
              onSubmitAssignment={async (params) => {
                await portalService.submitAssignmentWork({
                  ...params,
                  studentUid: firebaseUser.uid,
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
                  studentUid: firebaseUser.uid,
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
                  studentUid: firebaseUser.uid,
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
                await portalService.updateStudentProfileDetails(firebaseUser.uid, updates);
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
