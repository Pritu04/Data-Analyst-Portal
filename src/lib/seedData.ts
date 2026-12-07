import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import { DETAILED_LESSONS } from './detailedSyllabus';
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

const CURRICULUM_MODULES: SeedModuleInput[] = [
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
        videoUrl: 'https://www.youtube.com/watch?v=yZvFH7B6gKI',
        durationMinutes: 35,
      },
      {
        id: 'les_m01_02',
        title: 'Data Analyst Roles, Data Lifecycle & Data Types / Sources',
        summary: 'Analyst responsibilities from raw ingestion to stakeholder reporting.',
        content:
          'Data Lifecycle Stages: Collection -> Storage -> Cleaning -> Exploration -> Modeling & Visualization -> Decision Review.\n\nData Types: Structured (SQL tables, CSV), Semi-structured (JSON, logs), Unstructured (text, media).\n\nData Sources: Transactional databases, CRM/ERP systems, web analytics events, spreadsheets, and APIs.',
        videoUrl: 'https://www.youtube.com/watch?v=lgCNTuLBMK4',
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
        videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
        durationMinutes: 45,
      },
      {
        id: 'les_m05_02',
        title: 'Probability, Normal Distribution & Sampling Techniques',
        summary: 'Z-scores, Central Limit Theorem, random vs stratified sampling.',
        content:
          'Understand conditional probability, standard normal curves (68-95-99.7 rule), and unbiased sampling strategies.',
        videoUrl: 'https://www.youtube.com/watch?v=rzFX5NWojp0',
        durationMinutes: 45,
      },
      {
        id: 'les_m05_03',
        title: 'Hypothesis Testing, Correlation, Covariance, Regression & A/B Testing',
        summary: 'Statistical significance, p-values, Pearson r, and linear regression.',
        content:
          'Formulate H0 and H1 prior to testing. Distinguish correlation from causation, evaluate linear regression R-squared, and verify A/B lift at alpha = 0.05.',
        videoUrl: 'https://www.youtube.com/watch?v=0oc49DyA3hU',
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
        videoUrl: 'https://www.youtube.com/watch?v=TPMlZxRRaBQ',
        durationMinutes: 40,
      },
      {
        id: 'les_m07_02',
        title: 'Calculated Fields, Filters, Parameters, Dashboards & Stories',
        summary: 'Interactive user controls and narrative Tableau Stories.',
        content:
          'Combine Calculated Fields with Parameters for what-if discount analysis, apply dashboard actions, and package executive takeaways into Stories.',
        videoUrl: 'https://www.youtube.com/watch?v=jEgVto5QME8',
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
        videoUrl: 'https://www.youtube.com/watch?v=bDhvCp3_lYw',
        durationMinutes: 50,
      },
      {
        id: 'les_m08_02',
        title: 'Trend Analysis, BI KPIs, Basic Forecasting & Intro to Machine Learning',
        summary: 'Moving averages, seasonality, KPI trees, and ML regression/classification basics.',
        content:
          'Decompose revenue into driver KPIs (Traffic x Conversion x AOV). Apply rolling averages for baseline forecasting and understand train/test split for regression & churn classification.',
        videoUrl: 'https://www.youtube.com/watch?v=8EMW7io4rSI',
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
        videoUrl: 'https://www.youtube.com/watch?v=S9B1h3X_5zE',
        durationMinutes: 45,
      },
      {
        id: 'les_m09_02',
        title: 'Project Blueprints 5–7: HR Analytics, E-Commerce & Customer Churn Analysis',
        summary: 'Attrition drivers, cohort RFM retention, and churn risk segmentation.',
        content:
          'Quantify workforce attrition drivers (overtime, satisfaction, tenure), calculate E-Commerce cohort retention, and isolate high-risk Month-to-Month churn segments.',
        videoUrl: 'https://www.youtube.com/watch?v=q2d5M3h6_A0',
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
        videoUrl: 'https://www.youtube.com/watch?v=VaSjiJMrq24',
        durationMinutes: 40,
      },
      {
        id: 'les_m10_02',
        title: 'SQL, Excel, Python, Power BI Interview Questions, Case Studies & Mock Interviews',
        summary: 'Handling live coding prompts, DAX filter-context questions, and product case studies.',
        content:
          'Review top technical questions:\n- SQL: ROW_NUMBER vs DENSE_RANK, self-joins, cohort retention\n- Excel: XLOOKUP vs INDEX/MATCH, Pivot calculated fields\n- Python: Pandas groupby/merge, handling missing values\n- Power BI: Star Schema, CALCULATE context transition\n- Case Studies: Diagnosing a 15% drop in checkout conversion.',
        videoUrl: 'https://www.youtube.com/watch?v=7mz73uXD9DA',
        durationMinutes: 55,
      },
    ],
    resources: [],
  },
];

let inFlightSeed: Promise<{ seeded: boolean; message: string }> | null = null;

export async function seedInitialCurriculum(
  callerUid: string
): Promise<{ seeded: boolean; message: string }> {
  if (inFlightSeed) {
    return inFlightSeed;
  }

  inFlightSeed = runInitialCurriculumSeed(callerUid);
  try {
    return await inFlightSeed;
  } finally {
    inFlightSeed = null;
  }
}

async function runInitialCurriculumSeed(
  callerUid: string
): Promise<{ seeded: boolean; message: string }> {
  const metaRef = doc(db, 'system_meta', 'curriculum_v2');
  try {
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists()) {
      return { seeded: false, message: '10-Module Job-Ready Curriculum is already initialized.' };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'system_meta/curriculum_v2');
  }

  try {
    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 450) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    // 1. Job-Ready Data Analyst Program (6-Month / 10-Module Track)
    batch.set(doc(db, 'internship_programs', V2_PROGRAM_ID), {
      title: 'Job-Ready Data Analyst Internship (Beginner to Advanced · 6-Month Track)',
      description:
        'A structured 6-month, 10-module Beginner-to-Advanced Data Analyst program covering Excel, Statistics, SQL, Python, Power BI, Tableau, Advanced Analytics, 7 Real-World Projects, and Interview Preparation.',
      durationWeeks: 24,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    opCount++;

    // 2. 10 Modules, Lessons, and Resources
    for (const mod of CURRICULUM_MODULES) {
      batch.set(doc(db, 'modules', mod.id), {
        programId: V2_PROGRAM_ID,
        weekNumber: mod.weekNumber,
        title: mod.title,
        description: mod.description,
        objectives: mod.objectives,
        practicalExercise: mod.practicalExercise,
        orderIndex: mod.weekNumber,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();

      mod.lessons.forEach((les, idx) => {
        const detailed = DETAILED_LESSONS[les.id];
        batch.set(doc(db, 'lessons', les.id), {
          moduleId: mod.id,
          weekNumber: mod.weekNumber,
          title: les.title,
          summary: (detailed?.summary || les.summary).slice(0, 1000),
          content: (detailed?.content || les.content).slice(0, 15000),
          videoUrl: '',
          durationMinutes: detailed?.durationMinutes || les.durationMinutes,
          orderIndex: idx + 1,
          isPublished: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        opCount++;
      });
      await flushIfNeeded();

      mod.resources.forEach((res) => {
        batch.set(doc(db, 'lesson_resources', res.id), {
          lessonId: mod.lessons[0]?.id || '',
          moduleId: mod.id,
          title: res.title,
          resourceType: res.resourceType,
          fileUrl: res.fileUrl,
          fileName: res.fileName,
          isPublished: true,
          createdAt: serverTimestamp(),
        });
        opCount++;
      });
      await flushIfNeeded();
    }

    // 3. Five Practical Assignments
    const assignmentsSeed = [
      {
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
        datasetTitle: 'Retail Sales Dataset (CSV)',
        fileName: 'retail_sales_2025_2026.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/excel-sales-dataset',
        fileSize: 1240,
      },
      {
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
        datasetTitle: 'Customer Orders Schema & Seed (.sql)',
        fileName: 'customer_orders_schema_and_seed.sql',
        fileType: 'SQL',
        fileUrl: '/api/datasets/sql-customer-orders',
        fileSize: 980,
      },
      {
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
        datasetTitle: 'Raw Customer Churn Dirty Dataset (CSV)',
        fileName: 'raw_customer_churn_dirty.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/python-dirty-customers',
        fileSize: 640,
      },
      {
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
        datasetTitle: 'A/B Test Campaign Metrics Dataset (CSV)',
        fileName: 'ab_test_campaign_metrics.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/statistics-ab-test',
        fileSize: 520,
      },
      {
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
        datasetTitle: 'Power BI Regional Sales Fact Dataset (CSV)',
        fileName: 'powerbi_regional_sales_fact.csv',
        fileType: 'CSV',
        fileUrl: '/api/datasets/powerbi-sales-star',
        fileSize: 480,
      },
    ];

    for (const a of assignmentsSeed) {
      batch.set(doc(db, 'assignments', a.id), {
        title: a.title,
        instructions: a.instructions,
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate,
        maxMarks: a.maxMarks,
        tasks: a.tasks,
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'assignment_files', `${a.id}_file`), {
        assignmentId: a.id,
        title: a.datasetTitle,
        fileName: a.fileName,
        fileType: a.fileType,
        fileUrl: a.fileUrl,
        fileSize: a.fileSize,
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      opCount += 2;
      await flushIfNeeded();
    }

    // 4. All 7 Real-World Projects (Module 9)
    const projectsSeed = [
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
      },
    ];

    for (const p of projectsSeed) {
      batch.set(doc(db, 'projects', p.id), {
        title: p.title,
        description: p.description,
        tools: p.tools,
        deliverables: p.deliverables,
        datasetUrl: p.datasetUrl,
        datasetName: p.datasetName,
        dueDate: p.dueDate,
        maxMarks: p.maxMarks,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    // 5. Assessments & Question Bank
    const quizzesSeed = [
      {
        id: 'quiz_v2_01_excel_sql',
        title: 'Month 1–2 Assessment: Excel, Statistics & SQL',
        description:
          'Timed evaluation covering Excel lookups, Pivot Tables, descriptive statistics, SQL joins, GROUP BY, HAVING, CTEs, and Window Functions.',
        weekNumber: 3,
        moduleId: 'mod_m03',
        durationMinutes: 15,
        passingPercentage: 70,
        questions: [
          {
            id: 'qq_v2_01_01',
            questionType: 'mcq',
            prompt:
              'Which SQL clause filters grouped rows AFTER aggregate functions like SUM() and COUNT() are evaluated?',
            options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
            correctIndex: 1,
            explanation:
              'WHERE filters rows prior to grouping, whereas HAVING filters grouped cohorts after GROUP BY.',
            points: 10,
          },
          {
            id: 'qq_v2_01_02',
            questionType: 'mcq',
            prompt:
              'Which Excel lookup function searches any direction without needing a column index number?',
            options: ['VLOOKUP', 'HLOOKUP', 'XLOOKUP', 'COUNTIF'],
            correctIndex: 2,
            explanation:
              'XLOOKUP accepts explicit lookup_array and return_array ranges and defaults to exact match.',
            points: 10,
          },
          {
            id: 'qq_v2_01_03',
            questionType: 'true_false',
            prompt:
              'True or False: A LEFT JOIN returns all records from the left table even when there is no matching row in the right table.',
            options: ['True', 'False'],
            correctIndex: 0,
            explanation:
              'LEFT JOIN preserves all left-table rows and returns NULL for unmatched right-table columns.',
            points: 10,
          },
          {
            id: 'qq_v2_01_04',
            questionType: 'mcq',
            prompt: 'Which measure of central tendency is least distorted by extreme high-revenue outliers?',
            options: ['Mean', 'Median', 'Range', 'Variance'],
            correctIndex: 1,
            explanation:
              'The median depends on the middle rank order rather than extreme values, making it robust against skew.',
            points: 10,
          },
        ],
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
        questions: [
          {
            id: 'qq_v2_02_01',
            questionType: 'mcq',
            prompt: 'Which Pandas method removes duplicate rows from a DataFrame?',
            options: ['df.dropna()', 'df.drop_duplicates()', 'df.unique()', 'df.fillna()'],
            correctIndex: 1,
            explanation: 'df.drop_duplicates() removes exact duplicate rows cleanly.',
            points: 10,
          },
          {
            id: 'qq_v2_02_02',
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
          },
          {
            id: 'qq_v2_02_03',
            questionType: 'true_false',
            prompt:
              'True or False: In a Star Schema data model, Dimension tables filter Fact tables through one-to-many relationships.',
            options: ['True', 'False'],
            correctIndex: 0,
            explanation: 'Dimension attributes slice quantitative facts via 1:* single-direction relationships.',
            points: 10,
          },
          {
            id: 'qq_v2_02_04',
            questionType: 'mcq',
            prompt: 'Which Python collection enforces unique elements and fast membership lookup?',
            options: ['List', 'Tuple', 'Set', 'String'],
            correctIndex: 2,
            explanation: 'A Python Set stores unique hashable elements with O(1) average membership checks.',
            points: 10,
          },
        ],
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
        questions: [
          {
            id: 'qq_v2_03_01',
            questionType: 'mcq',
            prompt:
              'Which analytics type investigates WHY regional churn spiked last quarter?',
            options: ['Descriptive Analytics', 'Diagnostic Analytics', 'Prescriptive Analytics', 'Ingestion'],
            correctIndex: 1,
            explanation: 'Diagnostic analytics drills into root causes to explain why a metric shifted.',
            points: 10,
          },
          {
            id: 'qq_v2_03_02',
            questionType: 'mcq',
            prompt:
              'Which SQL window function assigns consecutive ranks (1, 2, 2, 3) without gaps after ties?',
            options: ['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()', 'NTILE(4)'],
            correctIndex: 2,
            explanation: 'DENSE_RANK() assigns equal ranks to ties and increments sequentially without gaps.',
            points: 10,
          },
          {
            id: 'qq_v2_03_03',
            questionType: 'true_false',
            prompt:
              'True or False: In hypothesis testing with alpha = 0.05, a p-value of 0.012 gives statistical evidence to reject the null hypothesis.',
            options: ['True', 'False'],
            correctIndex: 0,
            explanation: 'Since p = 0.012 < alpha = 0.05, the observed result is statistically significant.',
            points: 10,
          },
          {
            id: 'qq_v2_03_04',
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
          },
          {
            id: 'qq_v2_03_05',
            questionType: 'mcq',
            prompt:
              'What makes a Data Analyst GitHub portfolio project stand out most to hiring managers?',
            options: [
              'Clear problem statement, clean reproducible code/SQL, dashboard visuals, and quantified business insights',
              'Uploading raw unformatted zip files with no README',
              'Hiding dataset assumptions and metrics',
              'Listing libraries without explaining results',
            ],
            correctIndex: 0,
            explanation: 'Recruiters look for structured business framing, reproducible analysis, and quantified recommendations.',
            points: 10,
          },
        ],
      },
    ];

    for (const qz of quizzesSeed) {
      batch.set(doc(db, 'quizzes', qz.id), {
        title: qz.title,
        description: qz.description,
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;

      qz.questions.forEach((qq, idx) => {
        batch.set(doc(db, 'quiz_questions', qq.id), {
          quizId: qz.id,
          questionType: qq.questionType,
          prompt: qq.prompt,
          options: qq.options,
          correctIndex: qq.correctIndex,
          explanation: qq.explanation,
          points: qq.points,
          orderIndex: idx + 1,
          isPublished: true,
          createdAt: serverTimestamp(),
        });
        opCount++;
      });
      await flushIfNeeded();
    }

    // 6. Announcements
    const announcementsSeed = [
      {
        id: 'ann_v2_01_welcome',
        title: 'Welcome to the 6-Month Job-Ready Data Analyst Program (10 Modules)',
        body: 'Follow the Beginner-to-Advanced roadmap across Excel, Statistics, SQL, Python, Power BI, Tableau, EDA, 7 Real-World Projects, and Interview Preparation.',
        category: 'General',
        isPinned: true,
      },
      {
        id: 'ann_v2_02_projects_live',
        title: '7 Real-World Portfolio Projects Now Live in the Projects Tab',
        body: 'Complete Excel Sales Dashboard, SQL Customer Analysis, Python EDA, Power BI Sales Dashboard, HR Analytics, E-Commerce Analysis, and Customer Churn Analysis with attached datasets.',
        category: 'Assignment',
        isPinned: false,
      },
      {
        id: 'ann_v2_03_interview_prep',
        title: 'Month 6 Career Sprint: Resume, LinkedIn, GitHub & Mock Assessments',
        body: 'Prepare your portfolio repositories in Module 10 and complete all timed technical assessments before requesting your Internship Completion Certificate.',
        category: 'Live Session',
        isPinned: false,
      },
    ];

    for (const ann of announcementsSeed) {
      batch.set(doc(db, 'announcements', ann.id), {
        title: ann.title,
        body: ann.body,
        category: ann.category,
        isPinned: ann.isPinned,
        isPublished: true,
        authorUid: callerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
    }

    // 7. 8-Module Interactive Excel Course (seeded in same batch before curriculum_v2 lock)
    batch.set(doc(db, 'internship_programs', EXCEL_COURSE_PROGRAM_ID), {
      title: 'Excel Training Course (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Microsoft Excel Data Analyst course covering Excel Basics, Basic Formulas, Logical Functions, Lookup Functions, Data Cleaning, Conditional Functions, Pivot Tables & Data Analysis, and Executive Dashboard Development.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    opCount++;
    await flushIfNeeded();

    for (const mod of EXCEL_COURSE_MODULES) {
      batch.set(doc(db, 'modules', mod.id), {
        programId: mod.programId,
        weekNumber: mod.weekNumber,
        title: mod.title.slice(0, 180),
        description: mod.description.slice(0, 2500),
        objectives: mod.objectives.slice(0, 20),
        practicalExercise: mod.practicalExercise.slice(0, 2500),
        orderIndex: mod.orderIndex,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const les of EXCEL_COURSE_LESSONS) {
      batch.set(doc(db, 'lessons', les.id), {
        moduleId: les.moduleId,
        weekNumber: les.weekNumber,
        title: les.title.slice(0, 180),
        summary: les.summary.slice(0, 1000),
        content: les.content.slice(0, 15000),
        videoUrl: '',
        durationMinutes: les.durationMinutes || 30,
        orderIndex: les.orderIndex || 1,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const res of EXCEL_COURSE_RESOURCES) {
      batch.set(doc(db, 'lesson_resources', res.id), {
        lessonId: res.lessonId || '',
        moduleId: res.moduleId,
        title: res.title.slice(0, 180),
        resourceType: res.resourceType,
        fileUrl: res.fileUrl.slice(0, 600),
        fileName: res.fileName.slice(0, 200),
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const a of EXCEL_COURSE_ASSIGNMENTS) {
      batch.set(doc(db, 'assignments', a.id), {
        title: a.title.slice(0, 180),
        instructions: a.instructions.slice(0, 6000),
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate.slice(0, 40),
        maxMarks: a.maxMarks,
        tasks: a.tasks.slice(0, 25),
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const af of EXCEL_COURSE_ASSIGNMENT_FILES) {
      batch.set(doc(db, 'assignment_files', af.id), {
        assignmentId: af.assignmentId,
        title: af.title.slice(0, 180),
        fileName: af.fileName.slice(0, 200),
        fileType: af.fileType.slice(0, 80),
        fileUrl: af.fileUrl.slice(0, 600),
        fileSize: af.fileSize,
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const p of EXCEL_COURSE_PROJECTS) {
      batch.set(doc(db, 'projects', p.id), {
        title: p.title.slice(0, 180),
        description: p.description.slice(0, 3000),
        tools: p.tools.slice(0, 12),
        deliverables: p.deliverables.slice(0, 20),
        datasetUrl: p.datasetUrl.slice(0, 600),
        datasetName: p.datasetName.slice(0, 200),
        dueDate: p.dueDate.slice(0, 40),
        maxMarks: p.maxMarks,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const qz of EXCEL_COURSE_QUIZZES) {
      batch.set(doc(db, 'quizzes', qz.id), {
        title: qz.title.slice(0, 180),
        description: qz.description.slice(0, 1500),
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const qq of EXCEL_COURSE_QUESTIONS) {
      batch.set(doc(db, 'quiz_questions', qq.id), {
        quizId: qq.quizId,
        questionType: qq.questionType,
        prompt: qq.prompt.slice(0, 1500),
        options: qq.options.slice(0, 6),
        correctIndex: qq.correctIndex,
        explanation: qq.explanation.slice(0, 1500),
        points: qq.points,
        orderIndex: qq.orderIndex,
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    // 8. 8-Module Interactive Power BI Course (seeded in same batch before curriculum_v2 lock)
    batch.set(doc(db, 'internship_programs', POWERBI_COURSE_PROGRAM_ID), {
      title: 'Power BI Training Course (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Microsoft Power BI Data Analyst course covering Data Import, Power Query, Star Schema Data Modeling, DAX Measures & Time Intelligence, Dashboard Visualization, and Power BI Service / RLS.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    opCount++;
    await flushIfNeeded();

    for (const mod of POWERBI_COURSE_MODULES) {
      batch.set(doc(db, 'modules', mod.id), {
        programId: mod.programId,
        weekNumber: mod.weekNumber,
        title: mod.title.slice(0, 180),
        description: mod.description.slice(0, 2500),
        objectives: mod.objectives.slice(0, 20),
        practicalExercise: mod.practicalExercise.slice(0, 2500),
        orderIndex: mod.orderIndex,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const les of POWERBI_COURSE_LESSONS) {
      batch.set(doc(db, 'lessons', les.id), {
        moduleId: les.moduleId,
        weekNumber: les.weekNumber,
        title: les.title.slice(0, 180),
        summary: les.summary.slice(0, 1000),
        content: les.content.slice(0, 15000),
        videoUrl: '',
        durationMinutes: les.durationMinutes || 35,
        orderIndex: les.orderIndex || 1,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const res of POWERBI_COURSE_RESOURCES) {
      batch.set(doc(db, 'lesson_resources', res.id), {
        lessonId: res.lessonId || '',
        moduleId: res.moduleId,
        title: res.title.slice(0, 180),
        resourceType: res.resourceType,
        fileUrl: res.fileUrl.slice(0, 600),
        fileName: res.fileName.slice(0, 200),
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const a of POWERBI_COURSE_ASSIGNMENTS) {
      batch.set(doc(db, 'assignments', a.id), {
        title: a.title.slice(0, 180),
        instructions: a.instructions.slice(0, 6000),
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate.slice(0, 40),
        maxMarks: a.maxMarks,
        tasks: a.tasks.slice(0, 25),
        submissionsEnabled: true,
        assignedToAll: true,
        assignedStudentUids: [],
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const af of POWERBI_COURSE_ASSIGNMENT_FILES) {
      batch.set(doc(db, 'assignment_files', af.id), {
        assignmentId: af.assignmentId,
        title: af.title.slice(0, 180),
        fileName: af.fileName.slice(0, 200),
        fileType: af.fileType.slice(0, 80),
        fileUrl: af.fileUrl.slice(0, 600),
        fileSize: af.fileSize,
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const p of POWERBI_COURSE_PROJECTS) {
      batch.set(doc(db, 'projects', p.id), {
        title: p.title.slice(0, 180),
        description: p.description.slice(0, 3000),
        tools: p.tools.slice(0, 12),
        deliverables: p.deliverables.slice(0, 20),
        datasetUrl: p.datasetUrl.slice(0, 600),
        datasetName: p.datasetName.slice(0, 200),
        dueDate: p.dueDate.slice(0, 40),
        maxMarks: p.maxMarks,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const qz of POWERBI_COURSE_QUIZZES) {
      batch.set(doc(db, 'quizzes', qz.id), {
        title: qz.title.slice(0, 180),
        description: qz.description.slice(0, 1500),
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const qq of POWERBI_COURSE_QUESTIONS) {
      batch.set(doc(db, 'quiz_questions', qq.id), {
        quizId: qq.quizId,
        questionType: qq.questionType,
        prompt: qq.prompt.slice(0, 1500),
        options: qq.options.slice(0, 6),
        correctIndex: qq.correctIndex,
        explanation: qq.explanation.slice(0, 1500),
        points: qq.points,
        orderIndex: qq.orderIndex,
        isPublished: true,
        createdAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    batch.set(metaRef, {
      seededAt: serverTimestamp(),
      seededBy: callerUid,
      version: 2,
    });

    await batch.commit();
    return {
      seeded: true,
      message:
        '10-Module Data Analyst curriculum + 8-Module Excel Course + 8-Module Power BI Course initialized.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'curriculum_seed_v2');
  }
}

export async function syncDetailedTextCurriculum(
  callerUid: string
): Promise<{ seeded: boolean; message: string }> {
  const metaRef = doc(db, 'system_meta', 'curriculum_v2');
  try {
    const metaSnap = await getDoc(metaRef);
    if (!metaSnap.exists()) {
      return await seedInitialCurriculum(callerUid);
    }

    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 400) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    for (const mod of CURRICULUM_MODULES) {
      const modRef = doc(db, 'modules', mod.id);
      const modSnap = await getDoc(modRef);
      const modPayload = {
        programId: V2_PROGRAM_ID,
        weekNumber: mod.weekNumber,
        title: mod.title,
        description: mod.description,
        objectives: mod.objectives,
        practicalExercise: mod.practicalExercise,
        orderIndex: mod.weekNumber,
        isPublished: true,
        updatedAt: serverTimestamp(),
      };
      if (modSnap.exists()) {
        batch.update(modRef, modPayload);
      } else {
        batch.set(modRef, { ...modPayload, createdAt: serverTimestamp() });
      }
      opCount++;
      await flushIfNeeded();

      for (let idx = 0; idx < mod.lessons.length; idx++) {
        const les = mod.lessons[idx];
        const detailed = DETAILED_LESSONS[les.id];
        const lesRef = doc(db, 'lessons', les.id);
        const lesSnap = await getDoc(lesRef);
        const lesPayload = {
          moduleId: mod.id,
          weekNumber: mod.weekNumber,
          title: les.title,
          summary: (detailed?.summary || les.summary).slice(0, 1000),
          content: (detailed?.content || les.content).slice(0, 15000),
          videoUrl: '',
          durationMinutes: detailed?.durationMinutes || les.durationMinutes,
          orderIndex: idx + 1,
          isPublished: true,
          updatedAt: serverTimestamp(),
        };
        if (lesSnap.exists()) {
          batch.update(lesRef, lesPayload);
        } else {
          batch.set(lesRef, { ...lesPayload, createdAt: serverTimestamp() });
        }
        opCount++;
        await flushIfNeeded();
      }
    }

    batch.update(metaRef, {
      seededAt: serverTimestamp(),
      seededBy: callerUid,
      version: 5,
    });
    await batch.commit();

    await seedExcelCourseCurriculum(callerUid, { overwriteExisting: true });
    await seedPowerBICourseCurriculum(callerUid, { overwriteExisting: true });
    await seedPythonCourseCurriculum(callerUid, { overwriteExisting: true });
    await seedSqlCourseCurriculum(callerUid, { overwriteExisting: true });
    await seedStatisticsCourseCurriculum(callerUid, { overwriteExisting: true });
    await seedTableauCourseCurriculum(callerUid, { overwriteExisting: true });

    return {
      seeded: true,
      message:
        'Detailed 8-module Excel, SQL, Statistics, Power BI, Tableau & Python courses synchronized to Firestore.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'curriculum_sync_text_v3');
  }
}

let inFlightExcelSeed: Promise<{ seeded: boolean; message: string }> | null = null;

export async function seedExcelCourseCurriculum(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  if (inFlightExcelSeed && !options?.overwriteExisting) {
    return inFlightExcelSeed;
  }
  const run = runExcelCourseSeed(callerUid, options);
  if (!options?.overwriteExisting) {
    inFlightExcelSeed = run;
  }
  try {
    return await run;
  } finally {
    if (!options?.overwriteExisting) {
      inFlightExcelSeed = null;
    }
  }
}

async function runExcelCourseSeed(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  const excelMetaRef = doc(db, 'system_meta', 'excel_course_v1');
  if (!options?.overwriteExisting) {
    try {
      const snap = await getDoc(excelMetaRef);
      if (snap.exists()) {
        return { seeded: false, message: '8-Module Excel Course is already synced.' };
      }
    } catch {
      // Proceed for admins if meta check was missing
    }
  }

  try {
    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 380) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    const upsert = async (
      colName: string,
      docId: string,
      payload: Record<string, unknown>,
      optionsArg?: { hasUpdatedAt?: boolean }
    ) => {
      const ref = doc(db, colName, docId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (optionsArg?.hasUpdatedAt !== false) {
          batch.update(ref, { ...payload, updatedAt: serverTimestamp() });
        } else {
          batch.update(ref, payload);
        }
      } else {
        const timestamps: Record<string, unknown> = { createdAt: serverTimestamp() };
        if (optionsArg?.hasUpdatedAt !== false) {
          timestamps.updatedAt = serverTimestamp();
        }
        batch.set(ref, { ...payload, ...timestamps });
      }
      opCount++;
      await flushIfNeeded();
    };

    await upsert('internship_programs', EXCEL_COURSE_PROGRAM_ID, {
      title: 'Excel Training Course (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Microsoft Excel Data Analyst course covering Excel Basics, Basic Formulas, Logical Functions, Lookup Functions, Data Cleaning, Conditional Functions, Pivot Tables & Data Analysis, and Executive Dashboard Development.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
    });

    for (const mod of EXCEL_COURSE_MODULES) {
      await upsert('modules', mod.id, {
        programId: mod.programId,
        weekNumber: mod.weekNumber,
        title: mod.title.slice(0, 180),
        description: mod.description.slice(0, 2500),
        objectives: mod.objectives.slice(0, 20),
        practicalExercise: mod.practicalExercise.slice(0, 2500),
        orderIndex: mod.orderIndex,
        isPublished: mod.isPublished,
      });
    }

    for (const les of EXCEL_COURSE_LESSONS) {
      await upsert('lessons', les.id, {
        moduleId: les.moduleId,
        weekNumber: les.weekNumber,
        title: les.title.slice(0, 180),
        summary: les.summary.slice(0, 1000),
        content: les.content.slice(0, 15000),
        videoUrl: '',
        durationMinutes: les.durationMinutes || 30,
        orderIndex: les.orderIndex || 1,
        isPublished: les.isPublished,
      });
    }

    for (const res of EXCEL_COURSE_RESOURCES) {
      await upsert(
        'lesson_resources',
        res.id,
        {
          lessonId: res.lessonId || '',
          moduleId: res.moduleId,
          title: res.title.slice(0, 180),
          resourceType: res.resourceType,
          fileUrl: res.fileUrl.slice(0, 600),
          fileName: res.fileName.slice(0, 200),
          isPublished: res.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const a of EXCEL_COURSE_ASSIGNMENTS) {
      await upsert('assignments', a.id, {
        title: a.title.slice(0, 180),
        instructions: a.instructions.slice(0, 6000),
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate.slice(0, 40),
        maxMarks: a.maxMarks,
        tasks: a.tasks.slice(0, 25),
        submissionsEnabled: a.submissionsEnabled,
        assignedToAll: a.assignedToAll,
        assignedStudentUids: a.assignedStudentUids.slice(0, 200),
        isPublished: a.isPublished,
      });
    }

    for (const af of EXCEL_COURSE_ASSIGNMENT_FILES) {
      await upsert(
        'assignment_files',
        af.id,
        {
          assignmentId: af.assignmentId,
          title: af.title.slice(0, 180),
          fileName: af.fileName.slice(0, 200),
          fileType: af.fileType.slice(0, 80),
          fileUrl: af.fileUrl.slice(0, 600),
          fileSize: af.fileSize,
          isPublished: af.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const p of EXCEL_COURSE_PROJECTS) {
      await upsert('projects', p.id, {
        title: p.title.slice(0, 180),
        description: p.description.slice(0, 3000),
        tools: p.tools.slice(0, 12),
        deliverables: p.deliverables.slice(0, 20),
        datasetUrl: p.datasetUrl.slice(0, 600),
        datasetName: p.datasetName.slice(0, 200),
        dueDate: p.dueDate.slice(0, 40),
        maxMarks: p.maxMarks,
        isPublished: p.isPublished,
      });
    }

    for (const qz of EXCEL_COURSE_QUIZZES) {
      await upsert('quizzes', qz.id, {
        title: qz.title.slice(0, 180),
        description: qz.description.slice(0, 1500),
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: qz.isPublished,
      });
    }

    for (const qq of EXCEL_COURSE_QUESTIONS) {
      await upsert(
        'quiz_questions',
        qq.id,
        {
          quizId: qq.quizId,
          questionType: qq.questionType,
          prompt: qq.prompt.slice(0, 1500),
          options: qq.options.slice(0, 6),
          correctIndex: qq.correctIndex,
          explanation: qq.explanation.slice(0, 1500),
          points: qq.points,
          orderIndex: qq.orderIndex,
          isPublished: qq.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    const metaSnap = await getDoc(excelMetaRef);
    if (metaSnap.exists()) {
      batch.update(excelMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    } else {
      batch.set(excelMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    }

    await batch.commit();
    return {
      seeded: true,
      message: '8-Module Excel Course (16 lessons, 8 quizzes, 4 assignments, 4 projects) synced to Firestore.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'excel_course_seed_v1');
  }
}

let inFlightPowerBISeed: Promise<{ seeded: boolean; message: string }> | null = null;

export async function seedPowerBICourseCurriculum(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  if (inFlightPowerBISeed && !options?.overwriteExisting) {
    return inFlightPowerBISeed;
  }
  const run = runPowerBICourseSeed(callerUid, options);
  if (!options?.overwriteExisting) {
    inFlightPowerBISeed = run;
  }
  try {
    return await run;
  } finally {
    if (!options?.overwriteExisting) {
      inFlightPowerBISeed = null;
    }
  }
}

async function runPowerBICourseSeed(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  const pbiMetaRef = doc(db, 'system_meta', 'powerbi_course_v1');
  if (!options?.overwriteExisting) {
    try {
      const snap = await getDoc(pbiMetaRef);
      if (snap.exists()) {
        return { seeded: false, message: '8-Module Power BI Course is already synced.' };
      }
    } catch {
      // Proceed for admins if meta check was missing
    }
  }

  try {
    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 380) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    const upsert = async (
      colName: string,
      docId: string,
      payload: Record<string, unknown>,
      optionsArg?: { hasUpdatedAt?: boolean }
    ) => {
      const ref = doc(db, colName, docId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (optionsArg?.hasUpdatedAt !== false) {
          batch.update(ref, { ...payload, updatedAt: serverTimestamp() });
        } else {
          batch.update(ref, payload);
        }
      } else {
        const timestamps: Record<string, unknown> = { createdAt: serverTimestamp() };
        if (optionsArg?.hasUpdatedAt !== false) {
          timestamps.updatedAt = serverTimestamp();
        }
        batch.set(ref, { ...payload, ...timestamps });
      }
      opCount++;
      await flushIfNeeded();
    };

    await upsert('internship_programs', POWERBI_COURSE_PROGRAM_ID, {
      title: 'Power BI Training Course (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Microsoft Power BI Data Analyst course covering Data Import, Power Query, Star Schema Data Modeling, DAX Measures & Time Intelligence, Dashboard Visualization, and Power BI Service / RLS.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
    });

    for (const mod of POWERBI_COURSE_MODULES) {
      await upsert('modules', mod.id, {
        programId: mod.programId,
        weekNumber: mod.weekNumber,
        title: mod.title.slice(0, 180),
        description: mod.description.slice(0, 2500),
        objectives: mod.objectives.slice(0, 20),
        practicalExercise: mod.practicalExercise.slice(0, 2500),
        orderIndex: mod.orderIndex,
        isPublished: mod.isPublished,
      });
    }

    for (const les of POWERBI_COURSE_LESSONS) {
      await upsert('lessons', les.id, {
        moduleId: les.moduleId,
        weekNumber: les.weekNumber,
        title: les.title.slice(0, 180),
        summary: les.summary.slice(0, 1000),
        content: les.content.slice(0, 15000),
        videoUrl: '',
        durationMinutes: les.durationMinutes || 35,
        orderIndex: les.orderIndex || 1,
        isPublished: les.isPublished,
      });
    }

    for (const res of POWERBI_COURSE_RESOURCES) {
      await upsert(
        'lesson_resources',
        res.id,
        {
          lessonId: res.lessonId || '',
          moduleId: res.moduleId,
          title: res.title.slice(0, 180),
          resourceType: res.resourceType,
          fileUrl: res.fileUrl.slice(0, 600),
          fileName: res.fileName.slice(0, 200),
          isPublished: res.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const a of POWERBI_COURSE_ASSIGNMENTS) {
      await upsert('assignments', a.id, {
        title: a.title.slice(0, 180),
        instructions: a.instructions.slice(0, 6000),
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate.slice(0, 40),
        maxMarks: a.maxMarks,
        tasks: a.tasks.slice(0, 25),
        submissionsEnabled: a.submissionsEnabled,
        assignedToAll: a.assignedToAll,
        assignedStudentUids: a.assignedStudentUids.slice(0, 200),
        isPublished: a.isPublished,
      });
    }

    for (const af of POWERBI_COURSE_ASSIGNMENT_FILES) {
      await upsert(
        'assignment_files',
        af.id,
        {
          assignmentId: af.assignmentId,
          title: af.title.slice(0, 180),
          fileName: af.fileName.slice(0, 200),
          fileType: af.fileType.slice(0, 80),
          fileUrl: af.fileUrl.slice(0, 600),
          fileSize: af.fileSize,
          isPublished: af.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const p of POWERBI_COURSE_PROJECTS) {
      await upsert('projects', p.id, {
        title: p.title.slice(0, 180),
        description: p.description.slice(0, 3000),
        tools: p.tools.slice(0, 12),
        deliverables: p.deliverables.slice(0, 20),
        datasetUrl: p.datasetUrl.slice(0, 600),
        datasetName: p.datasetName.slice(0, 200),
        dueDate: p.dueDate.slice(0, 40),
        maxMarks: p.maxMarks,
        isPublished: p.isPublished,
      });
    }

    for (const qz of POWERBI_COURSE_QUIZZES) {
      await upsert('quizzes', qz.id, {
        title: qz.title.slice(0, 180),
        description: qz.description.slice(0, 1500),
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: qz.isPublished,
      });
    }

    for (const qq of POWERBI_COURSE_QUESTIONS) {
      await upsert(
        'quiz_questions',
        qq.id,
        {
          quizId: qq.quizId,
          questionType: qq.questionType,
          prompt: qq.prompt.slice(0, 1500),
          options: qq.options.slice(0, 6),
          correctIndex: qq.correctIndex,
          explanation: qq.explanation.slice(0, 1500),
          points: qq.points,
          orderIndex: qq.orderIndex,
          isPublished: qq.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    const metaSnap = await getDoc(pbiMetaRef);
    if (metaSnap.exists()) {
      batch.update(pbiMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    } else {
      batch.set(pbiMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    }

    await batch.commit();
    return {
      seeded: true,
      message: '8-Module Power BI Course (16 lessons, 8 quizzes, 4 assignments, 4 projects) synced to Firestore.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'powerbi_course_seed_v1');
  }
}

let inFlightPythonSeed: Promise<{ seeded: boolean; message: string }> | null = null;

export async function seedPythonCourseCurriculum(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  if (inFlightPythonSeed && !options?.overwriteExisting) {
    return inFlightPythonSeed;
  }
  const run = runPythonCourseSeed(callerUid, options);
  if (!options?.overwriteExisting) {
    inFlightPythonSeed = run;
  }
  try {
    return await run;
  } finally {
    if (!options?.overwriteExisting) {
      inFlightPythonSeed = null;
    }
  }
}

async function runPythonCourseSeed(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  const pyMetaRef = doc(db, 'system_meta', 'python_course_v1');
  if (!options?.overwriteExisting) {
    try {
      const snap = await getDoc(pyMetaRef);
      if (snap.exists()) {
        return { seeded: false, message: '8-Module Python Course is already synced.' };
      }
    } catch {
      // Proceed for admins if meta check was missing
    }
  }

  try {
    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 380) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    const upsert = async (
      colName: string,
      docId: string,
      payload: Record<string, unknown>,
      optionsArg?: { hasUpdatedAt?: boolean }
    ) => {
      const ref = doc(db, colName, docId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (optionsArg?.hasUpdatedAt !== false) {
          batch.update(ref, { ...payload, updatedAt: serverTimestamp() });
        } else {
          batch.update(ref, payload);
        }
      } else {
        const timestamps: Record<string, unknown> = { createdAt: serverTimestamp() };
        if (optionsArg?.hasUpdatedAt !== false) {
          timestamps.updatedAt = serverTimestamp();
        }
        batch.set(ref, { ...payload, ...timestamps });
      }
      opCount++;
      await flushIfNeeded();
    };

    await upsert('internship_programs', PYTHON_COURSE_PROGRAM_ID, {
      title: 'Python for Data Analytics (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Python Data Analyst course covering Python Foundations, NumPy Vectorization, Pandas DataFrames, Data Cleaning & Outliers, GroupBy & Merge, Matplotlib/Seaborn EDA, and Automated Pipelines.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
    });

    for (const mod of PYTHON_COURSE_MODULES) {
      await upsert('modules', mod.id, {
        programId: mod.programId,
        weekNumber: mod.weekNumber,
        title: mod.title.slice(0, 180),
        description: mod.description.slice(0, 2500),
        objectives: mod.objectives.slice(0, 20),
        practicalExercise: mod.practicalExercise.slice(0, 2500),
        orderIndex: mod.orderIndex,
        isPublished: mod.isPublished,
      });
    }

    for (const les of PYTHON_COURSE_LESSONS) {
      await upsert('lessons', les.id, {
        moduleId: les.moduleId,
        weekNumber: les.weekNumber,
        title: les.title.slice(0, 180),
        summary: les.summary.slice(0, 1000),
        content: les.content.slice(0, 15000),
        videoUrl: '',
        durationMinutes: les.durationMinutes || 35,
        orderIndex: les.orderIndex || 1,
        isPublished: les.isPublished,
      });
    }

    for (const res of PYTHON_COURSE_RESOURCES) {
      await upsert(
        'lesson_resources',
        res.id,
        {
          lessonId: res.lessonId || '',
          moduleId: res.moduleId,
          title: res.title.slice(0, 180),
          resourceType: res.resourceType,
          fileUrl: res.fileUrl.slice(0, 600),
          fileName: res.fileName.slice(0, 200),
          isPublished: res.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const a of PYTHON_COURSE_ASSIGNMENTS) {
      await upsert('assignments', a.id, {
        title: a.title.slice(0, 180),
        instructions: a.instructions.slice(0, 6000),
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate.slice(0, 40),
        maxMarks: a.maxMarks,
        tasks: a.tasks.slice(0, 25),
        submissionsEnabled: a.submissionsEnabled,
        assignedToAll: a.assignedToAll,
        assignedStudentUids: a.assignedStudentUids.slice(0, 200),
        isPublished: a.isPublished,
      });
    }

    for (const af of PYTHON_COURSE_ASSIGNMENT_FILES) {
      await upsert(
        'assignment_files',
        af.id,
        {
          assignmentId: af.assignmentId,
          title: af.title.slice(0, 180),
          fileName: af.fileName.slice(0, 200),
          fileType: af.fileType.slice(0, 80),
          fileUrl: af.fileUrl.slice(0, 600),
          fileSize: af.fileSize,
          isPublished: af.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const p of PYTHON_COURSE_PROJECTS) {
      await upsert('projects', p.id, {
        title: p.title.slice(0, 180),
        description: p.description.slice(0, 3000),
        tools: p.tools.slice(0, 12),
        deliverables: p.deliverables.slice(0, 20),
        datasetUrl: p.datasetUrl.slice(0, 600),
        datasetName: p.datasetName.slice(0, 200),
        dueDate: p.dueDate.slice(0, 40),
        maxMarks: p.maxMarks,
        isPublished: p.isPublished,
      });
    }

    for (const qz of PYTHON_COURSE_QUIZZES) {
      await upsert('quizzes', qz.id, {
        title: qz.title.slice(0, 180),
        description: qz.description.slice(0, 1500),
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: qz.isPublished,
      });
    }

    for (const qq of PYTHON_COURSE_QUESTIONS) {
      await upsert(
        'quiz_questions',
        qq.id,
        {
          quizId: qq.quizId,
          questionType: qq.questionType,
          prompt: qq.prompt.slice(0, 1500),
          options: qq.options.slice(0, 6),
          correctIndex: qq.correctIndex,
          explanation: qq.explanation.slice(0, 1500),
          points: qq.points,
          orderIndex: qq.orderIndex,
          isPublished: qq.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    const metaSnap = await getDoc(pyMetaRef);
    if (metaSnap.exists()) {
      batch.update(pyMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    } else {
      batch.set(pyMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    }

    await batch.commit();
    return {
      seeded: true,
      message: '8-Module Python Course (16 lessons, 8 quizzes, 4 assignments, 4 projects) synced to Firestore.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'python_course_seed_v1');
  }
}

let inFlightSqlSeed: Promise<{ seeded: boolean; message: string }> | null = null;

export async function seedSqlCourseCurriculum(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  if (inFlightSqlSeed && !options?.overwriteExisting) {
    return inFlightSqlSeed;
  }
  const run = runSqlCourseSeed(callerUid, options);
  if (!options?.overwriteExisting) {
    inFlightSqlSeed = run;
  }
  try {
    return await run;
  } finally {
    if (!options?.overwriteExisting) {
      inFlightSqlSeed = null;
    }
  }
}

async function runSqlCourseSeed(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  const sqlMetaRef = doc(db, 'system_meta', 'sql_course_v1');
  if (!options?.overwriteExisting) {
    try {
      const snap = await getDoc(sqlMetaRef);
      if (snap.exists()) {
        return { seeded: false, message: '8-Module SQL Course is already synced.' };
      }
    } catch {
      // Proceed for admins if meta check was missing
    }
  }

  try {
    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 380) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    const upsert = async (
      colName: string,
      docId: string,
      payload: Record<string, unknown>,
      optionsArg?: { hasUpdatedAt?: boolean }
    ) => {
      const ref = doc(db, colName, docId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (optionsArg?.hasUpdatedAt !== false) {
          batch.update(ref, { ...payload, updatedAt: serverTimestamp() });
        } else {
          batch.update(ref, payload);
        }
      } else {
        const timestamps: Record<string, unknown> = { createdAt: serverTimestamp() };
        if (optionsArg?.hasUpdatedAt !== false) {
          timestamps.updatedAt = serverTimestamp();
        }
        batch.set(ref, { ...payload, ...timestamps });
      }
      opCount++;
      await flushIfNeeded();
    };

    await upsert('internship_programs', SQL_COURSE_PROGRAM_ID, {
      title: 'SQL for Data Analytics (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on SQL Data Analyst track covering Relational Schemas, WHERE & NULLs, GROUP BY & CASE, Multi-Table Joins, Subqueries & CTEs, Window Functions, Data QA, and Analytical Views.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
    });

    for (const mod of SQL_COURSE_MODULES) {
      await upsert('modules', mod.id, {
        programId: mod.programId,
        weekNumber: mod.weekNumber,
        title: mod.title.slice(0, 180),
        description: mod.description.slice(0, 2500),
        objectives: mod.objectives.slice(0, 20),
        practicalExercise: mod.practicalExercise.slice(0, 2500),
        orderIndex: mod.orderIndex,
        isPublished: mod.isPublished,
      });
    }

    for (const les of SQL_COURSE_LESSONS) {
      await upsert('lessons', les.id, {
        moduleId: les.moduleId,
        weekNumber: les.weekNumber,
        title: les.title.slice(0, 180),
        summary: les.summary.slice(0, 1000),
        content: les.content.slice(0, 15000),
        videoUrl: '',
        durationMinutes: les.durationMinutes || 35,
        orderIndex: les.orderIndex || 1,
        isPublished: les.isPublished,
      });
    }

    for (const res of SQL_COURSE_RESOURCES) {
      await upsert(
        'lesson_resources',
        res.id,
        {
          lessonId: res.lessonId || '',
          moduleId: res.moduleId,
          title: res.title.slice(0, 180),
          resourceType: res.resourceType,
          fileUrl: res.fileUrl.slice(0, 600),
          fileName: res.fileName.slice(0, 200),
          isPublished: res.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const a of SQL_COURSE_ASSIGNMENTS) {
      await upsert('assignments', a.id, {
        title: a.title.slice(0, 180),
        instructions: a.instructions.slice(0, 6000),
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate.slice(0, 40),
        maxMarks: a.maxMarks,
        tasks: a.tasks.slice(0, 25),
        submissionsEnabled: a.submissionsEnabled,
        assignedToAll: a.assignedToAll,
        assignedStudentUids: a.assignedStudentUids.slice(0, 200),
        isPublished: a.isPublished,
      });
    }

    for (const af of SQL_COURSE_ASSIGNMENT_FILES) {
      await upsert(
        'assignment_files',
        af.id,
        {
          assignmentId: af.assignmentId,
          title: af.title.slice(0, 180),
          fileName: af.fileName.slice(0, 200),
          fileType: af.fileType.slice(0, 80),
          fileUrl: af.fileUrl.slice(0, 600),
          fileSize: af.fileSize,
          isPublished: af.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const p of SQL_COURSE_PROJECTS) {
      await upsert('projects', p.id, {
        title: p.title.slice(0, 180),
        description: p.description.slice(0, 3000),
        tools: p.tools.slice(0, 12),
        deliverables: p.deliverables.slice(0, 20),
        datasetUrl: p.datasetUrl.slice(0, 600),
        datasetName: p.datasetName.slice(0, 200),
        dueDate: p.dueDate.slice(0, 40),
        maxMarks: p.maxMarks,
        isPublished: p.isPublished,
      });
    }

    for (const qz of SQL_COURSE_QUIZZES) {
      await upsert('quizzes', qz.id, {
        title: qz.title.slice(0, 180),
        description: qz.description.slice(0, 1500),
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: qz.isPublished,
      });
    }

    for (const qq of SQL_COURSE_QUESTIONS) {
      await upsert(
        'quiz_questions',
        qq.id,
        {
          quizId: qq.quizId,
          questionType: qq.questionType,
          prompt: qq.prompt.slice(0, 1500),
          options: qq.options.slice(0, 6),
          correctIndex: qq.correctIndex,
          explanation: qq.explanation.slice(0, 1500),
          points: qq.points,
          orderIndex: qq.orderIndex,
          isPublished: qq.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    const metaSnap = await getDoc(sqlMetaRef);
    if (metaSnap.exists()) {
      batch.update(sqlMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    } else {
      batch.set(sqlMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    }

    await batch.commit();
    return {
      seeded: true,
      message: '8-Module SQL Course (16 lessons, 8 quizzes, 4 assignments, 4 projects) synced to Firestore.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sql_course_seed_v1');
  }
}

let inFlightStatisticsSeed: Promise<{ seeded: boolean; message: string }> | null = null;

export async function seedStatisticsCourseCurriculum(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  if (inFlightStatisticsSeed && !options?.overwriteExisting) {
    return inFlightStatisticsSeed;
  }
  const run = runStatisticsCourseSeed(callerUid, options);
  if (!options?.overwriteExisting) {
    inFlightStatisticsSeed = run;
  }
  try {
    return await run;
  } finally {
    if (!options?.overwriteExisting) {
      inFlightStatisticsSeed = null;
    }
  }
}

async function runStatisticsCourseSeed(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  const statsMetaRef = doc(db, 'system_meta', 'statistics_course_v1');
  if (!options?.overwriteExisting) {
    try {
      const snap = await getDoc(statsMetaRef);
      if (snap.exists()) {
        return { seeded: false, message: '8-Module Statistics Course is already synced.' };
      }
    } catch {
      // Proceed for admins if meta check was missing
    }
  }

  try {
    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 380) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    const upsert = async (
      colName: string,
      docId: string,
      payload: Record<string, unknown>,
      optionsArg?: { hasUpdatedAt?: boolean }
    ) => {
      const ref = doc(db, colName, docId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (optionsArg?.hasUpdatedAt !== false) {
          batch.update(ref, { ...payload, updatedAt: serverTimestamp() });
        } else {
          batch.update(ref, payload);
        }
      } else {
        const timestamps: Record<string, unknown> = { createdAt: serverTimestamp() };
        if (optionsArg?.hasUpdatedAt !== false) {
          timestamps.updatedAt = serverTimestamp();
        }
        batch.set(ref, { ...payload, ...timestamps });
      }
      opCount++;
      await flushIfNeeded();
    };

    await upsert('internship_programs', STATISTICS_COURSE_PROGRAM_ID, {
      title: 'Statistics for Data Analysts (Applied Inference · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Statistics track covering Descriptive Metrics, Tukey Outliers, Probability & Bayes, Normal Z-Scores, Confidence Intervals, A/B Hypothesis Testing, Pearson Correlation, and OLS Linear Regression.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
    });

    for (const mod of STATISTICS_COURSE_MODULES) {
      await upsert('modules', mod.id, {
        programId: mod.programId,
        weekNumber: mod.weekNumber,
        title: mod.title.slice(0, 180),
        description: mod.description.slice(0, 2500),
        objectives: mod.objectives.slice(0, 20),
        practicalExercise: mod.practicalExercise.slice(0, 2500),
        orderIndex: mod.orderIndex,
        isPublished: mod.isPublished,
      });
    }

    for (const les of STATISTICS_COURSE_LESSONS) {
      await upsert('lessons', les.id, {
        moduleId: les.moduleId,
        weekNumber: les.weekNumber,
        title: les.title.slice(0, 180),
        summary: les.summary.slice(0, 1000),
        content: les.content.slice(0, 15000),
        videoUrl: '',
        durationMinutes: les.durationMinutes || 30,
        orderIndex: les.orderIndex || 1,
        isPublished: les.isPublished,
      });
    }

    for (const res of STATISTICS_COURSE_RESOURCES) {
      await upsert(
        'lesson_resources',
        res.id,
        {
          lessonId: res.lessonId || '',
          moduleId: res.moduleId,
          title: res.title.slice(0, 180),
          resourceType: res.resourceType,
          fileUrl: res.fileUrl.slice(0, 600),
          fileName: res.fileName.slice(0, 200),
          isPublished: res.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const a of STATISTICS_COURSE_ASSIGNMENTS) {
      await upsert('assignments', a.id, {
        title: a.title.slice(0, 180),
        instructions: a.instructions.slice(0, 6000),
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate.slice(0, 40),
        maxMarks: a.maxMarks,
        tasks: a.tasks.slice(0, 25),
        submissionsEnabled: a.submissionsEnabled,
        assignedToAll: a.assignedToAll,
        assignedStudentUids: a.assignedStudentUids.slice(0, 200),
        isPublished: a.isPublished,
      });
    }

    for (const af of STATISTICS_COURSE_ASSIGNMENT_FILES) {
      await upsert(
        'assignment_files',
        af.id,
        {
          assignmentId: af.assignmentId,
          title: af.title.slice(0, 180),
          fileName: af.fileName.slice(0, 200),
          fileType: af.fileType.slice(0, 80),
          fileUrl: af.fileUrl.slice(0, 600),
          fileSize: af.fileSize,
          isPublished: af.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const p of STATISTICS_COURSE_PROJECTS) {
      await upsert('projects', p.id, {
        title: p.title.slice(0, 180),
        description: p.description.slice(0, 3000),
        tools: p.tools.slice(0, 12),
        deliverables: p.deliverables.slice(0, 20),
        datasetUrl: p.datasetUrl.slice(0, 600),
        datasetName: p.datasetName.slice(0, 200),
        dueDate: p.dueDate.slice(0, 40),
        maxMarks: p.maxMarks,
        isPublished: p.isPublished,
      });
    }

    for (const qz of STATISTICS_COURSE_QUIZZES) {
      await upsert('quizzes', qz.id, {
        title: qz.title.slice(0, 180),
        description: qz.description.slice(0, 1500),
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: qz.isPublished,
      });
    }

    for (const qq of STATISTICS_COURSE_QUESTIONS) {
      await upsert(
        'quiz_questions',
        qq.id,
        {
          quizId: qq.quizId,
          questionType: qq.questionType,
          prompt: qq.prompt.slice(0, 1500),
          options: qq.options.slice(0, 6),
          correctIndex: qq.correctIndex,
          explanation: qq.explanation.slice(0, 1500),
          points: qq.points,
          orderIndex: qq.orderIndex,
          isPublished: qq.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    const metaSnap = await getDoc(statsMetaRef);
    if (metaSnap.exists()) {
      batch.update(statsMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    } else {
      batch.set(statsMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    }

    await batch.commit();
    return {
      seeded: true,
      message: '8-Module Statistics Course (16 lessons, 8 quizzes, 4 assignments, 4 projects) synced to Firestore.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'statistics_course_seed_v1');
  }
}

let inFlightTableauSeed: Promise<{ seeded: boolean; message: string }> | null = null;

export async function seedTableauCourseCurriculum(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  if (inFlightTableauSeed && !options?.overwriteExisting) {
    return inFlightTableauSeed;
  }
  const run = runTableauCourseSeed(callerUid, options);
  if (!options?.overwriteExisting) {
    inFlightTableauSeed = run;
  }
  try {
    return await run;
  } finally {
    if (!options?.overwriteExisting) {
      inFlightTableauSeed = null;
    }
  }
}

async function runTableauCourseSeed(
  callerUid: string,
  options?: { overwriteExisting?: boolean }
): Promise<{ seeded: boolean; message: string }> {
  const tabMetaRef = doc(db, 'system_meta', 'tableau_course_v1');
  if (!options?.overwriteExisting) {
    try {
      const snap = await getDoc(tabMetaRef);
      if (snap.exists()) {
        return { seeded: false, message: '8-Module Tableau Course is already synced.' };
      }
    } catch {
      // Proceed for admins if meta check was missing
    }
  }

  try {
    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 380) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    const upsert = async (
      colName: string,
      docId: string,
      payload: Record<string, unknown>,
      optionsArg?: { hasUpdatedAt?: boolean }
    ) => {
      const ref = doc(db, colName, docId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (optionsArg?.hasUpdatedAt !== false) {
          batch.update(ref, { ...payload, updatedAt: serverTimestamp() });
        } else {
          batch.update(ref, payload);
        }
      } else {
        const timestamps: Record<string, unknown> = { createdAt: serverTimestamp() };
        if (optionsArg?.hasUpdatedAt !== false) {
          timestamps.updatedAt = serverTimestamp();
        }
        batch.set(ref, { ...payload, ...timestamps });
      }
      opCount++;
      await flushIfNeeded();
    };

    await upsert('internship_programs', TABLEAU_COURSE_PROGRAM_ID, {
      title: 'Tableau Visual Analytics Track (Beginner to Advanced · 8 Modules)',
      description:
        'Complete 2-week (14-day) hands-on Tableau Data Analyst course covering Blue vs. Green Pills, Relationships, Dual-Axis Charts, Context Filters, FIXED/INCLUDE LODs, What-If Parameters, and Executive Stories.',
      durationWeeks: 2,
      organizationName: 'DataCraft Analytics Academy',
      authorizedSignatory: 'Priti Gaikwad, Lead Analytics Director',
      isActive: true,
    });

    for (const mod of TABLEAU_COURSE_MODULES) {
      await upsert('modules', mod.id, {
        programId: mod.programId,
        weekNumber: mod.weekNumber,
        title: mod.title.slice(0, 180),
        description: mod.description.slice(0, 2500),
        objectives: mod.objectives.slice(0, 20),
        practicalExercise: mod.practicalExercise.slice(0, 2500),
        orderIndex: mod.orderIndex,
        isPublished: mod.isPublished,
      });
    }

    for (const les of TABLEAU_COURSE_LESSONS) {
      await upsert('lessons', les.id, {
        moduleId: les.moduleId,
        weekNumber: les.weekNumber,
        title: les.title.slice(0, 180),
        summary: les.summary.slice(0, 1000),
        content: les.content.slice(0, 15000),
        videoUrl: '',
        durationMinutes: les.durationMinutes || 30,
        orderIndex: les.orderIndex || 1,
        isPublished: les.isPublished,
      });
    }

    for (const res of TABLEAU_COURSE_RESOURCES) {
      await upsert(
        'lesson_resources',
        res.id,
        {
          lessonId: res.lessonId || '',
          moduleId: res.moduleId,
          title: res.title.slice(0, 180),
          resourceType: res.resourceType,
          fileUrl: res.fileUrl.slice(0, 600),
          fileName: res.fileName.slice(0, 200),
          isPublished: res.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const a of TABLEAU_COURSE_ASSIGNMENTS) {
      await upsert('assignments', a.id, {
        title: a.title.slice(0, 180),
        instructions: a.instructions.slice(0, 6000),
        moduleId: a.moduleId,
        weekNumber: a.weekNumber,
        dueDate: a.dueDate.slice(0, 40),
        maxMarks: a.maxMarks,
        tasks: a.tasks.slice(0, 25),
        submissionsEnabled: a.submissionsEnabled,
        assignedToAll: a.assignedToAll,
        assignedStudentUids: a.assignedStudentUids.slice(0, 200),
        isPublished: a.isPublished,
      });
    }

    for (const af of TABLEAU_COURSE_ASSIGNMENT_FILES) {
      await upsert(
        'assignment_files',
        af.id,
        {
          assignmentId: af.assignmentId,
          title: af.title.slice(0, 180),
          fileName: af.fileName.slice(0, 200),
          fileType: af.fileType.slice(0, 80),
          fileUrl: af.fileUrl.slice(0, 600),
          fileSize: af.fileSize,
          isPublished: af.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    for (const p of TABLEAU_COURSE_PROJECTS) {
      await upsert('projects', p.id, {
        title: p.title.slice(0, 180),
        description: p.description.slice(0, 3000),
        tools: p.tools.slice(0, 12),
        deliverables: p.deliverables.slice(0, 20),
        datasetUrl: p.datasetUrl.slice(0, 600),
        datasetName: p.datasetName.slice(0, 200),
        dueDate: p.dueDate.slice(0, 40),
        maxMarks: p.maxMarks,
        isPublished: p.isPublished,
      });
    }

    for (const qz of TABLEAU_COURSE_QUIZZES) {
      await upsert('quizzes', qz.id, {
        title: qz.title.slice(0, 180),
        description: qz.description.slice(0, 1500),
        weekNumber: qz.weekNumber,
        moduleId: qz.moduleId,
        durationMinutes: qz.durationMinutes,
        passingPercentage: qz.passingPercentage,
        isPublished: qz.isPublished,
      });
    }

    for (const qq of TABLEAU_COURSE_QUESTIONS) {
      await upsert(
        'quiz_questions',
        qq.id,
        {
          quizId: qq.quizId,
          questionType: qq.questionType,
          prompt: qq.prompt.slice(0, 1500),
          options: qq.options.slice(0, 6),
          correctIndex: qq.correctIndex,
          explanation: qq.explanation.slice(0, 1500),
          points: qq.points,
          orderIndex: qq.orderIndex,
          isPublished: qq.isPublished,
        },
        { hasUpdatedAt: false }
      );
    }

    const metaSnap = await getDoc(tabMetaRef);
    if (metaSnap.exists()) {
      batch.update(tabMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    } else {
      batch.set(tabMetaRef, {
        seededAt: serverTimestamp(),
        seededBy: callerUid,
        version: 1,
      });
    }

    await batch.commit();
    return {
      seeded: true,
      message: '8-Module Tableau Course (16 lessons, 8 quizzes, 4 assignments, 4 projects) synced to Firestore.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'tableau_course_seed_v1');
  }
}
