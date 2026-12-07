import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import {
  Announcement,
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  Certificate,
  Enrollment,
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
} from '../types/portal';
import { DEFAULT_PROGRAM_ID } from './seedData';
import { CORE_SUBJECT_LESSONS } from './coreSubjectsSyllabus';
import {
  EXCEL_COURSE_ASSIGNMENTS,
  EXCEL_COURSE_ASSIGNMENT_FILES,
  EXCEL_COURSE_LESSONS,
  EXCEL_COURSE_MODULES,
  EXCEL_COURSE_PROGRAM_ID,
  EXCEL_COURSE_PROJECTS,
  EXCEL_COURSE_QUESTIONS,
  EXCEL_COURSE_QUIZZES,
  EXCEL_COURSE_RESOURCES,
} from './excelCourseData';
import {
  POWERBI_COURSE_ASSIGNMENTS,
  POWERBI_COURSE_ASSIGNMENT_FILES,
  POWERBI_COURSE_LESSONS,
  POWERBI_COURSE_MODULES,
  POWERBI_COURSE_PROGRAM_ID,
  POWERBI_COURSE_PROJECTS,
  POWERBI_COURSE_QUESTIONS,
  POWERBI_COURSE_QUIZZES,
  POWERBI_COURSE_RESOURCES,
} from './powerBICourseData';
import {
  PYTHON_COURSE_ASSIGNMENTS,
  PYTHON_COURSE_ASSIGNMENT_FILES,
  PYTHON_COURSE_LESSONS,
  PYTHON_COURSE_MODULES,
  PYTHON_COURSE_PROGRAM_ID,
  PYTHON_COURSE_PROJECTS,
  PYTHON_COURSE_QUESTIONS,
  PYTHON_COURSE_QUIZZES,
  PYTHON_COURSE_RESOURCES,
} from './pythonCourseData';
import {
  SQL_COURSE_ASSIGNMENTS,
  SQL_COURSE_ASSIGNMENT_FILES,
  SQL_COURSE_LESSONS,
  SQL_COURSE_MODULES,
  SQL_COURSE_PROGRAM_ID,
  SQL_COURSE_PROJECTS,
  SQL_COURSE_QUESTIONS,
  SQL_COURSE_QUIZZES,
  SQL_COURSE_RESOURCES,
} from './sqlCourseData';
import {
  STATISTICS_COURSE_ASSIGNMENTS,
  STATISTICS_COURSE_ASSIGNMENT_FILES,
  STATISTICS_COURSE_LESSONS,
  STATISTICS_COURSE_MODULES,
  STATISTICS_COURSE_PROGRAM_ID,
  STATISTICS_COURSE_PROJECTS,
  STATISTICS_COURSE_QUESTIONS,
  STATISTICS_COURSE_QUIZZES,
  STATISTICS_COURSE_RESOURCES,
} from './statisticsCourseData';
import {
  TABLEAU_COURSE_ASSIGNMENTS,
  TABLEAU_COURSE_ASSIGNMENT_FILES,
  TABLEAU_COURSE_LESSONS,
  TABLEAU_COURSE_MODULES,
  TABLEAU_COURSE_PROGRAM_ID,
  TABLEAU_COURSE_PROJECTS,
  TABLEAU_COURSE_QUESTIONS,
  TABLEAU_COURSE_QUIZZES,
  TABLEAU_COURSE_RESOURCES,
} from './tableauCourseData';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

function preferV2Records<T extends { id: string }>(
  items: T[],
  isV2: (id: string) => boolean,
  isDeprecatedV1: (id: string) => boolean
): T[] {
  if (!items.some((item) => isV2(item.id))) return items;
  return items.filter((item) => !isDeprecatedV1(item.id));
}

// --- Profiles & Enrollment ---

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<UserProfile, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `profiles/${uid}`);
  }
}

function normalizeBoundedString(
  raw: string | undefined | null,
  minLen: number,
  maxLen: number,
  fallback: string
): string {
  const cleaned = (raw || '').trim().slice(0, maxLen);
  return cleaned.length >= minLen ? cleaned : fallback;
}

export async function createOrSyncUserProfile(params: {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  collegeName: string;
  degree: string;
  graduationYear: number;
  isAdminAccount: boolean;
  emailVerified: boolean;
}): Promise<UserProfile> {
  const profilePath = `profiles/${params.uid}`;
  const fullName = normalizeBoundedString(params.fullName, 2, 120, 'Intern Candidate');
  const email = normalizeBoundedString(params.email, 3, 160, `${params.uid}@portal.local`);
  const phoneNumber = normalizeBoundedString(params.phoneNumber, 5, 30, 'Not provided');
  const collegeName = normalizeBoundedString(params.collegeName, 2, 160, 'Partner University');
  const degree = normalizeBoundedString(params.degree, 2, 120, 'B.Tech / B.Sc');
  const rawYear = Number(params.graduationYear);
  const graduationYear =
    Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2040 ? Math.round(rawYear) : 2026;

  let profileRecord: UserProfile;
  try {
    const ref = doc(db, 'profiles', params.uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      profileRecord = { id: existing.id, ...(existing.data() as Omit<UserProfile, 'id'>) };
    } else {
      const payload = {
        uid: params.uid,
        fullName,
        email,
        phoneNumber,
        collegeName,
        degree,
        graduationYear,
        role: params.isAdminAccount ? 'admin' : 'student',
        internshipStatus: 'Active',
        programId: DEFAULT_PROGRAM_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(ref, payload);
      const saved = await getDoc(ref);
      profileRecord = { id: saved.id, ...(saved.data() as Omit<UserProfile, 'id'>) };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, profilePath);
  }

  if (params.isAdminAccount && params.emailVerified) {
    const adminPath = `admins/${params.uid}`;
    try {
      const adminRef = doc(db, 'admins', params.uid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: params.uid,
          email,
          fullName: profileRecord.fullName || fullName,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, adminPath);
    }
  } else if (profileRecord.role === 'student' && params.emailVerified) {
    const enrollmentId = `${DEFAULT_PROGRAM_ID}_${params.uid}`;
    const enrollmentPath = `enrollments/${enrollmentId}`;
    try {
      const enrollRef = doc(db, 'enrollments', enrollmentId);
      const enrollSnap = await getDoc(enrollRef);
      if (!enrollSnap.exists()) {
        await setDoc(enrollRef, {
          studentUid: params.uid,
          programId: DEFAULT_PROGRAM_ID,
          status: 'Active',
          enrolledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, enrollmentPath);
    }
  }

  return profileRecord;
}

export async function updateStudentProfileDetails(
  uid: string,
  updates: {
    fullName: string;
    phoneNumber: string;
    collegeName: string;
    degree: string;
    graduationYear: number;
  }
): Promise<void> {
  const rawYear = Number(updates.graduationYear);
  const graduationYear =
    Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2040 ? Math.round(rawYear) : 2026;
  const cleanName = normalizeBoundedString(updates.fullName, 2, 120, 'Intern Candidate');
  try {
    await updateDoc(doc(db, 'profiles', uid), {
      fullName: cleanName,
      phoneNumber: normalizeBoundedString(updates.phoneNumber, 5, 30, 'Not provided'),
      collegeName: normalizeBoundedString(updates.collegeName, 2, 160, 'Partner University'),
      degree: normalizeBoundedString(updates.degree, 2, 120, 'B.Tech / B.Sc'),
      graduationYear,
      updatedAt: serverTimestamp(),
    });
    const lbRef = doc(db, 'leaderboard', uid);
    const lbSnap = await getDoc(lbRef);
    if (lbSnap.exists() && lbSnap.data()?.displayName !== cleanName) {
      await updateDoc(lbRef, {
        displayName: cleanName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${uid}`);
  }
}

export async function adminUpdateStudentStatus(
  studentUid: string,
  internshipStatus: UserProfile['internshipStatus']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'profiles', studentUid), {
      internshipStatus,
      updatedAt: serverTimestamp(),
    });
    const lbRef = doc(db, 'leaderboard', studentUid);
    const lbSnap = await getDoc(lbRef);
    if (lbSnap.exists()) {
      await updateDoc(lbRef, {
        isActive: internshipStatus !== 'Suspended',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${studentUid}`);
  }
}

export async function fetchAllProfiles(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'profiles'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserProfile, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'profiles');
  }
}

export async function fetchAllEnrollments(): Promise<Enrollment[]> {
  try {
    const snap = await getDocs(query(collection(db, 'enrollments'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enrollments');
  }
}

// --- Programs ---

export async function fetchPrograms(isAdmin: boolean): Promise<InternshipProgram[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'internship_programs'), limit(50))
      : query(collection(db, 'internship_programs'), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    const items = preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InternshipProgram, 'id'>) })),
      (id) => id === 'prog_data_analyst_v2',
      (id) => id === 'prog_data_analyst_2026'
    );
    if (!items.some((p) => p.id === EXCEL_COURSE_PROGRAM_ID)) {
      items.push({
        id: EXCEL_COURSE_PROGRAM_ID,
        title: 'Excel Training Course (Beginner to Advanced · 8 Modules)',
        description:
          'Complete 2-week (14-day) hands-on Microsoft Excel Data Analyst course covering Excel Basics, Basic Formulas, Logical Functions, Lookup Functions, Data Cleaning, Conditional Functions, Pivot Tables & Data Analysis, and Executive Dashboard Development.',
        durationWeeks: 2,
        organizationName: 'DataCraft Analytics Academy',
        authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
        isActive: true,
      });
    }
    if (!items.some((p) => p.id === POWERBI_COURSE_PROGRAM_ID)) {
      items.push({
        id: POWERBI_COURSE_PROGRAM_ID,
        title: 'Power BI Training Course (Beginner to Advanced · 8 Modules)',
        description:
          'Complete 2-week (14-day) hands-on Microsoft Power BI Data Analyst course covering Data Import, Power Query, Star Schema Data Modeling, DAX Measures & Time Intelligence, Dashboard Visualization, and Power BI Service / RLS.',
        durationWeeks: 2,
        organizationName: 'DataCraft Analytics Academy',
        authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
        isActive: true,
      });
    }
    if (!items.some((p) => p.id === PYTHON_COURSE_PROGRAM_ID)) {
      items.push({
        id: PYTHON_COURSE_PROGRAM_ID,
        title: 'Python for Data Analytics (Beginner to Advanced · 8 Modules)',
        description:
          'Complete 2-week (14-day) hands-on Python Data Analyst course covering Python Foundations, NumPy Vectorization, Pandas DataFrames, Data Cleaning & Outliers, GroupBy & Merge, Matplotlib/Seaborn EDA, and Automated Pipelines.',
        durationWeeks: 2,
        organizationName: 'DataCraft Analytics Academy',
        authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
        isActive: true,
      });
    }
    if (!items.some((p) => p.id === SQL_COURSE_PROGRAM_ID)) {
      items.push({
        id: SQL_COURSE_PROGRAM_ID,
        title: 'SQL for Data Analytics (Beginner to Advanced · 8 Modules)',
        description:
          'Complete 2-week (14-day) hands-on SQL Data Analyst track covering Relational Schemas, WHERE & NULLs, GROUP BY & CASE, Multi-Table Joins, Subqueries & CTEs, Window Functions, Data QA, and Analytical Views.',
        durationWeeks: 2,
        organizationName: 'DataCraft Analytics Academy',
        authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
        isActive: true,
      });
    }
    if (!items.some((p) => p.id === STATISTICS_COURSE_PROGRAM_ID)) {
      items.push({
        id: STATISTICS_COURSE_PROGRAM_ID,
        title: 'Statistics for Data Analysts (Applied Inference · 8 Modules)',
        description:
          'Complete 2-week (14-day) hands-on Statistics track covering Descriptive Metrics, Tukey Outliers, Probability & Bayes, Normal Z-Scores, Confidence Intervals, A/B Hypothesis Testing, Pearson Correlation, and OLS Linear Regression.',
        durationWeeks: 2,
        organizationName: 'DataCraft Analytics Academy',
        authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
        isActive: true,
      });
    }
    if (!items.some((p) => p.id === TABLEAU_COURSE_PROGRAM_ID)) {
      items.push({
        id: TABLEAU_COURSE_PROGRAM_ID,
        title: 'Tableau Visual Analytics Track (Beginner to Advanced · 8 Modules)',
        description:
          'Complete 2-week (14-day) hands-on Tableau Data Analyst course covering Blue vs. Green Pills, Relationships, Dual-Axis Charts, Context Filters, FIXED/INCLUDE LODs, What-If Parameters, and Executive Stories.',
        durationWeeks: 2,
        organizationName: 'DataCraft Analytics Academy',
        authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
        isActive: true,
      });
    }
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'internship_programs');
  }
}

export async function saveProgram(
  program: Omit<InternshipProgram, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  const id = existingId || makeSafeId('prog');
  try {
    if (existingId) {
      await updateDoc(doc(db, 'internship_programs', id), {
        title: program.title.trim().slice(0, 160),
        description: program.description.trim().slice(0, 2000),
        durationWeeks: Number(program.durationWeeks),
        organizationName: program.organizationName.trim().slice(0, 160),
        authorizedSignatory: program.authorizedSignatory.trim().slice(0, 160),
        isActive: program.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'internship_programs', id), {
        title: program.title.trim().slice(0, 160),
        description: program.description.trim().slice(0, 2000),
        durationWeeks: Number(program.durationWeeks),
        organizationName: program.organizationName.trim().slice(0, 160),
        authorizedSignatory: program.authorizedSignatory.trim().slice(0, 160),
        isActive: program.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `internship_programs/${id}`);
  }
}

// --- Syllabus: Modules, Lessons, Resources, Progress ---

export async function fetchModules(isAdmin: boolean): Promise<SyllabusModule[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'modules'), limit(150))
      : query(collection(db, 'modules'), where('isPublished', '==', true), limit(150));
    const snap = await getDocs(q);
    const items = preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SyllabusModule, 'id'>) })),
      (id) => id.startsWith('mod_m'),
      (id) => id.startsWith('mod_week_')
    );
    if (!items.some((m) => m.id.startsWith('excel_mod_'))) {
      for (const em of EXCEL_COURSE_MODULES) {
        items.push({
          id: em.id,
          programId: em.programId,
          weekNumber: em.weekNumber,
          title: em.title,
          description: em.description,
          objectives: em.objectives,
          practicalExercise: em.practicalExercise,
          orderIndex: em.orderIndex,
          isPublished: em.isPublished,
        });
      }
    }
    if (!items.some((m) => m.id.startsWith('pbi_mod_'))) {
      for (const pm of POWERBI_COURSE_MODULES) {
        items.push({
          id: pm.id,
          programId: pm.programId,
          weekNumber: pm.weekNumber,
          title: pm.title,
          description: pm.description,
          objectives: pm.objectives,
          practicalExercise: pm.practicalExercise,
          orderIndex: pm.orderIndex,
          isPublished: pm.isPublished,
        });
      }
    }
    if (!items.some((m) => m.id.startsWith('py_mod_'))) {
      for (const pym of PYTHON_COURSE_MODULES) {
        items.push({
          id: pym.id,
          programId: pym.programId,
          weekNumber: pym.weekNumber,
          title: pym.title,
          description: pym.description,
          objectives: pym.objectives,
          practicalExercise: pym.practicalExercise,
          orderIndex: pym.orderIndex,
          isPublished: pym.isPublished,
        });
      }
    }
    if (!items.some((m) => m.id.startsWith('sql_mod_'))) {
      for (const sm of SQL_COURSE_MODULES) {
        items.push({
          id: sm.id,
          programId: sm.programId,
          weekNumber: sm.weekNumber,
          title: sm.title,
          description: sm.description,
          objectives: sm.objectives,
          practicalExercise: sm.practicalExercise,
          orderIndex: sm.orderIndex,
          isPublished: sm.isPublished,
        });
      }
    }
    if (!items.some((m) => m.id.startsWith('stats_mod_'))) {
      for (const stm of STATISTICS_COURSE_MODULES) {
        items.push({
          id: stm.id,
          programId: stm.programId,
          weekNumber: stm.weekNumber,
          title: stm.title,
          description: stm.description,
          objectives: stm.objectives,
          practicalExercise: stm.practicalExercise,
          orderIndex: stm.orderIndex,
          isPublished: stm.isPublished,
        });
      }
    }
    if (!items.some((m) => m.id.startsWith('tab_mod_'))) {
      for (const tm of TABLEAU_COURSE_MODULES) {
        items.push({
          id: tm.id,
          programId: tm.programId,
          weekNumber: tm.weekNumber,
          title: tm.title,
          description: tm.description,
          objectives: tm.objectives,
          practicalExercise: tm.practicalExercise,
          orderIndex: tm.orderIndex,
          isPublished: tm.isPublished,
        });
      }
    }
    return items.sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'modules');
  }
}

export async function saveModule(
  mod: Omit<SyllabusModule, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('mod');
  try {
    const clean = {
      programId: mod.programId || DEFAULT_PROGRAM_ID,
      weekNumber: Number(mod.weekNumber),
      title: mod.title.trim().slice(0, 180),
      description: mod.description.trim().slice(0, 2500),
      objectives: mod.objectives.map((o) => o.trim()).filter(Boolean).slice(0, 20),
      practicalExercise: mod.practicalExercise.trim().slice(0, 2500),
      orderIndex: Number(mod.orderIndex),
      isPublished: Boolean(mod.isPublished),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, 'modules', id);
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, clean);
      } else {
        await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
      }
    } else {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `modules/${id}`);
  }
}

export async function deleteModule(moduleId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'modules', moduleId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `modules/${moduleId}`);
  }
}

export async function fetchLessons(isAdmin: boolean): Promise<Lesson[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'lessons'), limit(500))
      : query(collection(db, 'lessons'), where('isPublished', '==', true), limit(500));
    const snap = await getDocs(q);
    const items = preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Lesson, 'id'>) })),
      (id) => id.startsWith('les_m'),
      (id) => id.startsWith('les_w')
    );
    if (items.some((l) => l.id.startsWith('les_m'))) {
      const existingIds = new Set(items.map((l) => l.id));
      for (const expanded of CORE_SUBJECT_LESSONS) {
        if (!existingIds.has(expanded.id)) {
          items.push({
            id: expanded.id,
            moduleId: expanded.moduleId,
            weekNumber: expanded.weekNumber,
            title: expanded.title,
            summary: expanded.summary,
            content: expanded.content,
            videoUrl: '',
            durationMinutes: expanded.durationMinutes,
            orderIndex: expanded.orderIndex,
            isPublished: true,
          });
        }
      }
    }
    if (!items.some((l) => l.id.startsWith('excel_les_'))) {
      for (const el of EXCEL_COURSE_LESSONS) {
        items.push({ ...el });
      }
    }
    if (!items.some((l) => l.id.startsWith('pbi_les_'))) {
      for (const pl of POWERBI_COURSE_LESSONS) {
        items.push({ ...pl });
      }
    }
    if (!items.some((l) => l.id.startsWith('py_les_'))) {
      for (const pyl of PYTHON_COURSE_LESSONS) {
        items.push({ ...pyl });
      }
    }
    if (!items.some((l) => l.id.startsWith('sql_les_'))) {
      for (const sl of SQL_COURSE_LESSONS) {
        items.push({ ...sl });
      }
    }
    if (!items.some((l) => l.id.startsWith('stats_les_'))) {
      for (const stl of STATISTICS_COURSE_LESSONS) {
        items.push({ ...stl });
      }
    }
    if (!items.some((l) => l.id.startsWith('tab_les_'))) {
      for (const tl of TABLEAU_COURSE_LESSONS) {
        items.push({ ...tl });
      }
    }
    return items.sort((a, b) => a.weekNumber - b.weekNumber || a.orderIndex - b.orderIndex);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'lessons');
  }
}

export async function saveLesson(
  les: Omit<Lesson, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('les');
  try {
    const clean = {
      moduleId: les.moduleId,
      weekNumber: Number(les.weekNumber),
      title: les.title.trim().slice(0, 180),
      summary: les.summary.trim().slice(0, 1000),
      content: les.content.trim().slice(0, 15000),
      videoUrl: les.videoUrl.trim().slice(0, 500),
      durationMinutes: Number(les.durationMinutes) || 30,
      orderIndex: Number(les.orderIndex) || 1,
      isPublished: Boolean(les.isPublished),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, 'lessons', id);
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, clean);
      } else {
        await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
      }
    } else {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `lessons/${id}`);
  }
}

export async function deleteLesson(lessonId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'lessons', lessonId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `lessons/${lessonId}`);
  }
}

export async function fetchLessonResources(isAdmin: boolean): Promise<LessonResource[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'lesson_resources'), limit(500))
      : query(collection(db, 'lesson_resources'), where('isPublished', '==', true), limit(500));
    const snap = await getDocs(q);
    const items = preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonResource, 'id'>) })),
      (id) => id.startsWith('res_m'),
      (id) => id.startsWith('res_w')
    );
    if (!items.some((r) => r.id.startsWith('excel_res_'))) {
      for (const er of EXCEL_COURSE_RESOURCES) {
        items.push({ ...er });
      }
    }
    if (!items.some((r) => r.id.startsWith('pbi_res_'))) {
      for (const pr of POWERBI_COURSE_RESOURCES) {
        items.push({ ...pr });
      }
    }
    if (!items.some((r) => r.id.startsWith('py_res_'))) {
      for (const pyr of PYTHON_COURSE_RESOURCES) {
        items.push({ ...pyr });
      }
    }
    if (!items.some((r) => r.id.startsWith('sql_res_'))) {
      for (const sr of SQL_COURSE_RESOURCES) {
        items.push({ ...sr });
      }
    }
    if (!items.some((r) => r.id.startsWith('stats_res_'))) {
      for (const str of STATISTICS_COURSE_RESOURCES) {
        items.push({ ...str });
      }
    }
    if (!items.some((r) => r.id.startsWith('tab_res_'))) {
      for (const tr of TABLEAU_COURSE_RESOURCES) {
        items.push({ ...tr });
      }
    }
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'lesson_resources');
  }
}

export async function createLessonResource(
  res: Omit<LessonResource, 'id' | 'createdAt'>
): Promise<string> {
  const id = makeSafeId('res');
  try {
    await setDoc(doc(db, 'lesson_resources', id), {
      lessonId: res.lessonId || '',
      moduleId: res.moduleId,
      title: res.title.trim().slice(0, 180),
      resourceType: res.resourceType,
      fileUrl: res.fileUrl.trim().slice(0, 600),
      fileName: res.fileName.trim().slice(0, 200),
      isPublished: Boolean(res.isPublished),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `lesson_resources/${id}`);
  }
}

export async function deleteLessonResource(resourceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'lesson_resources', resourceId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `lesson_resources/${resourceId}`);
  }
}

export async function fetchLessonProgress(studentUid: string, isAdmin: boolean): Promise<LessonProgress[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'lesson_progress'), limit(500))
      : query(collection(db, 'lesson_progress'), where('studentUid', '==', studentUid), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonProgress, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'lesson_progress');
  }
}

export async function toggleLessonCompletion(
  studentUid: string,
  lessonId: string,
  moduleId: string,
  completed: boolean
): Promise<void> {
  const id = `${studentUid}_${lessonId}`;
  try {
    const ref = doc(db, 'lesson_progress', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        completed,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        studentUid,
        lessonId,
        moduleId,
        completed,
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `lesson_progress/${id}`);
  }
}

// --- Assignments & Submissions & Evaluations ---

export async function fetchAssignments(studentUid: string, isAdmin: boolean): Promise<Assignment[]> {
  try {
    if (isAdmin) {
      const snap = await getDocs(query(collection(db, 'assignments'), limit(200)));
      const items = preferV2Records(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Assignment, 'id'>) })),
        (id) => id.startsWith('asgn_v2_'),
        (id) => /^asgn_0\d_/.test(id)
      );
      if (!items.some((a) => a.id.startsWith('excel_asgn_'))) {
        items.push(...EXCEL_COURSE_ASSIGNMENTS);
      }
      if (!items.some((a) => a.id.startsWith('pbi_asgn_'))) {
        items.push(...POWERBI_COURSE_ASSIGNMENTS);
      }
      if (!items.some((a) => a.id.startsWith('py_asgn_'))) {
        items.push(...PYTHON_COURSE_ASSIGNMENTS);
      }
      if (!items.some((a) => a.id.startsWith('sql_asgn_'))) {
        items.push(...SQL_COURSE_ASSIGNMENTS);
      }
      if (!items.some((a) => a.id.startsWith('stats_asgn_'))) {
        items.push(...STATISTICS_COURSE_ASSIGNMENTS);
      }
      if (!items.some((a) => a.id.startsWith('tab_asgn_'))) {
        items.push(...TABLEAU_COURSE_ASSIGNMENTS);
      }
      return items.sort((a, b) => a.weekNumber - b.weekNumber);
    }

    const [allSnap, targetedSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'assignments'),
          where('isPublished', '==', true),
          where('assignedToAll', '==', true),
          limit(200)
        )
      ),
      getDocs(
        query(
          collection(db, 'assignments'),
          where('isPublished', '==', true),
          where('assignedStudentUids', 'array-contains', studentUid),
          limit(200)
        )
      ),
    ]);

    const map = new Map<string, Assignment>();
    allSnap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as Omit<Assignment, 'id'>) }));
    targetedSnap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as Omit<Assignment, 'id'>) }));
    const items = preferV2Records(
      Array.from(map.values()),
      (id) => id.startsWith('asgn_v2_'),
      (id) => /^asgn_0\d_/.test(id)
    );
    if (!items.some((a) => a.id.startsWith('excel_asgn_'))) {
      items.push(...EXCEL_COURSE_ASSIGNMENTS);
    }
    if (!items.some((a) => a.id.startsWith('pbi_asgn_'))) {
      items.push(...POWERBI_COURSE_ASSIGNMENTS);
    }
    if (!items.some((a) => a.id.startsWith('py_asgn_'))) {
      items.push(...PYTHON_COURSE_ASSIGNMENTS);
    }
    if (!items.some((a) => a.id.startsWith('sql_asgn_'))) {
      items.push(...SQL_COURSE_ASSIGNMENTS);
    }
    if (!items.some((a) => a.id.startsWith('stats_asgn_'))) {
      items.push(...STATISTICS_COURSE_ASSIGNMENTS);
    }
    if (!items.some((a) => a.id.startsWith('tab_asgn_'))) {
      items.push(...TABLEAU_COURSE_ASSIGNMENTS);
    }
    return items.sort((a, b) => a.weekNumber - b.weekNumber);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'assignments');
  }
}

export async function saveAssignment(
  asgn: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('asgn');
  try {
    const clean = {
      title: asgn.title.trim().slice(0, 180),
      instructions: asgn.instructions.trim().slice(0, 6000),
      moduleId: asgn.moduleId,
      weekNumber: Number(asgn.weekNumber),
      dueDate: asgn.dueDate.trim().slice(0, 40),
      maxMarks: Number(asgn.maxMarks) || 100,
      tasks: asgn.tasks.map((t) => t.trim()).filter(Boolean).slice(0, 25),
      submissionsEnabled: Boolean(asgn.submissionsEnabled),
      assignedToAll: Boolean(asgn.assignedToAll),
      assignedStudentUids: asgn.assignedStudentUids.slice(0, 200),
      isPublished: Boolean(asgn.isPublished),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, 'assignments', id);
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, clean);
      } else {
        await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
      }
    } else {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `assignments/${id}`);
  }
}

export async function deleteAssignment(assignmentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'assignments', assignmentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `assignments/${assignmentId}`);
  }
}

export async function fetchAssignmentFiles(isAdmin: boolean): Promise<AssignmentFile[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'assignment_files'), limit(350))
      : query(collection(db, 'assignment_files'), where('isPublished', '==', true), limit(350));
    const snap = await getDocs(q);
    const items = preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssignmentFile, 'id'>) })),
      (id) => id.startsWith('asgn_v2_'),
      (id) => /^asgn_0\d_/.test(id)
    );
    if (!items.some((af) => af.id.startsWith('excel_af_'))) {
      items.push(...EXCEL_COURSE_ASSIGNMENT_FILES);
    }
    if (!items.some((af) => af.id.startsWith('pbi_af_'))) {
      items.push(...POWERBI_COURSE_ASSIGNMENT_FILES);
    }
    if (!items.some((af) => af.id.startsWith('py_af_'))) {
      items.push(...PYTHON_COURSE_ASSIGNMENT_FILES);
    }
    if (!items.some((af) => af.id.startsWith('sql_af_'))) {
      items.push(...SQL_COURSE_ASSIGNMENT_FILES);
    }
    if (!items.some((af) => af.id.startsWith('stats_af_'))) {
      items.push(...STATISTICS_COURSE_ASSIGNMENT_FILES);
    }
    if (!items.some((af) => af.id.startsWith('tab_af_'))) {
      items.push(...TABLEAU_COURSE_ASSIGNMENT_FILES);
    }
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'assignment_files');
  }
}

export async function createAssignmentFile(
  file: Omit<AssignmentFile, 'id' | 'createdAt'>
): Promise<string> {
  const id = makeSafeId('af');
  try {
    await setDoc(doc(db, 'assignment_files', id), {
      assignmentId: file.assignmentId,
      title: file.title.trim().slice(0, 180),
      fileName: file.fileName.trim().slice(0, 200),
      fileType: file.fileType.trim().slice(0, 80),
      fileUrl: file.fileUrl.trim().slice(0, 600),
      fileSize: Number(file.fileSize) || 0,
      isPublished: true,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `assignment_files/${id}`);
  }
}

export async function fetchAssignmentSubmissions(
  studentUid: string,
  isAdmin: boolean
): Promise<AssignmentSubmission[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'assignment_submissions'), limit(300))
      : query(collection(db, 'assignment_submissions'), where('studentUid', '==', studentUid), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssignmentSubmission, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'assignment_submissions');
  }
}

export async function submitAssignmentWork(params: {
  assignmentId: string;
  studentUid: string;
  studentName: string;
  status: 'In Progress' | 'Submitted';
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  notes: string;
}): Promise<string> {
  const id = `${params.assignmentId}_${params.studentUid}`;
  try {
    const ref = doc(db, 'assignment_submissions', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: params.status,
        fileName: params.fileName.slice(0, 200),
        fileUrl: params.fileUrl.slice(0, 600),
        fileType: params.fileType.slice(0, 80),
        fileSize: Number(params.fileSize) || 0,
        notes: params.notes.trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        assignmentId: params.assignmentId,
        studentUid: params.studentUid,
        studentName: params.studentName.trim().slice(0, 120),
        status: params.status,
        fileName: params.fileName.slice(0, 200),
        fileUrl: params.fileUrl.slice(0, 600),
        fileType: params.fileType.slice(0, 80),
        fileSize: Number(params.fileSize) || 0,
        notes: params.notes.trim().slice(0, 2000),
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `assignment_submissions/${id}`);
  }
}

export async function fetchEvaluations(studentUid: string, isAdmin: boolean): Promise<Evaluation[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'evaluations'), limit(300))
      : query(collection(db, 'evaluations'), where('studentUid', '==', studentUid), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Evaluation, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'evaluations');
  }
}

export async function adminEvaluateSubmission(params: {
  targetType: 'assignment' | 'project';
  targetId: string;
  submissionId: string;
  studentUid: string;
  marks: number;
  maxMarks: number;
  feedback: string;
  decision: 'Evaluated' | 'Resubmission Required';
  evaluatorUid: string;
}): Promise<void> {
  const evalId = `eval_${params.submissionId}`;
  try {
    const evalRef = doc(db, 'evaluations', evalId);
    const existingEval = await getDoc(evalRef);
    if (existingEval.exists()) {
      await updateDoc(evalRef, {
        marks: Number(params.marks),
        maxMarks: Number(params.maxMarks),
        feedback: params.feedback.trim().slice(0, 3000),
        decision: params.decision,
        evaluatorUid: params.evaluatorUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(evalRef, {
        targetType: params.targetType,
        targetId: params.targetId,
        submissionId: params.submissionId,
        studentUid: params.studentUid,
        marks: Number(params.marks),
        maxMarks: Number(params.maxMarks),
        feedback: params.feedback.trim().slice(0, 3000),
        decision: params.decision,
        evaluatorUid: params.evaluatorUid,
        evaluatedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const subCol = params.targetType === 'assignment' ? 'assignment_submissions' : 'project_submissions';
    await updateDoc(doc(db, subCol, params.submissionId), {
      status: params.decision,
      updatedAt: serverTimestamp(),
    });

    if (params.targetType === 'assignment') {
      await refreshStudentLeaderboardScoresFromAdmin(params.studentUid);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `evaluations/${evalId}`);
  }
}

// --- Leaderboard ---

export function computeLeaderboardScore(entry: Pick<LeaderboardEntry, 'completedLessons' | 'totalAssignmentMarks'>): number {
  return Math.round(entry.completedLessons * 10 + entry.totalAssignmentMarks);
}

export async function fetchLeaderboard(isAdmin: boolean): Promise<LeaderboardEntry[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'leaderboard'), limit(150))
      : query(collection(db, 'leaderboard'), where('isActive', '==', true), limit(150));
    const snap = await getDocs(q);
    const entries = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LeaderboardEntry, 'id'>),
    }));
    return entries.sort((a, b) => {
      const scoreDiff = computeLeaderboardScore(b) - computeLeaderboardScore(a);
      if (scoreDiff !== 0) return scoreDiff;
      if (b.avgAssignmentScore !== a.avgAssignmentScore) {
        return b.avgAssignmentScore - a.avgAssignmentScore;
      }
      if (b.completedLessons !== a.completedLessons) {
        return b.completedLessons - a.completedLessons;
      }
      return a.displayName.localeCompare(b.displayName);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'leaderboard');
  }
}

export async function syncOwnLeaderboardLessons(params: {
  studentUid: string;
  displayName: string;
  completedLessons: number;
  emailVerified: boolean;
}): Promise<void> {
  if (!params.emailVerified) return;
  const cleanName = normalizeBoundedString(params.displayName, 2, 120, 'Intern Candidate');
  const safeCompleted = Math.max(0, Math.min(1000, Math.round(params.completedLessons)));
  const path = `leaderboard/${params.studentUid}`;
  try {
    const ref = doc(db, 'leaderboard', params.studentUid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as Omit<LeaderboardEntry, 'id'>;
      if (existing.displayName === cleanName && existing.completedLessons === safeCompleted) {
        return;
      }
      await updateDoc(ref, {
        displayName: cleanName,
        completedLessons: safeCompleted,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        studentUid: params.studentUid,
        displayName: cleanName,
        completedLessons: safeCompleted,
        evaluatedAssignments: 0,
        totalAssignmentMarks: 0,
        avgAssignmentScore: 0,
        isActive: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function refreshStudentLeaderboardScoresFromAdmin(studentUid: string): Promise<void> {
  const path = `leaderboard/${studentUid}`;
  try {
    const [profileSnap, lpSnap, evalSnap] = await Promise.all([
      getDoc(doc(db, 'profiles', studentUid)),
      getDocs(
        query(
          collection(db, 'lesson_progress'),
          where('studentUid', '==', studentUid),
          limit(500)
        )
      ),
      getDocs(
        query(
          collection(db, 'evaluations'),
          where('studentUid', '==', studentUid),
          limit(200)
        )
      ),
    ]);

    const profileData = profileSnap.exists()
      ? (profileSnap.data() as Omit<UserProfile, 'id'>)
      : null;
    const displayName = normalizeBoundedString(
      profileData?.fullName,
      2,
      120,
      'Intern Candidate'
    );
    const isActive = profileData ? profileData.internshipStatus !== 'Suspended' : true;
    const completedLessons = Math.min(
      1000,
      lpSnap.docs.filter((d) => Boolean(d.data()?.completed)).length
    );

    const assignmentEvals = evalSnap.docs
      .map((d) => d.data() as Omit<Evaluation, 'id'>)
      .filter((e) => e.targetType === 'assignment');
    const evaluatedAssignments = Math.min(500, assignmentEvals.length);
    const totalAssignmentMarks = Math.min(
      100000,
      Math.round(assignmentEvals.reduce((acc, e) => acc + (Number(e.marks) || 0), 0))
    );
    const avgAssignmentScore =
      assignmentEvals.length > 0
        ? Math.min(
            100,
            Math.max(
              0,
              Math.round(
                assignmentEvals.reduce(
                  (acc, e) => acc + (e.maxMarks > 0 ? (e.marks / e.maxMarks) * 100 : 0),
                  0
                ) / assignmentEvals.length
              )
            )
          )
        : 0;

    await setDoc(doc(db, 'leaderboard', studentUid), {
      studentUid,
      displayName,
      completedLessons,
      evaluatedAssignments,
      totalAssignmentMarks,
      avgAssignmentScore,
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncCohortLeaderboardFromAdmin(params: {
  students: UserProfile[];
  lessonProgress: LessonProgress[];
  evaluations: Evaluation[];
  existingEntries: LeaderboardEntry[];
}): Promise<LeaderboardEntry[]> {
  const existingMap = new Map(params.existingEntries.map((e) => [e.studentUid, e]));
  const updatedList: LeaderboardEntry[] = [];

  for (const stu of params.students) {
    const uid = stu.uid;
    const displayName = normalizeBoundedString(stu.fullName, 2, 120, 'Intern Candidate');
    const isActive = stu.internshipStatus !== 'Suspended';
    const completedLessons = Math.min(
      1000,
      params.lessonProgress.filter((lp) => lp.studentUid === uid && lp.completed).length
    );
    const asgnEvals = params.evaluations.filter(
      (e) => e.studentUid === uid && e.targetType === 'assignment'
    );
    const evaluatedAssignments = Math.min(500, asgnEvals.length);
    const totalAssignmentMarks = Math.min(
      100000,
      Math.round(asgnEvals.reduce((acc, e) => acc + (Number(e.marks) || 0), 0))
    );
    const avgAssignmentScore =
      asgnEvals.length > 0
        ? Math.min(
            100,
            Math.max(
              0,
              Math.round(
                asgnEvals.reduce(
                  (acc, e) => acc + (e.maxMarks > 0 ? (e.marks / e.maxMarks) * 100 : 0),
                  0
                ) / asgnEvals.length
              )
            )
          )
        : 0;

    const prev = existingMap.get(uid);
    const changed =
      !prev ||
      prev.displayName !== displayName ||
      prev.completedLessons !== completedLessons ||
      prev.evaluatedAssignments !== evaluatedAssignments ||
      prev.totalAssignmentMarks !== totalAssignmentMarks ||
      prev.avgAssignmentScore !== avgAssignmentScore ||
      prev.isActive !== isActive;

    const payload = {
      studentUid: uid,
      displayName,
      completedLessons,
      evaluatedAssignments,
      totalAssignmentMarks,
      avgAssignmentScore,
      isActive,
    };

    if (changed) {
      try {
        await setDoc(doc(db, 'leaderboard', uid), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking cohort sync
      }
    }

    updatedList.push({ id: uid, ...payload });
  }

  return updatedList.sort((a, b) => {
    const scoreDiff = computeLeaderboardScore(b) - computeLeaderboardScore(a);
    if (scoreDiff !== 0) return scoreDiff;
    if (b.avgAssignmentScore !== a.avgAssignmentScore) {
      return b.avgAssignmentScore - a.avgAssignmentScore;
    }
    return b.completedLessons - a.completedLessons;
  });
}

// --- Projects & Submissions ---

export async function fetchProjects(isAdmin: boolean): Promise<Project[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'projects'), limit(200))
      : query(collection(db, 'projects'), where('isPublished', '==', true), limit(200));
    const snap = await getDocs(q);
    const items = preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Project, 'id'>) })),
      (id) => id.startsWith('proj_v2_'),
      (id) => /^proj_0[1-3]_/.test(id)
    );
    if (!items.some((p) => p.id.startsWith('proj_excel_'))) {
      items.push(...EXCEL_COURSE_PROJECTS);
    }
    if (!items.some((p) => p.id.startsWith('proj_pbi_'))) {
      items.push(...POWERBI_COURSE_PROJECTS);
    }
    if (!items.some((p) => p.id.startsWith('proj_py_'))) {
      items.push(...PYTHON_COURSE_PROJECTS);
    }
    if (!items.some((p) => p.id.startsWith('proj_sql_'))) {
      items.push(...SQL_COURSE_PROJECTS);
    }
    if (!items.some((p) => p.id.startsWith('proj_stats_'))) {
      items.push(...STATISTICS_COURSE_PROJECTS);
    }
    if (!items.some((p) => p.id.startsWith('proj_tab_'))) {
      items.push(...TABLEAU_COURSE_PROJECTS);
    }
    return items.sort((a, b) => a.id.localeCompare(b.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }
}

export async function saveProject(
  proj: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('proj');
  try {
    const clean = {
      title: proj.title.trim().slice(0, 180),
      description: proj.description.trim().slice(0, 3000),
      tools: proj.tools.map((t) => t.trim()).filter(Boolean).slice(0, 12),
      deliverables: proj.deliverables.map((d) => d.trim()).filter(Boolean).slice(0, 20),
      datasetUrl: proj.datasetUrl.trim().slice(0, 600),
      datasetName: proj.datasetName.trim().slice(0, 200),
      dueDate: proj.dueDate.trim().slice(0, 40),
      maxMarks: Number(proj.maxMarks) || 150,
      isPublished: Boolean(proj.isPublished),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, 'projects', id);
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, clean);
      } else {
        await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
      }
    } else {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `projects/${id}`);
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `projects/${projectId}`);
  }
}

export async function fetchProjectSubmissions(
  studentUid: string,
  isAdmin: boolean
): Promise<ProjectSubmission[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'project_submissions'), limit(300))
      : query(collection(db, 'project_submissions'), where('studentUid', '==', studentUid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectSubmission, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'project_submissions');
  }
}

export async function submitProjectWork(params: {
  projectId: string;
  studentUid: string;
  studentName: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  repoOrDashboardUrl: string;
  notes: string;
}): Promise<string> {
  const id = `${params.projectId}_${params.studentUid}`;
  try {
    const ref = doc(db, 'project_submissions', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: 'Submitted',
        fileName: params.fileName.slice(0, 200),
        fileUrl: params.fileUrl.slice(0, 600),
        fileType: params.fileType.slice(0, 80),
        repoOrDashboardUrl: params.repoOrDashboardUrl.trim().slice(0, 500),
        notes: params.notes.trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        projectId: params.projectId,
        studentUid: params.studentUid,
        studentName: params.studentName.trim().slice(0, 120),
        status: 'Submitted',
        fileName: params.fileName.slice(0, 200),
        fileUrl: params.fileUrl.slice(0, 600),
        fileType: params.fileType.slice(0, 80),
        repoOrDashboardUrl: params.repoOrDashboardUrl.trim().slice(0, 500),
        notes: params.notes.trim().slice(0, 2000),
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `project_submissions/${id}`);
  }
}

// --- Quizzes, Questions, Attempts ---

export async function fetchQuizzes(isAdmin: boolean): Promise<Quiz[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'quizzes'), limit(200))
      : query(collection(db, 'quizzes'), where('isPublished', '==', true), limit(200));
    const snap = await getDocs(q);
    const items = preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Quiz, 'id'>) })),
      (id) => id.startsWith('quiz_v2_'),
      (id) => /^quiz_0[1-3]_/.test(id)
    );
    if (!items.some((qz) => qz.id.startsWith('excel_quiz_'))) {
      items.push(...EXCEL_COURSE_QUIZZES);
    }
    if (!items.some((qz) => qz.id.startsWith('pbi_quiz_'))) {
      items.push(...POWERBI_COURSE_QUIZZES);
    }
    if (!items.some((qz) => qz.id.startsWith('py_quiz_'))) {
      items.push(...PYTHON_COURSE_QUIZZES);
    }
    if (!items.some((qz) => qz.id.startsWith('sql_quiz_'))) {
      items.push(...SQL_COURSE_QUIZZES);
    }
    if (!items.some((qz) => qz.id.startsWith('stats_quiz_'))) {
      items.push(...STATISTICS_COURSE_QUIZZES);
    }
    if (!items.some((qz) => qz.id.startsWith('tab_quiz_'))) {
      items.push(...TABLEAU_COURSE_QUIZZES);
    }
    return items.sort((a, b) => a.weekNumber - b.weekNumber);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'quizzes');
  }
}

export async function saveQuiz(
  quiz: Omit<Quiz, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('quiz');
  try {
    const clean = {
      title: quiz.title.trim().slice(0, 180),
      description: quiz.description.trim().slice(0, 1500),
      weekNumber: Number(quiz.weekNumber) || 1,
      moduleId: quiz.moduleId || '',
      durationMinutes: Number(quiz.durationMinutes) || 15,
      passingPercentage: Number(quiz.passingPercentage) || 70,
      isPublished: Boolean(quiz.isPublished),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, 'quizzes', id);
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, clean);
      } else {
        await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
      }
    } else {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `quizzes/${id}`);
  }
}

export async function deleteQuiz(quizId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'quizzes', quizId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `quizzes/${quizId}`);
  }
}

export async function fetchQuizQuestions(isAdmin: boolean): Promise<QuizQuestion[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'quiz_questions'), limit(600))
      : query(collection(db, 'quiz_questions'), where('isPublished', '==', true), limit(600));
    const snap = await getDocs(q);
    const items = preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizQuestion, 'id'>) })),
      (id) => id.startsWith('qq_v2_'),
      (id) => /^q_0[1-3]_/.test(id)
    );
    if (!items.some((qq) => qq.id.startsWith('excel_qq_'))) {
      items.push(...EXCEL_COURSE_QUESTIONS);
    }
    if (!items.some((qq) => qq.id.startsWith('pbi_qq_'))) {
      items.push(...POWERBI_COURSE_QUESTIONS);
    }
    if (!items.some((qq) => qq.id.startsWith('py_qq_'))) {
      items.push(...PYTHON_COURSE_QUESTIONS);
    }
    if (!items.some((qq) => qq.id.startsWith('sql_qq_'))) {
      items.push(...SQL_COURSE_QUESTIONS);
    }
    if (!items.some((qq) => qq.id.startsWith('stats_qq_'))) {
      items.push(...STATISTICS_COURSE_QUESTIONS);
    }
    if (!items.some((qq) => qq.id.startsWith('tab_qq_'))) {
      items.push(...TABLEAU_COURSE_QUESTIONS);
    }
    return items.sort((a, b) => a.orderIndex - b.orderIndex);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'quiz_questions');
  }
}

export async function saveQuizQuestion(
  qq: Omit<QuizQuestion, 'id' | 'createdAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('qq');
  try {
    const clean = {
      quizId: qq.quizId,
      questionType: qq.questionType,
      prompt: qq.prompt.trim().slice(0, 1500),
      options: qq.options.map((o) => o.trim()).filter(Boolean).slice(0, 6),
      correctIndex: Number(qq.correctIndex),
      explanation: qq.explanation.trim().slice(0, 1500),
      points: Number(qq.points) || 10,
      orderIndex: Number(qq.orderIndex) || 1,
      isPublished: Boolean(qq.isPublished),
    };
    const ref = doc(db, 'quiz_questions', id);
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, clean);
      } else {
        await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
      }
    } else {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `quiz_questions/${id}`);
  }
}

export async function deleteQuizQuestion(questionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'quiz_questions', questionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `quiz_questions/${questionId}`);
  }
}

export async function fetchQuizAttempts(studentUid: string, isAdmin: boolean): Promise<QuizAttempt[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'quiz_attempts'), limit(300))
      : query(collection(db, 'quiz_attempts'), where('studentUid', '==', studentUid), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizAttempt, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'quiz_attempts');
  }
}

export async function submitQuizAttempt(params: {
  quizId: string;
  quizTitle: string;
  studentUid: string;
  studentName: string;
  answers: number[];
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  timeSpentSeconds: number;
}): Promise<string> {
  const id = makeSafeId('qa');
  try {
    await setDoc(doc(db, 'quiz_attempts', id), {
      quizId: params.quizId,
      quizTitle: params.quizTitle.slice(0, 180),
      studentUid: params.studentUid,
      studentName: params.studentName.slice(0, 120),
      answers: params.answers.slice(0, 100),
      score: Number(params.score),
      totalPoints: Number(params.totalPoints),
      percentage: Number(params.percentage),
      passed: Boolean(params.passed),
      timeSpentSeconds: Number(params.timeSpentSeconds),
      completedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `quiz_attempts/${id}`);
  }
}

// --- Announcements ---

export async function fetchAnnouncements(isAdmin: boolean): Promise<Announcement[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'announcements'), limit(100))
      : query(collection(db, 'announcements'), where('isPublished', '==', true), limit(100));
    const snap = await getDocs(q);
    return preferV2Records(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) })),
      (id) => id.startsWith('ann_v2_'),
      (id) => /^ann_0[1-3]_/.test(id)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'announcements');
  }
}

export async function saveAnnouncement(
  ann: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSafeId('ann');
  try {
    if (existingId) {
      await updateDoc(doc(db, 'announcements', id), {
        title: ann.title.trim().slice(0, 180),
        body: ann.body.trim().slice(0, 3000),
        category: ann.category,
        isPinned: Boolean(ann.isPinned),
        isPublished: Boolean(ann.isPublished),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'announcements', id), {
        title: ann.title.trim().slice(0, 180),
        body: ann.body.trim().slice(0, 3000),
        category: ann.category,
        isPinned: Boolean(ann.isPinned),
        isPublished: Boolean(ann.isPublished),
        authorUid: ann.authorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `announcements/${id}`);
  }
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', announcementId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `announcements/${announcementId}`);
  }
}

// --- Certificates ---

export async function fetchCertificates(studentUid: string, isAdmin: boolean): Promise<Certificate[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'certificates'), limit(200))
      : query(collection(db, 'certificates'), where('studentUid', '==', studentUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Certificate, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'certificates');
  }
}

export async function verifyCertificateById(certificateId: string): Promise<Certificate | null> {
  const cleanId = certificateId.trim();
  if (!cleanId || !/^[a-zA-Z0-9_\-]+$/.test(cleanId)) return null;
  try {
    const snap = await getDoc(doc(db, 'certificates', cleanId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Certificate, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `certificates/${cleanId}`);
  }
}

export async function issueCertificate(params: {
  certificateId: string;
  studentUid: string;
  studentName: string;
  internshipTitle: string;
  duration: string;
  completionDate: string;
  organizationName: string;
  authorizedSignatory: string;
  verificationUrl: string;
  issuedByUid: string;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'certificates', params.certificateId), {
      certificateId: params.certificateId,
      studentUid: params.studentUid,
      studentName: params.studentName.trim().slice(0, 120),
      internshipTitle: params.internshipTitle.trim().slice(0, 180),
      duration: params.duration.trim().slice(0, 80),
      completionDate: params.completionDate.trim().slice(0, 40),
      organizationName: params.organizationName.trim().slice(0, 160),
      authorizedSignatory: params.authorizedSignatory.trim().slice(0, 160),
      verificationUrl: params.verificationUrl.trim().slice(0, 500),
      status: 'Issued',
      issuedByUid: params.issuedByUid,
      issuedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'profiles', params.studentUid), {
      internshipStatus: 'Completed',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `certificates/${params.certificateId}`);
  }
}

export async function updateCertificateStatus(
  certificateId: string,
  status: 'Issued' | 'Revoked'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'certificates', certificateId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `certificates/${certificateId}`);
  }
}
