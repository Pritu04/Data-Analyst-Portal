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

export const POWERBI_COURSE_PROGRAM_ID = 'prog_powerbi_course_2026';

export type PowerBISectionKey =
  | 'Data Import'
  | 'Power Query'
  | 'Data Modeling (DAX)'
  | 'Dashboard Visualization';

export interface PowerBICourseModuleSpec
  extends Omit<SyllabusModule, 'createdAt' | 'updatedAt'> {
  sectionName: PowerBISectionKey;
  linkedAssignmentId: string;
  linkedQuizId: string;
  sampleDatasetSlug: string;
  sampleDatasetName: string;
}

export const POWERBI_COURSE_MODULES: PowerBICourseModuleSpec[] = [
  {
    id: 'pbi_mod_01',
    programId: POWERBI_COURSE_PROGRAM_ID,
    weekNumber: 1,
    orderIndex: 1,
    sectionName: 'Data Import',
    title: 'Module 1: Power BI Basics & Multi-Source Data Import',
    description:
      'Beginner to Advanced (Suggested Duration: 2 Weeks / 14 Days). Understand the Power BI Desktop workspace (Report, Table, Model views), connect CSV, Excel, SQL, and Web sources, and choose cleanly between Import and DirectQuery storage modes.',
    objectives: [
      'Navigate Report View, Table View, and Model View inside Power BI Desktop',
      'Import data from CSV, Excel Workbooks, Folder ingestion, SQL databases, and Web APIs',
      'Choose correctly between Import Mode (in-memory VertiPaq) and DirectQuery',
      'Inspect column profiling (Column quality, Column distribution, Column profile)',
    ],
    practicalExercise:
      'Download powerbi_regional_sales_fact.csv and powerbi_dim_stores_products.csv, load both into Power BI Desktop via Get Data -> Text/CSV, inspect data types, and click Transform Data to open Power Query Editor.',
    isPublished: true,
    linkedAssignmentId: 'pbi_asgn_05',
    linkedQuizId: 'pbi_quiz_01',
    sampleDatasetSlug: 'powerbi-sales-star',
    sampleDatasetName: 'powerbi_regional_sales_fact.csv',
  },
  {
    id: 'pbi_mod_02',
    programId: POWERBI_COURSE_PROGRAM_ID,
    weekNumber: 2,
    orderIndex: 2,
    sectionName: 'Data Import',
    title: 'Module 2: Power Query Fundamentals & Data Cleaning',
    description:
      'Use Power Query Editor to automate repeatable ETL cleanup: remove banner rows, promote headers, fix currency/date types, trim & clean dirty strings, replace null errors, and split compound fields.',
    objectives: [
      'Remove top metadata rows and promote table headers cleanly',
      'Fix locale-aware Date types and decimal Currency types without losing precision',
      'Apply Trim, Clean, Capitalize Each Word, Replace Values, and Remove Duplicates',
      'Split compound text columns (e.g., Region - City) by delimiter for dimensional slicing',
    ],
    practicalExercise:
      'Load powerbi_dirty_orders_import.csv, skip the 2 metadata header rows, promote headers, deduplicate Order_ID, split Customer_Region_City on "-", strip "$" from Gross_Amount_Text, and convert to Decimal Number.',
    isPublished: true,
    linkedAssignmentId: 'pbi_asgn_01',
    linkedQuizId: 'pbi_quiz_02',
    sampleDatasetSlug: 'powerbi-dirty-orders',
    sampleDatasetName: 'powerbi_dirty_orders_import.csv',
  },
  {
    id: 'pbi_mod_03',
    programId: POWERBI_COURSE_PROGRAM_ID,
    weekNumber: 3,
    orderIndex: 3,
    sectionName: 'Power Query',
    title: 'Module 3: Advanced Power Query (Merge, Append, Unpivot & M)',
    description:
      'Combine and reshape real-world tables using Append Queries (stacking monthly files), Merge Queries (Left/Inner Joins), Unpivot Columns (converting wide spreadsheets into tall fact tables), Conditional Columns, and M code awareness.',
    objectives: [
      'Differentiate Append Queries (union rows) vs. Merge Queries (join lookup columns)',
      'Convert wide monthly budget columns into normalized Attribute/Value rows via Unpivot Other Columns',
      'Build rule-based Conditional Columns and Custom Columns using Power Query M expressions',
      'Preserve Query Folding when connecting to SQL data warehouses for faster refreshes',
    ],
    practicalExercise:
      'Merge Fact Sales with Dim Stores/Products on Region using a Left Outer Join in Power Query, expand Store_Manager and Category, add a Conditional Column for Discount Tier, and inspect the generated M code in the Formula Bar.',
    isPublished: true,
    linkedAssignmentId: 'pbi_asgn_02',
    linkedQuizId: 'pbi_quiz_03',
    sampleDatasetSlug: 'powerbi-stores-products',
    sampleDatasetName: 'powerbi_dim_stores_products.csv',
  },
  {
    id: 'pbi_mod_04',
    programId: POWERBI_COURSE_PROGRAM_ID,
    weekNumber: 4,
    orderIndex: 4,
    sectionName: 'Data Modeling (DAX)',
    title: 'Module 4: Star Schema Data Modeling & Relationships',
    description:
      'Architect fast, unambiguous Star Schema models with central Fact tables surrounded by clean Dimension tables (`Dim_Date`, `Dim_Store`, `Dim_Product`), 1-to-Many cardinality, and single-direction filter flow.',
    objectives: [
      'Separate quantitative Fact tables from descriptive Dimension lookup tables',
      'Configure One-to-Many (1:*) relationships with Single cross-filter direction',
      'Build and mark a dedicated continuous Date Dimension table (Mark as Date Table)',
      'Avoid bi-directional filters and Many-to-Many ambiguity traps',
    ],
    practicalExercise:
      'In Model View, organize powerbi_executive_kpis.csv as Fact_Sales in the center linked by 1:* single-direction relationships to Dim_Date[Date], Dim_Store[Region], and Dim_Product[Product], hiding foreign keys from Report View.',
    isPublished: true,
    linkedAssignmentId: 'pbi_asgn_06',
    linkedQuizId: 'pbi_quiz_04',
    sampleDatasetSlug: 'powerbi-executive-kpis',
    sampleDatasetName: 'powerbi_executive_kpis.csv',
  },
  {
    id: 'pbi_mod_05',
    programId: POWERBI_COURSE_PROGRAM_ID,
    weekNumber: 5,
    orderIndex: 5,
    sectionName: 'Data Modeling (DAX)',
    title: 'Module 5: DAX Foundations (Measures vs. Calculated Columns)',
    description:
      'Master Data Analysis Expressions (DAX): understand Row Context vs. Filter Context, choose dynamic Measures over heavy Calculated Columns, and write SUM, SUMX, DIVIDE, COUNTROWS, DISTINCTCOUNT, and RELATED.',
    objectives: [
      'Distinguish dynamic Measures (evaluated at query time) from Calculated Columns (stored in RAM)',
      'Write safe ratio formulas with DIVIDE(numerator, denominator, 0)',
      'Use row-by-row iterators (SUMX, AVERAGEX) vs. column aggregators (SUM, AVERAGE)',
      'Traverse relationships across Dimension and Fact tables using RELATED()',
    ],
    practicalExercise:
      'Create a dedicated _Measures display table and author Net Revenue, Total COGS, Gross Profit, Gross Margin %, Total Units, and Average Selling Price measures against powerbi_executive_kpis.csv.',
    isPublished: true,
    linkedAssignmentId: 'pbi_asgn_07',
    linkedQuizId: 'pbi_quiz_05',
    sampleDatasetSlug: 'powerbi-executive-kpis',
    sampleDatasetName: 'powerbi_executive_kpis.csv',
  },
  {
    id: 'pbi_mod_06',
    programId: POWERBI_COURSE_PROGRAM_ID,
    weekNumber: 6,
    orderIndex: 6,
    sectionName: 'Data Modeling (DAX)',
    title: 'Module 6: Intermediate DAX (CALCULATE & Time Intelligence)',
    description:
      'Unlock the true power of Power BI with CALCULATE() filter context modification, REMOVEFILTERS/ALL for % of Grand Total share calculations, and Time Intelligence functions (TOTALYTD, SAMEPERIODLASTYEAR, DATEADD).',
    objectives: [
      'Modify and override visual filter context accurately using CALCULATE()',
      'Compute % of Total Region or Category Revenue using ALL() and REMOVEFILTERS()',
      'Author YTD, Prior Period, and Month-over-Month Growth measures with Time Intelligence',
      'Structure clean readable DAX using VAR / RETURN variables',
    ],
    practicalExercise:
      'Write Regional Revenue Share % using CALCULATE([Net Revenue], REMOVEFILTERS(Fact_Sales[Region])) and calculate Target Attainment % = DIVIDE([Net Revenue], [Target Revenue], 0) across Q1 regions.',
    isPublished: true,
    linkedAssignmentId: 'pbi_asgn_03',
    linkedQuizId: 'pbi_quiz_06',
    sampleDatasetSlug: 'powerbi-executive-kpis',
    sampleDatasetName: 'powerbi_executive_kpis.csv',
  },
  {
    id: 'pbi_mod_07',
    programId: POWERBI_COURSE_PROGRAM_ID,
    weekNumber: 7,
    orderIndex: 7,
    sectionName: 'Dashboard Visualization',
    title: 'Module 7: Dashboard Visualization, Slicers & Interactive UX',
    description:
      'Design high-clarity executive reports with KPI Cards, sorted Clustered Bar Charts, Line & Combo visuals, Matrix tables with conditional formatting, Slicers, Edit Interactions, Custom Tooltips, Bookmarks, and Drill-Through.',
    objectives: [
      'Select optimal Power BI visuals (Cards, Bar, Line, Combo, Matrix, Funnel) per business question',
      'Configure Slicers, Sync Slicers across pages, and Edit Interactions (Filter vs. Highlight)',
      'Build Custom Report Page Tooltips and Drill-Through detail views',
      'Use Bookmarks & Selection Pane to create reset-filter buttons and view toggles',
    ],
    practicalExercise:
      'Assemble a 16:9 canvas with 4 top KPI cards, a Regional Revenue vs. Target Bar Chart, a Monthly Trend Line Chart, a Category Slicer, and Conditional Formatting data bars inside a Detail Matrix.',
    isPublished: true,
    linkedAssignmentId: 'pbi_asgn_08',
    linkedQuizId: 'pbi_quiz_07',
    sampleDatasetSlug: 'powerbi-executive-kpis',
    sampleDatasetName: 'powerbi_executive_kpis.csv',
  },
  {
    id: 'pbi_mod_08',
    programId: POWERBI_COURSE_PROGRAM_ID,
    weekNumber: 8,
    orderIndex: 8,
    sectionName: 'Dashboard Visualization',
    title: 'Module 8: Power BI Service, RLS & Executive Storytelling',
    description:
      'Publish `.pbix` reports to Power BI Service workspaces, configure Scheduled Refresh gateways, implement Row-Level Security (RLS) roles by Region, build Executive Dashboards/Apps, and present 5 quantified business insights.',
    objectives: [
      'Publish Power BI Desktop Semantic Models and Reports cleanly into App Workspaces',
      'Configure Scheduled Data Refresh and On-Premises Data Gateways',
      'Create and test Row-Level Security (RLS) DAX role filters (e.g., [Region] = "North")',
      'Deliver executive storytelling annotations and 5 prioritized commercial recommendations',
    ],
    practicalExercise:
      'Create two RLS roles (North_Manager and South_Manager), test them via Modeling -> View as, export your final Executive Dashboard PDF, and write 5 actionable insights quantifying regional target variance.',
    isPublished: true,
    linkedAssignmentId: 'pbi_asgn_04',
    linkedQuizId: 'pbi_quiz_08',
    sampleDatasetSlug: 'powerbi-executive-kpis',
    sampleDatasetName: 'powerbi_executive_kpis.csv',
  },
];

export const POWERBI_COURSE_LESSONS: Omit<Lesson, 'createdAt' | 'updatedAt'>[] = [
  // Module 1
  {
    id: 'pbi_les_01_01',
    moduleId: 'pbi_mod_01',
    weekNumber: 1,
    orderIndex: 1,
    title: 'Power BI Desktop Architecture: Report, Table & Model Views',
    summary:
      'Explore Power BI Desktop workflow from raw data ingestion to Star Schema modeling and interactive canvas publishing.',
    durationMinutes: 35,
    videoUrl: 'https://www.youtube.com/watch?v=AGrl-H87pRU',
    isPublished: true,
    content: `## 1. What is Microsoft Power BI?
**Microsoft Power BI** is an enterprise Business Intelligence platform used by Data Analysts to ingest multiple raw datasets, automate cleaning in **Power Query**, model Star Schema relationships, author **DAX** KPIs, and publish interactive executive dashboards.

## 2. The 3 Core Views in Power BI Desktop
| Workspace View | Purpose | Analyst Task |
| :--- | :--- | :--- |
| **Report View** | Visual canvas & pages | Build KPI Cards, Charts, Slicers, and Tooltips |
| **Table View** | Inspect loaded tables | Verify cleaned rows, data types, and Calculated Columns |
| **Model View** | Schema relationships | Connect Fact and Dimension tables via \`1:*\` keys |

## 3. Recommended \`.pbix\` Project Structure
Always keep **Power Query (Transform Data)** responsible for shaping data, **Model View** responsible for relationships, and **DAX Measures** responsible for KPI math. Never write business calculations inside raw CSV exports manually.`,
  },
  {
    id: 'pbi_les_01_02',
    moduleId: 'pbi_mod_01',
    weekNumber: 1,
    orderIndex: 2,
    title: 'Connectors & Storage Modes: Import vs. DirectQuery vs. Live',
    summary:
      'Connect CSV, Excel, SQL Server, Folder ingestion, and Web APIs while selecting the right storage mode for speed and scale.',
    durationMinutes: 35,
    videoUrl: 'https://www.youtube.com/watch?v=yKTSLffVGbk',
    isPublished: true,
    content: `## 1. Common Analyst Data Connectors
Click **Home -> Get Data** to ingest from:
- **Text/CSV & Excel Workbook:** Standard flat exports (\`powerbi_regional_sales_fact.csv\`).
- **Folder Connector:** Automatically stacks 12+ monthly CSV exports dropped into one shared folder.
- **SQL Server / PostgreSQL:** Pull live warehouse tables directly via query folding.
- **Web / REST API:** Ingest JSON feeds or public tables into Power Query.

## 2. Import Mode vs. DirectQuery
| Feature | Import Mode (Default & Fastest) | DirectQuery |
| :--- | :--- | :--- |
| **Data Location** | Compressed inside Power BI VertiPaq RAM | Stays inside source SQL database |
| **DAX Support** | Full 100% DAX & Time Intelligence | Limited DAX; translates to SQL |
| **Query Speed** | Sub-second in-memory interactions | Depends on warehouse latency |
| **When to Use** | 95% of analyst reports (< 1 GB compressed) | Real-time feeds or massive 10B+ row tables |

> **Golden Rule:** Always prefer **Import Mode** unless business stakeholders strictly require sub-minute real-time database queries or tables exceed capacity limits.`,
  },

  // Module 2
  {
    id: 'pbi_les_02_01',
    moduleId: 'pbi_mod_02',
    weekNumber: 2,
    orderIndex: 1,
    title: 'Power Query Editor: Applied Steps, Headers & Data Types',
    summary:
      'Turn messy raw CSV/Excel files into repeatable ETL pipelines using Applied Steps, Use First Row as Headers, and Type Assignment.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=0aeZX1l4JT4',
    isPublished: true,
    content: `## 1. Why Applied Steps Replace Manual Excel Cleaning
Every click inside **Power Query Editor** records a step in **Applied Steps** (written automatically in the **M** language). Next month when new orders arrive, clicking **Refresh** replays every cleaning step in 2 seconds!

## 2. Essential First 4 Steps on Messy Imports
On \`powerbi_dirty_orders_import.csv\`:
1. **Remove Top Rows (2):** Strip report title and timestamp banner rows.
2. **Use First Row as Headers:** Promote \`Order_ID, Customer_Region_City, Order_Date...\`.
3. **Clean Currency Text:** Strip \`$\` and \`,\` or use **Using Locale -> Currency (English US)** so \`"$24,000"\` becomes numeric \`24000\`.
4. **Fix Mixed Dates:** Replace \`/\` or standardize via **Change Type -> Using Locale -> Date**.

\`\`\`powerquery
// Generated Power Query (M) cleaning sequence
let
    Source = Csv.Document(File.Contents("powerbi_dirty_orders_import.csv")),
    SkippedTopRows = Table.Skip(Source, 2),
    PromotedHeaders = Table.PromoteHeaders(SkippedTopRows, [PromoteAllScalars=true]),
    Deduplicated = Table.Distinct(PromotedHeaders, {"Order_ID"})
in
    Deduplicated
\`\`\``,
  },
  {
    id: 'pbi_les_02_02',
    moduleId: 'pbi_mod_02',
    weekNumber: 2,
    orderIndex: 2,
    title: 'String Cleaning, Splitting, Replacing & Deduplication in Power Query',
    summary:
      'Standardize inconsistent whitespace and casing, split delimited columns, handle nulls cleanly, and deduplicate primary keys.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=0aeZX1l4JT4',
    isPublished: true,
    content: `## 1. Text Transformations (Transform / Add Column Tab)
Dirty CRM/ERP exports break Power BI visuals (e.g., \`"north"\`, \`"  North "\`, and \`"NORTH"\` appear as 3 separate bars!). Fix them permanently:
- **Format -> Trim:** Removes leading and trailing whitespace.
- **Format -> Clean:** Strips hidden newline/control characters.
- **Format -> Capitalize Each Word:** Standardizes \`"north"\` -> \`"North"\`.
- **Split Column -> By Delimiter (\`-\`):** Splits \`"North - Chicago"\` cleanly into \`Region\` and \`City\` columns.

## 2. Handling Nulls, Errors & Duplicates
- **Remove Duplicates:** Select \`Order_ID\` (never select a non-unique column like \`Region\`!) -> **Remove Rows -> Remove Duplicates**.
- **Replace Errors / Nulls:** Replace string \`"null"\` with true Power Query \`null\`, or fill \`0\` / \`"Unassigned"\` depending on metric rules.`,
  },

  // Module 3
  {
    id: 'pbi_les_03_01',
    moduleId: 'pbi_mod_03',
    weekNumber: 3,
    orderIndex: 1,
    title: 'Append vs. Merge Queries (Power Query Joins Explained)',
    summary:
      'Stack monthly files with Append Queries and enrich fact tables with Dimension columns using Merge Queries (Left/Inner/Anti Joins).',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=9pB3jP_2P0c',
    isPublished: true,
    content: `## 1. Append Queries (Stacking Rows Vertically)
Use **Home -> Append Queries** when multiple tables share the **exact same columns** (e.g., stacking \`Jan_Sales\`, \`Feb_Sales\`, and \`Mar_Sales\` into one unified \`Fact_Sales\` table).

## 2. Merge Queries (Joining Columns Horizontally Like SQL)
Use **Home -> Merge Queries** to bring descriptive attributes from a Dimension table onto a Fact table:
| Power Query Join Kind | Behavior | Analyst Use Case |
| :--- | :--- | :--- |
| **Left Outer (Default)** | Keeps all left Fact rows + matching right columns | Enrich Orders with Store Manager & Unit Cost |
| **Inner Join** | Keeps only matching keys present in both | Filter strictly to active/valid products |
| **Left Anti Join** | Keeps ONLY left rows with NO match on right | **Audit orphan/missing IDs!** |

> **Best Practice:** After expanding merged columns, **Disable Load** on staging/helper queries (right-click query -> uncheck *Enable Load*) so you do not bloat the data model.`,
  },
  {
    id: 'pbi_les_03_02',
    moduleId: 'pbi_mod_03',
    weekNumber: 3,
    orderIndex: 2,
    title: 'Unpivot Columns, Conditional Columns & Query Folding',
    summary:
      'Reshape wide cross-tab spreadsheets into tall Star Schema tables, build rule columns, and protect SQL Query Folding.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=K4f1qG3kS3E',
    isPublished: true,
    content: `## 1. Unpivot Columns (Top Power Query Skill)
Stakeholders love wide Excel budgets with \`Jan | Feb | Mar | Apr\` across columns—but Power BI visuals need a single \`Month\` column and a single \`Budget\` column!
1. Select the ID columns (\`Region\`, \`Category\`).
2. Right-click -> **Unpivot Other Columns**.
3. Rename \`Attribute\` -> \`Month\` and \`Value\` -> \`Target_Amount\`.

## 2. Conditional Columns & Query Folding
- **Add Column -> Conditional Column:** Build \`IF/ELSE\` tier labels (\`>= 150000 -> "Tier 1"\`) without memorizing M syntax.
- **Query Folding:** When connected to SQL Server/PostgreSQL, Power Query translates your filters and merges back into native SQL executed on the database server. Right-click a step -> if **View Native Query** is enabled, folding is active!`,
  },

  // Module 4
  {
    id: 'pbi_les_04_01',
    moduleId: 'pbi_mod_04',
    weekNumber: 4,
    orderIndex: 1,
    title: 'Star Schema Architecture: Fact vs. Dimension Tables',
    summary:
      'Design clean, high-speed analytical models by separating quantitative Fact tables from descriptive Dimension lookup tables.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=78d6a_K9rS8',
    isPublished: true,
    content: `## 1. Why Star Schema Beats One Flat Table
Loading one massive 50-column spreadsheet slows down refreshes and complicates DAX. Instead, Microsoft recommends a **Star Schema**:
- **Fact Table (\`Fact_Sales\`):** Contains numeric events and foreign keys (\`Order_Date\`, \`Store_ID\`, \`Product_ID\`, \`Units_Sold\`, \`Gross_Revenue\`, \`COGS\`). Many rows, few text labels.
- **Dimension Tables (\`Dim_Store\`, \`Dim_Product\`, \`Dim_Date\`):** Contain unique primary keys and descriptive slicing attributes (\`Region\`, \`City\`, \`Category\`, \`Month\`, \`Quarter\`). Fewer rows, rich attributes.

## 2. Model Hygiene Checklist
1. Hide foreign-key columns (\`Store_ID\`, \`Product_ID\`) inside \`Fact_Sales\` from Report View so report builders always slice from Dimension tables.
2. Put **Measures** into a dedicated \`_Measures\` display folder/table at the top of the Data pane.`,
  },
  {
    id: 'pbi_les_04_02',
    moduleId: 'pbi_mod_04',
    weekNumber: 4,
    orderIndex: 2,
    title: 'Cardinality, Filter Direction & Dedicated Date Tables',
    summary:
      'Configure unambiguous 1:Many single-direction relationships and build a continuous Calendar table for Time Intelligence.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=5211r8K4q4E',
    isPublished: true,
    content: `## 1. Cardinality & Cross-Filter Direction
In Model View, every relationship between a Dimension and Fact table should follow:
- **Cardinality:** **One-to-Many (\`1:*\`)** — the \`1\` side sits on the Dimension table (unique keys), and the \`*\` side sits on the Fact table.
- **Cross-Filter Direction:** **Single** (Dimension filters Fact downwards). Avoid setting relationships to *Both* unless resolving a deliberate bridge pattern, as bi-directional filters introduce ambiguity and slow queries.

## 2. Building a DAX Date Dimension (\`Dim_Date\`)
Time Intelligence functions require a continuous date table with zero missing days:
\`\`\`dax
Dim_Date =
ADDCOLUMNS (
    CALENDAR ( DATE ( 2026, 1, 1 ), DATE ( 2026, 12, 31 ) ),
    "Year", YEAR ( [Date] ),
    "Quarter", "Q" & FORMAT ( [Date], "q" ),
    "Month_Num", MONTH ( [Date] ),
    "Month_Name", FORMAT ( [Date], "MMM" )
)
\`\`\`
After creating \`Dim_Date\`, click **Table Tools -> Mark as Date Table** and connect \`Dim_Date[Date]\` (\`1\`) -> \`Fact_Sales[Date]\` (\`*\`).`,
  },

  // Module 5
  {
    id: 'pbi_les_05_01',
    moduleId: 'pbi_mod_05',
    weekNumber: 5,
    orderIndex: 1,
    title: 'Measures vs. Calculated Columns & Row vs. Filter Context',
    summary:
      'Understand the two golden rules of DAX evaluation context so your KPI ratios always aggregate accurately.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=QJw4HkU2_4k',
    isPublished: true,
    content: `## 1. Measures vs. Calculated Columns
| Aspect | Calculated Column | Measure (Preferred for KPIs) |
| :--- | :--- | :--- |
| **Evaluation Time** | Computed row-by-row during Data Refresh | Computed dynamically at query/filter time |
| **Storage** | Consumes physical RAM in your model | Zero RAM footprint until placed on a visual |
| **Context Used** | **Row Context** (sees current row only) | **Filter Context** (responds to Slicers & Rows) |
| **Best Used For** | Slicers/Axis categories (e.g., Price Bucket) | Revenue, Profit Margin %, YoY Growth, Ratios |

> **Why Ratios MUST Be Measures:** Never create a Calculated Column for \`Margin %\` and average it on a chart—averaging row percentages produces mathematically wrong weighted margins! Write a Measure instead.`,
  },
  {
    id: 'pbi_les_05_02',
    moduleId: 'pbi_mod_05',
    weekNumber: 5,
    orderIndex: 2,
    title: 'Essential DAX Measures: SUM, SUMX, DIVIDE, DISTINCTCOUNT & RELATED',
    summary:
      'Write production-grade revenue, margin, distinct count, and iterator KPIs using clean DAX measure patterns.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=klQAZ8B7C28',
    isPublished: true,
    content: `## 1. Core Financial KPI Measures
On \`powerbi_executive_kpis.csv\` (\`Fact_Sales\`):
\`\`\`dax
Gross Revenue = SUM ( Fact_Sales[Gross_Revenue] )

Total Discount = SUM ( Fact_Sales[Discount_Amount] )

Net Sales = [Gross Revenue] - [Total Discount]

Total COGS = SUM ( Fact_Sales[COGS] )

Gross Profit = [Net Sales] - [Total COGS]

Gross Margin % = DIVIDE ( [Gross Profit], [Net Sales], 0 )

Active Products = DISTINCTCOUNT ( Fact_Sales[Product] )
\`\`\`

## 2. Iterators (\`SUMX\`) & \`RELATED()\`
When multiplying columns row-by-row before summing without storing a helper column, use \`SUMX\`:
\`\`\`dax
Weighted List Revenue =
SUMX (
    Fact_Sales,
    Fact_Sales[Units_Sold] * RELATED ( Dim_Product[List_Price_USD] )
)
\`\`\``,
  },

  // Module 6
  {
    id: 'pbi_les_06_01',
    moduleId: 'pbi_mod_06',
    weekNumber: 6,
    orderIndex: 1,
    title: 'Mastering CALCULATE(), FILTER(), ALL() & REMOVEFILTERS()',
    summary:
      'Modify visual filter context dynamically to build regional shares, high-value segment KPIs, and benchmarks.',
    durationMinutes: 50,
    videoUrl: 'https://www.youtube.com/watch?v=9x9sJ73Z68c',
    isPublished: true,
    content: `## 1. Why CALCULATE() Is the Most Important DAX Function
\`CALCULATE(<expression>, <filter1>, <filter2>, ...)\` evaluates a Measure inside a **modified filter context**—overriding or adding filters cleanly:

\`\`\`dax
// Isolate North Region Revenue regardless of table row
North Net Sales =
CALCULATE (
    [Net Sales],
    Fact_Sales[Region] = "North"
)

// Ignore active Region filter to compute % Share of Total Revenue
All Regions Net Sales =
CALCULATE (
    [Net Sales],
    REMOVEFILTERS ( Fact_Sales[Region] )
)

Regional Share % =
DIVIDE ( [Net Sales], [All Regions Net Sales], 0 )
\`\`\`

## 2. Using VAR / RETURN for Readable DAX
\`\`\`dax
Target Variance $ =
VAR ActualSales = [Net Sales]
VAR TargetSales = SUM ( Fact_Sales[Target_Revenue] )
RETURN
    ActualSales - TargetSales
\`\`\``,
  },
  {
    id: 'pbi_les_06_02',
    moduleId: 'pbi_mod_06',
    weekNumber: 6,
    orderIndex: 2,
    title: 'Time Intelligence: TOTALYTD, SAMEPERIODLASTYEAR & DATEADD',
    summary:
      'Build Year-to-Date cumulative totals, Prior Year comparisons, and Month-over-Month growth indicators.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=0Q1K9m8vT_g',
    isPublished: true,
    content: `## 1. Time Intelligence Prerequisites
Every Time Intelligence formula depends on a continuous \`Dim_Date\` table marked as a Date Table and linked via \`1:*\` to \`Fact_Sales[Date]\`.

## 2. Standard Analyst Time Intelligence Patterns
\`\`\`dax
// Cumulative Year-to-Date Revenue
Net Sales YTD = TOTALYTD ( [Net Sales], Dim_Date[Date] )

// Prior Year Equivalent Period Revenue
Net Sales PY =
CALCULATE (
    [Net Sales],
    SAMEPERIODLASTYEAR ( Dim_Date[Date] )
)

// Previous Month Revenue using DATEADD
Net Sales PM =
CALCULATE (
    [Net Sales],
    DATEADD ( Dim_Date[Date], -1, MONTH )
)

// Month-over-Month Growth %
MoM Growth % =
VAR CurrentSales = [Net Sales]
VAR PrevSales = [Net Sales PM]
RETURN
    DIVIDE ( CurrentSales - PrevSales, PrevSales, 0 )
\`\`\``,
  },

  // Module 7
  {
    id: 'pbi_les_07_01',
    moduleId: 'pbi_mod_07',
    weekNumber: 7,
    orderIndex: 1,
    title: 'Visual Selection, KPI Cards, Matrix Tables & Conditional Formatting',
    summary:
      'Choose high-signal Power BI visuals, format KPI Cards with target deltas, and highlight exceptions inside Matrix tables.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=3M2d4aJ4x9w',
    isPublished: true,
    content: `## 1. Visual Design Principles in Power BI
Follow an executive Z-pattern layout on a 16:9 canvas:
- **Top Strip (KPI Cards):** Show 4 headline KPIs (**Net Sales**, **Gross Margin %**, **Target Attainment %**, **Total Units**) with concise variance labels.
- **Middle Row (Trend + Comparison):** Left = Monthly **Line / Area Chart**; Right = Sorted **Clustered Bar Chart** by Region or Product Category.
- **Bottom Detail (Matrix Visual):** Group by \`Region -> Category\` with Conditional Formatting background colors or Data Bars on \`Gross Margin %\`.

## 2. Chart Clutter Checklist
- Disable redundant X/Y axis titles when the chart title already states *"Net Revenue ($ USD) by Region"*.
- Sort Bar Charts **descending by Net Sales**—never alphabetically!
- Enable **Data Labels** formatted concisely (\`$1.43M\` or \`$240K\`) and hide excessive decimal places.`,
  },
  {
    id: 'pbi_les_07_02',
    moduleId: 'pbi_mod_07',
    weekNumber: 7,
    orderIndex: 2,
    title: 'Interactive Slicers, Edit Interactions, Tooltips, Bookmarks & Drill-Through',
    summary:
      'Transform static charts into interactive analytical applications using Sync Slicers, Custom Tooltips, Bookmarks, and Drill-Through.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=9xU3m5J2n_0',
    isPublished: true,
    content: `## 1. Slicers & Edit Interactions
- **Sync Slicers (\`View -> Sync Slicers\`):** Keep \`Region\` and \`Quarter\` selections consistent across Overview and Product Detail pages.
- **Edit Interactions (\`Format -> Edit Interactions\`):** Prevent KPI Summary Cards from cross-highlighting strangely—set chart clicks to **Filter** instead of partial Highlight where appropriate.

## 2. Bookmarks, Tooltips & Drill-Through
1. **Report Page Tooltips:** Create a compact tooltip page (\`Page Info -> Allow use as tooltip\`) showing Product Margin breakdown whenever a user hovers over any Region bar.
2. **Drill-Through:** Drop \`Region\` into the **Drill through** well of a detail page so managers can right-click *"North"* -> **Drill through -> Regional Orders Detail**.
3. **Clear All Filters Button:** Insert a Button -> **Action -> Clear all slicers** so executives can reset exploration in one click.`,
  },

  // Module 8
  {
    id: 'pbi_les_08_01',
    moduleId: 'pbi_mod_08',
    weekNumber: 8,
    orderIndex: 1,
    title: 'Publishing to Power BI Service, Scheduled Refresh & Row-Level Security (RLS)',
    summary:
      'Deploy workbooks cleanly to cloud Workspaces, automate refreshes via Gateways, and enforce Row-Level Security per user role.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=H9P2mK_R5Y4',
    isPublished: true,
    content: `## 1. Power BI Desktop -> Power BI Service Workflow
1. Click **Home -> Publish** to upload both your **Semantic Model (Dataset)** and **Report** to an organization Workspace (avoid publishing final reports to *My Workspace*).
2. Under **Dataset Settings -> Scheduled Refresh**, map cloud credentials or connect an **On-Premises Data Gateway** for automatic daily updates.
3. Package related reports into a **Power BI App** with clean audience permissions.

## 2. Implementing Row-Level Security (RLS)
Restrict regional managers so they see only their assigned territory:
1. Click **Modeling -> Manage Roles -> Create**.
2. Name the role \`North_Manager\`, select \`Dim_Store\` (or \`Fact_Sales\`), and enter the DAX filter:
\`\`\`dax
[Region] = "North"
\`\`\`
3. Click **Modeling -> View as -> North_Manager** to verify every visual dynamically restricts totals to North before assigning users in Power BI Service.`,
  },
  {
    id: 'pbi_les_08_02',
    moduleId: 'pbi_mod_08',
    weekNumber: 8,
    orderIndex: 2,
    title: 'Executive Storytelling & Presenting Quantified Business Insights',
    summary:
      'Translate Power BI visuals into 5 concrete executive takeaways covering revenue leaders, target gaps, discounts, and margin mix.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=H9P2mK_R5Y4',
    isPublished: true,
    content: `## 1. Answering "So What?" on Every Executive Dashboard
Great Power BI analysts never hand stakeholders a dashboard without concise written insights derived from the numbers:
1. **Top Revenue Engine:** \`Enterprise SaaS (CloudSuite Pro)\` generates the largest share of Q1 Net Revenue while sustaining high margins.
2. **Regional Variance vs. Target:** \`North\` and \`West\` consistently beat Q1 Revenue Targets, while \`East\` integration deals lagged target in January.
3. **Discount Erosion Check:** Quantify whether high-discount orders (\`> 7.5%\`) depress \`Gross Margin %\` below target thresholds.
4. **Momentum Trajectory:** Compare January vs. March revenue expansion to highlight Q1 closing acceleration.
5. **Commercial Action:** Recommend targeted account bundles in underperforming corridors and tighter discount guardrails on Add-On SKUs.`,
  },
];

export const POWERBI_COURSE_RESOURCES: Omit<LessonResource, 'createdAt'>[] = [
  {
    id: 'pbi_res_01_fact',
    lessonId: 'pbi_les_01_01',
    moduleId: 'pbi_mod_01',
    title: 'Power BI Regional Sales Fact Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/powerbi-sales-star',
    fileName: 'powerbi_regional_sales_fact.csv',
    isPublished: true,
  },
  {
    id: 'pbi_res_02_dirty',
    lessonId: 'pbi_les_02_01',
    moduleId: 'pbi_mod_02',
    title: 'Dirty Orders Import Practice Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/powerbi-dirty-orders',
    fileName: 'powerbi_dirty_orders_import.csv',
    isPublished: true,
  },
  {
    id: 'pbi_res_03_dims',
    lessonId: 'pbi_les_03_01',
    moduleId: 'pbi_mod_03',
    title: 'Stores & Products Dimension Lookup Table (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/powerbi-stores-products',
    fileName: 'powerbi_dim_stores_products.csv',
    isPublished: true,
  },
  {
    id: 'pbi_res_04_kpis',
    lessonId: 'pbi_les_04_01',
    moduleId: 'pbi_mod_04',
    title: 'Executive Star Schema Sales & Target Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/powerbi-executive-kpis',
    fileName: 'powerbi_executive_kpis.csv',
    isPublished: true,
  },
  {
    id: 'pbi_res_05_dax_guide',
    lessonId: 'pbi_les_05_02',
    moduleId: 'pbi_mod_05',
    title: 'Power Query (M) & DAX Analyst Reference Guide',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/powerbi-dax-cheatsheet',
    fileName: 'powerbi_dax_and_m_reference.txt',
    isPublished: true,
  },
  {
    id: 'pbi_res_06_dax_kpis',
    lessonId: 'pbi_les_06_01',
    moduleId: 'pbi_mod_06',
    title: 'Executive KPI Dataset for CALCULATE & Time Intelligence',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/powerbi-executive-kpis',
    fileName: 'powerbi_executive_kpis.csv',
    isPublished: true,
  },
  {
    id: 'pbi_res_07_viz',
    lessonId: 'pbi_les_07_01',
    moduleId: 'pbi_mod_07',
    title: 'Dashboard Design Executive Sales Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/powerbi-executive-kpis',
    fileName: 'powerbi_executive_kpis.csv',
    isPublished: true,
  },
  {
    id: 'pbi_res_08_service',
    lessonId: 'pbi_les_08_01',
    moduleId: 'pbi_mod_08',
    title: 'DAX & RLS Reference Sheet (.txt)',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/powerbi-dax-cheatsheet',
    fileName: 'powerbi_dax_and_m_reference.txt',
    isPublished: true,
  },
];

export const POWERBI_COURSE_QUIZZES: Omit<Quiz, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'pbi_quiz_01',
    title: 'Power BI Module 1 Quiz: Basics & Data Import Modes',
    description:
      'Test your knowledge of Power BI Desktop views, data connectors, and Import vs. DirectQuery storage modes.',
    weekNumber: 1,
    moduleId: 'pbi_mod_01',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'pbi_quiz_02',
    title: 'Power BI Module 2 Quiz: Power Query Fundamentals & Cleaning',
    description:
      'Validate Applied Steps, promoting headers, string Trim/Clean, delimiter splitting, and primary-key deduplication.',
    weekNumber: 2,
    moduleId: 'pbi_mod_02',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'pbi_quiz_03',
    title: 'Power BI Module 3 Quiz: Merge, Append, Unpivot & M Code',
    description:
      'Check Append vs. Merge joins, Left Anti anomaly checks, Unpivot Other Columns, and Query Folding.',
    weekNumber: 3,
    moduleId: 'pbi_mod_03',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'pbi_quiz_04',
    title: 'Power BI Module 4 Quiz: Star Schema & Data Modeling',
    description:
      'Assess Fact vs. Dimension design, 1:Many cardinality, single filter direction, and Date dimension setup.',
    weekNumber: 4,
    moduleId: 'pbi_mod_04',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'pbi_quiz_05',
    title: 'Power BI Module 5 Quiz: DAX Foundations & Iterators',
    description:
      'Test Measures vs. Calculated Columns, DIVIDE(), SUMX(), DISTINCTCOUNT(), and RELATED().',
    weekNumber: 5,
    moduleId: 'pbi_mod_05',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'pbi_quiz_06',
    title: 'Power BI Module 6 Quiz: CALCULATE & Time Intelligence',
    description:
      'Evaluate CALCULATE() filter context overrides, REMOVEFILTERS(), TOTALYTD(), and SAMEPERIODLASTYEAR().',
    weekNumber: 6,
    moduleId: 'pbi_mod_06',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'pbi_quiz_07',
    title: 'Power BI Module 7 Quiz: Dashboard Visualization & UX',
    description:
      'Verify chart choice, Sync Slicers, Edit Interactions, Custom Tooltips, and Drill-Through navigation.',
    weekNumber: 7,
    moduleId: 'pbi_mod_07',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'pbi_quiz_08',
    title: 'Power BI Module 8 Quiz: Service, RLS & Executive Insights',
    description:
      'Test Workspace publishing, Scheduled Refresh gateways, Row-Level Security roles, and KPI storytelling.',
    weekNumber: 8,
    moduleId: 'pbi_mod_08',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
];

export const POWERBI_COURSE_QUESTIONS: Omit<QuizQuestion, 'createdAt'>[] = [
  // Quiz 1
  {
    id: 'pbi_qq_01_01',
    quizId: 'pbi_quiz_01',
    questionType: 'mcq',
    prompt:
      'Which Power BI Desktop view is used to define One-to-Many relationships between Fact and Dimension tables?',
    options: ['Report View', 'Table View', 'Model View', 'Power Query Editor'],
    correctIndex: 2,
    explanation:
      'Model View displays table diagrams and lets analysts configure cardinality and cross-filter direction.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'pbi_qq_01_02',
    quizId: 'pbi_quiz_01',
    questionType: 'mcq',
    prompt:
      'Why is Import Mode generally faster than DirectQuery for interactive analytics dashboards?',
    options: [
      'Import Mode compresses data into Power BI VertiPaq in-memory engine',
      'Import Mode skips all DAX formulas',
      'DirectQuery stores files as Excel .xlsx sheets',
      'Import Mode requires no data types',
    ],
    correctIndex: 0,
    explanation:
      'Import Mode stores compressed columnar data in RAM, enabling sub-second slicing and full DAX support.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'pbi_qq_01_03',
    quizId: 'pbi_quiz_01',
    questionType: 'mcq',
    prompt:
      'Which connector automatically combines multiple similarly structured monthly CSV files from one shared directory?',
    options: ['Web Connector', 'Folder Connector', 'Blank Query', 'OData Feed'],
    correctIndex: 1,
    explanation:
      'The Folder connector scans a directory and appends matching CSV/Excel files automatically on refresh.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 2
  {
    id: 'pbi_qq_02_01',
    quizId: 'pbi_quiz_02',
    questionType: 'mcq',
    prompt:
      'Which Power Query language records every repeatable step inside the Applied Steps pane?',
    options: ['SQL', 'Python', 'Power Query M', 'DAX'],
    correctIndex: 2,
    explanation:
      'Power Query records ETL steps in the functional M language, while data-model formulas use DAX.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'pbi_qq_02_02',
    quizId: 'pbi_quiz_02',
    questionType: 'mcq',
    prompt:
      'When deduplicating an Orders table in Power Query, which column should you select before clicking Remove Duplicates?',
    options: [
      'Region',
      'Order_ID (unique primary key)',
      'Order_Date',
      'Discount_Pct',
    ],
    correctIndex: 1,
    explanation:
      'Always deduplicate on the unique primary key (Order_ID) so valid orders in the same region are preserved.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'pbi_qq_02_03',
    quizId: 'pbi_quiz_02',
    questionType: 'mcq',
    prompt:
      'How do you convert `"north - Chicago"` into clean separate `Region` and `City` columns in Power Query?',
    options: [
      'Split Column by Delimiter ("-") + Format Trim + Capitalize Each Word',
      'Create a Pivot Column',
      'Change Type to Currency',
      'Unpivot Other Columns',
    ],
    correctIndex: 0,
    explanation:
      'Splitting by delimiter separates Region and City, and Trim + Capitalize standardizes casing.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 3
  {
    id: 'pbi_qq_03_01',
    quizId: 'pbi_quiz_03',
    questionType: 'mcq',
    prompt:
      'What is the core difference between Append Queries and Merge Queries in Power Query?',
    options: [
      'Append stacks rows vertically; Merge joins columns horizontally by matching key',
      'Append joins columns horizontally; Merge stacks rows vertically',
      'Both delete unmatched rows automatically',
      'Merge is only for SQL sources',
    ],
    correctIndex: 0,
    explanation:
      'Append acts like SQL UNION ALL (more rows), whereas Merge acts like SQL JOIN (more columns).',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'pbi_qq_03_02',
    quizId: 'pbi_quiz_03',
    questionType: 'mcq',
    prompt:
      'You receive a wide spreadsheet with 12 columns named Jan, Feb, ..., Dec. Which Power Query operation converts it into tall Month and Amount columns?',
    options: [
      'Group By',
      'Unpivot Other Columns',
      'Remove Errors',
      'Mark as Date Table',
    ],
    correctIndex: 1,
    explanation:
      'Selecting identifier columns and clicking Unpivot Other Columns normalizes wide month headers into Attribute/Value rows.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'pbi_qq_03_03',
    quizId: 'pbi_quiz_03',
    questionType: 'mcq',
    prompt:
      'Which Power Query Merge Join Kind isolates rows in the left Fact table that have NO matching key in a Dimension lookup table?',
    options: ['Left Outer', 'Inner', 'Left Anti', 'Full Outer'],
    correctIndex: 2,
    explanation:
      'Left Anti Join is ideal for data-quality audits because it returns unmatched orphan records.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 4
  {
    id: 'pbi_qq_04_01',
    quizId: 'pbi_quiz_04',
    questionType: 'mcq',
    prompt:
      'In a proper Star Schema data model, what cardinality and filter direction should connect `Dim_Store` to `Fact_Sales`?',
    options: [
      'Many-to-Many (*:*) with Both direction',
      'One-to-Many (1:*) with Single direction from Dim_Store to Fact_Sales',
      'One-to-One (1:1) with Fact filtering Dim',
      'No relationship is needed',
    ],
    correctIndex: 1,
    explanation:
      'Dimension tables sit on the 1 side and filter Fact tables (*) via clean single-direction relationships.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'pbi_qq_04_02',
    quizId: 'pbi_quiz_04',
    questionType: 'mcq',
    prompt:
      'Why should analysts create a dedicated `Dim_Date` table marked as Date Table instead of relying solely on transaction dates?',
    options: [
      'DAX Time Intelligence functions require a continuous calendar with no gap days',
      'Fact tables cannot store dates',
      'Dim_Date reduces CSV file size on disk',
      'Slicers only work on DAX tables',
    ],
    correctIndex: 0,
    explanation:
      'TOTALYTD, SAMEPERIODLASTYEAR, and DATEADD depend on contiguous calendar dates without gaps.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'pbi_qq_04_03',
    quizId: 'pbi_quiz_04',
    questionType: 'mcq',
    prompt:
      'Why do experienced Power BI modelers hide foreign-key ID columns in the Fact table from Report View?',
    options: [
      'To delete the relationship',
      'To force report visuals to slice cleanly using Dimension attributes instead',
      'To make DirectQuery mandatory',
      'To turn numbers into text',
    ],
    correctIndex: 1,
    explanation:
      'Hiding Fact foreign keys prevents accidental slicing on raw IDs and keeps the Fields pane intuitive.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 5
  {
    id: 'pbi_qq_05_01',
    quizId: 'pbi_quiz_05',
    questionType: 'mcq',
    prompt:
      'Why should KPI ratios such as Gross Margin % be written as a DAX Measure rather than a Calculated Column?',
    options: [
      'Calculated Columns cannot divide numbers',
      'Measures evaluate dynamically over the current filter context so weighted totals remain accurate',
      'Measures are stored permanently inside Excel cells',
      'Calculated Columns work only in DirectQuery',
    ],
    correctIndex: 1,
    explanation:
      'Averaging row-level margin % columns gives incorrect unweighted figures; a Measure computes SUM(Profit)/SUM(Sales) dynamically.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'pbi_qq_05_02',
    quizId: 'pbi_quiz_05',
    questionType: 'mcq',
    prompt:
      'What advantage does `DIVIDE([Gross Profit], [Net Sales], 0)` offer over `[Gross Profit] / [Net Sales]`?',
    options: [
      'It safely returns 0 instead of Infinity or errors when Net Sales is zero/blank',
      'It multiplies values by 100 automatically',
      'It skips negative values',
      'It converts text strings to integers',
    ],
    correctIndex: 0,
    explanation:
      'DAX DIVIDE handles zero denominators gracefully without breaking KPI cards or Matrix tables.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'pbi_qq_05_03',
    quizId: 'pbi_quiz_05',
    questionType: 'mcq',
    prompt:
      'Which DAX iterator evaluates `Units * RELATED(Dim_Product[List_Price])` row by row before summing?',
    options: ['SUM()', 'SUMX()', 'COUNTROWS()', 'DISTINCTCOUNT()'],
    correctIndex: 1,
    explanation:
      'SUMX iterates each row of the specified table, evaluates the expression in row context, and sums the result.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 6
  {
    id: 'pbi_qq_06_01',
    quizId: 'pbi_quiz_06',
    questionType: 'mcq',
    prompt:
      'Which DAX pattern computes Total Sales across ALL regions so you can divide each region by the Grand Total?',
    options: [
      'CALCULATE([Net Sales], REMOVEFILTERS(Fact_Sales[Region]))',
      'SUM(Fact_Sales[Region])',
      'RELATED([Net Sales])',
      'DISTINCTCOUNT(Fact_Sales[Region])',
    ],
    correctIndex: 0,
    explanation:
      'CALCULATE with REMOVEFILTERS (or ALL) clears the active Region filter to return the overall total denominator.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'pbi_qq_06_02',
    quizId: 'pbi_quiz_06',
    questionType: 'mcq',
    prompt:
      'Which Time Intelligence function shifts dates back exactly one year for YoY revenue comparisons?',
    options: ['TOTALYTD()', 'SAMEPERIODLASTYEAR()', 'REMOVEFILTERS()', 'SUMX()'],
    correctIndex: 1,
    explanation:
      'SAMEPERIODLASTYEAR(Dim_Date[Date]) returns a table shifted back 1 year inside CALCULATE().',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'pbi_qq_06_03',
    quizId: 'pbi_quiz_06',
    questionType: 'mcq',
    prompt:
      'What is the main benefit of using `VAR` and `RETURN` inside intermediate DAX measures?',
    options: [
      'Cleaner readability, avoids repeating sub-expressions, and simpler debugging',
      'Deletes the need for relationships',
      'Turns Measures into Power Query M steps',
      'Forces RLS security automatically',
    ],
    correctIndex: 0,
    explanation:
      'VAR stores intermediate scalar or table results cleanly inside a measure before RETURN outputs the final calculation.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 7
  {
    id: 'pbi_qq_07_01',
    quizId: 'pbi_quiz_07',
    questionType: 'mcq',
    prompt:
      'How do you ensure a Region Slicer placed on Page 1 also filters visuals on Page 2 automatically?',
    options: [
      'Use View -> Sync Slicers and enable syncing across both pages',
      'Turn off Edit Interactions',
      'Convert the Slicer to a Pie Chart',
      'Duplicate the semantic model',
    ],
    correctIndex: 0,
    explanation:
      'Sync Slicers synchronizes filter state across multiple report pages seamlessly.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'pbi_qq_07_02',
    quizId: 'pbi_quiz_07',
    questionType: 'mcq',
    prompt:
      'Which feature lets users right-click "North" in an overview bar chart and jump directly to a filtered Regional Orders detail page?',
    options: ['Conditional Formatting', 'Drill-Through', 'Publish App', 'Append Queries'],
    correctIndex: 1,
    explanation:
      'Adding Region to the Drill-Through well of a detail page enables context-preserving right-click navigation.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'pbi_qq_07_03',
    quizId: 'pbi_quiz_07',
    questionType: 'mcq',
    prompt:
      'When showing Net Revenue alongside Gross Margin % on a monthly timeline, which Power BI visual fits best?',
    options: [
      'Line and Clustered Column Chart (Combo visual)',
      'Pie Chart',
      'Single Card',
      'Funnel Chart',
    ],
    correctIndex: 0,
    explanation:
      'A Combo Chart displays currency columns on the primary Y-axis and percentage margin on the secondary Y-axis cleanly.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 8
  {
    id: 'pbi_qq_08_01',
    quizId: 'pbi_quiz_08',
    questionType: 'mcq',
    prompt:
      'What does Row-Level Security (RLS) accomplish in Power BI?',
    options: [
      'Restricts data rows visible to specific user roles using DAX filter rules (e.g., [Region] = "North")',
      'Compresses CSV files before uploading',
      'Disables scheduled refresh',
      'Converts Bar Charts into Matrices',
    ],
    correctIndex: 0,
    explanation:
      'RLS enforces row-level authorization in Power BI Service so regional managers only see their authorized slice.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'pbi_qq_08_02',
    quizId: 'pbi_quiz_08',
    questionType: 'mcq',
    prompt:
      'Which Power BI Desktop ribbon tool lets you preview Row-Level Security filters before publishing to Power BI Service?',
    options: [
      'Modeling -> View as',
      'Home -> Get Data',
      'Insert -> Bookmark',
      'Transform -> Unpivot',
    ],
    correctIndex: 0,
    explanation:
      'Modeling -> View as allows analysts to test RLS roles directly inside Desktop.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'pbi_qq_08_03',
    quizId: 'pbi_quiz_08',
    questionType: 'mcq',
    prompt:
      'What component enables Power BI Service to refresh local files or internal on-premises SQL databases on a schedule?',
    options: [
      'On-Premises Data Gateway',
      'Bookmarks Pane',
      'Quick Measure Wizard',
      'Sync Slicers',
    ],
    correctIndex: 0,
    explanation:
      'An On-Premises Data Gateway securely bridges Power BI Service in the cloud with internal data sources.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
];

export const POWERBI_COURSE_ASSIGNMENTS: Omit<Assignment, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'pbi_asgn_01',
    title: 'Power BI Assignment 1: Data Import & Power Query Cleaning',
    instructions:
      'Download powerbi_dirty_orders_import.csv, connect it in Power BI Desktop, skip the 2 metadata banner rows, promote headers, split Customer_Region_City into Region and City, clean whitespace/casing, remove duplicate Order_IDs, and upload your .pbix or PDF documentation.',
    moduleId: 'pbi_mod_02',
    weekNumber: 2,
    dueDate: '2026-12-22',
    maxMarks: 100,
    tasks: [
      'Import CSV into Power Query and skip 2 metadata banner rows',
      'Promote headers and convert Gross_Amount_Text to Currency/Decimal',
      'Split Customer_Region_City on "-" and standardize Region via Trim + Capitalize',
      'Remove duplicate Order_ID rows and replace "null" strings cleanly',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'pbi_asgn_02',
    title: 'Power BI Assignment 2: Advanced Power Query (Merge & Unpivot)',
    instructions:
      'Download powerbi_regional_sales_fact.csv and powerbi_dim_stores_products.csv, perform a Left Outer Merge on Region in Power Query, expand Store_Manager and Category, add a Conditional Column for Deal Size, and document your M Applied Steps.',
    moduleId: 'pbi_mod_03',
    weekNumber: 3,
    dueDate: '2026-12-26',
    maxMarks: 100,
    tasks: [
      'Load both Fact Sales and Dim Stores/Products queries cleanly',
      'Merge Queries (Left Outer Join) on Region and expand Store_Manager',
      'Disable Load on staging helper tables where appropriate',
      'Add a Conditional Column segmenting Enterprise vs. Standard orders',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'pbi_asgn_03',
    title: 'Power BI Assignment 3: Star Schema Modeling & DAX Measures',
    instructions:
      'Use powerbi_executive_kpis.csv to structure a Star Schema with a continuous Dim_Date table (marked as Date Table) and author DAX measures for Net Sales, Gross Profit, Gross Margin %, Target Attainment %, and Regional Share % using CALCULATE & REMOVEFILTERS.',
    moduleId: 'pbi_mod_06',
    weekNumber: 6,
    dueDate: '2027-01-02',
    maxMarks: 100,
    tasks: [
      'Create a continuous Dim_Date table and configure 1:* Single-Direction relationships',
      'Write Net Sales, Total COGS, Gross Profit, and DIVIDE() Gross Margin % measures',
      'Write CALCULATE + REMOVEFILTERS for Regional Share % and Target Attainment %',
      'Create at least one Time Intelligence measure (TOTALYTD or DATEADD)',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'pbi_asgn_04',
    title: 'Power BI Assignment 4: Executive Dashboard, RLS & Insights',
    instructions:
      'Build a polished interactive Power BI Executive Sales Dashboard on powerbi_executive_kpis.csv with top KPI cards, Regional Revenue vs. Target Bar Chart, Monthly Trend Line Chart, Matrix with Conditional Formatting, Sync Slicers, an RLS role (North_Manager), and 5 quantified insights.',
    moduleId: 'pbi_mod_08',
    weekNumber: 8,
    dueDate: '2027-01-09',
    maxMarks: 100,
    tasks: [
      'Design a 16:9 Executive Report with 4 KPI cards and sorted visuals',
      'Add interactive Region & Category Slicers with Clear All Filters button',
      'Configure Drill-Through detail page or Custom Tooltip page',
      'Define & test North_Manager RLS role and submit 5 business insights',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'pbi_asgn_05',
    title: 'Power BI Assignment 5: Multi-Source Import & Column Profiling',
    instructions:
      'Load powerbi_regional_sales_fact.csv and powerbi_dim_stores_products.csv into Power BI Desktop via Import Mode, enable Column Quality & Distribution profiling in Power Query, fix data types, and document schema observations.',
    moduleId: 'pbi_mod_01',
    weekNumber: 1,
    dueDate: '2026-12-20',
    maxMarks: 100,
    tasks: [
      'Connect both CSV datasets using Get Data -> Text/CSV in Import Mode',
      'Enable Column Quality, Distribution, and Profile in Power Query View tab',
      'Verify Currency/Decimal types for Net Sales & COGS and Date type for Date_Key',
      'Upload your .pbix workbook or schema profiling PDF',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'pbi_asgn_06',
    title: 'Power BI Assignment 6: Star Schema Architecture & Dim_Date Modeling',
    instructions:
      'Transform powerbi_executive_kpis.csv into a clean Star Schema with central Fact_Sales and normalized Dim_Date, Dim_Store, and Dim_Product tables linked by 1-to-Many single-direction relationships.',
    moduleId: 'pbi_mod_04',
    weekNumber: 4,
    dueDate: '2026-12-29',
    maxMarks: 100,
    tasks: [
      'Create a continuous Dim_Date table (CALENDARAUTO or CALENDAR) and Mark as Date Table',
      'Split Dim_Store (Region) and Dim_Product (Category, Product) from Fact_Sales',
      'Configure 1:* Single-Direction relationships in Model View (zero bi-directional filters)',
      'Hide foreign key columns in Report View and submit Model View screenshot / .pbix',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'pbi_asgn_07',
    title: 'Power BI Assignment 7: Core DAX Measures vs. Calculated Columns',
    instructions:
      'Create a dedicated _Measures table on powerbi_executive_kpis.csv and author explicit DAX measures for Gross Revenue, Net Revenue, COGS, Gross Profit, Gross Margin %, and Average Selling Price using SUM, SUMX, and DIVIDE.',
    moduleId: 'pbi_mod_05',
    weekNumber: 5,
    dueDate: '2027-01-01',
    maxMarks: 100,
    tasks: [
      'Create a _Measures display folder and keep raw fact columns hidden',
      'Author Net Revenue, Total COGS, Gross Profit, and DIVIDE() Gross Margin %',
      'Write a SUMX() row-iterator measure verifying Weighted Discount Rate',
      'Compare a Matrix visual showing Measure vs. Calculated Column behavior',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'pbi_asgn_08',
    title: 'Power BI Assignment 8: Interactive UX, Bookmarks & Custom Tooltips',
    instructions:
      'Build an interactive 2-page report on powerbi_executive_kpis.csv featuring Sync Slicers, a Reset Filters Bookmark button, a Custom Tooltip hover page, and Conditional Formatting data bars inside a Detail Matrix.',
    moduleId: 'pbi_mod_07',
    weekNumber: 7,
    dueDate: '2027-01-06',
    maxMarks: 100,
    tasks: [
      'Configure Sync Slicers for Region and Quarter across Overview and Detail pages',
      'Add a Bookmark + Button labeled "Reset Filters" to restore default views',
      'Design a 320x240 Custom Tooltip page showing Product Margin Breakdown on hover',
      'Apply Conditional Formatting icons/bars to Target Variance in the Matrix',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
];

export const POWERBI_COURSE_ASSIGNMENT_FILES: Omit<AssignmentFile, 'createdAt'>[] = [
  {
    id: 'pbi_af_01',
    assignmentId: 'pbi_asgn_01',
    title: 'Dirty Orders Import Dataset (CSV)',
    fileName: 'powerbi_dirty_orders_import.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/powerbi-dirty-orders',
    fileSize: 680,
    isPublished: true,
  },
  {
    id: 'pbi_af_02',
    assignmentId: 'pbi_asgn_02',
    title: 'Dim Stores & Products Lookup Table (CSV)',
    fileName: 'powerbi_dim_stores_products.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/powerbi-stores-products',
    fileSize: 640,
    isPublished: true,
  },
  {
    id: 'pbi_af_03',
    assignmentId: 'pbi_asgn_03',
    title: 'Executive Star Schema Sales & Target Dataset (CSV)',
    fileName: 'powerbi_executive_kpis.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/powerbi-executive-kpis',
    fileSize: 980,
    isPublished: true,
  },
  {
    id: 'pbi_af_04',
    assignmentId: 'pbi_asgn_04',
    title: 'Executive KPI Dataset + DAX Reference (.txt)',
    fileName: 'powerbi_dax_and_m_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/powerbi-dax-cheatsheet',
    fileSize: 1120,
    isPublished: true,
  },
  {
    id: 'pbi_af_05',
    assignmentId: 'pbi_asgn_05',
    title: 'Power BI Regional Sales Fact Dataset (CSV)',
    fileName: 'powerbi_regional_sales_fact.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/powerbi-sales-star',
    fileSize: 480,
    isPublished: true,
  },
  {
    id: 'pbi_af_06',
    assignmentId: 'pbi_asgn_06',
    title: 'Executive Star Schema Sales & Target Dataset (CSV)',
    fileName: 'powerbi_executive_kpis.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/powerbi-executive-kpis',
    fileSize: 980,
    isPublished: true,
  },
  {
    id: 'pbi_af_07',
    assignmentId: 'pbi_asgn_07',
    title: 'DAX & Power Query Reference (.txt)',
    fileName: 'powerbi_dax_and_m_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/powerbi-dax-cheatsheet',
    fileSize: 1120,
    isPublished: true,
  },
  {
    id: 'pbi_af_08',
    assignmentId: 'pbi_asgn_08',
    title: 'Executive Star Schema Sales & Target Dataset (CSV)',
    fileName: 'powerbi_executive_kpis.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/powerbi-executive-kpis',
    fileSize: 980,
    isPublished: true,
  },
];

export const POWERBI_COURSE_PROJECTS: Omit<Project, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'proj_pbi_01_multi_source_import',
    title: 'Power BI Project 1: Multi-Source Retail Ingestion & Data Profiling',
    description:
      'Ingest regional sales and store/product dimension CSVs into Power BI Desktop using Import Mode, audit column quality/distributions, standardize data types, and publish a clean base semantic model.',
    tools: ['Power BI', 'Power Query'],
    deliverables: [
      'Clean Power BI Desktop file (.pbix) or architecture walkthrough PDF',
      'Column quality & data-type audit table',
    ],
    datasetUrl: '/api/datasets/powerbi-sales-star',
    datasetName: 'powerbi_regional_sales_fact.csv',
    dueDate: '2027-01-12',
    maxMarks: 100,
    isPublished: true,
  },
  {
    id: 'proj_pbi_02_power_query_etl',
    title: 'Power BI Project 2: Automated Dirty Orders ETL Pipeline (Power Query)',
    description:
      'Build a zero-manual-intervention Power Query transformation script handling banner rows, currency text parsing, duplicate IDs, delimiter splits, and Left Outer Dimension merges.',
    tools: ['Power BI', 'Power Query'],
    deliverables: [
      'Power Query M transformation script export (.txt) + .pbix workbook',
      'Before/After row count & anomaly audit log (.pdf)',
    ],
    datasetUrl: '/api/datasets/powerbi-dirty-orders',
    datasetName: 'powerbi_dirty_orders_import.csv',
    dueDate: '2027-01-16',
    maxMarks: 100,
    isPublished: true,
  },
  {
    id: 'proj_pbi_03_dax_financial_model',
    title: 'Power BI Project 3: Star Schema & DAX Financial Margin Model',
    description:
      'Architect a Star Schema centered on Fact_Sales with a continuous Dim_Date table and author dynamic DAX measures for Net Revenue, Gross Margin %, Target Attainment %, Regional Share %, and YTD trends.',
    tools: ['Power BI', 'DAX'],
    deliverables: [
      'Star Schema diagram screenshot + .pbix model',
      'Documented _Measures DAX library (.txt or .pdf)',
    ],
    datasetUrl: '/api/datasets/powerbi-executive-kpis',
    datasetName: 'powerbi_executive_kpis.csv',
    dueDate: '2027-01-20',
    maxMarks: 120,
    isPublished: true,
  },
  {
    id: 'proj_pbi_04_executive_bi_dashboard',
    title: 'Power BI Project 4: Interactive Executive KPI Dashboard & RLS',
    description:
      'Deliver a boardroom-ready Power BI Executive Dashboard featuring KPI cards, Combo & Bar charts, Matrix conditional formatting, Sync Slicers, Drill-Through, North/South RLS security roles, and 5 strategic recommendations.',
    tools: ['Power BI', 'DAX'],
    deliverables: [
      'Complete interactive dashboard (.pbix) and exported PDF report',
      'Executive Insights & RLS Verification Memo (5 business findings)',
    ],
    datasetUrl: '/api/datasets/powerbi-executive-kpis',
    datasetName: 'powerbi_executive_kpis.csv',
    dueDate: '2027-01-25',
    maxMarks: 150,
    isPublished: true,
  },
];

export function getAssignmentIdForPowerBIModule(moduleId: string): string {
  const mod = POWERBI_COURSE_MODULES.find((m) => m.id === moduleId);
  return mod?.linkedAssignmentId || 'pbi_asgn_01';
}

export function getQuizIdForPowerBIModule(moduleId: string): string {
  const mod = POWERBI_COURSE_MODULES.find((m) => m.id === moduleId);
  return mod?.linkedQuizId || 'pbi_quiz_01';
}
