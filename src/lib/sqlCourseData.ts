import type {
  Assignment,
  AssignmentFile,
  Lesson,
  LessonResource,
  Project,
  Quiz,
  QuizQuestion,
  SyllabusModule,
} from '../types/portal.ts';

export const SQL_COURSE_PROGRAM_ID = 'prog_sql_course_2026';

export type SqlSectionKey =
  | 'SQL Foundations'
  | 'Filtering & Joins'
  | 'CTEs & Window Functions'
  | 'Views, Optimization & Case Studies';

export interface SqlCourseModuleSpec
  extends Omit<SyllabusModule, 'createdAt' | 'updatedAt'> {
  sectionName: SqlSectionKey;
  linkedAssignmentId: string;
  linkedQuizId: string;
  sampleDatasetSlug: string;
  sampleDatasetName: string;
}

export const SQL_COURSE_MODULES: SqlCourseModuleSpec[] = [
  {
    id: 'sql_mod_01',
    programId: SQL_COURSE_PROGRAM_ID,
    weekNumber: 1,
    orderIndex: 1,
    sectionName: 'SQL Foundations',
    title: 'Module 1: Relational Databases, Schemas & SELECT Essentials',
    description:
      'Understand relational tables, primary/foreign keys, SQL data types, logical query execution order, SELECT column aliasing, DISTINCT values, and LIMIT slicing for fast dataset exploration.',
    objectives: [
      'Explain primary keys, foreign keys, and normalized relational tables',
      'Write clean SELECT queries with column aliases (AS) and arithmetic expressions',
      'Eliminate duplicate dimensions with SELECT DISTINCT and limit previews via LIMIT',
      'Trace SQL logical execution order (FROM -> WHERE -> SELECT -> ORDER BY)',
    ],
    practicalExercise:
      'Explore the customers and orders tables: list distinct customer cities, compute order tax projections with column aliases, and return the top 5 highest-value orders.',
    isPublished: true,
    linkedAssignmentId: 'sql_asgn_05',
    linkedQuizId: 'sql_quiz_01',
    sampleDatasetSlug: 'sql-retail-schema',
    sampleDatasetName: 'retail_analytics_schema.sql',
  },
  {
    id: 'sql_mod_02',
    programId: SQL_COURSE_PROGRAM_ID,
    weekNumber: 2,
    orderIndex: 2,
    sectionName: 'SQL Foundations',
    title: 'Module 2: Filtering (WHERE), Sorting, Patterns & NULL Safety',
    description:
      'Filter transactional datasets accurately using comparison operators, AND/OR precedence, IN, BETWEEN, LIKE wildcards, ORDER BY multi-column sorting, and NULL handling with IS NULL and COALESCE.',
    objectives: [
      'Combine AND/OR predicates safely using explicit parentheses',
      'Filter ranges and lists cleanly with BETWEEN, IN, and LIKE patterns',
      'Handle missing values accurately with IS NULL, IS NOT NULL, and COALESCE()',
      'Sort query output across multiple columns with ASC and DESC',
    ],
    practicalExercise:
      'Filter completed orders above $400 placed in Q1 2026, find Enterprise customers in Mumbai or Singapore, and sort results by order_total descending.',
    isPublished: true,
    linkedAssignmentId: 'sql_asgn_01',
    linkedQuizId: 'sql_quiz_02',
    sampleDatasetSlug: 'sql-retail-schema',
    sampleDatasetName: 'retail_analytics_schema.sql',
  },
  {
    id: 'sql_mod_03',
    programId: SQL_COURSE_PROGRAM_ID,
    weekNumber: 3,
    orderIndex: 3,
    sectionName: 'Filtering & Joins',
    title: 'Module 3: Aggregations, GROUP BY, HAVING & CASE Segmentation',
    description:
      'Summarize millions of rows into executive KPIs with COUNT, SUM, AVG, MIN, MAX, GROUP BY granularity, HAVING post-aggregation filters, and conditional CASE WHEN bucketing.',
    objectives: [
      'Distinguish COUNT(*) from COUNT(column) and COUNT(DISTINCT column)',
      'Aggregate metrics accurately by one or multiple GROUP BY dimensions',
      'Filter aggregated groups with HAVING instead of misusing WHERE',
      'Build customer spend tiers and conditional flags using CASE WHEN',
    ],
    practicalExercise:
      'Group orders by status and customer_id to compute order count, total revenue, and average order value, then classify orders into High/Mid/Standard tiers with CASE WHEN.',
    isPublished: true,
    linkedAssignmentId: 'sql_asgn_06',
    linkedQuizId: 'sql_quiz_03',
    sampleDatasetSlug: 'sql-customer-orders',
    sampleDatasetName: 'customer_orders_schema_and_seed.sql',
  },
  {
    id: 'sql_mod_04',
    programId: SQL_COURSE_PROGRAM_ID,
    weekNumber: 4,
    orderIndex: 4,
    sectionName: 'Filtering & Joins',
    title: 'Module 4: Relational Joins (INNER, LEFT, RIGHT, SELF) & UNION',
    description:
      'Combine normalized fact and dimension tables using INNER JOIN, LEFT JOIN, anti-joins for unmatched records, SELF JOIN hierarchies, and UNION/UNION ALL set operations without accidental row fan-out.',
    objectives: [
      'Join orders, customers, and products cleanly using table aliases',
      'Use LEFT JOIN + WHERE right_key IS NULL to uncover inactive customers',
      'Prevent duplicate row inflation by checking join key cardinality',
      'Combine compatible result sets vertically with UNION vs UNION ALL',
    ],
    practicalExercise:
      'Join customers, orders, and products to produce an enriched revenue table showing customer name, city, product category, and order_total.',
    isPublished: true,
    linkedAssignmentId: 'sql_asgn_02',
    linkedQuizId: 'sql_quiz_04',
    sampleDatasetSlug: 'sql-retail-schema',
    sampleDatasetName: 'retail_analytics_schema.sql',
  },
  {
    id: 'sql_mod_05',
    programId: SQL_COURSE_PROGRAM_ID,
    weekNumber: 5,
    orderIndex: 5,
    sectionName: 'CTEs & Window Functions',
    title: 'Module 5: Subqueries & Common Table Expressions (WITH CTEs)',
    description:
      'Break complex analytical problems into readable, testable query stages using scalar subqueries, IN/EXISTS subqueries, and chained Common Table Expressions (CTEs).',
    objectives: [
      'Write scalar and IN subqueries to compare rows against global benchmarks',
      'Use EXISTS cleanly to test related record presence without row duplication',
      'Refactor nested subqueries into modular WITH ... AS () CTE pipelines',
      'Chain multiple CTEs for cohort summaries and percentage-of-total shares',
    ],
    practicalExercise:
      'Write a CTE calculating each customer’s lifetime spend, then join back to customers to identify buyers above the overall average customer spend.',
    isPublished: true,
    linkedAssignmentId: 'sql_asgn_07',
    linkedQuizId: 'sql_quiz_05',
    sampleDatasetSlug: 'sql-retail-schema',
    sampleDatasetName: 'retail_analytics_schema.sql',
  },
  {
    id: 'sql_mod_06',
    programId: SQL_COURSE_PROGRAM_ID,
    weekNumber: 6,
    orderIndex: 6,
    sectionName: 'CTEs & Window Functions',
    title: 'Module 6: Window Functions (ROW_NUMBER, RANK, LAG & Running Totals)',
    description:
      'Master analytical SQL window functions with OVER (PARTITION BY ... ORDER BY ...): deduplication with ROW_NUMBER(), Top-N per group with DENSE_RANK(), period growth with LAG/LEAD, and cumulative revenue.',
    objectives: [
      'Differentiate ROW_NUMBER(), RANK(), and DENSE_RANK() on tied values',
      'Partition rankings and aggregates cleanly by segment or customer',
      'Compute cumulative running totals using SUM(...) OVER (ORDER BY ...)',
      'Calculate order-over-order spend changes with LAG() and LEAD()',
    ],
    practicalExercise:
      'Assign a chronological order sequence number per customer using ROW_NUMBER() and compute each customer’s running lifetime spend across dates.',
    isPublished: true,
    linkedAssignmentId: 'sql_asgn_03',
    linkedQuizId: 'sql_quiz_06',
    sampleDatasetSlug: 'sql-retail-schema',
    sampleDatasetName: 'retail_analytics_schema.sql',
  },
  {
    id: 'sql_mod_07',
    programId: SQL_COURSE_PROGRAM_ID,
    weekNumber: 7,
    orderIndex: 7,
    sectionName: 'Views, Optimization & Case Studies',
    title: 'Module 7: Date Math, String Cleaning & Data Quality Audits in SQL',
    description:
      'Prepare raw database exports for BI dashboards using DATE_TRUNC, EXTRACT, DATEDIFF, TRIM/LOWER/CONCAT string functions, and SQL data quality validation queries.',
    objectives: [
      'Truncate timestamps to monthly cohorts using DATE_TRUNC / strftime',
      'Standardize inconsistent customer names and emails with TRIM, UPPER, LOWER',
      'Write SQL audit queries detecting duplicate keys, nulls, and orphan foreign keys',
      'Compute customer retention tenure and days-since-last-order KPIs',
    ],
    practicalExercise:
      'Write a monthly revenue trend query by order month and build a SQL data quality audit checking duplicate order IDs, negative totals, and pending orders.',
    isPublished: true,
    linkedAssignmentId: 'sql_asgn_08',
    linkedQuizId: 'sql_quiz_07',
    sampleDatasetSlug: 'sql-customer-orders',
    sampleDatasetName: 'customer_orders_schema_and_seed.sql',
  },
  {
    id: 'sql_mod_08',
    programId: SQL_COURSE_PROGRAM_ID,
    weekNumber: 8,
    orderIndex: 8,
    sectionName: 'Views, Optimization & Case Studies',
    title: 'Module 8: Views, Indexes, Query Performance & Interview Case Studies',
    description:
      'Package reusable reporting layers with CREATE VIEW, understand B-Tree indexes and EXPLAIN plans, avoid non-SARGable WHERE anti-patterns, and solve end-to-end analyst SQL interview case studies.',
    objectives: [
      'Create clean analytical reporting views for Power BI and Tableau',
      'Explain how B-Tree indexes speed up WHERE, JOIN, and ORDER BY clauses',
      'Refactor non-SARGable predicates (like YEAR(date)=2026) into index-friendly ranges',
      'Solve multi-step RFM segmentation and churn SQL case studies end to end',
    ],
    practicalExercise:
      'Build a complete SQL RFM-style summary ranking every customer by total orders, total spend, and recency using CTEs and window functions.',
    isPublished: true,
    linkedAssignmentId: 'sql_asgn_04',
    linkedQuizId: 'sql_quiz_08',
    sampleDatasetSlug: 'sql-retail-schema',
    sampleDatasetName: 'retail_analytics_schema.sql',
  },
];

export const SQL_COURSE_LESSONS: Omit<Lesson, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'sql_les_01',
    moduleId: 'sql_mod_01',
    weekNumber: 1,
    orderIndex: 1,
    title: 'Relational Tables, Keys & SELECT Fundamentals',
    summary:
      'Learn how relational databases organize entities using primary/foreign keys and how SELECT, aliases, and DISTINCT query data cleanly.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Relational Database Architecture
In production analytics, business data is split into normalized tables instead of one giant spreadsheet:
- **\`customers\`**: \`customer_id\` (Primary Key), \`full_name\`, \`city\`, \`segment\`, \`signup_date\`
- **\`products\`**: \`product_id\` (Primary Key), \`product_name\`, \`category\`, \`unit_price\`
- **\`orders\`**: \`order_id\` (Primary Key), \`customer_id\` (Foreign Key), \`product_id\` (Foreign Key), \`order_date\`, \`quantity\`, \`order_total\`, \`status\`

## 2. Clean SELECT Queries & Column Aliases
Avoid \`SELECT *\` in production dashboards. Explicitly select needed columns and apply clear aliases with \`AS\`:
\`\`\`sql
SELECT
  order_id,
  customer_id,
  order_total,
  order_total * 0.18 AS estimated_tax
FROM orders
LIMIT 5;
\`\`\`

## 3. Finding Unique Values with DISTINCT
\`\`\`sql
SELECT DISTINCT city, segment
FROM customers
ORDER BY city ASC;
\`\`\`

> **Analyst Tip:** Always check \`SELECT COUNT(*)\` vs \`SELECT COUNT(DISTINCT customer_id)\` to verify whether a table is at order grain or customer grain.`,
  },
  {
    id: 'sql_les_02',
    moduleId: 'sql_mod_01',
    weekNumber: 1,
    orderIndex: 2,
    title: 'Logical Query Execution Order & Sorting',
    summary:
      'Understand the order SQL engines evaluate clauses (FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT) to avoid alias bugs.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Written Order vs. Execution Order
Although you write \`SELECT\` first, the SQL engine executes clauses in this exact sequence:
1. \`FROM\` / \`JOIN\` — Identify and combine source tables
2. \`WHERE\` — Filter individual rows
3. \`GROUP BY\` — Group rows by dimension columns
4. \`HAVING\` — Filter aggregated groups
5. \`SELECT\` — Evaluate expressions & assign column aliases
6. \`DISTINCT\` — Deduplicate output rows
7. \`ORDER BY\` — Sort final rows
8. \`LIMIT\` — Restrict returned row count

## 2. Why This Matters in Practice
Because \`WHERE\` runs **before** \`SELECT\`, you cannot filter on an alias created in \`SELECT\` inside \`WHERE\`:
\`\`\`sql
-- Correct: repeat the expression in WHERE (or use a CTE)
SELECT order_id, order_total * 1.18 AS gross_total
FROM orders
WHERE order_total >= 400
ORDER BY gross_total DESC;
\`\`\``,
  },
  {
    id: 'sql_les_03',
    moduleId: 'sql_mod_02',
    weekNumber: 2,
    orderIndex: 1,
    title: 'WHERE Predicates, AND/OR Precedence & Wildcards',
    summary:
      'Write bug-free multi-condition filters using parentheses, IN, BETWEEN, and LIKE pattern matching.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Parentheses Save Reports
\`AND\` binds tighter than \`OR\`. Always wrap \`OR\` conditions in parentheses when mixing with \`AND\`:
\`\`\`sql
SELECT order_id, order_date, order_total, status
FROM orders
WHERE status = 'Completed'
  AND (order_total >= 500 OR quantity >= 3)
ORDER BY order_total DESC;
\`\`\`

## 2. IN, BETWEEN & LIKE
\`\`\`sql
SELECT customer_id, full_name, city, segment
FROM customers
WHERE city IN ('Mumbai', 'Singapore', 'Bengaluru')
  AND signup_date BETWEEN '2025-11-01' AND '2026-01-31';

-- Pattern matching: names starting with 'A' or containing 'Mehta'
SELECT full_name, city FROM customers
WHERE full_name LIKE '%Mehta%';
\`\`\``,
  },
  {
    id: 'sql_les_04',
    moduleId: 'sql_mod_02',
    weekNumber: 2,
    orderIndex: 2,
    title: 'Handling NULL Values Safely with IS NULL & COALESCE',
    summary:
      'Prevent silent calculation drops by checking NULLs properly and replacing missing values with COALESCE.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 25,
    isPublished: true,
    content: `## 1. Three-Valued Logic (TRUE, FALSE, UNKNOWN)
In SQL, \`NULL\` means missing or unknown—never \`0\` or \`''\`. Comparing \`col = NULL\` always returns \`UNKNOWN\`!
- Use \`WHERE col IS NULL\` or \`WHERE col IS NOT NULL\`.

## 2. Replacing NULLs with COALESCE
\`COALESCE(a, b, 'Fallback')\` returns the first non-null value in the list:
\`\`\`sql
SELECT
  customer_id,
  full_name,
  COALESCE(city, 'Unspecified') AS clean_city
FROM customers;
\`\`\``,
  },
  {
    id: 'sql_les_05',
    moduleId: 'sql_mod_03',
    weekNumber: 3,
    orderIndex: 1,
    title: 'GROUP BY Granularity & HAVING Filters',
    summary:
      'Summarize revenue, order counts, and averages across business dimensions and filter aggregated groups with HAVING.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. The Golden Rule of GROUP BY
Every non-aggregated column in \`SELECT\` **must** appear in \`GROUP BY\`:
\`\`\`sql
SELECT
  customer_id,
  COUNT(*) AS order_count,
  SUM(order_total) AS total_spend,
  AVG(order_total) AS avg_order_value
FROM orders
WHERE status = 'Completed'
GROUP BY customer_id
HAVING SUM(order_total) >= 500
ORDER BY total_spend DESC;
\`\`\`

## 2. WHERE vs. HAVING
- **\`WHERE\`** filters raw rows *before* grouping (cheaper and faster).
- **\`HAVING\`** filters grouped summaries *after* aggregation.`,
  },
  {
    id: 'sql_les_06',
    moduleId: 'sql_mod_03',
    weekNumber: 3,
    orderIndex: 2,
    title: 'Conditional Segmentation with CASE WHEN',
    summary:
      'Create dynamic spend buckets, pivot flags, and conditional sums inside SQL queries.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Row-Level Classification with CASE WHEN
\`\`\`sql
SELECT
  order_id,
  order_total,
  CASE
    WHEN order_total >= 700 THEN 'VIP Order'
    WHEN order_total >= 400 THEN 'Mid-Tier'
    ELSE 'Standard'
  END AS order_tier
FROM orders
ORDER BY order_total DESC;
\`\`\`

## 2. Conditional Aggregation Pattern
Count completed vs. pending revenue in a single scan:
\`\`\`sql
SELECT
  status,
  COUNT(*) AS total_orders,
  SUM(order_total) AS total_amount
FROM orders
GROUP BY status;
\`\`\``,
  },
  {
    id: 'sql_les_07',
    moduleId: 'sql_mod_04',
    weekNumber: 4,
    orderIndex: 1,
    title: 'INNER JOIN, LEFT JOIN & Multi-Table Analytics',
    summary:
      'Combine customers, orders, and products accurately while preserving unmatched records when needed.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. Multi-Table Join Pattern
Always qualify columns with table aliases (\`c\`, \`o\`, \`p\`) so queries stay unambiguous:
\`\`\`sql
SELECT
  o.order_id,
  o.order_date,
  c.full_name,
  c.city,
  p.product_name,
  p.category,
  o.order_total
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id
INNER JOIN products p ON o.product_id = p.product_id
ORDER BY o.order_date ASC;
\`\`\`

## 2. LEFT JOIN for Unmatched Audit
Use \`LEFT JOIN\` when every customer must appear even if they have zero completed orders.`,
  },
  {
    id: 'sql_les_08',
    moduleId: 'sql_mod_04',
    weekNumber: 4,
    orderIndex: 2,
    title: 'Preventing Join Fan-Out & UNION / UNION ALL',
    summary:
      'Detect many-to-many join duplication traps and stack monthly tables cleanly with UNION ALL.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Avoiding Row Explosion (Fan-Out)
If Table A has 2 rows for \`customer_id = 1\` and Table B has 3 rows for \`customer_id = 1\`, a direct join creates \`2 * 3 = 6\` rows and inflates \`SUM()\`.
- **Fix:** Aggregate one side to unique key grain in a CTE *before* joining!

## 2. UNION vs. UNION ALL
- \`UNION\` removes duplicate rows (requires an expensive sort/dedup pass).
- \`UNION ALL\` keeps all rows and runs significantly faster when sources are already distinct (e.g., Jan orders + Feb orders).`,
  },
  {
    id: 'sql_les_09',
    moduleId: 'sql_mod_05',
    weekNumber: 5,
    orderIndex: 1,
    title: 'Subqueries in SELECT, WHERE & FROM',
    summary:
      'Compare row values against dynamic averages and filter using IN or EXISTS subqueries.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Filtering Above-Average Orders
\`\`\`sql
SELECT order_id, customer_id, order_total
FROM orders
WHERE order_total > (
  SELECT AVG(order_total) FROM orders WHERE status = 'Completed'
)
ORDER BY order_total DESC;
\`\`\`

## 2. IN vs. EXISTS
\`EXISTS\` stops scanning as soon as the first matching child row is found, making it safer against \`NULL\` values than \`NOT IN\`.`,
  },
  {
    id: 'sql_les_10',
    moduleId: 'sql_mod_05',
    weekNumber: 5,
    orderIndex: 2,
    title: 'Modular Analytical Pipelines with Common Table Expressions (CTEs)',
    summary:
      'Write clean, self-documenting multi-step SQL queries using WITH ... AS () CTE blocks.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Why Senior Analysts Prefer CTEs
Instead of deeply nested subqueries, CTEs read top-to-bottom like a data pipeline:
\`\`\`sql
WITH customer_spend AS (
  SELECT
    customer_id,
    COUNT(*) AS order_count,
    SUM(order_total) AS lifetime_spend
  FROM orders
  WHERE status = 'Completed'
  GROUP BY customer_id
)
SELECT
  c.full_name,
  c.segment,
  cs.order_count,
  cs.lifetime_spend
FROM customers c
INNER JOIN customer_spend cs ON c.customer_id = cs.customer_id
ORDER BY cs.lifetime_spend DESC;
\`\`\``,
  },
  {
    id: 'sql_les_11',
    moduleId: 'sql_mod_06',
    weekNumber: 6,
    orderIndex: 1,
    title: 'Ranking Window Functions: ROW_NUMBER, RANK & DENSE_RANK',
    summary:
      'Rank customers, products, and Top-N items per category without collapsing individual rows.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. GROUP BY vs. Window Functions
\`GROUP BY\` collapses rows into one summary row per group. Window functions (\`OVER (...)\`) keep every detail row and attach a calculated metric alongside it.

## 2. Comparing the 3 Ranking Functions
For values \`[960, 900, 900, 720]\`:
- \`ROW_NUMBER()\`: \`1, 2, 3, 4\` (strictly unique; great for deduplicating)
- \`RANK()\`: \`1, 2, 2, 4\` (leaves gaps after ties)
- \`DENSE_RANK()\`: \`1, 2, 2, 3\` (no gaps; ideal for Top-N spend tiers)

\`\`\`sql
SELECT
  order_id,
  customer_id,
  order_total,
  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS order_seq,
  DENSE_RANK() OVER (ORDER BY order_total DESC) AS overall_rank
FROM orders;
\`\`\``,
  },
  {
    id: 'sql_les_12',
    moduleId: 'sql_mod_06',
    weekNumber: 6,
    orderIndex: 2,
    title: 'Running Totals, Moving Averages & LAG/LEAD Comparisons',
    summary:
      'Compute cumulative LTV curves and order-to-order revenue deltas with OVER (ORDER BY ...) and LAG().',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Cumulative Running Spend per Customer
\`\`\`sql
SELECT
  order_id,
  customer_id,
  order_date,
  order_total,
  SUM(order_total) OVER (PARTITION BY customer_id ORDER BY order_date) AS running_spend
FROM orders
ORDER BY customer_id, order_date;
\`\`\`

## 2. Period-over-Period Analysis with LAG()
\`LAG(order_total) OVER (PARTITION BY customer_id ORDER BY order_date)\` retrieves the customer's previous order value so you can measure expansion or churn.`,
  },
  {
    id: 'sql_les_13',
    moduleId: 'sql_mod_07',
    weekNumber: 7,
    orderIndex: 1,
    title: 'Date Truncation, Cohort Grouping & Time Calculations',
    summary:
      'Aggregate daily transactions into monthly/quarterly trends and measure signup-to-first-order velocity.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Monthly Trend Grouping
In PostgreSQL/Snowflake use \`DATE_TRUNC('month', order_date)\`; in SQLite/MySQL use \`SUBSTR(order_date, 1, 7)\` or \`DATE_FORMAT\`:
\`\`\`sql
SELECT
  order_date,
  SUM(order_total) AS daily_revenue,
  COUNT(*) AS orders_placed
FROM orders
GROUP BY order_date
ORDER BY order_date ASC;
\`\`\`

## 2. Cohort Retention Principle
Always lock cohort assignment to a customer's **first purchase month** (\`MIN(order_date)\`), then join subsequent orders to count active repeat buyers.`,
  },
  {
    id: 'sql_les_14',
    moduleId: 'sql_mod_07',
    weekNumber: 7,
    orderIndex: 2,
    title: 'String Standardization & SQL Data Quality Audits',
    summary:
      'Normalize messy text fields and write automated SQL checks for duplicate IDs, nulls, and invalid totals.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Cleaning Text in SQL
Combine \`TRIM()\`, \`LOWER()\`, \`UPPER()\`, and \`REPLACE()\` before joining on text keys:
\`\`\`sql
SELECT
  customer_id,
  UPPER(TRIM(city)) AS normalized_city
FROM customers;
\`\`\`

## 2. Standard SQL QA Checklist
Run these 3 checks on every warehouse table before connecting Power BI:
1. **Duplicate PK Check:** \`SELECT order_id, COUNT(*) FROM orders GROUP BY order_id HAVING COUNT(*) > 1;\`
2. **Orphan FK Check:** \`LEFT JOIN\` child to parent \`WHERE parent.id IS NULL\`
3. **Range Sanity:** \`WHERE order_total < 0 OR quantity <= 0\``,
  },
  {
    id: 'sql_les_15',
    moduleId: 'sql_mod_08',
    weekNumber: 8,
    orderIndex: 1,
    title: 'Analytical Views, B-Tree Indexes & SARGable Queries',
    summary:
      'Create reusable BI reporting views and write index-friendly WHERE clauses that scale to millions of rows.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Creating Clean BI Reporting Views
Views encapsulate join logic so Excel/Power BI users never write fragile joins manually:
\`\`\`sql
CREATE VIEW vw_completed_order_facts AS
SELECT o.order_id, o.order_date, c.full_name, c.segment, p.category, o.order_total
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
JOIN products p ON o.product_id = p.product_id
WHERE o.status = 'Completed';
\`\`\`

## 2. SARGable Predicates (Search ARGument-able)
- **Slow:** \`WHERE YEAR(order_date) = 2026\` (wrapping the column disables the index)
- **Fast:** \`WHERE order_date >= '2026-01-01' AND order_date < '2027-01-01'\``,
  },
  {
    id: 'sql_les_16',
    moduleId: 'sql_mod_08',
    weekNumber: 8,
    orderIndex: 2,
    title: 'End-to-End SQL Case Study: Customer LTV & Category Mix',
    summary:
      'Combine CTEs, multi-table joins, aggregations, and window rankings to answer executive SQL interview prompts.',
    videoUrl: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. Executive Interview Case Pattern
Suppose leadership asks: *"Rank our customers by lifetime completed revenue and show their percentage contribution to total company revenue."*
\`\`\`sql
WITH cust_totals AS (
  SELECT
    c.customer_id,
    c.full_name,
    c.segment,
    COUNT(o.order_id) AS completed_orders,
    SUM(o.order_total) AS lifetime_spend
  FROM customers c
  INNER JOIN orders o ON c.customer_id = o.customer_id
  WHERE o.status = 'Completed'
  GROUP BY c.customer_id, c.full_name, c.segment
)
SELECT
  full_name,
  segment,
  completed_orders,
  lifetime_spend,
  DENSE_RANK() OVER (ORDER BY lifetime_spend DESC) AS ltv_rank
FROM cust_totals
ORDER BY lifetime_spend DESC;
\`\`\``,
  },
];

export const SQL_COURSE_RESOURCES: Omit<LessonResource, 'createdAt'>[] = [
  {
    id: 'sql_res_01',
    lessonId: 'sql_les_01',
    moduleId: 'sql_mod_01',
    title: 'Retail Analytics Relational Schema & Seed (.sql)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/sql-retail-schema',
    fileName: 'retail_analytics_schema.sql',
    isPublished: true,
  },
  {
    id: 'sql_res_02',
    lessonId: 'sql_les_03',
    moduleId: 'sql_mod_02',
    title: 'SQL Analyst Quick Reference Cheat Sheet',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/sql-cheatsheet',
    fileName: 'sql_analyst_query_reference.txt',
    isPublished: true,
  },
  {
    id: 'sql_res_03',
    lessonId: 'sql_les_05',
    moduleId: 'sql_mod_03',
    title: 'Customer & Orders Seed Script (.sql)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/sql-customer-orders',
    fileName: 'customer_orders_schema_and_seed.sql',
    isPublished: true,
  },
  {
    id: 'sql_res_04',
    lessonId: 'sql_les_07',
    moduleId: 'sql_mod_04',
    title: 'Multi-Table Retail Schema (.sql)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/sql-retail-schema',
    fileName: 'retail_analytics_schema.sql',
    isPublished: true,
  },
  {
    id: 'sql_res_05',
    lessonId: 'sql_les_09',
    moduleId: 'sql_mod_05',
    title: 'CTE & Subquery Reference Guide',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/sql-cheatsheet',
    fileName: 'sql_analyst_query_reference.txt',
    isPublished: true,
  },
  {
    id: 'sql_res_06',
    lessonId: 'sql_les_11',
    moduleId: 'sql_mod_06',
    title: 'Window Functions Pattern Cheat Sheet',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/sql-cheatsheet',
    fileName: 'sql_analyst_query_reference.txt',
    isPublished: true,
  },
  {
    id: 'sql_res_07',
    lessonId: 'sql_les_13',
    moduleId: 'sql_mod_07',
    title: 'Customer & Orders QA Seed (.sql)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/sql-customer-orders',
    fileName: 'customer_orders_schema_and_seed.sql',
    isPublished: true,
  },
  {
    id: 'sql_res_08',
    lessonId: 'sql_les_15',
    moduleId: 'sql_mod_08',
    title: 'Full Retail Schema & Interview Reference',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/sql-retail-schema',
    fileName: 'retail_analytics_schema.sql',
    isPublished: true,
  },
];

export const SQL_COURSE_QUIZZES: Omit<Quiz, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'sql_quiz_01',
    title: 'SQL Module 1 Quiz: Relational Schemas & SELECT',
    description: 'Assess keys, logical execution order, DISTINCT, and column aliasing.',
    weekNumber: 1,
    moduleId: 'sql_mod_01',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'sql_quiz_02',
    title: 'SQL Module 2 Quiz: WHERE, Patterns & NULLs',
    description: 'Assess operator precedence, IN/BETWEEN/LIKE, and COALESCE/IS NULL.',
    weekNumber: 2,
    moduleId: 'sql_mod_02',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'sql_quiz_03',
    title: 'SQL Module 3 Quiz: GROUP BY, HAVING & CASE',
    description: 'Assess aggregations, GROUP BY rules, HAVING filters, and CASE WHEN.',
    weekNumber: 3,
    moduleId: 'sql_mod_03',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'sql_quiz_04',
    title: 'SQL Module 4 Quiz: Joins & UNION Set Logic',
    description: 'Assess INNER vs LEFT JOIN, anti-joins, join fan-out, and UNION ALL.',
    weekNumber: 4,
    moduleId: 'sql_mod_04',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'sql_quiz_05',
    title: 'SQL Module 5 Quiz: Subqueries & CTEs',
    description: 'Assess scalar subqueries, EXISTS, and multi-stage WITH CTEs.',
    weekNumber: 5,
    moduleId: 'sql_mod_05',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'sql_quiz_06',
    title: 'SQL Module 6 Quiz: Window Functions',
    description: 'Assess ROW_NUMBER, RANK, DENSE_RANK, PARTITION BY, and running totals.',
    weekNumber: 6,
    moduleId: 'sql_mod_06',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'sql_quiz_07',
    title: 'SQL Module 7 Quiz: Dates, Strings & QA Audits',
    description: 'Assess date truncation, TRIM/LOWER cleaning, and duplicate/orphan checks.',
    weekNumber: 7,
    moduleId: 'sql_mod_07',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'sql_quiz_08',
    title: 'SQL Module 8 Quiz: Views, Indexing & Case Studies',
    description: 'Assess CREATE VIEW, B-Tree index SARGability, and analytical case patterns.',
    weekNumber: 8,
    moduleId: 'sql_mod_08',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
];

export const SQL_COURSE_QUESTIONS: Omit<QuizQuestion, 'createdAt'>[] = [
  // Module 1
  {
    id: 'sql_qq_01',
    quizId: 'sql_quiz_01',
    questionType: 'mcq',
    prompt: 'In SQL logical query execution order, which clause executes FIRST?',
    options: ['SELECT', 'FROM / JOIN', 'WHERE', 'ORDER BY'],
    correctIndex: 1,
    explanation: 'SQL engines resolve FROM and JOINs first to build the working row set before filtering with WHERE.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'sql_qq_02',
    quizId: 'sql_quiz_01',
    questionType: 'mcq',
    prompt: 'Which key uniquely identifies every row in a table and cannot be NULL?',
    options: ['Foreign Key', 'Primary Key', 'Sort Key', 'Alias Key'],
    correctIndex: 1,
    explanation: 'A Primary Key enforces uniqueness and NOT NULL for every record in a table.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'sql_qq_03',
    quizId: 'sql_quiz_01',
    questionType: 'true_false',
    prompt: 'True or False: You can reference a column alias defined in SELECT inside the WHERE clause of the same query.',
    options: ['True', 'False'],
    correctIndex: 1,
    explanation: 'False. WHERE runs before SELECT in SQL logical execution order, so SELECT aliases do not exist yet during WHERE evaluation.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 2
  {
    id: 'sql_qq_04',
    quizId: 'sql_quiz_02',
    questionType: 'mcq',
    prompt: 'Which expression correctly checks for missing city values in a SQL table?',
    options: ['city = NULL', 'city == NULL', 'city IS NULL', 'city = ""'],
    correctIndex: 2,
    explanation: 'NULL represents unknown values; SQL requires IS NULL or IS NOT NULL.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'sql_qq_05',
    quizId: 'sql_quiz_02',
    questionType: 'mcq',
    prompt: 'Which SQL function returns the first non-NULL expression from a list of arguments?',
    options: ['NVL_ALL()', 'COALESCE()', 'IFNULL_LIST()', 'TRIM()'],
    correctIndex: 1,
    explanation: 'COALESCE(val1, val2, fallback) returns the first non-NULL argument.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'sql_qq_06',
    quizId: 'sql_quiz_02',
    questionType: 'mcq',
    prompt: 'When mixing AND and OR conditions in WHERE, why should OR conditions be wrapped in parentheses?',
    options: [
      'SQL throws a syntax error without parentheses',
      'AND has higher operator precedence than OR',
      'Parentheses sort rows faster',
      'OR cannot filter text columns otherwise',
    ],
    correctIndex: 1,
    explanation: 'AND evaluates before OR, so unparenthesized filters often return unintended rows.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 3
  {
    id: 'sql_qq_07',
    quizId: 'sql_quiz_03',
    questionType: 'mcq',
    prompt: 'Which clause filters grouped results AFTER SUM() or COUNT() has been calculated?',
    options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'],
    correctIndex: 2,
    explanation: 'HAVING filters aggregated groups after GROUP BY; WHERE filters individual rows before grouping.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'sql_qq_08',
    quizId: 'sql_quiz_03',
    questionType: 'mcq',
    prompt: 'What is the difference between COUNT(*) and COUNT(discount)?',
    options: [
      'No difference; both return the exact same number always',
      'COUNT(*) counts all rows including NULLs; COUNT(discount) ignores NULLs in discount',
      'COUNT(discount) sums numeric values',
      'COUNT(*) only counts distinct primary keys',
    ],
    correctIndex: 1,
    explanation: 'COUNT(*) counts total rows, whereas COUNT(column) skips rows where that column is NULL.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'sql_qq_09',
    quizId: 'sql_quiz_03',
    questionType: 'mcq',
    prompt: 'Which SQL construct creates conditional bucket labels like "VIP" or "Standard"?',
    options: ['SWITCH ... DEFAULT', 'CASE WHEN ... THEN ... ELSE ... END', 'IFELSE ... FI', 'GROUP WHEN'],
    correctIndex: 1,
    explanation: 'Standard ANSI SQL uses CASE WHEN ... THEN ... ELSE ... END for conditional expressions.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 4
  {
    id: 'sql_qq_10',
    quizId: 'sql_quiz_04',
    questionType: 'mcq',
    prompt: 'Which join retains ALL rows from the left table even when no matching row exists in the right table?',
    options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'EQUI JOIN'],
    correctIndex: 1,
    explanation: 'LEFT JOIN keeps every row from the left table and fills unmatched right columns with NULL.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'sql_qq_11',
    quizId: 'sql_quiz_04',
    questionType: 'mcq',
    prompt: 'How do you find customers who have NEVER placed an order using a LEFT JOIN?',
    options: [
      'LEFT JOIN orders o ON c.customer_id = o.customer_id WHERE o.order_id IS NULL',
      'INNER JOIN orders o ON c.customer_id <> o.customer_id',
      'RIGHT JOIN orders o WHERE c.customer_id IS NOT NULL',
      'CROSS JOIN orders o',
    ],
    correctIndex: 0,
    explanation: 'An anti-join pairs LEFT JOIN with WHERE right_table.key IS NULL.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'sql_qq_12',
    quizId: 'sql_quiz_04',
    questionType: 'true_false',
    prompt: 'True or False: UNION ALL is faster than UNION because it does not sort and deduplicate rows.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. UNION removes duplicates globally, whereas UNION ALL simply appends result sets.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 5
  {
    id: 'sql_qq_13',
    quizId: 'sql_quiz_05',
    questionType: 'mcq',
    prompt: 'Which keyword introduces a Common Table Expression (CTE) at the top of a query?',
    options: ['DEFINE', 'TEMP TABLE', 'WITH', 'DECLARE'],
    correctIndex: 2,
    explanation: 'CTEs are defined using WITH cte_name AS (SELECT ...).',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'sql_qq_14',
    quizId: 'sql_quiz_05',
    questionType: 'mcq',
    prompt: 'Why is NOT EXISTS often preferred over NOT IN when checking missing IDs?',
    options: [
      'NOT IN returns zero rows if the subquery contains any NULL value',
      'NOT EXISTS automatically creates a clustered index',
      'NOT IN only works on integer columns',
      'NOT EXISTS bypasses WHERE filtering',
    ],
    correctIndex: 0,
    explanation: 'If a subquery returns a NULL, x NOT IN (..., NULL) evaluates to UNKNOWN for every row.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'sql_qq_15',
    quizId: 'sql_quiz_05',
    questionType: 'true_false',
    prompt: 'True or False: A single WITH block can chain multiple comma-separated CTEs where later CTEs reference earlier ones.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Multiple CTEs separated by commas build clean sequential data transformation steps.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 6
  {
    id: 'sql_qq_16',
    quizId: 'sql_quiz_06',
    questionType: 'mcq',
    prompt: 'For tied revenue scores [500, 500, 300], what ranks does DENSE_RANK() assign?',
    options: ['1, 2, 3', '1, 1, 3', '1, 1, 2', '2, 2, 3'],
    correctIndex: 2,
    explanation: 'DENSE_RANK() assigns equal ranks to ties without leaving gaps (1, 1, 2).',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'sql_qq_17',
    quizId: 'sql_quiz_06',
    questionType: 'mcq',
    prompt: 'Which window function reads a value from the PREVIOUS row within the same partition?',
    options: ['PRIOR()', 'LEAD()', 'LAG()', 'PREV_ROW()'],
    correctIndex: 2,
    explanation: 'LAG() accesses an earlier row in the ordered partition; LEAD() accesses a subsequent row.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'sql_qq_18',
    quizId: 'sql_quiz_06',
    questionType: 'mcq',
    prompt: 'How do you calculate a running total of order_total per customer over order_date?',
    options: [
      'SUM(order_total) GROUP BY customer_id',
      'SUM(order_total) OVER (PARTITION BY customer_id ORDER BY order_date)',
      'TOTAL(order_total) BY customer_id',
      'RUNNING_SUM(order_total, customer_id)',
    ],
    correctIndex: 1,
    explanation: 'Adding ORDER BY inside OVER(PARTITION BY ...) produces a cumulative running sum.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 7
  {
    id: 'sql_qq_19',
    quizId: 'sql_quiz_07',
    questionType: 'mcq',
    prompt: 'Which query detects duplicate customer_id values in a staging table?',
    options: [
      'SELECT customer_id FROM customers WHERE COUNT(*) > 1',
      'SELECT customer_id, COUNT(*) FROM customers GROUP BY customer_id HAVING COUNT(*) > 1',
      'SELECT DISTINCT customer_id FROM customers',
      'SELECT customer_id FROM customers ORDER BY customer_id DESC',
    ],
    correctIndex: 1,
    explanation: 'Grouping by the candidate key and filtering HAVING COUNT(*) > 1 immediately surfaces duplicates.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'sql_qq_20',
    quizId: 'sql_quiz_07',
    questionType: 'mcq',
    prompt: 'Which function cleans leading and trailing spaces from messy city strings before grouping?',
    options: ['CLEAN()', 'STRIP_WS()', 'TRIM()', 'CUT()'],
    correctIndex: 2,
    explanation: 'TRIM(col) removes leading and trailing whitespace across SQL dialects.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'sql_qq_21',
    quizId: 'sql_quiz_07',
    questionType: 'true_false',
    prompt: 'True or False: In cohort retention analysis, a customer’s cohort month should be defined by their MIN(order_date) rather than every subsequent purchase date.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. A cohort locks each user to their acquisition period so repeat activity is tracked cleanly over time.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 8
  {
    id: 'sql_qq_22',
    quizId: 'sql_quiz_08',
    questionType: 'mcq',
    prompt: 'Which WHERE predicate is SARGable (allows an index on order_date to be used)?',
    options: [
      "WHERE YEAR(order_date) = 2026",
      "WHERE order_date >= '2026-01-01' AND order_date < '2027-01-01'",
      "WHERE CAST(order_date AS TEXT) LIKE '2026%'",
      "WHERE MONTH(order_date) + 0 = 1",
    ],
    correctIndex: 1,
    explanation: 'Range comparisons keep the indexed column unwrapped so B-Tree range scans work.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'sql_qq_23',
    quizId: 'sql_quiz_08',
    questionType: 'mcq',
    prompt: 'What is the main benefit of exposing a SQL VIEW to Power BI instead of raw normalized tables?',
    options: [
      'Views automatically compress CSV files on disk',
      'Views centralize join logic, filters, and clean column names in one reusable layer',
      'Views bypass database authentication',
      'Views permanently freeze old data snapshots',
    ],
    correctIndex: 1,
    explanation: 'Views give BI tools a consistent, pre-joined semantic layer without duplicating data.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'sql_qq_24',
    quizId: 'sql_quiz_08',
    questionType: 'true_false',
    prompt: 'True or False: Adding too many indexes on a heavily written OLTP table slows down INSERT and UPDATE operations.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Every index must be maintained on writes, so indexes should match high-value query patterns.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
];

export const SQL_COURSE_ASSIGNMENTS: Omit<Assignment, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'sql_asgn_01',
    title: 'SQL Lab 1: Relational Exploration, Filtering & NULL Handling',
    instructions:
      'Download retail_analytics_schema.sql and write clean SQL queries to explore customer segments, filter Q1 2026 completed orders above $400, and handle missing values safely with COALESCE.',
    moduleId: 'sql_mod_02',
    weekNumber: 2,
    dueDate: '2027-01-22',
    maxMarks: 100,
    tasks: [
      'List all distinct customer cities and segments sorted alphabetically',
      'Filter completed orders from Q1 2026 with order_total >= 400',
      'Write a COALESCE query formatting missing city fields safely',
      'Export or upload your commented .sql script',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_02',
    title: 'SQL Lab 2: Multi-Table Joins, GROUP BY & CASE Segmentation',
    instructions:
      'Join customers, orders, and products to compute category and segment revenue KPIs, filter high-value groups using HAVING, and classify order tiers using CASE WHEN.',
    moduleId: 'sql_mod_04',
    weekNumber: 4,
    dueDate: '2027-02-05',
    maxMarks: 100,
    tasks: [
      'Write a 3-table INNER JOIN uniting customers, orders, and products',
      'Aggregate completed revenue and order count by customer using GROUP BY and HAVING',
      'Add a CASE WHEN tier column classifying VIP (>=700), Mid (>=400), and Standard orders',
      'Include a LEFT JOIN check identifying customers with zero pending orders',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_03',
    title: 'SQL Lab 3: CTE Pipelines & Window Function Rankings',
    instructions:
      'Refactor nested revenue calculations into a modular CTE pipeline and apply ROW_NUMBER(), DENSE_RANK(), and running SUM() OVER() window functions.',
    moduleId: 'sql_mod_06',
    weekNumber: 6,
    dueDate: '2027-02-19',
    maxMarks: 100,
    tasks: [
      'Create a WITH customer_ltv CTE summarizing completed spend per customer',
      'Filter customers whose lifetime spend exceeds the global average',
      'Rank orders per customer chronologically using ROW_NUMBER() OVER (PARTITION BY ...)',
      'Calculate cumulative customer spend over order_date with SUM() OVER()',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_04',
    title: 'SQL Lab 4: Data Quality Audit, Reporting View & Executive Case Study',
    instructions:
      'Write an automated SQL QA suite checking duplicates and negative totals, define a reusable reporting VIEW, and solve the executive customer LTV ranking case study.',
    moduleId: 'sql_mod_08',
    weekNumber: 8,
    dueDate: '2027-03-05',
    maxMarks: 100,
    tasks: [
      'Write SQL QA queries detecting duplicate primary keys and non-positive amounts',
      'Define a CREATE VIEW statement unifying completed orders with customer & product dimensions',
      'Solve the executive LTV ranking query with CTEs + DENSE_RANK()',
      'Upload your final annotated .sql solution file',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_05',
    title: 'SQL Lab 5: Schema Inspection, Aliases & DISTINCT Projections',
    instructions:
      'Load retail_analytics_schema.sql and write exploratory SELECT queries using column aliases (AS), calculated tax projections, DISTINCT city/segment lists, and LIMIT top-N previews.',
    moduleId: 'sql_mod_01',
    weekNumber: 1,
    dueDate: '2027-01-18',
    maxMarks: 100,
    tasks: [
      'Inspect primary and foreign key relationships across customers, products, and orders',
      'Return distinct customer cities and product categories',
      'Compute a 12% GST projection column using arithmetic expressions and AS aliases',
      'Retrieve the top 3 highest-value orders using ORDER BY and LIMIT',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_06',
    title: 'SQL Lab 6: Aggregations, GROUP BY, HAVING & Spend Tiers',
    instructions:
      'Using customer_orders_schema_and_seed.sql, summarize order volume and revenue by customer and status, filter high-spend cohorts with HAVING, and bucket orders with CASE WHEN.',
    moduleId: 'sql_mod_03',
    weekNumber: 3,
    dueDate: '2027-01-29',
    maxMarks: 100,
    tasks: [
      'Compare COUNT(*) vs. COUNT(DISTINCT customer_id) on orders',
      'Group completed orders by customer_id to compute SUM, AVG, MIN, and MAX totals',
      'Filter customers with lifetime spend > $700 using HAVING',
      'Create a CASE WHEN bucket categorizing Platinum, Gold, and Standard orders',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_07',
    title: 'SQL Lab 7: Subqueries, EXISTS & Chained CTE Analysis',
    instructions:
      'Analyze retail_analytics_schema.sql using scalar subqueries, EXISTS checks for active buyers, and multi-stage WITH CTEs to calculate each customer’s % share of total revenue.',
    moduleId: 'sql_mod_05',
    weekNumber: 5,
    dueDate: '2027-02-12',
    maxMarks: 100,
    tasks: [
      'Use a scalar subquery to find orders strictly above the overall average order_total',
      'Use EXISTS to list customers who have placed at least one Completed order',
      'Chain two CTEs (customer_totals and global_total) to compute Revenue Share %',
      'Verify zero duplicate rows in your final output',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_08',
    title: 'SQL Lab 8: Monthly Cohort Dates, String Cleaning & Anomaly Audits',
    instructions:
      'Using customer_orders_schema_and_seed.sql, aggregate revenue by order month, standardize customer names/cities with TRIM and UPPER/LOWER, and write defensive SQL audit queries.',
    moduleId: 'sql_mod_07',
    weekNumber: 7,
    dueDate: '2027-02-26',
    maxMarks: 100,
    tasks: [
      'Group completed revenue by month using strftime / DATE_TRUNC',
      'Clean customer names and format "City (Country)" display labels',
      'Write audit checks for duplicate order_id, null dates, and orphan customer_ids',
      'Compute days elapsed between signup_date and first order_date per customer',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_09',
    title: 'SQL Lab 9: SaaS Account Catalog & Seat Projection Queries',
    instructions:
      'Using saas_subscriptions_schema.sql, query the accounts and subscriptions tables to audit regional coverage, calculate Annual Recurring Revenue (ARR = mrr_usd * 12), and preview the largest enterprise seat contracts.',
    moduleId: 'sql_mod_01',
    weekNumber: 1,
    dueDate: '2027-01-20',
    maxMarks: 100,
    tasks: [
      'List all distinct SaaS industries and regions sorted alphabetically',
      'Compute annualized ARR and per-seat revenue (mrr_usd / seats) with clean AS aliases',
      'Retrieve the top 4 subscriptions ordered by mrr_usd descending',
      'Document primary and foreign keys linking accounts, subscriptions, and invoices',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_10',
    title: 'SQL Lab 10: Support SLA Triage, NULL Resolution & Ticket Filtering',
    instructions:
      'Using ecommerce_returns_and_tickets.sql, filter unresolved high-priority support tickets, safely label NULL resolution_hours with COALESCE or status checks, and isolate Q1 2026 shipments.',
    moduleId: 'sql_mod_02',
    weekNumber: 2,
    dueDate: '2027-01-25',
    maxMarks: 100,
    tasks: [
      'Query all Open or Escalated tickets where resolution_hours IS NULL',
      'Filter high- or medium-priority tickets created between 2026-02-01 and 2026-04-15',
      'Find shipments with NULL delivered_date or shipping_cost >= 24.00',
      'Use LIKE patterns to match Billing or Invoice ticket categories',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_11',
    title: 'SQL Lab 11: SaaS MRR Rollups, Churn Rate & Tier Segmentation',
    instructions:
      'Aggregate saas_subscriptions_schema.sql across plan tiers and invoice statuses to measure paid vs. failed billing, filter active tiers with HAVING, and categorize accounts by ARR size.',
    moduleId: 'sql_mod_03',
    weekNumber: 3,
    dueDate: '2027-02-01',
    maxMarks: 100,
    tasks: [
      'Calculate total MRR, total seats, and average seats per plan_tier',
      'Group invoices by paid_status to summarize Paid, Refunded, and Failed dollar volume',
      'Filter plan tiers generating more than $1,000 total MRR using HAVING',
      'Classify subscriptions into Strategic (>=2000), Core (>=700), and Starter tiers via CASE WHEN',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_12',
    title: 'SQL Lab 12: Multi-Table Fulfillment, Warehouse & Ticket Joins',
    instructions:
      'Combine warehouses, shipments, support_tickets, and orders to trace carrier delivery costs by region and uncover orders that generated post-delivery support tickets.',
    moduleId: 'sql_mod_04',
    weekNumber: 4,
    dueDate: '2027-02-08',
    maxMarks: 100,
    tasks: [
      'JOIN warehouses and shipments to compute total shipping spend per region and carrier',
      'LEFT JOIN orders to support_tickets to count tickets per order including 0-ticket orders',
      'Identify accounts in saas_subscriptions_schema.sql with zero Paid invoices via anti-join',
      'Verify row counts before and after joining to prevent duplicate revenue fan-out',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_13',
    title: 'SQL Lab 13: Chained CTEs for Net Revenue Retention & Ticket Escalation',
    instructions:
      'Build multi-step WITH CTE pipelines on saas_subscriptions_schema.sql and ecommerce_returns_and_tickets.sql to benchmark account invoices against portfolio averages and flag at-risk accounts.',
    moduleId: 'sql_mod_05',
    weekNumber: 5,
    dueDate: '2027-02-15',
    maxMarks: 100,
    tasks: [
      'Use a scalar subquery to isolate invoices strictly above the average Paid invoice amount',
      'Chain two CTEs (account_billing and portfolio_total) to compute each account’s % MRR share',
      'Use EXISTS or IN to list customers who filed at least one High-priority support ticket',
      'Return a final executive table sorted by % share descending',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_14',
    title: 'SQL Lab 14: Windowed Billing Sequences, SLA Ranks & Running ARR',
    instructions:
      'Apply ROW_NUMBER(), DENSE_RANK(), LAG(), and running SUM() OVER() across monthly SaaS invoices and customer support tickets to measure invoice streaks and cumulative cash collected.',
    moduleId: 'sql_mod_06',
    weekNumber: 6,
    dueDate: '2027-02-22',
    maxMarks: 100,
    tasks: [
      'Assign chronological invoice numbers per subscription using ROW_NUMBER() OVER (PARTITION BY ...)',
      'Compute cumulative Paid invoice amount over billing_date per subscription with SUM() OVER()',
      'Rank resolved support tickets fastest-to-slowest within each priority using DENSE_RANK()',
      'Use LAG(amount_usd) to compare each invoice against the prior billing cycle',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_15',
    title: 'SQL Lab 15: Delivery Latency, Billing Hygiene & SLA Data Audits',
    instructions:
      'Write defensive SQL data quality checks and date/string transformations across ecommerce_returns_and_tickets.sql and saas_subscriptions_schema.sql to catch operational anomalies before BI refresh.',
    moduleId: 'sql_mod_07',
    weekNumber: 7,
    dueDate: '2027-03-01',
    maxMarks: 100,
    tasks: [
      'Normalize carrier and category strings with TRIM/UPPER and format dashboard labels',
      'Audit shipments for missing delivered_date or negative shipping_cost rows',
      'Compute delivery transit days (delivered_date - shipped_date) by warehouse region',
      'Flag Past_Due or Churned subscriptions whose latest invoice status is Failed or Refunded',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'sql_asgn_16',
    title: 'SQL Lab 16: BI Semantic Views, Indexing & Production SQL Case Study',
    instructions:
      'Design production-ready reporting VIEWs unifying SaaS billing and support SLAs, rewrite non-SARGable date filters for index efficiency, and deliver a ranked executive health scorecard.',
    moduleId: 'sql_mod_08',
    weekNumber: 8,
    dueDate: '2027-03-09',
    maxMarks: 100,
    tasks: [
      'Write a CREATE VIEW vw_saas_account_health joining accounts, subscriptions, and paid invoice totals',
      'Recommend composite B-Tree indexes for common WHERE + JOIN predicates on invoices and orders',
      'Convert non-SARGable YEAR()/MONTH() filters into index-friendly date ranges',
      'Build an end-to-end CTE + DENSE_RANK() query ranking customers by net spend and support load',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
];

export const SQL_COURSE_ASSIGNMENT_FILES: Omit<AssignmentFile, 'createdAt'>[] = [
  {
    id: 'sql_af_01',
    assignmentId: 'sql_asgn_01',
    title: 'retail_analytics_schema.sql',
    fileName: 'retail_analytics_schema.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-retail-schema',
    fileSize: 1680,
    isPublished: true,
  },
  {
    id: 'sql_af_02',
    assignmentId: 'sql_asgn_02',
    title: 'customer_orders_schema_and_seed.sql',
    fileName: 'customer_orders_schema_and_seed.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-customer-orders',
    fileSize: 940,
    isPublished: true,
  },
  {
    id: 'sql_af_03',
    assignmentId: 'sql_asgn_03',
    title: 'retail_analytics_schema.sql',
    fileName: 'retail_analytics_schema.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-retail-schema',
    fileSize: 1680,
    isPublished: true,
  },
  {
    id: 'sql_af_04',
    assignmentId: 'sql_asgn_04',
    title: 'sql_analyst_query_reference.txt',
    fileName: 'sql_analyst_query_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/sql-cheatsheet',
    fileSize: 1520,
    isPublished: true,
  },
  {
    id: 'sql_af_05',
    assignmentId: 'sql_asgn_05',
    title: 'retail_analytics_schema.sql',
    fileName: 'retail_analytics_schema.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-retail-schema',
    fileSize: 1680,
    isPublished: true,
  },
  {
    id: 'sql_af_06',
    assignmentId: 'sql_asgn_06',
    title: 'customer_orders_schema_and_seed.sql',
    fileName: 'customer_orders_schema_and_seed.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-customer-orders',
    fileSize: 940,
    isPublished: true,
  },
  {
    id: 'sql_af_07',
    assignmentId: 'sql_asgn_07',
    title: 'retail_analytics_schema.sql',
    fileName: 'retail_analytics_schema.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-retail-schema',
    fileSize: 1680,
    isPublished: true,
  },
  {
    id: 'sql_af_08',
    assignmentId: 'sql_asgn_08',
    title: 'customer_orders_schema_and_seed.sql',
    fileName: 'customer_orders_schema_and_seed.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-customer-orders',
    fileSize: 940,
    isPublished: true,
  },
  {
    id: 'sql_af_09',
    assignmentId: 'sql_asgn_09',
    title: 'saas_subscriptions_schema.sql',
    fileName: 'saas_subscriptions_schema.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-saas-subscriptions',
    fileSize: 2150,
    isPublished: true,
  },
  {
    id: 'sql_af_10',
    assignmentId: 'sql_asgn_10',
    title: 'ecommerce_returns_and_tickets.sql',
    fileName: 'ecommerce_returns_and_tickets.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-warehouse-returns',
    fileSize: 1890,
    isPublished: true,
  },
  {
    id: 'sql_af_11',
    assignmentId: 'sql_asgn_11',
    title: 'saas_subscriptions_schema.sql',
    fileName: 'saas_subscriptions_schema.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-saas-subscriptions',
    fileSize: 2150,
    isPublished: true,
  },
  {
    id: 'sql_af_12',
    assignmentId: 'sql_asgn_12',
    title: 'ecommerce_returns_and_tickets.sql',
    fileName: 'ecommerce_returns_and_tickets.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-warehouse-returns',
    fileSize: 1890,
    isPublished: true,
  },
  {
    id: 'sql_af_13',
    assignmentId: 'sql_asgn_13',
    title: 'saas_subscriptions_schema.sql',
    fileName: 'saas_subscriptions_schema.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-saas-subscriptions',
    fileSize: 2150,
    isPublished: true,
  },
  {
    id: 'sql_af_14',
    assignmentId: 'sql_asgn_14',
    title: 'saas_subscriptions_schema.sql',
    fileName: 'saas_subscriptions_schema.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-saas-subscriptions',
    fileSize: 2150,
    isPublished: true,
  },
  {
    id: 'sql_af_15',
    assignmentId: 'sql_asgn_15',
    title: 'ecommerce_returns_and_tickets.sql',
    fileName: 'ecommerce_returns_and_tickets.sql',
    fileType: 'SQL',
    fileUrl: '/api/datasets/sql-warehouse-returns',
    fileSize: 1890,
    isPublished: true,
  },
  {
    id: 'sql_af_16',
    assignmentId: 'sql_asgn_16',
    title: 'sql_analyst_query_reference.txt',
    fileName: 'sql_analyst_query_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/sql-cheatsheet',
    fileSize: 1520,
    isPublished: true,
  },
];

export const SQL_COURSE_PROJECTS: Omit<Project, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'proj_sql_01',
    title: 'SQL Project 1: E-Commerce Revenue & Customer Retention Audit',
    description:
      'Analyze customer order frequency, repeat purchase rate, and regional revenue concentration using SQL joins, GROUP BY, and CASE WHEN segmentation.',
    tools: ['SQL', 'PostgreSQL', 'Joins & CTEs'],
    deliverables: [
      'Commented .sql query script covering 6 executive KPIs',
      'Repeat vs. one-time buyer summary output',
      'Top 3 business recommendations PDF/Markdown',
    ],
    datasetUrl: '/api/datasets/sql-retail-schema',
    datasetName: 'retail_analytics_schema.sql',
    dueDate: '2027-02-12',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_sql_02',
    title: 'SQL Project 2: Window Function RFM Customer Segmentation',
    description:
      'Build an end-to-end RFM (Recency, Frequency, Monetary) scoring pipeline in SQL using CTEs, NTILE/DENSE_RANK window functions, and cumulative LTV.',
    tools: ['SQL', 'Window Functions', 'CTEs'],
    deliverables: [
      'Modular CTE + Window Function .sql pipeline',
      'Ranked customer tier summary table',
      'Retention action brief for VIP & At-Risk cohorts',
    ],
    datasetUrl: '/api/datasets/sql-retail-schema',
    datasetName: 'retail_analytics_schema.sql',
    dueDate: '2027-02-26',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_sql_03',
    title: 'SQL Project 3: Subscription Churn & Cohort Funnel Analysis',
    description:
      'Use SQL aggregations, conditional CASE flags, and tenure grouping to uncover which customer segments and payment methods drive churn.',
    tools: ['SQL', 'Cohort Analysis', 'Data QA'],
    deliverables: [
      'Cohort & churn breakdown .sql script',
      'Data quality verification checks',
      'Executive summary findings report',
    ],
    datasetUrl: '/api/datasets/customer-churn-dataset',
    datasetName: 'customer_churn_analytics.csv',
    dueDate: '2027-03-10',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_sql_04',
    title: 'SQL Project 4: Warehouse Views & Query Optimization Capstone',
    description:
      'Design normalized reporting views for Power BI, define index recommendations for slow filters, and document SARGable query rewrites.',
    tools: ['SQL', 'Views & Indexing', 'Query Tuning'],
    deliverables: [
      'CREATE VIEW semantic layer script',
      'Index & SARGable optimization checklist',
      'Annotated SQL portfolio repository',
    ],
    datasetUrl: '/api/datasets/sql-customer-orders',
    datasetName: 'customer_orders_schema_and_seed.sql',
    dueDate: '2027-03-22',
    maxMarks: 150,
    isPublished: true,
  },
];

export function getQuizIdForSqlModule(moduleId: string): string {
  const found = SQL_COURSE_MODULES.find((m) => m.id === moduleId);
  return found?.linkedQuizId || 'sql_quiz_01';
}

export function getAssignmentIdForSqlModule(moduleId: string): string {
  const found = SQL_COURSE_MODULES.find((m) => m.id === moduleId);
  return found?.linkedAssignmentId || 'sql_asgn_01';
}
