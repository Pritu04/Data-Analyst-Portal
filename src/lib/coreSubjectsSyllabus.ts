// Comprehensive 6-lesson study tracks for the 4 core Data Analyst subjects:
// Module 2 (Excel), Module 3 (SQL), Module 4 (Python), and Module 6 (Power BI).
// Lesson IDs 01-03 align cleanly with existing seeded records; 04-06 expand depth per subject.

export interface ExpandedLessonSpec {
  id: string;
  moduleId: string;
  weekNumber: number;
  orderIndex: number;
  title: string;
  summary: string;
  durationMinutes: number;
  content: string;
}

export const CORE_SUBJECT_LESSONS: ExpandedLessonSpec[] = [
  // =========================================================================
  // MODULE 2: EXCEL FOR DATA ANALYTICS (6 Detailed Topics)
  // =========================================================================
  {
    id: 'les_m02_01',
    moduleId: 'mod_m02',
    weekNumber: 2,
    orderIndex: 1,
    title: 'Excel Basics, Structured Tables & Logical Formulas (IF, SUMIFS, COUNTIFS)',
    summary:
      'Setting up Structured Excel Tables (Ctrl+T), analyst formatting standards, sorting/filtering, logical rules (IF, IFS, AND, OR), and multi-criteria KPI summaries with SUMIFS, COUNTIFS, and AVERAGEIFS.',
    durationMinutes: 45,
    content: `## 1. Professional Workbook Setup & Excel Tables
Never analyze raw, unformatted cell ranges. Immediately convert raw data into a **Structured Excel Table** (\`Ctrl + T\` / \`Cmd + T\`):
- **Auto-Expanding Ranges:** Adding new rows automatically extends formulas, Pivot sources, and charts.
- **Readable Structured References:** Write \`Sales[Revenue]\` instead of cryptic \`$E$2:$E$4500\`.
- **Frozen Headers:** Column headers remain visible automatically as you scroll down thousands of rows.

### Analyst Formatting Standards
- **Numbers:** Currency as \`$#,##0.00\`, integer counts as \`#,##0\`, ratios as \`0.0%\`.
- **ISO Dates:** Format dates as \`YYYY-MM-DD\` so chronological sorting never breaks across locales.
- **Color Convention:** Blue font for hardcoded inputs, black font for same-sheet formulas, green font for cross-sheet links.

## 2. Conditional Business Logic: IF, AND, OR & IFS
Analysts classify transactions into business tiers automatically:

\`\`\`excel
// Simple binary classification
=IF(E2 > 1000, "Enterprise Order", "Standard Order")

// Combine conditions with AND / OR
=IF(AND(E2>=2000, C2="West"), "Priority West VIP", "Regular")
=IF(OR(B2="Hardware", B2="Software"), "Core Tech", "Accessories")

// Multi-tier segmentation with IFS (ordered highest to lowest)
=IFS(E2>=2000, "Priority VIP", E2>=1000, "High Value", TRUE, "Standard")
\`\`\`

> **Important Rule:** Always end \`IFS()\` with \`TRUE, "Default"\` so unmatched rows never output \`#N/A\`.

## 3. Single- vs. Multi-Criteria Aggregations
Prefer \`SUMIFS\`, \`COUNTIFS\`, and \`AVERAGEIFS\` over \`SUMIF/COUNTIF\` so extra stakeholder filters can be added cleanly:

\`\`\`excel
// Single-criteria aggregation
=SUMIF(Sales[Category], "Electronics", Sales[Revenue])
=COUNTIF(Sales[Region], "West")

// Multi-criteria aggregation (Notice sum_range comes FIRST in SUMIFS!)
=SUMIFS(Sales[Revenue], Sales[Category], "Electronics", Sales[Region], "West")
=COUNTIFS(Sales[Category], "Electronics", Sales[Revenue], ">1000")
=AVERAGEIFS(Sales[Revenue], Sales[Category], "Software")
\`\`\`

### Wildcards & Cell Criteria
- Wrap operators in quotes: \`">1000"\` or \`"<>Cancelled"\`.
- Concatenate cell thresholds: \`">="&G1\`.
- Wildcard partial match: \`=COUNTIF(Products[Name], "*Pro*")\`.`,
  },
  {
    id: 'les_m02_02',
    moduleId: 'mod_m02',
    weekNumber: 2,
    orderIndex: 2,
    title: 'VLOOKUP, XLOOKUP, INDEX/MATCH & Error Handling (IFERROR)',
    summary:
      'Merging operational sheets like a SQL LEFT JOIN using VLOOKUP, modern XLOOKUP, classic INDEX + MATCH, approximate bracket lookups, and defensive IFERROR wrappers.',
    durationMinutes: 50,
    content: `## 1. Why Lookups Matter in Analytics
Operational workbooks keep Orders in one tab, Product Costs in a second tab, and Regional Targets in a third. Lookup functions join those tables dynamically by matching a shared ID.

## 2. VLOOKUP vs. INDEX/MATCH vs. XLOOKUP

\`\`\`excel
// 1. VLOOKUP (Lookup column MUST be leftmost; always pass FALSE for exact match!)
=VLOOKUP(A2, Products!$A$2:$D$6, 3, FALSE)

// 2. INDEX + MATCH (Works in all Excel versions; searches left OR right)
=INDEX(Products!$C$2:$C$6, MATCH(A2, Products!$A$2:$A$6, 0))

// 3. XLOOKUP (Modern standard; separate lookup/return columns + built-in fallback)
=XLOOKUP(A2, Products[Product_ID], Products[Unit_Cost], "Missing Cost", 0)
\`\`\`

### Comparing All Three Approaches
| Feature | VLOOKUP | INDEX + MATCH | XLOOKUP |
| :--- | :--- | :--- | :--- |
| **Looks to the Left?** | No | Yes | Yes |
| **Breaks if Column Inserted?** | Yes (hardcoded column index) | No | No |
| **Default Match Mode** | Approximate (\`TRUE\`) — dangerous! | Must specify \`0\` | Exact (\`0\`) by default |
| **Built-in Not-Found Fallback** | No (needs \`IFERROR\`) | No (needs \`IFERROR\`) | Yes (4th argument) |

## 3. Defensive Error Handling with IFERROR
One \`#N/A\` or \`#DIV/0!\` cell breaks every downstream \`SUM()\` or \`AVERAGE()\` KPI card! Wrap risky formulas defensively:

\`\`\`excel
// Safe legacy lookup
=IFERROR(VLOOKUP(A5, Products!$A$2:$D$6, 3, FALSE), "Unmapped")

// Safe margin ratio avoiding #DIV/0! on $0 revenue rows
=IFERROR((Revenue - Cost) / Revenue, 0)
\`\`\`

## 4. Approximate Match for Commission / Tax Brackets
Pass \`TRUE\` (or omit 4th arg) **only** when mapping continuous numbers into sorted ascending brackets (e.g. \`0 -> 0%\`, \`5000 -> 5%\`, \`10000 -> 10%\`). For IDs, SKUs, and customer names, **always** enforce exact match (\`FALSE\` or \`0\`).

> **Try It Now:** Switch to the Excel Working Area right beside this guide and test \`=VLOOKUP(A2, Products!$A$2:$D$6, 3, FALSE)\` and \`=IFERROR(...)\` live!`,
  },
  {
    id: 'les_m02_03',
    moduleId: 'mod_m02',
    weekNumber: 2,
    orderIndex: 3,
    title: 'Pivot Tables, Value Calculations, Conditional Formatting & Dashboards',
    summary:
      'Building multi-dimensional Pivot Tables, Show Values As (% of Total, MoM % change), grouping dates/bins, Calculated Fields, linked Slicers, Conditional Formatting, and 3-tab Excel Dashboards.',
    durationMinutes: 50,
    content: `## 1. Pivot Tables: Multi-Dimensional Summaries
Select any cell inside your Excel Table (\`Ctrl + T\`) and choose **Insert -> PivotTable**:
- **Rows:** Dimensions to compare (\`Category\`, \`Product_Name\`).
- **Columns:** Time periods or segments (\`Region\`, \`Order_Month\`).
- **Values:** Metrics (\`Sum of Revenue\`, \`Count of Order_ID\`, \`Average of Discount_Pct\`).
- **Slicers:** Interactive buttons connected across visuals.

## 2. High-Impact "Show Values As" Settings
Right-click any metric column inside a Pivot Table -> **Show Values As**:
- **\`% of Grand Total\`:** Category revenue share without helper columns.
- **\`% of Parent Row Total\`:** Sub-category mix within each parent category.
- **\`% Difference From (Previous Month)\`:** Instant Month-over-Month (MoM) growth.
- **\`Running Total In (Month)\`:** Cumulative Year-to-Date (YTD) revenue.

## 3. Grouping Dates & Calculated Fields
- **Date Grouping:** Right-click a date row -> **Group** -> choose **Years** and **Months**.
- **Numeric Binning:** Group \`Order_Value\` in steps of \`500\` to create instant histogram buckets.
- **Calculated Field:** **PivotTable Analyze -> Fields, Items & Sets -> Calculated Field** -> \`Avg_Selling_Price = Revenue / Quantity\`.
- **Report Connections:** Right-click each Slicer -> **Report Connections** -> check **all** Pivot Tables so one click filters the entire dashboard.

## 4. Conditional Formatting & 3-Tab Dashboard Architecture
- Use **Data Bars** inside KPI tables and highlight negative variance (\`< 0%\`) in soft rose.
- Keep **3 clean tabs**: \`01_Raw_Data\` (untouched source), \`02_Pivot_Engine\` (helper pivots), and \`03_Dashboard\` (hide gridlines, top KPI strip linked cleanly, Slicer rail, and 2–3 de-cluttered charts).`,
  },
  {
    id: 'les_m02_04',
    moduleId: 'mod_m02',
    weekNumber: 2,
    orderIndex: 4,
    title: 'Data Cleaning Masterclass: Text, Date & Validation Formulas',
    summary:
      'Taming dirty CRM/ERP CSV exports in Excel using TRIM, CLEAN, PROPER, SUBSTITUTE, LEFT/MID/RIGHT, TEXTSPLIT, EOMONTH, DATEDIF, NETWORKDAYS, and Data Validation guardrails.',
    durationMinutes: 45,
    content: `## 1. Taming Messy Strings from CRM & ERP Exports
Hidden trailing spaces (\`"West "\` vs \`"West"\`) and non-printing characters cause \`VLOOKUP\` and \`SUMIFS\` to fail silently:

\`\`\`excel
// Strip outer/double spaces and normalize capitalization
=PROPER(TRIM(CLEAN(A2)))

// Standardize uppercase SKU IDs or lowercase emails
=UPPER(TRIM(B2))
=LOWER(TRIM(C2))

// Strip unwanted currency/dash characters before numeric conversion
=VALUE(SUBSTITUTE(SUBSTITUTE(D2, "$", ""), ",", ""))

// Parse SKU parts from "ORD-2026-1045"
=LEFT(A2, 3)         // "ORD"
=MID(A2, 5, 4)       // "2026"
=RIGHT(A2, 4)        // "1045"
=LEN(A2)             // Audit unexpected length anomalies
\`\`\`

## 2. Analyst Date & SLA Functions
\`\`\`excel
=YEAR(D2)                     // Calendar year
=TEXT(D2, "YYYY-MM")          // Sort-friendly "2026-01" month key
=EOMONTH(D2, 0)               // Last calendar day of the month
=EOMONTH(D2, -1) + 1          // First day of the month
=DATEDIF(D2, TODAY(), "D")    // Calendar days since order/signup
=NETWORKDAYS(D2, E2)          // Business weekdays excluding weekends/holidays
\`\`\`

## 3. 5-Step Raw Hygiene & Data Validation Checklist
1. Duplicate the raw tab as \`01_Raw_Data\` (never overwrite source data).
2. Remove exact duplicate primary keys via **Data -> Remove Duplicates**.
3. Fix text-stored numbers (green triangles) with **Text to Columns -> Finish** or \`VALUE()\`.
4. Filter every column for \`(Blanks)\` and document missing-value rules.
5. Add **Data -> Data Validation -> List** dropdowns on manual input columns so future users cannot type invalid categories like \`"Elec"\` vs \`"Electronics"\`.`,
  },
  {
    id: 'les_m02_05',
    moduleId: 'mod_m02',
    weekNumber: 2,
    orderIndex: 5,
    title: 'Power Query (Get & Transform) & Automated Refresh Pipelines',
    summary:
      'Replacing repetitive Monday morning copy-paste work using Power Query in Excel: From Folder CSV ingestion, Applied Steps, Unpivoting wide monthly sheets, and Merge/Append queries.',
    durationMinutes: 50,
    content: `## 1. Why Power Query Replaces Manual Copy-Paste
If you clean the same weekly sales export every Monday by deleting columns, trimming spaces, and writing 5 VLOOKUPs, **Power Query** (\`Data -> Get Data\`) automates the entire workflow:
- Every click records a repeatable **Applied Step** in M language.
- Next week, simply replace the CSV and click **Data -> Refresh All**.

## 2. High-Impact Power Query Transformations
1. **Promote Headers & Explicit Types:** Verify Date, Fixed Decimal Currency, Whole Number, and Text on Step 1.
2. **Trim, Clean & Capitalize:** \`Transform -> Format -> Trim / Clean / Capitalize Each Word\`.
3. **Split Column by Delimiter:** Split \`City, State\` or \`ORD-2026-1045\` into clean atomic columns.
4. **Unpivot Other Columns (Crucial Skill):** Convert wide spreadsheets with 12 month columns (\`Jan..Dec\`) into tidy tall tables (\`Month\`, \`Revenue\`) so Pivot Tables can slice by Month cleanly!
5. **Conditional Column:** Build \`Order_Tier\` visually using GUI rules without fragile nested \`IF()\` formulas.

## 3. Append & Merge Without Workbook Lag
- **Append Queries (\`UNION ALL\`):** Combine \`Sales_Jan.csv\`, \`Sales_Feb.csv\`, and \`Sales_Mar.csv\`—or point **Get Data -> From Folder** to ingest every CSV dropped in a folder automatically.
- **Merge Queries (\`LEFT JOIN\`):** Join \`Orders\` to \`Products\` on \`Product_ID\` inside Power Query before loading to Excel—zero slow workbook lookup formulas needed on 100K+ rows!

> **Performance Tip:** Load massive raw tables as **Only Create Connection + Add to Data Model**, then analyze directly from the Data Model Pivot Cache.`,
  },
  {
    id: 'les_m02_06',
    moduleId: 'mod_m02',
    weekNumber: 2,
    orderIndex: 6,
    title: 'Dynamic Arrays, What-If Modeling & Executive Storytelling',
    summary:
      'Modern dynamic array formulas (UNIQUE, FILTER, SORT, SORTBY), Goal Seek and 2-variable Sensitivity Data Tables for forecasting, and turning Excel charts into executive insights.',
    durationMinutes: 45,
    content: `## 1. Dynamic Array Formulas (Modern Excel 365)
One formula in a single cell spills results dynamically as source rows grow:

\`\`\`excel
// Extract distinct regions alphabetically in 1 cell
=SORT(UNIQUE(Sales[Region]))

// Dynamically filter Electronics orders above $1,000 sorted highest-first
=SORT(FILTER(Sales, (Sales[Category]="Electronics")*(Sales[Revenue]>1000), "No Matches"), 5, -1)

// Top 5 Products leaderboard automatically ranked
=TAKE(SORT(UNIQUE(Products[Name])), 5)
\`\`\`

## 2. What-If Analysis for Business Decisions
Analysts regularly answer *"What discount rate breaks even?"* via **Data -> What-If Analysis**:
- **Goal Seek:** Find the exact \`Unit_Price\` or \`Conversion_Rate\` needed to hit a \`$100,000\` Net Profit target automatically.
- **2-Variable Data Table:** Stress-test Profit across combinations of **Discount %** (rows: \`5%, 10%, 15%, 20%\`) and **Order Volume** (columns: \`500, 750, 1000, 1250\`) in one sensitivity grid.

## 3. Executive Chart Polish Checklist
- **Line Chart:** Monthly trends—remove heavy gridlines, label latest point directly.
- **Horizontal Bar Chart:** Ranked categories sorted descending from #1 to last.
- **Combo Chart (Bar + Line):** Revenue bars on primary axis paired with Gross Margin % on secondary axis.
- **Action Titles:** Replace *"Monthly Revenue Chart"* with *"West Electronics Drove 54% of Q1 Growth"*.`,
  },

  // =========================================================================
  // MODULE 3: SQL FOR DATA ANALYTICS (6 Detailed Topics)
  // =========================================================================
  {
    id: 'les_m03_01',
    moduleId: 'mod_m03',
    weekNumber: 3,
    orderIndex: 1,
    title: 'Databases, DBMS/RDBMS, SELECT, WHERE, ORDER BY, DISTINCT & LIMIT',
    summary:
      'Relational keys (Primary/Foreign), verifying table grain, SQL writing vs. logical execution order, filtering with WHERE/IN/BETWEEN/LIKE, sorting, pagination, and NULL rules.',
    durationMinutes: 40,
    content: `## 1. DBMS vs. RDBMS & Relational Keys
An **RDBMS** (PostgreSQL, MySQL, SQL Server, BigQuery, Snowflake) organizes data into related tables linked by shared keys:
- **Primary Key (PK):** Uniquely identifies each row (never NULL, never duplicated), e.g. \`customers.customer_id\`.
- **Foreign Key (FK):** Links a child row back to a parent PK, e.g. \`orders.customer_id -> customers.customer_id\`.
- **Table Grain:** Always verify what one row represents (\`orders\` = 1 order; \`order_items\` = 1 SKU inside an order) before aggregating.

## 2. SQL Writing Order vs. Logical Execution Order
You *write* starting with \`SELECT\`, but the SQL engine *executes* in this exact order:
1. \`FROM\` / \`JOIN\` — Identify and combine source tables
2. \`WHERE\` — Filter individual rows early
3. \`GROUP BY\` — Collapse rows into summary buckets
4. \`HAVING\` — Filter aggregated groups
5. \`SELECT\` — Compute expressions & aliases
6. \`DISTINCT\` — Remove duplicate output rows
7. \`ORDER BY\` — Sort final rows
8. \`LIMIT\` — Return top N rows

> **Key Takeaway:** Because \`SELECT\` runs *after* \`WHERE\`, you cannot reference a \`SELECT\` alias inside \`WHERE\` in standard SQL.

## 3. Core Filtering, Sorting & NULL Rules
\`\`\`sql
-- High-value completed orders in Q1 2026
SELECT
    order_id,
    customer_id,
    order_date,
    order_total
FROM orders
WHERE status = 'Completed'
  AND order_date >= '2026-01-01'
  AND order_date <  '2026-04-01'
  AND order_total >= 400
ORDER BY order_total DESC, order_date ASC
LIMIT 15;

-- Unique cities with pattern matching and safe NULL check
SELECT DISTINCT city
FROM customers
WHERE city IN ('Mumbai', 'Bengaluru', 'Pune')
  AND email IS NOT NULL
  AND full_name ILIKE 'a%';
\`\`\`

> **Common Pitfall:** \`WHERE email = NULL\` always returns 0 rows because \`NULL\` means unknown. Always write \`IS NULL\` or \`IS NOT NULL\`.`,
  },
  {
    id: 'les_m03_02',
    moduleId: 'mod_m03',
    weekNumber: 3,
    orderIndex: 2,
    title: 'Aggregates, GROUP BY, HAVING & Joins (INNER, LEFT, RIGHT, FULL)',
    summary:
      'Summarizing KPIs with COUNT(*)/DISTINCT/SUM/AVG, WHERE vs. HAVING, all SQL JOIN types, finding unmatched accounts, avoiding fan-out duplication, and UNION vs. UNION ALL.',
    durationMinutes: 50,
    content: `## 1. Aggregate Functions & WHERE vs. HAVING
- \`COUNT(*)\` counts every row; \`COUNT(col)\` ignores NULLs; \`COUNT(DISTINCT customer_id)\` counts unique buyers.
- **\`WHERE\`** filters **individual raw rows** *before* \`GROUP BY\`.
- **\`HAVING\`** filters **grouped summary metrics** *after* \`GROUP BY\`.

\`\`\`sql
SELECT
    c.city,
    COUNT(o.order_id) AS total_orders,
    COUNT(DISTINCT c.customer_id) AS unique_buyers,
    SUM(o.order_total) AS total_revenue,
    ROUND(AVG(o.order_total), 2) AS avg_order_value
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
WHERE o.status = 'Completed'
GROUP BY c.city
HAVING COUNT(o.order_id) >= 3
   AND SUM(o.order_total) > 1500
ORDER BY total_revenue DESC;
\`\`\`

## 2. SQL JOIN Types Compared
| JOIN Type | Rows Retained | Primary Analytics Use Case |
| :--- | :--- | :--- |
| **INNER JOIN** | Only matching keys in both tables | Revenue breakdown for active buyers |
| **LEFT JOIN** | All left rows + matched right (\`NULL\` if missing) | Auditing inactive or zero-order signups |
| **RIGHT JOIN** | All right rows + matched left | Rewrite as \`LEFT JOIN\` for readability |
| **FULL OUTER JOIN** | All rows from both tables | Reconciling billing invoices vs. CRM |

## 3. Finding Unmatched Records & Avoiding Traps
\`\`\`sql
-- Customers who signed up with ZERO completed orders
SELECT c.customer_id, c.full_name, c.signup_date
FROM customers c
LEFT JOIN orders o
    ON c.customer_id = o.customer_id
   AND o.status = 'Completed'
WHERE o.order_id IS NULL;
\`\`\`

> **Critical Trap:** Putting \`AND o.status = 'Completed'\` in \`WHERE\` instead of \`ON\` turns your \`LEFT JOIN\` into an \`INNER JOIN\`! Also aggregate child tables (\`order_items\`) in a CTE before joining to \`orders\` to prevent **fan-out duplication**. Use \`UNION ALL\` over \`UNION\` when combining disjoint periods cleanly.`,
  },
  {
    id: 'les_m03_03',
    moduleId: 'mod_m03',
    weekNumber: 3,
    orderIndex: 3,
    title: 'Subqueries, CASE Logic, CTEs & Window Functions',
    summary:
      'Segmenting tiers with CASE, multi-step WITH CTE pipelines vs. nested subqueries, and analytical Window Functions (OVER, PARTITION BY, ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD).',
    durationMinutes: 55,
    content: `## 1. Conditional Segmentation with CASE & CTEs
CTEs (\`WITH ...\`) make multi-step analysis clean and debuggable from top to bottom:

\`\`\`sql
WITH customer_spend AS (
    SELECT
        c.customer_id,
        c.full_name,
        c.city,
        COALESCE(SUM(o.order_total), 0) AS total_spend
    FROM customers c
    LEFT JOIN orders o
        ON c.customer_id = o.customer_id
       AND o.status = 'Completed'
    GROUP BY c.customer_id, c.full_name, c.city
)
SELECT
    full_name,
    city,
    total_spend,
    CASE
        WHEN total_spend >= 1500 THEN 'VIP'
        WHEN total_spend >= 600  THEN 'Core'
        ELSE 'Starter'
    END AS customer_tier
FROM customer_spend;
\`\`\`

## 2. Window Functions vs. GROUP BY
\`GROUP BY\` collapses rows. **Window functions** (\`OVER (...)\`) calculate metrics across partitions while **preserving every detail row**:

\`\`\`sql
SELECT
    customer_id,
    order_date,
    order_total,
    SUM(order_total) OVER (PARTITION BY customer_id ORDER BY order_date) AS running_spend,
    LAG(order_total) OVER (PARTITION BY customer_id ORDER BY order_date) AS prev_order_total,
    LEAD(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS next_order_date
FROM orders
WHERE status = 'Completed';
\`\`\`

## 3. ROW_NUMBER vs. RANK vs. DENSE_RANK
For ties \`[500, 500, 300]\`:
- **\`ROW_NUMBER()\`:** \`1, 2, 3\` (strictly unique—use to pick latest record per user).
- **\`RANK()\`:** \`1, 1, 3\` (skips rank 2 after ties).
- **\`DENSE_RANK()\`:** \`1, 1, 2\` (no gaps—best for *"Top 3 highest earners/products"*).`,
  },
  {
    id: 'les_m03_04',
    moduleId: 'mod_m03',
    weekNumber: 3,
    orderIndex: 4,
    title: 'SQL Date, String & Data Cleaning Functions + Pivot Aggregation',
    summary:
      'Normalizing messy warehouse strings (TRIM, UPPER, SPLIT_PART, REGEXP_REPLACE), calendar bucketing (DATE_TRUNC, EXTRACT), NULL safety (COALESCE, NULLIF), and SQL pivot tables.',
    durationMinutes: 45,
    content: `## 1. Cleaning Strings & NULLs Inside SQL
Always normalize keys and prevent divide-by-zero crashes directly inside your transformation layer:

\`\`\`sql
SELECT
    order_id,
    UPPER(TRIM(shipping_city))                     AS clean_city,
    SPLIT_PART(customer_email, '@', 2)             AS email_domain,
    REGEXP_REPLACE(phone, '[^0-9]', '', 'g')       AS digits_only_phone,
    COALESCE(discount_amount, 0)                   AS safe_discount,
    ROUND(net_profit * 100.0 / NULLIF(revenue, 0), 2) AS margin_pct
FROM raw_orders;
\`\`\`

> **Pro Trick:** \`NULLIF(revenue, 0)\` converts \`0\` to \`NULL\` so division returns \`NULL\` instead of crashing the entire pipeline with \`Division by zero\`.

## 2. Date Bucketing & Tenure Math
\`\`\`sql
SELECT
    DATE_TRUNC('month', order_date)::date AS order_month,
    EXTRACT(DOW FROM order_date)          AS day_of_week,
    (CURRENT_DATE - signup_date)          AS days_since_signup
FROM orders;
\`\`\`

## 3. Pivot-Style Conditional Aggregation in One Table Scan
\`\`\`sql
SELECT
    DATE_TRUNC('month', order_date)::date AS order_month,
    COUNT(*) AS total_orders,
    SUM(CASE WHEN status = 'Completed' THEN order_total ELSE 0 END) AS completed_rev,
    SUM(CASE WHEN status = 'Returned'  THEN order_total ELSE 0 END) AS returned_rev,
    ROUND(
        COUNT(*) FILTER (WHERE status = 'Returned') * 100.0 / NULLIF(COUNT(*), 0),
        1
    ) AS return_rate_pct
FROM orders
GROUP BY 1
ORDER BY 1;
\`\`\``,
  },
  {
    id: 'les_m03_05',
    moduleId: 'mod_m03',
    weekNumber: 3,
    orderIndex: 5,
    title: 'Analytical SQL Deep Dive: Rolling Averages, Cohorts & Funnels',
    summary:
      'Mastering window frame clauses (ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), Top-N per group via CTEs, Month-N cohort retention matrices, and e-commerce conversion funnels in SQL.',
    durationMinutes: 55,
    content: `## 1. Rolling Windows with Explicit Frame Clauses
\`\`\`sql
WITH daily_sales AS (
    SELECT order_date::date AS dt, SUM(order_total) AS daily_rev
    FROM orders
    WHERE status = 'Completed'
    GROUP BY 1
)
SELECT
    dt,
    daily_rev,
    ROUND(AVG(daily_rev) OVER (
        ORDER BY dt
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ), 2) AS rolling_7d_avg
FROM daily_sales
ORDER BY dt;
\`\`\`

## 2. First-Purchase Cohort Retention Query
Every SaaS and e-commerce analyst gets asked to measure Month-1, Month-2, and Month-3 retention:

\`\`\`sql
WITH cohorts AS (
    SELECT
        customer_id,
        DATE_TRUNC('month', MIN(order_date))::date AS cohort_month
    FROM orders
    WHERE status = 'Completed'
    GROUP BY customer_id
),
activity AS (
    SELECT DISTINCT
        o.customer_id,
        c.cohort_month,
        (EXTRACT(YEAR FROM DATE_TRUNC('month', o.order_date)) - EXTRACT(YEAR FROM c.cohort_month)) * 12
        + (EXTRACT(MONTH FROM DATE_TRUNC('month', o.order_date)) - EXTRACT(MONTH FROM c.cohort_month)) AS month_offset
    FROM orders o
    JOIN cohorts c ON o.customer_id = c.customer_id
    WHERE o.status = 'Completed'
)
SELECT
    cohort_month,
    COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END) AS m0_users,
    COUNT(DISTINCT CASE WHEN month_offset = 1 THEN customer_id END) AS m1_users,
    COUNT(DISTINCT CASE WHEN month_offset = 2 THEN customer_id END) AS m2_users
FROM activity
GROUP BY cohort_month
ORDER BY cohort_month;
\`\`\`

## 3. Multi-Step Funnel Aggregation
Aggregate event flags (\`MAX(CASE WHEN event='view' THEN 1 ELSE 0 END)\`) per \`session_id\` in a CTE, then \`SUM()\` across sessions to output exact step-to-step conversion drop-offs.`,
  },
  {
    id: 'les_m03_06',
    moduleId: 'mod_m03',
    weekNumber: 3,
    orderIndex: 6,
    title: 'Views, Stored Procedures, Indexes & SQL Interview Patterns',
    summary:
      'Publishing governed BI Views, parameterized Stored Procedures, sargable WHERE optimization with B-Tree indexes, reading EXPLAIN ANALYZE, and solving top 5 SQL interview problems.',
    durationMinutes: 55,
    content: `## 1. Reusable Views & Basic Stored Procedures
Wrap single-source-of-truth metric definitions inside a **View** so Power BI, Python, and stakeholders read identical numbers:

\`\`\`sql
CREATE OR REPLACE VIEW vw_monthly_city_revenue AS
SELECT
    DATE_TRUNC('month', o.order_date)::date AS order_month,
    c.city,
    COUNT(DISTINCT o.order_id) AS order_count,
    SUM(o.order_total) AS net_revenue
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.status = 'Completed'
GROUP BY 1, 2;
\`\`\`

## 2. Query Performance & Sargable Predicates
- **Avoid \`SELECT *\`:** Pull only needed columns so I/O and columnar warehouse scans stay cheap.
- **Keep \`WHERE\` Sargable:** Write \`order_date >= '2026-01-01' AND order_date < '2026-02-01'\` instead of \`WHERE YEAR(order_date) = 2026 AND MONTH(order_date) = 1\` so the database engine can use its **B-Tree Index**!
- **Pre-Aggregate Before Joining:** Summarize large fact tables inside CTEs prior to joining, and verify sequential vs. index scans with \`EXPLAIN ANALYZE\`.

## 3. Top 5 SQL Analyst Interview Patterns
1. **Month-over-Month Growth %:** \`ROUND((rev - LAG(rev) OVER (ORDER BY m)) * 100.0 / NULLIF(LAG(rev) OVER (ORDER BY m), 0), 2)\`
2. **2nd Highest Salary / Spend:** \`DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk\` -> filter \`WHERE rnk = 2\`.
3. **Top 3 Customers per City:** Wrap \`DENSE_RANK() OVER (PARTITION BY city ORDER BY spend DESC)\` in a CTE and filter \`WHERE rnk <= 3\`.
4. **Latest Record per Account (Deduplication):** \`ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY updated_at DESC) = 1\`.
5. **Users Active 3 Consecutive Days:** Compare \`event_date - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY event_date) * INTERVAL '1 day'\` to group consecutive streaks.`,
  },

  // =========================================================================
  // MODULE 4: PYTHON FOR DATA ANALYTICS (6 Detailed Topics)
  // =========================================================================
  {
    id: 'les_m04_01',
    moduleId: 'mod_m04',
    weekNumber: 4,
    orderIndex: 1,
    title: 'Python Fundamentals, Collections, Control Flow, File & Exception Handling',
    summary:
      'Variables, Lists, Tuples, Dictionaries, Sets, list/dict comprehensions, reusable KPI functions with type hints, CSV file context managers, and defensive try/except error handling.',
    durationMinutes: 50,
    content: `## 1. Core Python Data Structures for Analysts
| Structure | Example | Ordered? | Mutable? | Best Analytics Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **List** | \`[120, 450, 900]\` | Yes | Yes | Ordered records, column lists |
| **Tuple** | \`(2026, "Q1")\` | Yes | No | Fixed keys, function multi-returns |
| **Dict** | \`{"SKU": "P-101", "cost": 24}\` | Yes | Yes | Fast key lookups, JSON API responses |
| **Set** | \`{"North", "West"}\` | No | Yes | Unique IDs, fast \`&\` / \`-\` set diffs |

## 2. Functions, Comprehensions & Exception Handling
\`\`\`python
import csv

def calc_margin_pct(revenue: float, cost: float) -> float:
    if revenue <= 0:
        return 0.0
    return round(((revenue - cost) / revenue) * 100, 2)

# List comprehension replaces verbose loops cleanly
orders = [450, 1200, 890, 2400]
enterprise = [o for o in orders if o >= 1000]  # [1200, 2400]

# Context manager + specific exception handling
def load_revenues(path: str) -> list[float]:
    values = []
    try:
        with open(path, mode="r", encoding="utf-8") as f:
            for idx, row in enumerate(csv.DictReader(f), start=2):
                try:
                    values.append(float(row["revenue"]))
                except (ValueError, TypeError):
                    print(f"Row {idx} invalid revenue: {row.get('revenue')}")
    except FileNotFoundError:
        print(f"Missing file: {path}")
    return values
\`\`\`

> **Key Takeaway:** Always open files with \`with open(...)\` and catch specific exceptions (\`ValueError\`, \`KeyError\`) rather than bare \`except:\`.`,
  },
  {
    id: 'les_m04_02',
    moduleId: 'mod_m04',
    weekNumber: 4,
    orderIndex: 2,
    title: 'NumPy, Pandas DataFrames & Data Cleaning / Manipulation',
    summary:
      'Vectorized NumPy arrays (np.where, np.select), profiling Pandas DataFrames, removing duplicate primary keys, handling missing values, safe numeric/date parsing, and IQR outlier detection.',
    durationMinutes: 55,
    content: `## 1. Vectorized NumPy Operations
NumPy runs C-speed vectorized arithmetic instead of slow Python \`for\` loops:

\`\`\`python
import numpy as np
import pandas as pd

revenues = np.array([480.0, 900.0, 450.0, 350.0, 4200.0])
costs    = np.array([290.0, 540.0, 270.0, 210.0, 2100.0])

margins  = np.round(((revenues - costs) / revenues) * 100, 1)
tiers    = np.where(revenues >= 1000, "Enterprise", "Standard")
segments = np.select([revenues >= 2000, revenues >= 500], ["VIP", "Core"], default="Starter")
\`\`\`

## 2. Auditing & Cleaning Dirty Datasets in Pandas
\`\`\`python
df = pd.read_csv("raw_customer_churn_dirty.csv")

# Initial audit
print(df.shape, df.isna().sum())
print("Duplicate IDs:", df.duplicated(subset=["customer_id"]).sum())

# 1. Deduplicate primary key cleanly
df = df.drop_duplicates(subset=["customer_id"], keep="first").copy()

# 2. Clean text & parse numeric/date types safely
df["city"] = df["city"].fillna("Unknown").str.strip().str.title()
df["monthly_spend"] = pd.to_numeric(df["monthly_spend"], errors="coerce")
df["signup_date"]   = pd.to_datetime(df["signup_date"], errors="coerce")

# 3. Missingness flag + Median imputation for skewed columns
df["age_was_missing"] = df["age"].isna()
df["age"] = df["age"].fillna(df["age"].median())

# 4. Flag outliers via Tukey IQR fence (never drop blindly!)
q1, q3 = df["monthly_spend"].quantile([0.25, 0.75])
df["is_spend_outlier"] = df["monthly_spend"] > (q3 + 1.5 * (q3 - q1))
\`\`\``,
  },
  {
    id: 'les_m04_03',
    moduleId: 'mod_m04',
    weekNumber: 4,
    orderIndex: 3,
    title: 'Visualization in Python with Matplotlib & Seaborn',
    summary:
      'Choosing statistical charts, building multi-panel Matplotlib figures, distributions (histplot, boxplot), ranked barplots, correlation heatmaps, and exporting crisp stakeholder graphics.',
    durationMinutes: 45,
    content: `## 1. Chart Selection Matrix in Python
- **Category Comparison:** Sorted \`sns.barplot\`
- **Time Trend:** \`sns.lineplot\` with readable date ticks
- **Distribution & Outliers:** \`sns.histplot(..., kde=True)\` and \`sns.boxplot\`
- **Relationship / Linear Fit:** \`sns.scatterplot\` or \`sns.regplot\`
- **Correlation Matrix:** \`sns.heatmap(corr, annot=True)\`

## 2. Multi-Panel EDA Visual Script
\`\`\`python
import matplotlib.pyplot as plt
import seaborn as sns

sns.set_theme(style="whitegrid")
fig, axes = plt.subplots(1, 2, figsize=(13, 5))

sns.histplot(data=df, x="monthly_spend", hue="churned", kde=True, ax=axes[0])
axes[0].set_title("Monthly Spend Distribution: Churned vs. Retained")
axes[0].set_xlabel("Monthly Spend ($)")

sns.boxplot(data=df, x="churned", y="tenure_months", ax=axes[1])
axes[1].set_title("Customer Tenure by Churn Status")
axes[1].set_xlabel("Churned?")
axes[1].set_ylabel("Tenure (Months)")

plt.tight_layout()
plt.savefig("churn_eda_summary.png", dpi=200)
\`\`\`

## 3. Correlation Heatmap
\`\`\`python
corr = df[["age", "tenure_months", "monthly_spend", "support_tickets"]].corr()
plt.figure(figsize=(6.5, 5))
sns.heatmap(corr, annot=True, fmt=".2f", cmap="Blues", vmin=-1, vmax=1)
plt.title("Numeric Churn Driver Correlation Matrix")
plt.tight_layout()
\`\`\``,
  },
  {
    id: 'les_m04_04',
    moduleId: 'mod_m04',
    weekNumber: 4,
    orderIndex: 4,
    title: 'Advanced Pandas: Slicing (loc/iloc), GroupBy, Merging & Reshaping',
    summary:
      'Mastering .loc vs .iloc without SettingWithCopyWarning, named multi-metric groupby aggregations, safe pd.merge() with cardinality checks, pd.concat(), pivot_table, and melt().',
    durationMinutes: 50,
    content: `## 1. Label (.loc) vs. Positional (.iloc) Slicing
\`\`\`python
# Filter & project columns safely with .loc
west_high = df.loc[
    (df["region"] == "West") & (df["revenue"] > 1000),
    ["order_id", "category", "revenue"]
].sort_values("revenue", ascending=False)

# Positional slice: first 10 rows, first 3 columns
preview = df.iloc[:10, :3]

# Conditional assignment without SettingWithCopyWarning
df.loc[df["revenue"] >= 1000, "tier"] = "Enterprise"
\`\`\`

## 2. SQL-Style GroupBy & Safe Joins
\`\`\`python
city_summary = (
    df.groupby("city", as_index=False)
      .agg(
          customers=("customer_id", "count"),
          total_spend=("monthly_spend", "sum"),
          avg_spend=("monthly_spend", "mean"),
          median_tenure=("tenure_months", "median"),
      )
      .sort_values("total_spend", ascending=False)
)

# Enrich orders (LEFT JOIN) and validate cardinality so duplicates fail loudly!
orders_enriched = pd.merge(
    orders_df,
    products_df[["product_id", "category", "unit_cost"]],
    on="product_id",
    how="left",
    validate="many_to_one"
)
\`\`\`

## 3. Pivot Tables & Unpivoting (melt)
\`\`\`python
matrix = pd.pivot_table(
    orders_enriched, values="revenue", index="region", columns="category", aggfunc="sum", fill_value=0
)
tidy_df = wide_df.melt(id_vars=["sku"], var_name="month", value_name="revenue")
\`\`\``,
  },
  {
    id: 'les_m04_05',
    moduleId: 'mod_m04',
    weekNumber: 4,
    orderIndex: 5,
    title: 'Time-Series Resampling, Regex String Cleaning & Automated Pipelines',
    summary:
      'Working with DatetimeIndex, .dt accessors, monthly resampling, rolling 7-day averages, vectorized .str/regex extraction, and modular Python ETL scripts for repeatable reporting.',
    durationMinutes: 50,
    content: `## 1. Time-Series Resampling & Rolling Trends
\`\`\`python
df["order_date"] = pd.to_datetime(df["order_date"])
df["order_month"] = df["order_date"].dt.to_period("M").astype(str)
df["weekday"]     = df["order_date"].dt.day_name()

# Resample daily orders into clean Monthly Revenue + MoM % Change
monthly = (
    df.set_index("order_date")
      .resample("ME")["revenue"]
      .sum()
      .to_frame("monthly_revenue")
)
monthly["mom_growth_pct"] = monthly["monthly_revenue"].pct_change() * 100
monthly["rolling_3m_avg"] = monthly["monthly_revenue"].rolling(3).mean()
\`\`\`

## 2. Vectorized String & Regex Parsing
\`\`\`python
# Extract numeric ID from "ORD-2026-1045"
df["order_seq"] = df["order_id"].str.extract(r"ORD-\\d{4}-(\\d+)")

# Strip currency symbols and whitespace cleanly
df["clean_amount"] = (
    df["raw_amount"].astype(str)
      .str.replace(r"[$,\\s]", "", regex=True)
      .pipe(pd.to_numeric, errors="coerce")
)
\`\`\`

## 3. Packaging a Reusable Python Cleaning Script
Wrap ingestion -> cleaning -> KPI export inside clear functions (\`load_raw()\`, \`clean_customers()\`, \`export_summary()\`) guarded by \`if __name__ == "__main__":\` so teammates or schedulers can re-run the pipeline cleanly every Monday.`,
  },
  {
    id: 'les_m04_06',
    moduleId: 'mod_m04',
    weekNumber: 4,
    orderIndex: 6,
    title: 'End-to-End Exploratory Data Analysis (EDA) & Stats Testing in Python',
    summary:
      'Executing a complete Python EDA workflow: schema profiling, churn segmentation tables, scipy.stats t-test and chi-square hypothesis validation, and exporting clean executive deliverables.',
    durationMinutes: 50,
    content: `## 1. Structured Python EDA Checklist
1. **Structural Integrity:** Check \`df.shape\`, \`df.dtypes\`, duplicate keys, and date range coverage.
2. **Target Baseline:** Measure overall KPI first (e.g. \`df["churned"].mean() * 100\` -> \`26.5% churn\`).
3. **Segmented Comparison:** Slice target metric across every driver column:

\`\`\`python
contract_churn = (
    df.groupby("contract_type", as_index=False)
      .agg(
          customers=("customer_id", "count"),
          churn_rate_pct=("churned", lambda s: round(s.mean() * 100, 1)),
          at_risk_mrr=("monthly_spend", lambda s: round(s[df.loc[s.index, "churned"] == 1].sum(), 2))
      )
      .sort_values("churn_rate_pct", ascending=False)
)
\`\`\`

## 2. Statistical Validation with SciPy
Never eyeball differences without verifying statistical significance:

\`\`\`python
from scipy import stats

# Compare Monthly Spend of Churned vs. Retained users (Welch's t-test)
churned_spend  = df.loc[df["churned"] == 1, "monthly_spend"].dropna()
retained_spend = df.loc[df["churned"] == 0, "monthly_spend"].dropna()
t_stat, p_val  = stats.ttest_ind(churned_spend, retained_spend, equal_var=False)
print(f"t={t_stat:.2f}, p={p_val:.4f}")

# Test Contract Type vs. Churn independence (Chi-Square)
contingency = pd.crosstab(df["contract_type"], df["churned"])
chi2, p_chi, _, _ = stats.chi2_contingency(contingency)
print(f"Chi-square p={p_chi:.4f}")
\`\`\`

## 3. Exporting Clean Artifacts
Save clean analytical CSVs (\`df.to_csv("clean_churn_for_powerbi.csv", index=False)\`) and high-DPI summary figures so Power BI or Tableau consumes verified numbers immediately.`,
  },

  // =========================================================================
  // MODULE 6: POWER BI FOR DATA ANALYTICS (6 Detailed Topics)
  // =========================================================================
  {
    id: 'les_m06_01',
    moduleId: 'mod_m06',
    weekNumber: 6,
    orderIndex: 1,
    title: 'Power BI Desktop, Data Import, Storage Modes & Star Schema Modeling',
    summary:
      'Navigating Report/Table/Model views, Import vs. DirectQuery storage modes, designing clean 1-to-Many Star Schema models (Fact & Dimension tables), and building a dedicated Dim_Date table.',
    durationMinutes: 50,
    content: `## 1. Power BI Desktop Views & Connectors
Power BI Desktop separates work into three views on the left rail:
1. **Report View:** Build KPI cards, charts, slicers, and drill-through pages.
2. **Table (Data) View:** Inspect cleaned rows and verify Currency / Percentage / Date formats.
3. **Model View:** Manage table relationships and Star Schema architecture.

Use **Home -> Get Data** to connect CSV/Excel extracts, **Folder** (auto-combines monthly CSVs), or PostgreSQL / SQL Server warehouses. Choose **Import Mode** (fast VertiPaq in-memory engine) for 95% of analyst reports unless real-time multi-billion row SLAs force **DirectQuery**.

## 2. Star Schema Data Modeling (Critical Best Practice)
Never dump 40 columns into one flat CSV table or wire many-to-many bi-directional joins. Organize into a **Star Schema**:
- **Fact Table (Center):** Narrow transactional events (\`Fact_Sales\`: \`order_id\`, \`date_key\`, \`product_key\`, \`customer_key\`, \`quantity\`, \`revenue\`, \`cogs\`).
- **Dimension Tables (Points):** Descriptive lookup attributes used to slice (\`Dim_Date\`, \`Dim_Product\`, \`Dim_Customer\`, \`Dim_Region\`).

### Relationship Rules
- **Cardinality:** **One-to-Many (\`1 : *\`)** from Dimension (\`1\`) to Fact (\`*\`).
- **Cross-Filter Direction:** Keep **Single** (Dimension filters Fact).
- **Hide Foreign Keys** on \`Fact_Sales\` in Report View so report builders slice exclusively using clean Dimension columns.

## 3. Dedicated Dim_Date Calendar Table
\`\`\`dax
Dim_Date =
ADDCOLUMNS(
    CALENDAR(DATE(2025, 1, 1), DATE(2026, 12, 31)),
    "Year", YEAR([Date]),
    "Month_Num", MONTH([Date]),
    "Month_Name", FORMAT([Date], "MMM"),
    "Year_Month", FORMAT([Date], "YYYY-MM"),
    "Quarter", "Q" & FORMAT([Date], "Q")
)
\`\`\`
Right-click \`Dim_Date\` -> **Mark as Date Table** and link \`Dim_Date[Date] (1) -> (*) Fact_Sales[order_date]\`.`,
  },
  {
    id: 'les_m06_02',
    moduleId: 'mod_m06',
    weekNumber: 6,
    orderIndex: 2,
    title: 'DAX Fundamentals: Measures, Calculated Columns, Iterators & CALCULATE',
    summary:
      'Row Context vs. Filter Context, writing dynamic Measures instead of Calculated Columns, safe DIVIDE ratios, SUMX row iterators, and modifying filter context with CALCULATE and ALL.',
    durationMinutes: 55,
    content: `## 1. Calculated Columns vs. Measures
| Feature | Calculated Column | Measure |
| :--- | :--- | :--- |
| **When Evaluated** | At data refresh (consumes RAM) | Dynamically at visual/slicer interaction time |
| **Context** | **Row Context** (current row only) | **Filter Context** (reacts to slicers & axes) |
| **Best Used For** | Static row categories (\`Price Band\`) | Totals, ratios, percentages (\`Gross Margin %\`) |

> **Golden Rule:** Never create a Calculated Column for a ratio like Margin %—summing row-level percentages outputs wrong totals. Always write a **Measure**!

## 2. Essential DAX Measures & Iterators
\`\`\`dax
-- Base Additive Measures (store in a dedicated _Measures table)
Net Sales = SUM(Fact_Sales[revenue])
Total COGS = SUM(Fact_Sales[cogs])
Total Orders = DISTINCTCOUNT(Fact_Sales[order_id])

-- Safe Ratio Measure (avoids Infinity / NaN when Net Sales = 0)
Gross Margin % = DIVIDE([Net Sales] - [Total COGS], [Net Sales], 0)

-- Row Iterator: computes Quantity * Price row-by-row without storing an extra column
Computed Sales = SUMX(Fact_Sales, Fact_Sales[quantity] * Fact_Sales[unit_price])
\`\`\`

## 3. CALCULATE() & Context Modifiers
\`\`\`dax
Enterprise Sales = CALCULATE([Net Sales], Dim_Customer[Segment] = "Enterprise")

-- % Share of All Regions (removes Region filter while keeping Year/Category slicers)
Region Share % =
DIVIDE(
    [Net Sales],
    CALCULATE([Net Sales], ALL(Dim_Region[Region])),
    0
)
\`\`\``,
  },
  {
    id: 'les_m06_03',
    moduleId: 'mod_m06',
    weekNumber: 6,
    orderIndex: 3,
    title: 'Visualizations, Filters, Slicers, Dashboards & Power BI Service',
    summary:
      'Z-pattern executive page design, KPI cards, Visual/Page/Report filter scopes, Edit Interactions, and publishing reports with Scheduled Refresh to Power BI Service.',
    durationMinutes: 45,
    content: `## 1. Executive Z-Pattern Report Page Layout
Design every page so stakeholders read the insight in 5 seconds:
1. **Top Header & Slicers:** Clear title, data refresh measure, and 3–4 compact **Slicers** (\`Year\`, \`Region\`, \`Category\`).
2. **KPI Card Strip:** 4–5 cards showing primary metric + MoM/YoY variance.
3. **Analytical Body (Max 5–7 Visuals/Page):** Monthly Trend Line + Category Margin Bar Chart + Top/Bottom SKU Table.

## 2. Mastering Filter Scopes & Visual Interactions
- **Visual-Level Filter:** Applies to one chart only (e.g., *Top 5 Products by Net Sales*).
- **Page-Level Filter:** Applies to every visual on the current tab.
- **Report-Level Filter:** Applies globally across all pages (e.g., exclude \`Test_Accounts\`).
- **Edit Interactions (\`Format -> Edit Interactions\`):** Click a bar chart and choose whether adjacent charts **Filter**, **Highlight**, or **Ignore** (\`None\`)—always set static comparison KPI cards thoughtfully!

## 3. Publishing & Sharing in Power BI Service
1. Click **Publish** in Desktop -> select a shared team **Workspace** (avoid *My Workspace* for production).
2. In **Power BI Service (app.powerbi.com)**, configure **Scheduled Refresh** (and On-Premises Data Gateway for local SQL servers).
3. Bundle clean reports into a **Power BI App** with workspace permissions.`,
  },
  {
    id: 'les_m06_04',
    moduleId: 'mod_m06',
    weekNumber: 6,
    orderIndex: 4,
    title: 'Power Query (M) ETL: Unpivot, Merge, Append & Query Folding',
    summary:
      'Building clean transformation pipelines in Power BI Power Query Editor: Fixed Decimal currency typing, Unpivoting wide monthly sheets, Merge/Append queries, and Query Folding optimization.',
    durationMinutes: 45,
    content: `## 1. Power Query Editor Best Practices
Click **Home -> Transform Data** to shape raw tables before loading into the VertiPaq engine:
- **Remove Unused Columns First:** Drops memory footprint and refresh duration immediately.
- **Fixed Decimal Number:** Use Fixed Decimal (Currency) instead of Float for money columns to eliminate decimal rounding drift.
- **Trim, Clean & Replace Values:** Standardize \`"west"\`, \`"West "\`, and \`"WEST"\` into \`"West"\`.

## 2. Unpivoting Wide Reports (Essential BI Pattern)
Spreadsheets frequently arrive with 12 horizontal columns (\`Jan_2026\`, \`Feb_2026\`, ...):
1. Select the ID columns (\`Region\`, \`SKU\`).
2. Right-click -> **Unpivot Other Columns**.
3. Rename \`Attribute\` -> \`Month\` and \`Value\` -> \`Revenue\`.
Now one DAX measure works cleanly across all months!

## 3. Merge, Append & Query Folding
- **Append Queries:** Stack monthly tables vertically (like SQL \`UNION ALL\`).
- **Merge Queries:** Join lookup attributes into Dimension/Fact tables cleanly during ETL.
- **Query Folding:** When connected to SQL Server or PostgreSQL, keep native transformations (filtering, column removal, renaming) near the top of **Applied Steps** so Power Query pushes SQL back to the database instead of downloading millions of raw rows locally (right-click a step -> check if **View Native Query** is enabled).`,
  },
  {
    id: 'les_m06_05',
    moduleId: 'mod_m06',
    weekNumber: 6,
    orderIndex: 5,
    title: 'Time Intelligence DAX: YTD, Prior Month, YoY Growth & Rolling Metrics',
    summary:
      'Mastering VAR/RETURN syntax and Time Intelligence DAX functions (TOTALYTD, DATEADD, SAMEPERIODLASTYEAR, DATESINPERIOD) for executive trend and variance analysis.',
    durationMinutes: 50,
    content: `## 1. Clean Multi-Step Measures with VAR & RETURN
Using variables makes complex DAX readable, easier to debug, and faster because expressions evaluate once:

\`\`\`dax
MoM Growth % =
VAR CurrentSales = [Net Sales]
VAR PriorSales =
    CALCULATE(
        [Net Sales],
        DATEADD(Dim_Date[Date], -1, MONTH)
    )
RETURN
DIVIDE(CurrentSales - PriorSales, PriorSales, BLANK())
\`\`\`

## 2. Essential Time Intelligence Formulas (Requires Marked Dim_Date)
\`\`\`dax
-- Cumulative Year-to-Date Revenue
YTD Sales = TOTALYTD([Net Sales], Dim_Date[Date])

-- Same Period Last Year comparison
Prior Year Sales =
CALCULATE(
    [Net Sales],
    SAMEPERIODLASTYEAR(Dim_Date[Date])
)

YoY Growth % =
VAR CurrentRev = [Net Sales]
VAR LastYearRev = [Prior Year Sales]
RETURN
DIVIDE(CurrentRev - LastYearRev, LastYearRev, BLANK())

-- 30-Day Rolling Sales Average
Rolling 30D Avg Sales =
CALCULATE(
    AVERAGEX(VALUES(Dim_Date[Date]), [Net Sales]),
    DATESINPERIOD(Dim_Date[Date], MAX(Dim_Date[Date]), -30, DAY)
)
\`\`\`

> **Common Pitfall:** If you slice a mid-month period (e.g. April 1–15), \`SAMEPERIODLASTYEAR\` compares April 1–15 of last year cleanly—just ensure \`Dim_Date\` contains every calendar day with zero gaps.`,
  },
  {
    id: 'les_m06_06',
    moduleId: 'mod_m06',
    weekNumber: 6,
    orderIndex: 6,
    title: 'Interactive UX, Drill-Through, Bookmarks, RLS & Performance Tuning',
    summary:
      'Elevating enterprise dashboards with Drill-Through detail pages, custom hover tooltips, Bookmark metric switchers, Row-Level Security (RLS), and Performance Analyzer tuning.',
    durationMinutes: 45,
    content: `## 1. Advanced Stakeholder Interactivity
- **Drill-Through Pages:** Create a \`Customer_Detail\` tab, drag \`Dim_Region[Region]\` into the **Drill through** well—executives can now right-click any region bar on Page 1 and inspect underlying orders immediately!
- **Custom Report Page Tooltips:** Build a compact \`Tooltip_Margin\` page (Enable *Allow use as tooltip* under Page Information) so hovering any category bar pops up a mini trendline.
- **Bookmarks & Selection Pane:** Let executives toggle cleanly between *"Revenue View"* and *"Gross Margin % View"* using two styled buttons.

## 2. Row-Level Security (RLS) for Territory Governance
1. Go to **Modeling -> Manage Roles -> New Role** (e.g., \`West_Region_Manager\`).
2. Add DAX table filter: \`Dim_Region[Region] = "West"\`.
3. Test via **Modeling -> View as** before publishing, then assign user emails to roles in **Power BI Service -> Security**.

## 3. Model Optimization & Performance Analyzer
Open **Optimize -> Performance Analyzer** -> **Start Recording** -> **Refresh Visuals** to measure exact DAX Query vs. Visual Display milliseconds:
- Turn off **Auto Date/Time** in Options when using your own \`Dim_Date\`.
- Split high-cardinality \`DateTime\` columns into separate \`Date\` and \`Time\` columns to improve VertiPaq compression.`,
  },
];
