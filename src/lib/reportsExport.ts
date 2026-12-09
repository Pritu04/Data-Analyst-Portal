import { jsPDF } from 'jspdf';
import type {
  Assignment,
  AssignmentSubmission,
  Evaluation,
  Lesson,
  LessonProgress,
  Project,
  ProjectSubmission,
  QuizAttempt,
  SyllabusModule,
  UserProfile,
} from '../types/portal';

export interface StudentPerformanceReportRow {
  uid: string;
  fullName: string;
  email: string;
  collegeName: string;
  degree: string;
  graduationYear: number;
  internshipStatus: UserProfile['internshipStatus'];
  lessonsCompleted: number;
  totalLessons: number;
  lessonCompletionPct: number;
  assignmentsSubmitted: number;
  assignmentsEvaluated: number;
  totalAssignments: number;
  avgAssignmentPct: number;
  projectsSubmitted: number;
  totalProjects: number;
  quizzesAttempted: number;
  quizzesPassed: number;
  avgQuizPct: number;
  overallAvgScorePct: number;
  leaderboardPoints: number;
}

export interface ModuleAssignmentMetricRow {
  moduleCode: string;
  assignmentTitle: string;
  weekNumber: number;
  submittedCount: number;
  evaluatedCount: number;
  totalStudents: number;
  submissionRatePct: number;
}

export interface CohortReportSummary {
  generatedAtIso: string;
  statusFilter: string;
  studentCount: number;
  publishedModulesCount: number;
  totalLessonsCount: number;
  totalAssignmentsCount: number;
  totalProjectsCount: number;
  projectSubmissionRatePct: number;
  internshipCompletionRatePct: number;
  avgLessonCompletionPct: number;
  avgCohortScorePct: number;
}

export interface CohortAnalyticsReport {
  summary: CohortReportSummary;
  students: StudentPerformanceReportRow[];
  modules: ModuleAssignmentMetricRow[];
}

export function buildCohortAnalyticsReport(params: {
  allStudents: UserProfile[];
  filteredStudents: UserProfile[];
  statusFilter: string;
  modules: SyllabusModule[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  projects: Project[];
  projectSubmissions: ProjectSubmission[];
  evaluations: Evaluation[];
  quizAttempts: QuizAttempt[];
}): CohortAnalyticsReport {
  const {
    allStudents,
    filteredStudents,
    statusFilter,
    modules,
    lessons,
    lessonProgress,
    assignments,
    assignmentSubmissions,
    projects,
    projectSubmissions,
    evaluations,
    quizAttempts,
  } = params;

  const publishedLessons = lessons.filter((l) => l.isPublished);
  const publishedLessonIds = new Set(publishedLessons.map((l) => l.id));
  const totalLessons = publishedLessons.length > 0 ? publishedLessons.length : lessons.length;

  const publishedAssignments = assignments.filter((a) => a.isPublished);
  const totalAssignments =
    publishedAssignments.length > 0 ? publishedAssignments.length : assignments.length;

  const publishedProjects = projects.filter((p) => p.isPublished);
  const totalProjects = publishedProjects.length > 0 ? publishedProjects.length : projects.length;

  const studentRows: StudentPerformanceReportRow[] = filteredStudents.map((stu) => {
    const doneLessons = lessonProgress.filter(
      (lp) =>
        lp.studentUid === stu.uid &&
        lp.completed &&
        (publishedLessonIds.size === 0 || publishedLessonIds.has(lp.lessonId))
    ).length;
    const lessonCompletionPct =
      totalLessons > 0 ? Math.min(100, Math.round((doneLessons / totalLessons) * 100)) : 0;

    const stuAsgnSubs = assignmentSubmissions.filter((s) => s.studentUid === stu.uid);
    const assignmentsSubmitted = stuAsgnSubs.filter(
      (s) => s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated'
    ).length;
    const assignmentsEvaluated = stuAsgnSubs.filter((s) => s.status === 'Evaluated').length;

    const stuEvals = evaluations.filter((e) => e.studentUid === stu.uid);
    const asgnEvals = stuEvals.filter((e) => e.targetType === 'assignment');
    const totalAssignmentMarks = Math.round(
      asgnEvals.reduce((sum, e) => sum + (Number(e.marks) || 0), 0)
    );
    const avgAssignmentPct =
      asgnEvals.length > 0
        ? Math.round(
            asgnEvals.reduce(
              (sum, e) => sum + (e.maxMarks > 0 ? (e.marks / e.maxMarks) * 100 : 0),
              0
            ) / asgnEvals.length
          )
        : 0;

    const projectsSubmitted = projectSubmissions.filter(
      (s) =>
        s.studentUid === stu.uid &&
        (s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated')
    ).length;

    const stuQuizzes = quizAttempts.filter((q) => q.studentUid === stu.uid);
    const quizzesAttempted = stuQuizzes.length;
    const quizzesPassed = stuQuizzes.filter((q) => q.passed).length;
    const avgQuizPct =
      stuQuizzes.length > 0
        ? Math.round(stuQuizzes.reduce((sum, q) => sum + q.percentage, 0) / stuQuizzes.length)
        : 0;

    const combinedScores = [
      ...stuEvals.map((e) => (e.maxMarks > 0 ? Math.round((e.marks / e.maxMarks) * 100) : 0)),
      ...stuQuizzes.map((q) => q.percentage),
    ];
    const overallAvgScorePct =
      combinedScores.length > 0
        ? Math.round(combinedScores.reduce((a, b) => a + b, 0) / combinedScores.length)
        : 0;

    const leaderboardPoints = Math.round(doneLessons * 10 + totalAssignmentMarks);

    return {
      uid: stu.uid,
      fullName: stu.fullName,
      email: stu.email,
      collegeName: stu.collegeName,
      degree: stu.degree,
      graduationYear: stu.graduationYear,
      internshipStatus: stu.internshipStatus,
      lessonsCompleted: doneLessons,
      totalLessons,
      lessonCompletionPct,
      assignmentsSubmitted,
      assignmentsEvaluated,
      totalAssignments,
      avgAssignmentPct,
      projectsSubmitted,
      totalProjects,
      quizzesAttempted,
      quizzesPassed,
      avgQuizPct,
      overallAvgScorePct,
      leaderboardPoints,
    };
  });

  const targetUids = new Set(filteredStudents.map((s) => s.uid));

  const moduleRows: ModuleAssignmentMetricRow[] = assignments
    .slice()
    .sort((a, b) => a.weekNumber - b.weekNumber)
    .map((asgn) => {
      const subsForAsgn = assignmentSubmissions.filter(
        (s) => s.assignmentId === asgn.id && targetUids.has(s.studentUid)
      );
      const submittedCount = subsForAsgn.filter(
        (s) => s.status === 'Submitted' || s.status === 'Under Review' || s.status === 'Evaluated'
      ).length;
      const evaluatedCount = subsForAsgn.filter((s) => s.status === 'Evaluated').length;
      const denom = filteredStudents.length;
      const submissionRatePct = denom > 0 ? Math.round((submittedCount / denom) * 100) : 0;

      return {
        moduleCode: `M${asgn.weekNumber}`,
        assignmentTitle: asgn.title,
        weekNumber: asgn.weekNumber,
        submittedCount,
        evaluatedCount,
        totalStudents: denom,
        submissionRatePct,
      };
    });

  const filteredProjSubsCount = projectSubmissions.filter(
    (s) =>
      targetUids.has(s.studentUid) &&
      (s.status === 'Evaluated' || s.status === 'Submitted' || s.status === 'Under Review')
  ).length;

  const projectSubmissionRatePct =
    filteredStudents.length > 0 && totalProjects > 0
      ? Math.min(100, Math.round((filteredProjSubsCount / (filteredStudents.length * totalProjects)) * 100))
      : 0;

  const internshipCompletionRatePct =
    allStudents.length > 0
      ? Math.round(
          (allStudents.filter((s) => s.internshipStatus === 'Completed').length / allStudents.length) *
            100
        )
      : 0;

  const avgLessonCompletionPct =
    studentRows.length > 0
      ? Math.round(
          studentRows.reduce((sum, r) => sum + r.lessonCompletionPct, 0) / studentRows.length
        )
      : 0;

  const avgCohortScorePct =
    studentRows.length > 0
      ? Math.round(
          studentRows.reduce((sum, r) => sum + r.overallAvgScorePct, 0) / studentRows.length
        )
      : 0;

  return {
    summary: {
      generatedAtIso: new Date().toISOString(),
      statusFilter,
      studentCount: filteredStudents.length,
      publishedModulesCount: modules.filter((m) => m.isPublished).length || modules.length,
      totalLessonsCount: totalLessons,
      totalAssignmentsCount: totalAssignments,
      totalProjectsCount: totalProjects,
      projectSubmissionRatePct,
      internshipCompletionRatePct,
      avgLessonCompletionPct,
      avgCohortScorePct,
    },
    students: studentRows,
    modules: moduleRows,
  };
}

function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '0';
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  let text = String(value);
  // Neutralize spreadsheet formula injection characters
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function buildReportFilename(extension: 'csv' | 'pdf', statusFilter: string): string {
  const safeFilter = statusFilter.toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'all';
  const dateStamp = new Date().toISOString().slice(0, 10);
  return `cohort-analytics-report-${safeFilter}-${dateStamp}.${extension}`;
}

export function exportCohortReportCsv(report: CohortAnalyticsReport): string {
  const lines: string[] = [];
  const row = (cells: Array<string | number>) => lines.push(cells.map(sanitizeCsvCell).join(','));

  row(['DataCraft Analytics Academy - Cohort Analytics & Student Performance Report']);
  row(['Generated At (UTC)', report.summary.generatedAtIso]);
  row(['Status Filter', report.summary.statusFilter === 'all' ? 'All Students' : report.summary.statusFilter]);
  row(['Students Included', report.summary.studentCount]);
  row(['Published Modules', report.summary.publishedModulesCount]);
  row(['Average Lesson Completion (%)', report.summary.avgLessonCompletionPct]);
  row(['Average Assessment & Assignment Score (%)', report.summary.avgCohortScorePct]);
  row(['Project Submission Rate (%)', report.summary.projectSubmissionRatePct]);
  row(['Internship Completion Rate (%)', report.summary.internshipCompletionRatePct]);
  lines.push('');

  row(['STUDENT PERFORMANCE METRICS']);
  row([
    'Student Name',
    'Email',
    'College / University',
    'Degree',
    'Graduation Year',
    'Internship Status',
    'Lessons Completed',
    'Total Lessons',
    'Lesson Progress (%)',
    'Assignments Submitted',
    'Assignments Evaluated',
    'Total Assignments',
    'Avg Assignment Score (%)',
    'Projects Submitted',
    'Total Projects',
    'Quizzes Attempted',
    'Quizzes Passed',
    'Avg Quiz Score (%)',
    'Overall Avg Score (%)',
    'Leaderboard Points',
  ]);

  for (const stu of report.students) {
    row([
      stu.fullName,
      stu.email,
      stu.collegeName,
      stu.degree,
      stu.graduationYear,
      stu.internshipStatus,
      stu.lessonsCompleted,
      stu.totalLessons,
      stu.lessonCompletionPct,
      stu.assignmentsSubmitted,
      stu.assignmentsEvaluated,
      stu.totalAssignments,
      stu.avgAssignmentPct,
      stu.projectsSubmitted,
      stu.totalProjects,
      stu.quizzesAttempted,
      stu.quizzesPassed,
      stu.avgQuizPct,
      stu.overallAvgScorePct,
      stu.leaderboardPoints,
    ]);
  }

  lines.push('');
  row(['ASSIGNMENT SUBMISSION RATES BY MODULE']);
  row([
    'Module',
    'Week',
    'Assignment Title',
    'Submitted Count',
    'Evaluated Count',
    'Cohort Size',
    'Submission Rate (%)',
  ]);

  for (const mod of report.modules) {
    row([
      mod.moduleCode,
      mod.weekNumber,
      mod.assignmentTitle,
      mod.submittedCount,
      mod.evaluatedCount,
      mod.totalStudents,
      mod.submissionRatePct,
    ]);
  }

  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const fileName = buildReportFilename('csv', report.summary.statusFilter);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

export function exportCohortReportPdf(report: CohortAnalyticsReport): string {
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 297mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 210mm
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const filterLabel =
    report.summary.statusFilter === 'all' ? 'All Students' : report.summary.statusFilter;
  const dateLabel = new Date(report.summary.generatedAtIso).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // Header Banner
  pdf.setFillColor(30, 27, 75); // Deep indigo-950
  pdf.roundedRect(margin, y, contentWidth, 22, 2.5, 2.5, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text('DataCraft Analytics Academy — Cohort Analytics & Performance Report', margin + 5, y + 9);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(199, 210, 254);
  pdf.text(
    `Generated: ${dateLabel}   |   Cohort Filter: ${filterLabel}   |   Published Modules: ${report.summary.publishedModulesCount}`,
    margin + 5,
    y + 16.5
  );
  y += 28;

  // KPI Summary Cards
  const kpis = [
    {
      label: 'STUDENTS IN REPORT',
      value: `${report.summary.studentCount}`,
      sub: `Internship Completion: ${report.summary.internshipCompletionRatePct}%`,
    },
    {
      label: 'AVG LESSON PROGRESS',
      value: `${report.summary.avgLessonCompletionPct}%`,
      sub: `Across ${report.summary.totalLessonsCount} published lessons`,
    },
    {
      label: 'AVG PERFORMANCE SCORE',
      value: `${report.summary.avgCohortScorePct}%`,
      sub: 'Combined evaluations & quizzes',
    },
    {
      label: 'PROJECT SUBMISSION RATE',
      value: `${report.summary.projectSubmissionRatePct}%`,
      sub: `Across ${report.summary.totalProjectsCount} portfolio projects`,
    },
  ];

  const gap = 4;
  const cardWidth = (contentWidth - gap * 3) / 4;
  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardWidth + gap);
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(226, 232, 240);
    pdf.roundedRect(x, y, cardWidth, 21, 2, 2, 'FD');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7);
    pdf.setTextColor(100, 116, 139);
    pdf.text(kpi.label, x + 3.5, y + 5.5);

    pdf.setFontSize(14);
    pdf.setTextColor(15, 23, 42);
    pdf.text(kpi.value, x + 3.5, y + 13);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(71, 85, 105);
    pdf.text(kpi.sub, x + 3.5, y + 18);
  });
  y += 28;

  const ensureSpace = (neededMm: number, onNewPage?: () => void) => {
    if (y + neededMm > pageHeight - 15) {
      pdf.addPage();
      y = margin;
      if (onNewPage) onNewPage();
    }
  };

  // Student Performance Table
  const stuCols = [
    { label: 'Student Name', width: 52, align: 'left' as const },
    { label: 'Email', width: 58, align: 'left' as const },
    { label: 'Status', width: 24, align: 'left' as const },
    { label: 'Lessons', width: 28, align: 'right' as const },
    { label: 'Assignments', width: 32, align: 'right' as const },
    { label: 'Quizzes', width: 28, align: 'right' as const },
    { label: 'Avg Score', width: 24, align: 'right' as const },
    { label: 'Points', width: 23, align: 'right' as const },
  ];

  const drawStudentTableHeader = () => {
    pdf.setFillColor(241, 245, 249);
    pdf.setDrawColor(203, 213, 225);
    pdf.rect(margin, y, contentWidth, 8, 'FD');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(51, 65, 85);

    let x = margin;
    for (const col of stuCols) {
      const tx = col.align === 'right' ? x + col.width - 2.5 : x + 2.5;
      pdf.text(col.label, tx, y + 5.3, { align: col.align });
      x += col.width;
    }
    y += 8;
  };

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10.5);
  pdf.setTextColor(15, 23, 42);
  pdf.text('Student Performance Breakdown', margin, y);
  y += 4;

  drawStudentTableHeader();

  if (report.students.length === 0) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(100, 116, 139);
    pdf.text('No student records match the selected cohort filter.', margin + 3, y + 6);
    y += 12;
  } else {
    report.students.forEach((stu, idx) => {
      ensureSpace(8, drawStudentTableHeader);
      if (idx % 2 === 1) {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(margin, y, contentWidth, 7.5, 'F');
      }
      pdf.setDrawColor(226, 232, 240);
      pdf.line(margin, y + 7.5, margin + contentWidth, y + 7.5);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.8);
      pdf.setTextColor(15, 23, 42);

      const cells = [
        stu.fullName.slice(0, 28),
        stu.email.slice(0, 32),
        stu.internshipStatus,
        `${stu.lessonsCompleted}/${stu.totalLessons} (${stu.lessonCompletionPct}%)`,
        `${stu.assignmentsSubmitted}/${stu.totalAssignments} (${stu.assignmentsEvaluated} eval)`,
        `${stu.quizzesPassed}/${stu.quizzesAttempted} (${stu.avgQuizPct}%)`,
        `${stu.overallAvgScorePct}%`,
        `${stu.leaderboardPoints}`,
      ];

      let x = margin;
      stuCols.forEach((col, cIdx) => {
        const tx = col.align === 'right' ? x + col.width - 2.5 : x + 2.5;
        pdf.text(cells[cIdx], tx, y + 5, { align: col.align });
        x += col.width;
      });
      y += 7.5;
    });
  }

  y += 10;

  // Module Assignment Submission Table
  const modCols = [
    { label: 'Module', width: 22, align: 'left' as const },
    { label: 'Assignment Title', width: 155, align: 'left' as const },
    { label: 'Submitted', width: 32, align: 'right' as const },
    { label: 'Evaluated', width: 30, align: 'right' as const },
    { label: 'Rate', width: 30, align: 'right' as const },
  ];

  const drawModuleTableHeader = () => {
    pdf.setFillColor(241, 245, 249);
    pdf.setDrawColor(203, 213, 225);
    pdf.rect(margin, y, contentWidth, 8, 'FD');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(51, 65, 85);

    let x = margin;
    for (const col of modCols) {
      const tx = col.align === 'right' ? x + col.width - 2.5 : x + 2.5;
      pdf.text(col.label, tx, y + 5.3, { align: col.align });
      x += col.width;
    }
    y += 8;
  };

  ensureSpace(22);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10.5);
  pdf.setTextColor(15, 23, 42);
  pdf.text('Assignment Submission Rates by Module', margin, y);
  y += 4;
  drawModuleTableHeader();

  if (report.modules.length === 0) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(100, 116, 139);
    pdf.text('No assignments available.', margin + 3, y + 6);
    y += 12;
  } else {
    report.modules.forEach((mod, idx) => {
      ensureSpace(8, drawModuleTableHeader);
      if (idx % 2 === 1) {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(margin, y, contentWidth, 7.5, 'F');
      }
      pdf.setDrawColor(226, 232, 240);
      pdf.line(margin, y + 7.5, margin + contentWidth, y + 7.5);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.8);
      pdf.setTextColor(15, 23, 42);

      const cells = [
        mod.moduleCode,
        mod.assignmentTitle.slice(0, 82),
        `${mod.submittedCount} / ${mod.totalStudents}`,
        `${mod.evaluatedCount}`,
        `${mod.submissionRatePct}%`,
      ];

      let x = margin;
      modCols.forEach((col, cIdx) => {
        const tx = col.align === 'right' ? x + col.width - 2.5 : x + 2.5;
        pdf.text(cells[cIdx], tx, y + 5, { align: col.align });
        x += col.width;
      });
      y += 7.5;
    });
  }

  // Page numbers footer
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(148, 163, 184);
    pdf.text(
      `Data Analyst Internship Portal · Cohort Performance Report`,
      margin,
      pageHeight - 7
    );
    pdf.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 7, {
      align: 'right',
    });
  }

  const fileName = buildReportFilename('pdf', report.summary.statusFilter);
  pdf.save(fileName);
  return fileName;
}
