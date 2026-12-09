import type {
  Announcement,
  Assignment,
  AssignmentFile,
  InternshipProgram,
  Lesson,
  LessonResource,
  Project,
  Quiz,
  QuizQuestion,
  SyllabusModule,
} from '../types/portal.ts';
import { DETAILED_LESSONS } from './detailedSyllabus.ts';
import { CORE_SUBJECT_LESSONS } from './coreSubjectsSyllabus.ts';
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
} from './excelCourseData.ts';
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
} from './powerBICourseData.ts';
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
} from './pythonCourseData.ts';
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
} from './sqlCourseData.ts';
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
} from './statisticsCourseData.ts';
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
} from './tableauCourseData.ts';

export const DEFAULT_PROGRAM_ID = 'prog_data_analyst_2026';
export const V2_PROGRAM_ID = 'prog_data_analyst_v2';

function coreLessonsForModule(moduleId: string) {
  return CORE_SUBJECT_LESSONS.filter((l) => l.moduleId === moduleId)
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((l) => ({
      id: l.id,
      title: l.title,
      summary: l.summary,
      content: l.content,
      videoUrl: '',
      durationMinutes: l.durationMinutes,
    }));
}

interface SeedModuleInput {
  id: string;
  weekNumber: number;
  title: string;
  description: string;
  objectives: string[];
  practicalExercise: string;
  lessons: {
    id: string;
    title: string;
    summary: string;
    content: string;
    videoUrl: string;
    durationMinutes: number;
  }[];
  resources: {
    id: string;
    title: string;
    resourceType: 'PDF' | 'Video' | 'Dataset' | 'Guide';
    fileUrl: string;
    fileName: string;
  }[];
}

export const CURRICULUM_MODULES: SeedModuleInput[] = [
  {
    id: 'mod_m01',
    weekNumber: 1,
    title: 'Module 1: Introduction to Data Analytics',
    description:
      'Level: Beginner to Advanced | Goal: Job-ready Data Analyst. Foundations of Data Analytics, the 4 analytical types (Descriptive, Diagnostic, Predictive, Prescriptive), analyst roles, lifecycle, data types, and data sources.',
    objectives: [
      'Understand What is Data Analytics and business decision workflows',
      'Differentiate Descriptive, Diagnostic, Predictive, and Prescriptive Analytics',
      'Define Data Analyst roles and responsibilities across teams',
      'Map the end-to-end Data Lifecycle and classify data types and sources',
    ],
    practicalExercise:
      'Classify 10 real business scenarios into Descriptive, Diagnostic, Predictive, or Prescriptive analytics and document their required data sources.',
    lessons: [
      {
        id: 'les_m01_01',
        title: 'What is Data Analytics & Types of Data Analytics',
        summary: 'Covering Descriptive, Diagnostic, Predictive, and Prescriptive analytics with business cases.',
        content:
          'Data Analytics turns raw operational records into clear business decisions.\n\n1. Descriptive Analytics: "What happened?" (revenue summaries, KPI dashboards).\n2. Diagnostic Analytics: "Why did it happen?" (root-cause segmentation, variance drill-down).\n3. Predictive Analytics: "What is likely to happen?" (churn propensity, sales forecasting).\n4. Prescriptive Analytics: "What action should we take?" (pricing optimization, inventory allocation).',
        videoUrl: '',
        durationMinutes: 35,
      },
      {
        id: 'les_m01_02',
        title: 'Data Analyst Roles, Data Lifecycle & Data Types / Sources',
        summary: 'Analyst responsibilities from raw ingestion to stakeholder reporting.',
        content:
          'Data Lifecycle Stages: Collection -> Storage -> Cleaning -> Exploration -> Modeling & Visualization -> Decision Review.\n\nData Types: Structured (SQL tables, CSV), Semi-structured (JSON, logs), Unstructured (text, media).\n\nData Sources: Transactional databases, CRM/ERP systems, web analytics events, spreadsheets, and APIs.',
        videoUrl: '',
        durationMinutes: 30,
      },
    ],
    resources: [
      {
        id: 'res_m01_01',
        title: 'Module 1 Starter Dataset: Retail Sales Overview',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/excel-sales-dataset',
        fileName: 'retail_sales_sample_preview.csv',
      },
    ],
  },
  {
    id: 'mod_m02',
    weekNumber: 2,
    title: 'Module 2: Excel for Data Analytics (Month 1)',
    description:
      'Complete spreadsheet analytics mastery: formatting, sorting & filtering, IF/SUMIF/COUNTIF, VLOOKUP & XLOOKUP, INDEX/MATCH, text & date functions, Pivot Tables & Charts, conditional formatting, cleaning, and Excel dashboards.',
    objectives: [
      'Master Excel basics, formatting, sorting, filtering, and data cleaning',
      'Apply IF, SUMIF, COUNTIF, VLOOKUP, XLOOKUP, INDEX & MATCH, and text/date functions',
      'Build Pivot Tables, Pivot Charts, and dynamic conditional formatting rules',
      'Design an executive-ready interactive Excel dashboard',
    ],
    practicalExercise:
      'Using retail_sales_2025_2026.csv, clean formatting, calculate category totals with SUMIFS, enrich rows with XLOOKUP, build Power Query transforms, and construct a Pivot Chart dashboard.',
    lessons: coreLessonsForModule('mod_m02'),
    resources: [
      {
        id: 'res_m02_01',
        title: 'Retail Sales Dataset (CSV for Excel Dashboard)',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/excel-sales-dataset',
        fileName: 'retail_sales_2025_2026.csv',
      },
    ],
  },
  {
    id: 'mod_m03',
    weekNumber: 3,
    title: 'Module 3: SQL (Structured Query Language) (Month 2)',
    description:
      'Relational databases from foundations to interview readiness: DBMS/RDBMS, SELECT/WHERE/ORDER BY, DISTINCT/LIMIT, aggregates, GROUP BY/HAVING, all JOIN types, subqueries, CASE, CTEs, Window functions, Views, basic stored procedures, and SQL interview questions.',
    objectives: [
      'Understand databases, DBMS/RDBMS, SELECT, WHERE, ORDER BY, DISTINCT, and LIMIT',
      'Write Aggregate functions with GROUP BY, HAVING, and INNER/LEFT/RIGHT/FULL Joins',
      'Author Subqueries, CASE statements, CTEs, Window Functions, Views, and basic Stored Procedures',
      'Solve real-world SQL interview questions cleanly',
    ],
    practicalExercise:
      'Load customer_orders_schema_and_seed.sql and solve 10 analytical & interview-style SQL queries using JOINs, CTEs, CASE, cohort queries, and Window Functions.',
    lessons: coreLessonsForModule('mod_m03'),
    resources: [
      {
        id: 'res_m03_01',
        title: 'Customer Orders Schema & Seed Script (.sql)',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/sql-customer-orders',
        fileName: 'customer_orders_schema_and_seed.sql',
      },
    ],
  },
  {
    id: 'mod_m04',
    weekNumber: 4,
    title: 'Module 4: Python for Data Analytics (Month 3)',
    description:
      'Python programming and analytics stack: variables, data types, lists/tuples/dicts/sets, conditionals, loops, functions, file & exception handling, NumPy, Pandas data cleaning & manipulation, Matplotlib, and Seaborn.',
    objectives: [
      'Write Python using variables, data types, lists, tuples, dictionaries, sets, loops, and functions',
      'Implement file handling and defensive try/except exception handling',
      'Clean, transform, and analyze tabular datasets using NumPy and Pandas',
      'Build analytical charts with Matplotlib and Seaborn',
    ],
    practicalExercise:
      'Load raw_customer_churn_dirty.csv in Pandas, remove duplicates, impute nulls, run groupby/EDA statistical checks, plot distributions with Seaborn/Matplotlib, and export a clean dataset.',
    lessons: coreLessonsForModule('mod_m04'),
    resources: [
      {
        id: 'res_m04_01',
        title: 'Dirty Customer Churn Dataset (CSV)',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/python-dirty-customers',
        fileName: 'raw_customer_churn_dirty.csv',
      },
    ],
  },
  {
    id: 'mod_m05',
    weekNumber: 5,
    title: 'Module 5: Statistics for Data Analytics (Month 1)',
    description:
      'Applied statistics for business analysts: mean/median/mode, variance & standard deviation, probability, percentiles & quartiles, normal distribution, sampling techniques, hypothesis testing, correlation & covariance, regression analysis, and A/B testing.',
    objectives: [
      'Compute mean, median, mode, variance, standard deviation, percentiles, and quartiles',
      'Apply probability rules, normal distribution properties, and sampling techniques',
      'Conduct hypothesis tests, correlation, covariance, and regression analysis',
      'Design and interpret A/B testing experiments accurately',
    ],
    practicalExercise:
      'Analyze ab_test_campaign_metrics.csv: compare Control vs Treatment means/medians, compute percentiles/IQR, check correlation, and evaluate p-value significance.',
    lessons: [
      {
        id: 'les_m05_01',
        title: 'Descriptive Statistics, Percentiles, Quartiles, Variance & Standard Deviation',
        summary: 'Measuring center, spread, and skew in commercial datasets.',
        content:
          'Use median and IQR (Q3 - Q1) alongside mean and standard deviation whenever datasets contain skewed revenue or outliers.',
        videoUrl: '',
        durationMinutes: 45,
      },
      {
        id: 'les_m05_02',
        title: 'Probability, Normal Distribution & Sampling Techniques',
        summary: 'Z-scores, Central Limit Theorem, random vs stratified sampling.',
        content:
          'Understand conditional probability, standard normal curves (68-95-99.7 rule), and unbiased sampling strategies.',
        videoUrl: '',
        durationMinutes: 45,
      },
      {
        id: 'les_m05_03',
        title: 'Hypothesis Testing, Correlation, Covariance, Regression & A/B Testing',
        summary: 'Statistical significance, p-values, Pearson r, and linear regression.',
        content:
          'Formulate H0 and H1 prior to testing. Distinguish correlation from causation, evaluate linear regression R-squared, and verify A/B lift at alpha = 0.05.',
        videoUrl: '',
        durationMinutes: 50,
      },
    ],
    resources: [
      {
        id: 'res_m05_01',
        title: 'A/B Test Campaign Metrics Dataset (CSV)',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/statistics-ab-test',
        fileName: 'ab_test_campaign_metrics.csv',
      },
    ],
  },
  {
    id: 'mod_m06',
    weekNumber: 6,
    title: 'Module 6: Power BI (Month 4)',
    description:
      'End-to-end Microsoft Power BI mastery: Power BI Desktop, data import & Power Query transformation, Star Schema data modeling, relationships, DAX measures & calculated columns, charts, filters, slicers, interactive dashboards, and Power BI Service publishing.',
    objectives: [
      'Import, clean, and transform datasets with Power BI Desktop & Power Query',
      'Build Star Schema data models and configure table relationships',
      'Author DAX fundamentals: measures vs calculated columns',
      'Create interactive dashboards with filters/slicers and publish to Power BI Service',
    ],
    practicalExercise:
      'Connect Power BI Desktop to powerbi_regional_sales_fact.csv, model a Star Schema with Dim_Date, write DAX Margin % & Time Intelligence measures, and publish an interactive executive report.',
    lessons: coreLessonsForModule('mod_m06'),
    resources: [
      {
        id: 'res_m06_01',
        title: 'Power BI Regional Sales Fact Dataset (CSV)',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/powerbi-sales-star',
        fileName: 'powerbi_regional_sales_fact.csv',
      },
    ],
  },
  {
    id: 'mod_m07',
    weekNumber: 7,
    title: 'Module 7: Tableau (Optional) (Month 4)',
    description:
      'Visual analytics in Tableau: connecting data sources, dimensions vs measures, charts and graphs, calculated fields, filters and parameters, interactive dashboards, and data stories.',
    objectives: [
      'Connect data sources and distinguish Dimensions (blue) vs Measures (green)',
      'Create bar, line, map, scatter, and dual-axis charts in Tableau',
      'Build Calculated Fields, dynamic Filters, Parameters, Dashboards, and Stories',
    ],
    practicalExercise:
      'Connect retail_sales_2025_2026.csv in Tableau Public, build a parameterized Top-N product chart, and assemble a 2-tab executive Story.',
    lessons: [
      {
        id: 'les_m07_01',
        title: 'Introduction to Tableau, Data Sources, Dimensions, Measures & Charts',
        summary: 'Tableau workspace, pills, marks card, and foundational chart types.',
        content:
          'Understand discrete Dimensions vs continuous Measures, Shelves (Columns/Rows), Marks (Color, Size, Label), and Show Me visual templates.',
        videoUrl: '',
        durationMinutes: 40,
      },
      {
        id: 'les_m07_02',
        title: 'Calculated Fields, Filters, Parameters, Dashboards & Stories',
        summary: 'Interactive user controls and narrative Tableau Stories.',
        content:
          'Combine Calculated Fields with Parameters for what-if discount analysis, apply dashboard actions, and package executive takeaways into Stories.',
        videoUrl: '',
        durationMinutes: 45,
      },
    ],
    resources: [
      {
        id: 'res_m07_01',
        title: 'Retail Sales Dataset for Tableau Practice',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/excel-sales-dataset',
        fileName: 'retail_sales_2025_2026.csv',
      },
    ],
  },
  {
    id: 'mod_m08',
    weekNumber: 8,
    title: 'Module 8: Advanced Data Analytics (Month 5)',
    description:
      'Exploratory Data Analysis (EDA), data preprocessing, missing value treatment, outlier detection, data visualization, trend analysis, Business Intelligence, KPI analysis, basic forecasting, and introduction to Machine Learning.',
    objectives: [
      'Conduct structured Exploratory Data Analysis (EDA) and data preprocessing',
      'Apply systematic missing value treatment and IQR/Z-score outlier detection',
      'Perform trend analysis, KPI framing, and basic time-series forecasting',
      'Understand supervised vs unsupervised Machine Learning concepts for analysts',
    ],
    practicalExercise:
      'Execute an end-to-end EDA, missing value & outlier treatment, KPI calculation, and baseline linear trend forecast on ecommerce_transactions_cohort.csv.',
    lessons: [
      {
        id: 'les_m08_01',
        title: 'EDA, Preprocessing, Missing Value Treatment & Outlier Detection',
        summary: 'Auditing distributions, handling nulls, and treating extreme anomalies.',
        content:
          'Evaluate univariate and bivariate distributions before modeling. Document every imputation choice (mean/median/mode/flag) and verify IQR outlier bounds.',
        videoUrl: '',
        durationMinutes: 50,
      },
      {
        id: 'les_m08_02',
        title: 'Trend Analysis, BI KPIs, Basic Forecasting & Intro to Machine Learning',
        summary: 'Moving averages, seasonality, KPI trees, and ML regression/classification basics.',
        content:
          'Decompose revenue into driver KPIs (Traffic x Conversion x AOV). Apply rolling averages for baseline forecasting and understand train/test split for regression & churn classification.',
        videoUrl: '',
        durationMinutes: 50,
      },
    ],
    resources: [
      {
        id: 'res_m08_01',
        title: 'E-Commerce Cohort Transactions Dataset (CSV)',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/ecommerce-cohort-dataset',
        fileName: 'ecommerce_transactions_cohort.csv',
      },
    ],
  },
  {
    id: 'mod_m09',
    weekNumber: 9,
    title: 'Module 9: Real-World Projects (Month 5)',
    description:
      'Hands-on industry capstone execution across 7 practical portfolio projects: Excel Sales Dashboard, SQL Customer Analysis, Python Data Cleaning & EDA, Power BI Sales Dashboard, HR Analytics Dashboard, E-commerce Business Analysis, and Customer Churn Analysis.',
    objectives: [
      'Complete 7 end-to-end portfolio projects spanning Excel, SQL, Python, and Power BI',
      'Deliver reproducible scripts, cleaned datasets, interactive dashboards, and insight memos',
      'Upload all 7 project deliverables in the Projects tab for mentor grading',
    ],
    practicalExercise:
      'Open the Projects tab and complete all 7 Real-World Projects using their attached industry datasets.',
    lessons: [
      {
        id: 'les_m09_01',
        title: 'Project Blueprints 1–4: Excel Sales, SQL Customer, Python EDA & Power BI Sales',
        summary: 'Scoping metrics, cleaning data, and structuring portfolio repositories.',
        content:
          'Follow a consistent 4-part structure for Projects 1–4:\n1. Problem & KPI definition\n2. Data cleaning & SQL/Python transformations\n3. Visual dashboard / EDA charts\n4. Executive summary of measurable findings.',
        videoUrl: '',
        durationMinutes: 45,
      },
      {
        id: 'les_m09_02',
        title: 'Project Blueprints 5–7: HR Analytics, E-Commerce & Customer Churn Analysis',
        summary: 'Attrition drivers, cohort RFM retention, and churn risk segmentation.',
        content:
          'Quantify workforce attrition drivers (overtime, satisfaction, tenure), calculate E-Commerce cohort retention, and isolate high-risk Month-to-Month churn segments.',
        videoUrl: '',
        durationMinutes: 50,
      },
    ],
    resources: [
      {
        id: 'res_m09_01',
        title: 'HR Employee Attrition Dataset (CSV)',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/hr-attrition-dataset',
        fileName: 'hr_employee_attrition.csv',
      },
      {
        id: 'res_m09_02',
        title: 'Customer Churn Analytics Dataset (CSV)',
        resourceType: 'Dataset',
        fileUrl: '/api/datasets/customer-churn-dataset',
        fileName: 'customer_churn_analytics.csv',
      },
    ],
  },
  {
    id: 'mod_m10',
    weekNumber: 10,
    title: 'Module 10: Interview and Job Preparation (Month 6)',
    description:
      'Career readiness & placement sprint: ATS resume preparation, LinkedIn profile optimization, GitHub portfolio curation, SQL/Excel/Python/Power BI interview questions, business case studies, and mock interviews.',
    objectives: [
      'Craft an impact-driven Data Analyst resume and optimize LinkedIn & GitHub portfolios',
      'Practice SQL, Excel, Python, and Power BI technical interview questions',
      'Solve live business case studies and complete timed technical mock assessments',
    ],
    practicalExercise:
      'Polish your GitHub project READMEs, practice the 25-minute Final Job-Ready Technical Assessment in the Assessments tab, and verify graduation readiness.',
    lessons: [
      {
        id: 'les_m10_01',
        title: 'Resume Preparation, LinkedIn Optimization & GitHub Portfolio',
        summary: 'Quantifying project impact and structuring recruiter-ready GitHub READMEs.',
        content:
          'Write impact bullets using Action + Tool + Quantified Result (e.g., "Built a Power BI Star Schema dashboard tracking 12 regional SKUs, identifying $18K in margin leakage"). Pin your top 3 analytics repositories on GitHub with clear screenshots and insights.',
        videoUrl: '',
        durationMinutes: 40,
      },
      {
        id: 'les_m10_02',
        title: 'SQL, Excel, Python, Power BI Interview Questions, Case Studies & Mock Interviews',
        summary: 'Handling live coding prompts, DAX filter-context questions, and product case studies.',
        content:
          'Review top technical questions:\n- SQL: ROW_NUMBER vs DENSE_RANK, self-joins, cohort retention\n- Excel: XLOOKUP vs INDEX/MATCH, Pivot calculated fields\n- Python: Pandas groupby/merge, handling missing values\n- Power BI: Star Schema, CALCULATE context transition\n- Case Studies: Diagnosing a 15% drop in checkout conversion.',
        videoUrl: '',
        durationMinutes: 55,
      },
    ],
    resources: [],
  },
];

export interface BuiltCurriculumBundle {
  programs: InternshipProgram[];
  modules: SyllabusModule[];
  lessons: Lesson[];
  resources: LessonResource[];
  assignments: Assignment[];
  assignmentFiles: AssignmentFile[];
  projects: Project[];
  quizzes: Quiz[];
  quizQuestions: QuizQuestion[];
  announcements: Announcement[];
}

export function buildSeedCurriculum(authorUid = 'system_admin'): BuiltCurriculumBundle {
  const now = new Date().toISOString();

  const programs: InternshipProgram[] = [
    {
      id: V2_PROGRAM_ID,
      title: 'Job-Ready Data Analyst Internship (Beginner to Advanced · 6-Month Track)',
      description:
        'A structured 6-month, 10-module Beginner-to-Advanced Data Analyst program covering Excel, Statistics, SQL, Python, Power BI, Tableau, Advanced Analytics, 7 Real-World Projects, and Interview Preparation.',
      durationWeeks: 24,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: EXCEL_COURSE_PROGRAM_ID,
      title: 'Excel Training Course (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Microsoft Excel Data Analyst course covering Excel Basics, Basic Formulas, Logical Functions, Lookup Functions, Data Cleaning, Conditional Functions, Pivot Tables & Data Analysis, and Executive Dashboard Development.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: POWERBI_COURSE_PROGRAM_ID,
      title: 'Power BI Training Course (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Microsoft Power BI Data Analyst course covering Data Import, Power Query, Star Schema Data Modeling, DAX Measures & Time Intelligence, Dashboard Visualization, and Power BI Service / RLS.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: PYTHON_COURSE_PROGRAM_ID,
      title: 'Python for Data Analytics (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Python Data Analyst course covering Python Foundations, NumPy Vectorization, Pandas DataFrames, Data Cleaning & Outliers, GroupBy & Merge, Matplotlib/Seaborn EDA, and Automated Pipelines.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: SQL_COURSE_PROGRAM_ID,
      title: 'SQL for Data Analytics (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on SQL Data Analyst track covering Relational Schemas, WHERE & NULLs, GROUP BY & CASE, Multi-Table Joins, Subqueries & CTEs, Window Functions, Data QA, and Analytical Views.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: STATISTICS_COURSE_PROGRAM_ID,
      title: 'Statistics for Data Analysts (Applied Inference · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Statistics track covering Descriptive Metrics, Tukey Outliers, Probability & Bayes, Normal Z-Scores, Confidence Intervals, A/B Hypothesis Testing, Pearson Correlation, and OLS Linear Regression.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: TABLEAU_COURSE_PROGRAM_ID,
      title: 'Tableau Visual Analytics Track (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Tableau Data Analyst course covering Blue vs. Green Pills, Relationships, Dual-Axis Charts, Context Filters, FIXED/INCLUDE LODs, What-If Parameters, and Executive Stories.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const modules: SyllabusModule[] = [];
  const lessons: Lesson[] = [];
  const resources: LessonResource[] = [];

  for (const mod of CURRICULUM_MODULES) {
    modules.push({
      id: mod.id,
      programId: V2_PROGRAM_ID,
      weekNumber: mod.weekNumber,
      title: mod.title,
      description: mod.description,
      objectives: mod.objectives,
      practicalExercise: mod.practicalExercise,
      orderIndex: mod.weekNumber,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    });

    mod.lessons.forEach((les, idx) => {
      const detailed = DETAILED_LESSONS[les.id];
      lessons.push({
        id: les.id,
        moduleId: mod.id,
        weekNumber: mod.weekNumber,
        title: les.title,
        summary: (detailed?.summary || les.summary).slice(0, 1000),
        content: (detailed?.content || les.content).slice(0, 15000),
        videoUrl: '',
        durationMinutes: detailed?.durationMinutes || les.durationMinutes,
        orderIndex: idx + 1,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      });
    });

    mod.resources.forEach((res) => {
      resources.push({
        id: res.id,
        lessonId: mod.lessons[0]?.id || '',
        moduleId: mod.id,
        title: res.title,
        resourceType: res.resourceType,
        fileUrl: res.fileUrl,
        fileName: res.fileName,
        isPublished: true,
        createdAt: now,
      });
    });
  }

  const courseBundles = [
    {
      modules: EXCEL_COURSE_MODULES,
      lessons: EXCEL_COURSE_LESSONS,
      resources: EXCEL_COURSE_RESOURCES,
      assignments: EXCEL_COURSE_ASSIGNMENTS,
      files: EXCEL_COURSE_ASSIGNMENT_FILES,
      projects: EXCEL_COURSE_PROJECTS,
      quizzes: EXCEL_COURSE_QUIZZES,
      questions: EXCEL_COURSE_QUESTIONS,
    },
    {
      modules: POWERBI_COURSE_MODULES,
      lessons: POWERBI_COURSE_LESSONS,
      resources: POWERBI_COURSE_RESOURCES,
      assignments: POWERBI_COURSE_ASSIGNMENTS,
      files: POWERBI_COURSE_ASSIGNMENT_FILES,
      projects: POWERBI_COURSE_PROJECTS,
      quizzes: POWERBI_COURSE_QUIZZES,
      questions: POWERBI_COURSE_QUESTIONS,
    },
    {
      modules: PYTHON_COURSE_MODULES,
      lessons: PYTHON_COURSE_LESSONS,
      resources: PYTHON_COURSE_RESOURCES,
      assignments: PYTHON_COURSE_ASSIGNMENTS,
      files: PYTHON_COURSE_ASSIGNMENT_FILES,
      projects: PYTHON_COURSE_PROJECTS,
      quizzes: PYTHON_COURSE_QUIZZES,
      questions: PYTHON_COURSE_QUESTIONS,
    },
    {
      modules: SQL_COURSE_MODULES,
      lessons: SQL_COURSE_LESSONS,
      resources: SQL_COURSE_RESOURCES,
      assignments: SQL_COURSE_ASSIGNMENTS,
      files: SQL_COURSE_ASSIGNMENT_FILES,
      projects: SQL_COURSE_PROJECTS,
      quizzes: SQL_COURSE_QUIZZES,
      questions: SQL_COURSE_QUESTIONS,
    },
    {
      modules: STATISTICS_COURSE_MODULES,
      lessons: STATISTICS_COURSE_LESSONS,
      resources: STATISTICS_COURSE_RESOURCES,
      assignments: STATISTICS_COURSE_ASSIGNMENTS,
      files: STATISTICS_COURSE_ASSIGNMENT_FILES,
      projects: STATISTICS_COURSE_PROJECTS,
      quizzes: STATISTICS_COURSE_QUIZZES,
      questions: STATISTICS_COURSE_QUESTIONS,
    },
    {
      modules: TABLEAU_COURSE_MODULES,
      lessons: TABLEAU_COURSE_LESSONS,
      resources: TABLEAU_COURSE_RESOURCES,
      assignments: TABLEAU_COURSE_ASSIGNMENTS,
      files: TABLEAU_COURSE_ASSIGNMENT_FILES,
      projects: TABLEAU_COURSE_PROJECTS,
      quizzes: TABLEAU_COURSE_QUIZZES,
      questions: TABLEAU_COURSE_QUESTIONS,
    },
  ];

  for (const b of courseBundles) {
    for (const m of b.modules) {
      modules.push({
        id: m.id,
        programId: m.programId,
        weekNumber: m.weekNumber,
        title: m.title,
        description: m.description,
        objectives: m.objectives,
        practicalExercise: m.practicalExercise,
        orderIndex: m.orderIndex,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const l of b.lessons) {
      lessons.push({ ...l, createdAt: now, updatedAt: now });
    }
    for (const r of b.resources) {
      resources.push({ ...r, createdAt: now });
    }
  }

  const coreAssignments: {
    asgn: Assignment;
    file: AssignmentFile;
  }[] = [
    {
      asgn: {
        id: 'asgn_v2_01_excel_sales',
        title: 'Assignment 1: Excel for Data Analytics (Sales Workbook)',
        instructions:
          'Download retail_sales_2025_2026.csv, clean formatting, apply IF/SUMIF/COUNTIF, XLOOKUP, and INDEX/MATCH, build Pivot Tables & Pivot Charts, and submit your .xlsx or PDF export.',
        moduleId: 'mod_m02',
        weekNumber: 2,
        dueDate: '2026-12-21',
        maxMarks: 100,
        tasks: [
          'Clean data and format columns as an Excel Table',
          'Calculate regional revenue using SUMIF and order counts using COUNTIF',
          'Enrich SKU tiers using XLOOKUP or INDEX/MATCH',
          'Build Pivot Tables with conditional formatting and slicers',
          'Design an executive Excel dashboard with Pivot Charts',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_01_excel_sales_file',
        assignmentId: 'asgn_v2_01_excel_sales',
        title: 'Retail Sales Dataset (CSV)',
        fileName: 'retail_sales_2025_2026.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/excel-sales-dataset',
        fileSize: 1240,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_02_sql_queries',
        title: 'Assignment 2: SQL Queries, Joins, CTEs & Window Functions',
        instructions:
          'Use customer_orders_schema_and_seed.sql to load tables and submit a .sql script answering 10 analytical & interview questions using JOINs, GROUP BY/HAVING, CASE, CTEs, and Window Functions.',
        moduleId: 'mod_m03',
        weekNumber: 3,
        dueDate: '2027-01-10',
        maxMarks: 100,
        tasks: [
          'Write SELECT, WHERE, DISTINCT, ORDER BY, and LIMIT queries',
          'Compute customer lifetime spend using GROUP BY and HAVING',
          'Combine customers and orders using LEFT JOIN and INNER JOIN',
          'Segment tiers using CASE and rank customers using DENSE_RANK()',
          'Create a summary VIEW for monthly revenue',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_02_sql_queries_file',
        assignmentId: 'asgn_v2_02_sql_queries',
        title: 'Customer Orders Schema & Seed (.sql)',
        fileName: 'customer_orders_schema_and_seed.sql',
        fileType: 'SQL',
        fileUrl: '/api/datasets/sql-customer-orders',
        fileSize: 980,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_03_python_pandas',
        title: 'Assignment 3: Python, Pandas Cleaning & Matplotlib/Seaborn',
        instructions:
          'Download raw_customer_churn_dirty.csv, write a Python Jupyter Notebook (.ipynb) or PDF report using NumPy, Pandas, Matplotlib, and Seaborn to clean and visualize the data.',
        moduleId: 'mod_m04',
        weekNumber: 4,
        dueDate: '2027-01-25',
        maxMarks: 100,
        tasks: [
          'Load CSV into Pandas and inspect missing values and types',
          'Remove duplicate customer rows with drop_duplicates()',
          'Impute missing age/tenure and detect monthly_spend outliers',
          'Plot distribution & city spend charts in Matplotlib and Seaborn',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_03_python_pandas_file',
        assignmentId: 'asgn_v2_03_python_pandas',
        title: 'Raw Customer Churn Dirty Dataset (CSV)',
        fileName: 'raw_customer_churn_dirty.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/python-dirty-customers',
        fileSize: 640,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_04_statistics_ab',
        title: 'Assignment 4: Statistics, Hypothesis Testing & A/B Experiment',
        instructions:
          'Analyze ab_test_campaign_metrics.csv to compute mean, median, mode, variance, std dev, percentiles, correlation, regression, and A/B hypothesis test conclusions.',
        moduleId: 'mod_m05',
        weekNumber: 5,
        dueDate: '2027-02-05',
        maxMarks: 100,
        tasks: [
          'Calculate mean, median, variance, and standard deviation by variant',
          'Compute 25th, 50th, and 75th percentiles for session duration',
          'Evaluate Pearson correlation between pages_viewed and revenue_usd',
          'Interpret hypothesis test p-value and A/B rollout recommendation',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_04_statistics_ab_file',
        assignmentId: 'asgn_v2_04_statistics_ab',
        title: 'A/B Test Campaign Metrics Dataset (CSV)',
        fileName: 'ab_test_campaign_metrics.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/statistics-ab-test',
        fileSize: 520,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_05_powerbi_dax',
        title: 'Assignment 5: Power BI Modeling, DAX & Interactive Dashboard',
        instructions:
          'Import powerbi_regional_sales_fact.csv into Power BI Desktop, transform columns in Power Query, model relationships, write DAX measures, and upload your .pbix or PDF report.',
        moduleId: 'mod_m06',
        weekNumber: 6,
        dueDate: '2027-02-20',
        maxMarks: 100,
        tasks: [
          'Transform and clean columns in Power Query Editor',
          'Establish clean 1-to-many Star Schema relationships',
          'Write DAX measures for Net Sales, COGS, and Gross Margin %',
          'Add interactive slicers, filters, and executive KPI cards',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_05_powerbi_dax_file',
        assignmentId: 'asgn_v2_05_powerbi_dax',
        title: 'Power BI Regional Sales Fact Dataset (CSV)',
        fileName: 'powerbi_regional_sales_fact.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/powerbi-sales-star',
        fileSize: 480,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_00_analytics_foundations',
        title: 'Assignment 0: Analytics Lifecycle & Business Scenario Matrix',
        instructions:
          'Review retail_sales_2025_2026.csv and map 10 real-world retail business questions across Descriptive, Diagnostic, Predictive, and Prescriptive analytics. Document required data sources, KPIs, and stakeholder decisions in a PDF or CSV brief.',
        moduleId: 'mod_m01',
        weekNumber: 1,
        dueDate: '2026-12-14',
        maxMarks: 100,
        tasks: [
          'Classify 10 business questions into Descriptive, Diagnostic, Predictive, and Prescriptive tiers',
          'Identify structured vs. semi-structured source systems for each question',
          'Define 4 North-Star retail KPIs (Revenue, AOV, Discount Rate, Segment Mix)',
          'Submit a 1-page Analytics Scoping Brief (.pdf or .txt)',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_00_analytics_foundations_file',
        assignmentId: 'asgn_v2_00_analytics_foundations',
        title: 'Retail Sales Starter Dataset (CSV)',
        fileName: 'retail_sales_2025_2026.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/excel-sales-dataset',
        fileSize: 1240,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_06_tableau_visuals',
        title: 'Assignment 6: Tableau Visual Storytelling & Calculated Fields',
        instructions:
          'Connect tableau_superstore_analytics.csv in Tableau Public, build a dual-axis Sales vs. Profit view, flag negative-margin orders caused by heavy discounting, and assemble a 2-tab executive Story.',
        moduleId: 'mod_m07',
        weekNumber: 7,
        dueDate: '2027-02-28',
        maxMarks: 100,
        tasks: [
          'Separate Discrete Dimensions (blue) and Continuous Measures (green) across 3 worksheets',
          'Create a Calculated Field for Profit Ratio = SUM([Profit]) / SUM([Sales])',
          'Add a Dynamic Top-N Parameter and Region Context Filter',
          'Export your .twbx workbook or PDF Story snapshot',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_06_tableau_visuals_file',
        assignmentId: 'asgn_v2_06_tableau_visuals',
        title: 'Superstore Analytics Dataset (CSV)',
        fileName: 'tableau_superstore_analytics.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/tableau-superstore-sales',
        fileSize: 960,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_07_advanced_eda',
        title: 'Assignment 7: Advanced EDA, Outlier Treatment & Trend Forecasting',
        instructions:
          'Analyze ecommerce_transactions_cohort.csv to audit missing values, detect extreme order anomalies via IQR, decompose revenue drivers (Orders x AOV), and produce a baseline rolling-average forecast.',
        moduleId: 'mod_m08',
        weekNumber: 8,
        dueDate: '2027-03-08',
        maxMarks: 100,
        tasks: [
          'Run univariate and bivariate EDA across country, category, and invoice_date',
          'Apply IQR / Z-score outlier diagnostics and document treatment decisions',
          'Compute monthly cohort retention and repeat-buyer revenue share %',
          'Build a 3-period moving average baseline forecast and upload .ipynb or .pdf',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_07_advanced_eda_file',
        assignmentId: 'asgn_v2_07_advanced_eda',
        title: 'E-Commerce Cohort Transactions Dataset (CSV)',
        fileName: 'ecommerce_transactions_cohort.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/ecommerce-cohort-dataset',
        fileSize: 540,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_08_capstone_scoping',
        title: 'Assignment 8: Capstone Churn & Workforce Attrition Diagnostic',
        instructions:
          'Use customer_churn_analytics.csv to isolate high-risk Month-to-Month segments, quantify ticket-volume correlation with churn, and draft a stakeholder retention memo ahead of your final capstone presentation.',
        moduleId: 'mod_m09',
        weekNumber: 9,
        dueDate: '2027-03-16',
        maxMarks: 100,
        tasks: [
          'Calculate overall churn rate and segment churn by contract_type and payment_method',
          'Compare average tenure_months and support_tickets for Churned vs. Retained users',
          'Quantify Monthly Recurring Revenue (MRR) at risk from Month-to-Month cohorts',
          'Submit a structured diagnostic notebook (.ipynb) or executive PDF memo',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_08_capstone_scoping_file',
        assignmentId: 'asgn_v2_08_capstone_scoping',
        title: 'Customer Churn Analytics Dataset (CSV)',
        fileName: 'customer_churn_analytics.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/customer-churn-dataset',
        fileSize: 620,
        isPublished: true,
        createdAt: now,
      },
    },
    {
      asgn: {
        id: 'asgn_v2_09_interview_prep',
        title: 'Assignment 9: Analyst Portfolio, Resume & Case Study Mock Packet',
        instructions:
          'Prepare your job-ready Data Analyst placement packet: 3 quantified STAR/XYZ project bullets, a diagnostic framework for a 15% checkout conversion drop case study, and solutions to 5 SQL/DAX/Pandas interview prompts.',
        moduleId: 'mod_m10',
        weekNumber: 10,
        dueDate: '2027-03-24',
        maxMarks: 100,
        tasks: [
          'Draft 3 quantified resume impact bullets covering SQL, Python, and Power BI projects',
          'Write a structured 5-step root-cause tree for a 15% checkout conversion decline',
          'Solve 3 SQL window-function prompts and 2 DAX filter-context questions',
          'Upload your placement packet (.pdf or .txt) for mentor review',
        ],
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      file: {
        id: 'asgn_v2_09_interview_prep_file',
        assignmentId: 'asgn_v2_09_interview_prep',
        title: 'SQL & Analytics Interview Reference (.txt)',
        fileName: 'sql_analyst_query_reference.txt',
        fileType: 'TXT',
        fileUrl: '/api/datasets/sql-cheatsheet',
        fileSize: 1520,
        isPublished: true,
        createdAt: now,
      },
    },
  ];

  const assignments: Assignment[] = coreAssignments.map((x) => x.asgn);
  const assignmentFiles: AssignmentFile[] = coreAssignments.map((x) => x.file);
  for (const b of courseBundles) {
    assignments.push(...b.assignments.map((a) => ({ ...a, createdAt: now, updatedAt: now })));
    assignmentFiles.push(...b.files.map((f) => ({ ...f, createdAt: now })));
  }

  const projects: Project[] = [
    {
      id: 'proj_v2_01_excel_sales_dashboard',
      title: 'Project 1: Sales Analysis Dashboard using Excel',
      description:
        'Build an executive Sales Analysis Dashboard in Microsoft Excel featuring dynamic XLOOKUP pricing enrichment, Pivot Tables, slicers, and conditional revenue alerts.',
      tools: ['Excel'],
      deliverables: [
        'Cleaned retail workbook (.xlsx)',
        'Dynamic Pivot Tables & Pivot Charts',
        'Regional & product performance summary (.pdf)',
      ],
      datasetUrl: '/api/datasets/excel-sales-dataset',
      datasetName: 'retail_sales_2025_2026.csv',
      dueDate: '2027-02-22',
      maxMarks: 100,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_v2_02_sql_customer_analysis',
      title: 'Project 2: SQL-based Customer Analysis',
      description:
        'Analyze customer purchase frequency, lifetime spend, city cohorts, and repeat buyer retention using SQL JOINs, CTEs, CASE statements, and Window Functions.',
      tools: ['SQL'],
      deliverables: [
        'Commented analytical SQL script (.sql)',
        'Customer tier & cohort findings report (.pdf)',
      ],
      datasetUrl: '/api/datasets/sql-customer-orders',
      datasetName: 'customer_orders_schema_and_seed.sql',
      dueDate: '2027-02-26',
      maxMarks: 100,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_v2_03_python_cleaning_eda',
      title: 'Project 3: Python Data Cleaning and EDA',
      description:
        'Execute end-to-end data preprocessing, duplicate elimination, missing value imputation, IQR outlier treatment, and visual EDA using Pandas, Matplotlib, and Seaborn.',
      tools: ['Python'],
      deliverables: [
        'Reproducible Python notebook (.ipynb)',
        'Cleaned dataset export (.csv)',
        'Visual EDA findings summary (.pdf)',
      ],
      datasetUrl: '/api/datasets/python-dirty-customers',
      datasetName: 'raw_customer_churn_dirty.csv',
      dueDate: '2027-03-02',
      maxMarks: 120,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_v2_04_powerbi_sales_dashboard',
      title: 'Project 4: Power BI Sales Dashboard',
      description:
        'Develop an interactive Power BI Desktop report with Power Query transformations, Star Schema relationships, DAX margin measures, slicers, and KPI cards.',
      tools: ['Power BI'],
      deliverables: [
        'Power BI workbook (.pbix) or exported report (.pdf)',
        'DAX measures documentation',
      ],
      datasetUrl: '/api/datasets/powerbi-sales-star',
      datasetName: 'powerbi_regional_sales_fact.csv',
      dueDate: '2027-03-06',
      maxMarks: 120,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_v2_05_hr_analytics_dashboard',
      title: 'Project 5: HR Analytics Dashboard',
      description:
        'Investigate employee attrition across departments, overtime workload, compensation bands, and job satisfaction using Python EDA and Power BI dashboards.',
      tools: ['Python', 'Power BI'],
      deliverables: [
        'HR attrition EDA notebook (.ipynb)',
        'Interactive HR dashboard (.pbix or .pdf)',
        'Retention recommendations memo',
      ],
      datasetUrl: '/api/datasets/hr-attrition-dataset',
      datasetName: 'hr_employee_attrition.csv',
      dueDate: '2027-03-10',
      maxMarks: 150,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_v2_06_ecommerce_analysis',
      title: 'Project 6: E-commerce Business Analysis',
      description:
        'Perform multi-country e-commerce revenue, SKU performance, and repeat customer cohort analysis across SQL, Python, and BI dashboards.',
      tools: ['SQL', 'Python', 'Power BI'],
      deliverables: [
        'Cohort & SKU breakdown (.ipynb / .sql)',
        'Executive e-commerce strategy report (.pdf)',
      ],
      datasetUrl: '/api/datasets/ecommerce-cohort-dataset',
      datasetName: 'ecommerce_transactions_cohort.csv',
      dueDate: '2027-03-14',
      maxMarks: 150,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_v2_07_customer_churn_analysis',
      title: 'Project 7: Customer Churn Analysis',
      description:
        'Identify contract, tenure, monthly charge, and support-ticket churn drivers using statistical hypothesis testing, Python EDA, and executive BI scorecards.',
      tools: ['Python', 'SQL', 'Power BI'],
      deliverables: [
        'Churn driver analysis notebook (.ipynb)',
        'High-risk segment dashboard (.pbix or .pdf)',
        'Churn reduction action plan (.pdf)',
      ],
      datasetUrl: '/api/datasets/customer-churn-dataset',
      datasetName: 'customer_churn_analytics.csv',
      dueDate: '2027-03-20',
      maxMarks: 150,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
  for (const b of courseBundles) {
    projects.push(...b.projects.map((p) => ({ ...p, createdAt: now, updatedAt: now })));
  }

  const quizzes: Quiz[] = [
    {
      id: 'quiz_v2_01_excel_sql',
      title: 'Month 1–2 Assessment: Excel, Statistics & SQL',
      description:
        'Timed evaluation covering Excel lookups, Pivot Tables, descriptive statistics, SQL joins, GROUP BY, HAVING, CTEs, and Window Functions.',
      weekNumber: 3,
      moduleId: 'mod_m03',
      durationMinutes: 15,
      passingPercentage: 70,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'quiz_v2_02_python_bi',
      title: 'Month 3–4 Assessment: Python, Pandas, Power BI & Tableau',
      description:
        'Tests Python data structures, Pandas cleaning, Matplotlib/Seaborn, Power Query, Star Schema, DAX measures, and Tableau concepts.',
      weekNumber: 6,
      moduleId: 'mod_m06',
      durationMinutes: 15,
      passingPercentage: 70,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'quiz_v2_03_final_job_ready',
      title: 'Module 10 Final Assessment: Job-Ready Data Analyst Mock Test',
      description:
        'Comprehensive technical & interview readiness assessment spanning Analytics Lifecycle, Excel, SQL, Python, Statistics, Power BI, EDA, and Case Studies.',
      weekNumber: 10,
      moduleId: 'mod_m10',
      durationMinutes: 25,
      passingPercentage: 70,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const quizQuestions: QuizQuestion[] = [
    {
      id: 'qq_v2_01_01',
      quizId: 'quiz_v2_01_excel_sql',
      questionType: 'mcq',
      prompt: 'Which SQL clause filters grouped rows AFTER aggregate functions like SUM() and COUNT() are evaluated?',
      options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
      correctIndex: 1,
      explanation: 'WHERE filters rows prior to grouping, whereas HAVING filters grouped cohorts after GROUP BY.',
      points: 10,
      orderIndex: 1,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_01_02',
      quizId: 'quiz_v2_01_excel_sql',
      questionType: 'mcq',
      prompt: 'Which Excel lookup function searches any direction without needing a column index number?',
      options: ['VLOOKUP', 'HLOOKUP', 'XLOOKUP', 'COUNTIF'],
      correctIndex: 2,
      explanation: 'XLOOKUP accepts explicit lookup_array and return_array ranges and defaults to exact match.',
      points: 10,
      orderIndex: 2,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_01_03',
      quizId: 'quiz_v2_01_excel_sql',
      questionType: 'true_false',
      prompt: 'True or False: A LEFT JOIN returns all records from the left table even when there is no matching row in the right table.',
      options: ['True', 'False'],
      correctIndex: 0,
      explanation: 'LEFT JOIN preserves all left-table rows and returns NULL for unmatched right-table columns.',
      points: 10,
      orderIndex: 3,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_01_04',
      quizId: 'quiz_v2_01_excel_sql',
      questionType: 'mcq',
      prompt: 'Which measure of central tendency is least distorted by extreme high-revenue outliers?',
      options: ['Mean', 'Median', 'Range', 'Variance'],
      correctIndex: 1,
      explanation: 'The median depends on the middle rank order rather than extreme values, making it robust against skew.',
      points: 10,
      orderIndex: 4,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_02_01',
      quizId: 'quiz_v2_02_python_bi',
      questionType: 'mcq',
      prompt: 'Which Pandas method removes duplicate rows from a DataFrame?',
      options: ['df.dropna()', 'df.drop_duplicates()', 'df.unique()', 'df.fillna()'],
      correctIndex: 1,
      explanation: 'df.drop_duplicates() removes exact duplicate rows cleanly.',
      points: 10,
      orderIndex: 1,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_02_02',
      quizId: 'quiz_v2_02_python_bi',
      questionType: 'mcq',
      prompt: 'Why should you use DIVIDE(A, B, 0) instead of A / B in Power BI DAX measures?',
      options: [
        'DIVIDE safely avoids Infinity/errors when the denominator is zero or blank',
        'DIVIDE exports visuals to PDF automatically',
        'DIVIDE creates a Power Query step',
        'DIVIDE converts dimensions to measures',
      ],
      correctIndex: 0,
      explanation: 'DAX DIVIDE() handles zero denominators gracefully with an alternate result.',
      points: 10,
      orderIndex: 2,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_02_03',
      quizId: 'quiz_v2_02_python_bi',
      questionType: 'true_false',
      prompt: 'True or False: In a Star Schema data model, Dimension tables filter Fact tables through one-to-many relationships.',
      options: ['True', 'False'],
      correctIndex: 0,
      explanation: 'Dimension attributes slice quantitative facts via 1:* single-direction relationships.',
      points: 10,
      orderIndex: 3,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_02_04',
      quizId: 'quiz_v2_02_python_bi',
      questionType: 'mcq',
      prompt: 'Which Python collection enforces unique elements and fast membership lookup?',
      options: ['List', 'Tuple', 'Set', 'String'],
      correctIndex: 2,
      explanation: 'A Python Set stores unique hashable elements with O(1) average membership checks.',
      points: 10,
      orderIndex: 4,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_03_01',
      quizId: 'quiz_v2_03_final_job_ready',
      questionType: 'mcq',
      prompt: 'Which analytics type investigates WHY regional churn spiked last quarter?',
      options: ['Descriptive Analytics', 'Diagnostic Analytics', 'Prescriptive Analytics', 'Ingestion'],
      correctIndex: 1,
      explanation: 'Diagnostic analytics drills into root causes to explain why a metric shifted.',
      points: 10,
      orderIndex: 1,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_03_02',
      quizId: 'quiz_v2_03_final_job_ready',
      questionType: 'mcq',
      prompt: 'Which SQL window function assigns consecutive ranks (1, 2, 2, 3) without gaps after ties?',
      options: ['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()', 'NTILE(4)'],
      correctIndex: 2,
      explanation: 'DENSE_RANK() assigns equal ranks to ties and increments sequentially without gaps.',
      points: 10,
      orderIndex: 2,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_03_03',
      quizId: 'quiz_v2_03_final_job_ready',
      questionType: 'true_false',
      prompt: 'True or False: In hypothesis testing with alpha = 0.05, a p-value of 0.012 gives statistical evidence to reject the null hypothesis.',
      options: ['True', 'False'],
      correctIndex: 0,
      explanation: 'Since p = 0.012 < alpha = 0.05, the observed result is statistically significant.',
      points: 10,
      orderIndex: 3,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_03_04',
      quizId: 'quiz_v2_03_final_job_ready',
      questionType: 'mcq',
      prompt: 'Which statistical boundary formula is standard for IQR outlier detection during EDA?',
      options: [
        '[Q1 - 1.5*IQR, Q3 + 1.5*IQR]',
        '[Mean - 0.1*IQR, Mean + 0.1*IQR]',
        '[Min, Max / 2]',
        '[Median - Mode, Median + Mode]',
      ],
      correctIndex: 0,
      explanation: 'Tukey fences classify values outside [Q1 - 1.5*IQR, Q3 + 1.5*IQR] as statistical outliers.',
      points: 10,
      orderIndex: 4,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'qq_v2_03_05',
      quizId: 'quiz_v2_03_final_job_ready',
      questionType: 'mcq',
      prompt: 'What makes a Data Analyst GitHub portfolio project stand out most to hiring managers?',
      options: [
        'Clear problem statement, clean reproducible code/SQL, dashboard visuals, and quantified business insights',
        'Uploading raw unformatted zip files with no README',
        'Hiding dataset assumptions and metrics',
        'Listing libraries without explaining results',
      ],
      correctIndex: 0,
      explanation: 'Recruiters look for structured business framing, reproducible analysis, and quantified recommendations.',
      points: 10,
      orderIndex: 5,
      isPublished: true,
      createdAt: now,
    },
  ];
  for (const b of courseBundles) {
    quizzes.push(...b.quizzes.map((q) => ({ ...q, createdAt: now, updatedAt: now })));
    quizQuestions.push(...b.questions.map((qq) => ({ ...qq, createdAt: now })));
  }

  const announcements: Announcement[] = [
    {
      id: 'ann_v2_01_welcome',
      title: 'Welcome to the 6-Month Job-Ready Data Analyst Program (10 Modules)',
      body: 'Follow the Beginner-to-Advanced roadmap across Excel, Statistics, SQL, Python, Power BI, Tableau, EDA, 7 Real-World Projects, and Interview Preparation.',
      category: 'General',
      isPinned: true,
      isPublished: true,
      authorUid,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ann_v2_02_projects_live',
      title: '7 Real-World Portfolio Projects Now Live in the Projects Tab',
      body: 'Complete Excel Sales Dashboard, SQL Customer Analysis, Python EDA, Power BI Sales Dashboard, HR Analytics, E-Commerce Analysis, and Customer Churn Analysis with attached datasets.',
      category: 'Assignment',
      isPinned: false,
      isPublished: true,
      authorUid,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ann_v2_03_interview_prep',
      title: 'Month 6 Career Sprint: Resume, LinkedIn, GitHub & Mock Assessments',
      body: 'Prepare your portfolio repositories in Module 10 and complete all timed technical assessments before requesting your Internship Completion Certificate.',
      category: 'Live Session',
      isPinned: false,
      isPublished: true,
      authorUid,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    programs,
    modules,
    lessons,
    resources,
    assignments,
    assignmentFiles,
    projects,
    quizzes,
    quizQuestions,
    announcements,
  };
}
