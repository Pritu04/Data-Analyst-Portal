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

export const EXCEL_COURSE_PROGRAM_ID = 'prog_excel_course_2026';

export interface ExcelCourseModuleSpec extends Omit<SyllabusModule, 'createdAt' | 'updatedAt'> {
  moduleCode: string;
  sampleDatasetSlug: string;
  sampleDatasetName: string;
  linkedAssignmentId: string;
  linkedQuizId: string;
}

export const EXCEL_COURSE_MODULES: ExcelCourseModuleSpec[] = [
  {
    id: 'excel_mod_01',
    programId: EXCEL_COURSE_PROGRAM_ID,
    moduleCode: 'Module 1',
    weekNumber: 1,
    orderIndex: 1,
    title: 'Excel Basics & Introduction',
    description:
      'Foundation of Microsoft Excel for aspiring Data Analysts: understanding workbooks, worksheets, rows, columns, cell ranges, cell references, clean data entry/formatting, and file management workflows.',
    objectives: [
      'Understand what Microsoft Excel is and how analysts use it for reporting',
      'Navigate Workbooks, Worksheets, Rows (1..1,048,576), and Columns (A..XFD)',
      'Select single cells, ranges (A1:E6), and structured cell references cleanly',
      'Apply data entry formatting (Currency, Date, Number, Percentages) and save/manage files safely',
    ],
    practicalExercise:
      'Enter the 5-row Sales Data table (Order ID 101–105, Product, Region, Sales, Quantity), convert it into an Excel Table (Ctrl+T), format Sales as Currency and Order Date as YYYY-MM-DD, and save a clean workbook copy.',
    isPublished: true,
    sampleDatasetSlug: 'excel-course-sales-sample',
    sampleDatasetName: 'excel_sales_practice.csv',
    linkedAssignmentId: 'excel_asgn_05',
    linkedQuizId: 'excel_quiz_01',
  },
  {
    id: 'excel_mod_02',
    programId: EXCEL_COURSE_PROGRAM_ID,
    moduleCode: 'Module 2',
    weekNumber: 2,
    orderIndex: 2,
    title: 'Basic Formulas',
    description:
      'Essential numerical formulas every Data Analyst runs daily: SUM, AVERAGE, COUNT, COUNTA, MIN, MAX, arithmetic expressions, and mastering Relative (D2) vs. Absolute ($D$2) cell references.',
    objectives: [
      'Compute totals and averages accurately using SUM() and AVERAGE()',
      'Distinguish COUNT() (numeric cells) from COUNTA() (all non-empty cells)',
      'Identify peak and lowest performance quickly using MAX() and MIN()',
      'Lock ranges properly with $ absolute references when dragging formulas across rows',
    ],
    practicalExercise:
      'Open the Sales Data table and calculate Total Sales (=SUM(D2:D6)), Average Sales (=AVERAGE(D2:D6)), Highest Sales (=MAX(D2:D6)), Lowest Sales (=MIN(D2:D6)), Numeric Orders (=COUNT(D2:D6)), and Product Count (=COUNTA(B2:B6)).',
    isPublished: true,
    sampleDatasetSlug: 'excel-course-sales-sample',
    sampleDatasetName: 'excel_sales_practice.csv',
    linkedAssignmentId: 'excel_asgn_01',
    linkedQuizId: 'excel_quiz_02',
  },
  {
    id: 'excel_mod_03',
    programId: EXCEL_COURSE_PROGRAM_ID,
    moduleCode: 'Module 3',
    weekNumber: 3,
    orderIndex: 3,
    title: 'Logical Functions',
    description:
      'Automating business rules and decision flags in spreadsheets using IF, Nested IF, AND, OR, modern IFS, and defensive IFERROR wrappers.',
    objectives: [
      'Classify sales transactions into "High Sales" vs "Low Sales" using IF()',
      'Combine multi-condition rules using AND(), OR(), and Nested IF statements',
      'Simplify multi-tier classification cleanly with modern IFS()',
      'Prevent broken KPI cards by wrapping risky formulas in IFERROR()',
    ],
    practicalExercise:
      'Write =IF(D2>=10000,"High Sales","Low Sales") on row 2, test a 3-tier IFS() rule (VIP >= 40000, High >= 10000, Standard), and wrap unit price division inside IFERROR(..., 0).',
    isPublished: true,
    sampleDatasetSlug: 'excel-course-sales-sample',
    sampleDatasetName: 'excel_sales_practice.csv',
    linkedAssignmentId: 'excel_asgn_06',
    linkedQuizId: 'excel_quiz_03',
  },
  {
    id: 'excel_mod_04',
    programId: EXCEL_COURSE_PROGRAM_ID,
    moduleCode: 'Module 4',
    weekNumber: 4,
    orderIndex: 4,
    title: 'Lookup Functions',
    description:
      'Joining operational sheets like a database analyst using VLOOKUP, HLOOKUP, modern XLOOKUP, and classic bidirectional INDEX + MATCH.',
    objectives: [
      'Retrieve matching product or price details using exact-match VLOOKUP(..., FALSE)',
      'Look up horizontal summary tables cleanly using HLOOKUP()',
      'Use modern XLOOKUP() with separate lookup/return ranges and built-in fallback text',
      'Build resilient left-or-right lookups using INDEX() paired with MATCH()',
    ],
    practicalExercise:
      'Run =VLOOKUP(101, A2:E6, 2, FALSE) and =XLOOKUP(101, A2:A6, B2:B6, "Not Found") in the Excel Simulator to verify Order ID 101 returns "Laptop", then test an unknown ID like 999.',
    isPublished: true,
    sampleDatasetSlug: 'excel-course-sales-sample',
    sampleDatasetName: 'excel_sales_practice.csv',
    linkedAssignmentId: 'excel_asgn_02',
    linkedQuizId: 'excel_quiz_04',
  },
  {
    id: 'excel_mod_05',
    programId: EXCEL_COURSE_PROGRAM_ID,
    moduleCode: 'Module 5',
    weekNumber: 5,
    orderIndex: 5,
    title: 'Data Cleaning',
    description:
      'Preparing messy real-world CRM and operational CSV exports for accurate analysis: Remove Duplicates, Find & Replace, TRIM & CLEAN, Text to Columns, Flash Fill, and Data Validation.',
    objectives: [
      'Detect and eliminate duplicate customer/order records safely',
      'Strip extra spaces and invisible control characters with TRIM() and CLEAN()',
      'Split combined columns using Text to Columns and automate patterns with Flash Fill',
      'Prevent bad manual data entry using Data Validation rules and Find & Replace',
    ],
    practicalExercise:
      'Download customer_data_cleaning_dirty.csv, remove duplicate Customer_ID rows, normalize names and cities with =PROPER(TRIM(CLEAN(...))), standardize casing, and apply Data Validation dropdowns to Segment.',
    isPublished: true,
    sampleDatasetSlug: 'excel-customer-dirty',
    sampleDatasetName: 'customer_data_cleaning_dirty.csv',
    linkedAssignmentId: 'excel_asgn_03',
    linkedQuizId: 'excel_quiz_05',
  },
  {
    id: 'excel_mod_06',
    programId: EXCEL_COURSE_PROGRAM_ID,
    moduleCode: 'Module 6',
    weekNumber: 6,
    orderIndex: 6,
    title: 'Conditional Functions',
    description:
      'Building dynamic regional, product, and threshold-based KPI tables using SUMIF, SUMIFS, COUNTIF, COUNTIFS, AVERAGEIF, and AVERAGEIFS.',
    objectives: [
      'Sum category and regional revenue dynamically with SUMIF() and SUMIFS()',
      'Count qualifying orders across multiple criteria with COUNTIF() and COUNTIFS()',
      'Calculate conditional averages using AVERAGEIF() and AVERAGEIFS()',
      'Use comparison operators (">=10000") and wildcards ("*Lap*") inside criteria',
    ],
    practicalExercise:
      'In the Sales Data grid, calculate North region sales using =SUMIF(C2:C6,"North",D2:D6), count South orders using =COUNTIF(C2:C6,"South"), and build a multi-criteria SUMIFS for South + Laptop.',
    isPublished: true,
    sampleDatasetSlug: 'excel-course-sales-sample',
    sampleDatasetName: 'excel_sales_practice.csv',
    linkedAssignmentId: 'excel_asgn_07',
    linkedQuizId: 'excel_quiz_06',
  },
  {
    id: 'excel_mod_07',
    programId: EXCEL_COURSE_PROGRAM_ID,
    moduleCode: 'Module 7',
    weekNumber: 7,
    orderIndex: 7,
    title: 'Pivot Tables and Data Analysis',
    description:
      'Summarizing large datasets in seconds using Sorting & Filtering, Conditional Formatting highlights, Pivot Tables, Pivot Charts, and interactive Slicers.',
    objectives: [
      'Sort multi-column tables and filter subsets by value, text, or color',
      'Surface top performers and outliers instantly using Conditional Formatting',
      'Build Pivot Tables (Rows, Columns, Values, Filters) to summarize regional sales',
      'Add Pivot Charts and Slicers connected across summary tables',
    ],
    practicalExercise:
      'Create the Regional Sales Pivot Table (North: 50,000 | South: 50,500 | East: 1,500 | West: 12,000), add % of Grand Total, insert a Pivot Chart, and attach a Product Slicer.',
    isPublished: true,
    sampleDatasetSlug: 'excel-regional-dashboard',
    sampleDatasetName: 'regional_sales_dashboard.csv',
    linkedAssignmentId: 'excel_asgn_08',
    linkedQuizId: 'excel_quiz_07',
  },
  {
    id: 'excel_mod_08',
    programId: EXCEL_COURSE_PROGRAM_ID,
    moduleCode: 'Module 8',
    weekNumber: 8,
    orderIndex: 8,
    title: 'Excel Dashboard Development',
    description:
      'Designing executive-ready interactive Excel Sales Dashboards featuring KPI cards, Bar/Column/Line/Pie/Combo charts, Slicers, and concise Business Insights.',
    objectives: [
      'Choose the best chart type (Bar, Column, Line, Pie, Combo) for every metric',
      'Link top KPI cards cleanly to Pivot summaries for Revenue, Orders, and AOV',
      'Connect Slicers across all Pivot Charts for interactive stakeholder exploration',
      'Translate dashboard numbers into 5 clear, actionable executive business insights',
    ],
    practicalExercise:
      'Using regional_sales_dashboard.csv, design a 3-tab workbook (Raw_Data, Pivot_Engine, Dashboard) with 3 KPI cards, a Monthly Trend Line + Combo chart, Regional Bar chart, Slicers, and 5 written business insights.',
    isPublished: true,
    sampleDatasetSlug: 'excel-regional-dashboard',
    sampleDatasetName: 'regional_sales_dashboard.csv',
    linkedAssignmentId: 'excel_asgn_04',
    linkedQuizId: 'excel_quiz_08',
  },
];

export const EXCEL_COURSE_LESSONS: Omit<Lesson, 'createdAt' | 'updatedAt'>[] = [
  // Module 1
  {
    id: 'excel_les_01_01',
    moduleId: 'excel_mod_01',
    weekNumber: 1,
    orderIndex: 1,
    title: 'Excel Interface: Workbooks, Worksheets, Rows, Columns & Cells',
    summary:
      'Understand Microsoft Excel, workbook vs. worksheet hierarchy, navigating rows/columns, selecting ranges, and standard cell references.',
    durationMinutes: 30,
    videoUrl: 'https://www.youtube.com/watch?v=rwbho0CgEAE',
    isPublished: true,
    content: `## 1. What is Microsoft Excel?
Microsoft Excel is the foundational spreadsheet analytics tool used across finance, operations, marketing, and business intelligence. Analysts rely on Excel to **store structured tables**, **clean raw exports**, **run formulas**, **build Pivot Tables**, and **deliver KPI dashboards**.

## 2. Workbook, Worksheet, Rows, Columns & Ranges
- **Workbook (\`.xlsx\`):** The entire spreadsheet file containing one or more tabs.
- **Worksheet (Tab):** A single grid sheet (e.g., \`Sales_Data\`, \`Pivot_Summary\`, \`Dashboard\`).
- **Columns (Letters \`A..XFD\`):** Vertical fields representing attributes like \`Product\` or \`Region\`.
- **Rows (Numbers \`1..1,048,576\`):** Horizontal records representing one order, employee, or transaction.
- **Cell & Range:** Every box has an address (\`D2\` = Column D, Row 2). A rectangular group of cells is a **Range**, written \`A1:E6\`.

## 3. Practice Sales Dataset Structure
Look at the standard Analyst Sales Table inside the **Excel Working Area**:

| Cell | Column A (Order ID) | Column B (Product) | Column C (Region) | Column D (Sales) | Column E (Quantity) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Row 2** | 101 | Laptop | North | 50000 | 2 |
| **Row 3** | 102 | Mouse | South | 500 | 5 |
| **Row 4** | 103 | Keyboard | East | 1500 | 3 |
| **Row 5** | 104 | Monitor | West | 12000 | 2 |
| **Row 6** | 105 | Laptop | South | 50000 | 1 |`,
  },
  {
    id: 'excel_les_01_02',
    moduleId: 'excel_mod_01',
    weekNumber: 1,
    orderIndex: 2,
    title: 'Data Entry, Analyst Formatting & File Management',
    summary:
      'Clean data entry habits, number/currency/date formats, Ctrl+T Excel Tables, and saving/versioning workbooks cleanly.',
    durationMinutes: 30,
    videoUrl: 'https://www.youtube.com/watch?v=opJgMj1GlyQ',
    isPublished: true,
    content: `## 1. Clean Data Entry & Formatting Standards
Never mix text notes inside numeric columns (e.g., writing \`"50000 INR"\` inside a Sales column breaks \`SUM()\`). Keep cells atomic and apply **Number Formatting**:
- **Currency:** Format Sales as \`$#,##0\` or \`#,##0\` so numbers stay numeric.
- **Dates:** Standardize to \`YYYY-MM-DD\` (\`2026-01-05\`) so chronological sorting works reliably.
- **Percentages:** Format \`0.05\` as \`5.0%\` using Percentage format.
- **Excel Table (\`Ctrl + T\`):** Always convert raw ranges into a named Table (\`Sales_Data\`) so headers freeze automatically and formulas auto-fill down new rows.

## 2. Save, Open & Manage Workbook Files
- **\`Ctrl + S\` / \`Cmd + S\`:** Save frequently and use clean version names (\`sales_analysis_v1.xlsx\`).
- **\`.xlsx\` vs \`.csv\`:** Save analytical work in **\`.xlsx\`** (preserves formulas, multiple sheets, formatting, and Pivot Tables). Saving as **\`.csv\`** strips all formulas and extra sheets!
- **Read-Only Raw Tab:** Always keep an untouched copy of imported CSV data in a tab named \`01_Raw_Data\`.`,
  },

  // Module 2
  {
    id: 'excel_les_02_01',
    moduleId: 'excel_mod_02',
    weekNumber: 2,
    orderIndex: 1,
    title: 'Core Aggregation Formulas: SUM, AVERAGE, COUNT, COUNTA, MIN & MAX',
    summary:
      'Master the six essential analyst aggregation formulas on real sales data and know when to use COUNT vs. COUNTA.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=Jl0Qk63z2ZY',
    isPublished: true,
    content: `## 1. The 6 Essential Analyst Aggregation Formulas
Every formula starts with \`=\`. Using our Sales Data table (\`A1:E6\`, where \`D2:D6\` is \`Sales\` and \`B2:B6\` is \`Product\`):

\`\`\`excel
// Total Sales across all 5 orders (= 114,000)
=SUM(D2:D6)

// Average Sales per order (= 22,800)
=AVERAGE(D2:D6)

// Highest single order sale (= 50,000)
=MAX(D2:D6)

// Lowest single order sale (= 500)
=MIN(D2:D6)

// Count cells containing NUMBERS in Sales (= 5)
=COUNT(D2:D6)

// Count ALL non-empty cells including text in Product (= 5)
=COUNTA(B2:B6)
\`\`\`

## 2. COUNT vs. COUNTA (Classic Interview Question)
- **\`COUNT(range)\`** counts **only numeric cells** (numbers and dates). If you run \`=COUNT(B2:B6)\` on the text \`Product\` column, Excel returns \`0\`!
- **\`COUNTA(range)\`** counts **every non-empty cell** (text, numbers, dates, booleans). Use \`COUNTA()\` to check how many rows exist or detect blank gaps.`,
  },
  {
    id: 'excel_les_02_02',
    moduleId: 'excel_mod_02',
    weekNumber: 2,
    orderIndex: 2,
    title: 'Arithmetic Formulas & Relative vs. Absolute Cell References ($)',
    summary:
      'Calculate line totals and % revenue shares accurately by locking denominator cells with $ absolute references.',
    durationMinutes: 35,
    videoUrl: 'https://www.youtube.com/watch?v=iU3eX4T5Q0Y',
    isPublished: true,
    content: `## 1. Basic Arithmetic Operators
Excel follows standard PEMDAS order of operations (\`()\` -> \`^\` -> \`*/\` -> \`+-\`):
- Addition \`+\`, Subtraction \`-\`, Multiplication \`*\`, Division \`/\`.
- Example Revenue Share: \`=D2 / $D$7\` (where \`D7\` holds Total Sales).

## 2. Relative vs. Absolute References (F4 Key)
| Reference Type | Example | Behavior When Dragged Down/Across | When Analysts Use It |
| :--- | :--- | :--- | :--- |
| **Relative** | \`D2\` | Shifts automatically (\`D3\`, \`D4\`, \`D5\`) | Row-by-row calculations |
| **Absolute** | \`$D$7\` | Locked completely (never moves) | Dividing every row by a Grand Total or Tax Rate |
| **Mixed** | \`$C2\` or \`C$2\` | Locks only column OR only row | Multi-column KPI matrices |

> **Common Pitfall:** Dragging \`=D2/D7\` down without \`$\` turns row 3 into \`=D3/D8\` (empty cell!) and triggers \`#DIV/0!\`. Press **\`F4\`** right after selecting \`D7\` to lock it as \`$D$7\`.`,
  },

  // Module 3
  {
    id: 'excel_les_03_01',
    moduleId: 'excel_mod_03',
    weekNumber: 3,
    orderIndex: 1,
    title: 'IF, Nested IF & Modern IFS Classification Rules',
    summary:
      'Classify rows dynamically into performance tiers using IF, Nested IF, and clean IFS syntax.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=Kk5oY1Q3pXU',
    isPublished: true,
    content: `## 1. Single-Condition IF()
\`=IF(logical_test, value_if_true, value_if_false)\`

\`\`\`excel
// Classify Order Sales >= 10,000 as High Sales
=IF(D2>=10000, "High Sales", "Low Sales")
\`\`\`
On our Sales table: Order 101 (\`50000\`) returns \`"High Sales"\`, while Order 102 (\`500\`) returns \`"Low Sales"\`.

## 2. Nested IF vs. Modern IFS()
When you need 3 or more tiers (\`>=40000\` -> \`"Enterprise"\`, \`>=10000\` -> \`"Mid-Market"\`, else \`"Small Order"\`):

\`\`\`excel
// Classic Nested IF (works in every Excel version)
=IF(D2>=40000, "Enterprise", IF(D2>=10000, "Mid-Market", "Small Order"))

// Modern IFS (cleaner; evaluated top-to-bottom — always end with TRUE)
=IFS(D2>=40000, "Enterprise", D2>=10000, "Mid-Market", TRUE, "Small Order")
\`\`\`

> **Rule:** Order numeric thresholds from **highest to lowest** so \`50000\` hits \`>=40000\` first instead of stopping early at \`>=10000\`.`,
  },
  {
    id: 'excel_les_03_02',
    moduleId: 'excel_mod_03',
    weekNumber: 3,
    orderIndex: 2,
    title: 'AND, OR & Defensive Error Handling with IFERROR',
    summary:
      'Combine multi-column business conditions with AND/OR and protect dashboards from #N/A and #DIV/0! with IFERROR.',
    durationMinutes: 35,
    videoUrl: 'https://www.youtube.com/watch?v=uV1n7n8q6jM',
    isPublished: true,
    content: `## 1. Combining Conditions: AND() & OR()
- **\`AND(cond1, cond2, ...)\`:** Returns \`TRUE\` only if **all** conditions hold.
- **\`OR(cond1, cond2, ...)\`:** Returns \`TRUE\` if **at least one** condition holds.

\`\`\`excel
// Flag North orders >= 10,000 as Priority Target
=IF(AND(C2="North", D2>=10000), "Priority North", "Standard")

// Flag orders from North OR South regions
=IF(OR(C2="North", C2="South"), "Primary Corridor", "Regional")
\`\`\`

## 2. Protecting Dashboards with IFERROR()
One \`#N/A\` or \`#DIV/0!\` cell breaks every \`=SUM()\` or \`=AVERAGE()\` KPI card! Wrap risky lookups or divisions:

\`\`\`excel
// Catch missing lookup IDs cleanly
=IFERROR(VLOOKUP(999, A2:E6, 2, FALSE), "Not Found")

// Catch zero quantity division safely
=IFERROR(D2 / E2, 0)
\`\`\``,
  },

  // Module 4
  {
    id: 'excel_les_04_01',
    moduleId: 'excel_mod_04',
    weekNumber: 4,
    orderIndex: 1,
    title: 'VLOOKUP & HLOOKUP: Vertical & Horizontal Table Lookups',
    summary:
      'Retrieve matching attributes across tables with VLOOKUP (vertical columns) and HLOOKUP (horizontal rows), plus exact match rules.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=d3BYVQ6xIE4',
    isPublished: true,
    content: `## 1. VLOOKUP Syntax & Exact Match Rule
\`=VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])\`

\`\`\`excel
// Find Product (Column 2) for Order ID 101 in A2:E6
=VLOOKUP(101, A2:E6, 2, FALSE)
// Returns: "Laptop"

// Find Sales (Column 4) for Order ID 104
=VLOOKUP(104, A2:E6, 4, FALSE)
// Returns: 12000
\`\`\`

> **Critical Rules:**
> 1. The lookup column (\`Order ID\`) **must be the leftmost column** of \`table_array\`.
> 2. **Always pass \`FALSE\`** (or \`0\`) for exact match on IDs and names!

## 2. HLOOKUP (Horizontal Lookup)
\`HLOOKUP\` searches across the **top row** horizontally and returns a value from a specified row number below—useful when monthly targets are laid out horizontally (\`Jan | Feb | Mar\` across row 1):

\`\`\`excel
=HLOOKUP("Region", A1:E6, 2, FALSE)
// Finds header "Region" in row 1 and returns row 2 ("North")
\`\`\``,
  },
  {
    id: 'excel_les_04_02',
    moduleId: 'excel_mod_04',
    weekNumber: 4,
    orderIndex: 2,
    title: 'Modern XLOOKUP & Bidirectional INDEX + MATCH',
    summary:
      'Overcome VLOOKUP limitations using XLOOKUP (built-in fallback, bidirectional) and classic INDEX + MATCH.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=Z0n1cA2K8t4',
    isPublished: true,
    content: `## 1. XLOOKUP (The Modern Analyst Standard)
\`=XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], [match_mode])\`

\`\`\`excel
// Find Product for Order ID 101, returning "Not Found" if missing
=XLOOKUP(101, A2:A6, B2:B6, "Not Found")
// Returns: "Laptop"

// Can look LEFT too! Find Order ID from Product name
=XLOOKUP("Monitor", B2:B6, A2:A6, "Not Found")
// Returns: 104
\`\`\`

## 2. Classic INDEX + MATCH (Works in All Excel Versions)
\`\`\`excel
// Step 1: MATCH returns row position of 101 inside A2:A6 (= 1)
=MATCH(101, A2:A6, 0)

// Step 2: INDEX fetches row 1 from B2:B6 (= "Laptop")
=INDEX(B2:B6, MATCH(101, A2:A6, 0))
\`\`\`
Unlike \`VLOOKUP\`, inserting a new column inside your table never breaks \`INDEX/MATCH\` or \`XLOOKUP\`!`,
  },

  // Module 5
  {
    id: 'excel_les_05_01',
    moduleId: 'excel_mod_05',
    weekNumber: 5,
    orderIndex: 1,
    title: 'Deduplication, Find & Replace, TRIM & CLEAN',
    summary:
      'Eliminate duplicate rows, standardize broken labels with Find & Replace, and scrub hidden whitespace with TRIM() and CLEAN().',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=3m2K5_5E8qQ',
    isPublished: true,
    content: `## 1. Remove Duplicates & Find/Replace
- **Remove Duplicates (\`Data -> Remove Duplicates\`):** Always select your unique primary key (\`Customer_ID\` or \`Order_ID\`) rather than single non-unique columns like \`Region\`. Keep an untouched backup copy first!
- **Find & Replace (\`Ctrl + H\`):** Standardize inconsistent labels rapidly (e.g., replace \`"N. Region"\` or \`"north "\` with \`"North"\`).

## 2. Cleaning Dirty Strings with TRIM, CLEAN & PROPER
CRM exports often hide leading/trailing spaces and line-break control characters that cause \`VLOOKUP\` and \`SUMIF\` to fail silently:

\`\`\`excel
// Remove leading, trailing, and double internal spaces
=TRIM(A2)

// Remove invisible non-printable ASCII characters (line breaks, tabs)
=CLEAN(A2)

// Standard analyst combo: clean + trim + Title Case
=PROPER(TRIM(CLEAN(B2)))
\`\`\`
After running cleaning formulas in a helper column, **Copy -> Paste Values** (\`Ctrl + Shift + V\`) over the clean column.`,
  },
  {
    id: 'excel_les_05_02',
    moduleId: 'excel_mod_05',
    weekNumber: 5,
    orderIndex: 2,
    title: 'Text to Columns, Flash Fill & Data Validation Guardrails',
    summary:
      'Split delimited text columns, automate formatting via Ctrl+E Flash Fill, and enforce clean inputs with Data Validation dropdowns.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=9t4H8M5P0lI',
    isPublished: true,
    content: `## 1. Text to Columns & Flash Fill
- **Text to Columns (\`Data -> Text to Columns\`):** Split \`"Aarav Mehta"\` on Space, or \`"ORD-2026-101"\` on \`-\`, into clean separate columns. Also works as a 1-click trick (**Next -> Finish**) to convert text-stored numbers/dates into true Excel values!
- **Flash Fill (\`Ctrl + E\`):** Type the desired output in the first cell beside raw data (e.g., extract \`"Mehta"\` from \`"Aarav Mehta"\`), move down one row, and press \`Ctrl + E\`—Excel learns the pattern automatically.

## 2. Data Validation (Prevent Future Dirty Data)
Select your \`Region\` or \`Segment\` input range -> **Data -> Data Validation**:
- **List:** Restrict entries to \`North,South,East,West\` dropdown options so nobody accidentally types \`"Noth"\`.
- **Whole Number / Date:** Reject negative sales (\`< 0\`) or future typo dates at entry time.`,
  },

  // Module 6
  {
    id: 'excel_les_06_01',
    moduleId: 'excel_mod_06',
    weekNumber: 6,
    orderIndex: 1,
    title: 'Single-Criteria Conditional Summaries: SUMIF, COUNTIF & AVERAGEIF',
    summary:
      'Build regional and category KPI tables quickly using SUMIF, COUNTIF, and AVERAGEIF on the Sales Data table.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=9hJ2i8M7wQo',
    isPublished: true,
    content: `## 1. Conditional Aggregation Syntax
On our Sales table (\`B2:B6\` = Product, \`C2:C6\` = Region, \`D2:D6\` = Sales):

\`\`\`excel
// Total Sales for the North region (= 50,000)
=SUMIF(C2:C6, "North", D2:D6)

// Count orders placed in the South region (= 2)
=COUNTIF(C2:C6, "South")

// Average Sale value for Laptop orders (= 50,000)
=AVERAGEIF(B2:B6, "Laptop", D2:D6)

// Count orders >= 10,000 (comparison operators MUST be inside quotes!)
=COUNTIF(D2:D6, ">=10000")
\`\`\`

> **Dynamic Cell Criterion:** Replace hardcoded text with a cell reference like \`=SUMIF($C$2:$C$6, G2, $D$2:$D$6)\` so you can drag one formula down a summary table of \`North, South, East, West\`.`,
  },
  {
    id: 'excel_les_06_02',
    moduleId: 'excel_mod_06',
    weekNumber: 6,
    orderIndex: 2,
    title: 'Multi-Criteria Analysis: SUMIFS, COUNTIFS & AVERAGEIFS',
    summary:
      'Filter across multiple business dimensions simultaneously using SUMIFS, COUNTIFS, AVERAGEIFS, and wildcards.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=9hJ2i8M7wQo',
    isPublished: true,
    content: `## 1. Multi-Criteria Argument Order (Critical Difference!)
In \`SUMIF\`, \`sum_range\` comes **last**. In \`SUMIFS\` and \`AVERAGEIFS\`, \`sum_range\` / \`average_range\` comes **FIRST**:

\`\`\`excel
// Total Sales for Region="South" AND Product="Laptop" (= 50,000)
=SUMIFS(D2:D6, C2:C6, "South", B2:B6, "Laptop")

// Count South orders where Sales >= 10,000 (= 1)
=COUNTIFS(C2:C6, "South", D2:D6, ">=10000")

// Average Sales for South Laptops
=AVERAGEIFS(D2:D6, C2:C6, "South", B2:B6, "Laptop")

// Wildcard partial match: total sales for any product containing "top"
=SUMIFS(D2:D6, B2:B6, "*top*")
\`\`\``,
  },

  // Module 7
  {
    id: 'excel_les_07_01',
    moduleId: 'excel_mod_07',
    weekNumber: 7,
    orderIndex: 1,
    title: 'Sorting, Filtering & Conditional Formatting Highlights',
    summary:
      'Explore subsets quickly with multi-level Sort, AutoFilter, Top/Bottom rules, Data Bars, and formula-driven Conditional Formatting.',
    durationMinutes: 35,
    videoUrl: 'https://www.youtube.com/watch?v=m0wI61ahfSs',
    isPublished: true,
    content: `## 1. Sorting & Filtering for Rapid Exploration
- **Multi-Level Sort (\`Data -> Sort\`):** Sort \`Region\` A–Z first, then \`Sales\` Largest-to-Smallest to see the #1 order per region immediately.
- **Filter (\`Ctrl + Shift + L\`):** Filter by Number (\`Top 10\`, \`Greater Than 10,000\`), Text (\`Contains "Lap"\`), or Date (\`This Month\`).
- **SUBTOTAL Tip:** Use \`=SUBTOTAL(9, D2:D100)\` when summing filtered tables—\`SUM()\` includes hidden rows, whereas \`SUBTOTAL(9, ...)\` sums **only visible filtered rows**!

## 2. Conditional Formatting (\`Home -> Conditional Formatting\`)
- **Data Bars:** Visual mini bars inside your \`Sales\` column for instant visual comparison.
- **Highlight Rules:** Flag orders \`>= 10,000\` in emerald green or low-margin exceptions in soft rose.`,
  },
  {
    id: 'excel_les_07_02',
    moduleId: 'excel_mod_07',
    weekNumber: 7,
    orderIndex: 2,
    title: 'Pivot Tables, Pivot Charts & Interactive Slicers',
    summary:
      'Summarize thousands of rows in 30 seconds with Pivot Tables, regional sales totals, % of Grand Total, Pivot Charts, and Slicers.',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/watch?v=m0wI61ahfSs',
    isPublished: true,
    content: `## 1. Building a Pivot Table in 6 Steps
A Pivot Table summarizes large datasets without writing formulas:
1. Select your complete dataset (or click any cell inside your \`Ctrl + T\` Table).
2. Click **Insert -> PivotTable**.
3. Place on a **New Worksheet** (\`Pivot_Engine\`).
4. Drag **Region** into **Rows**.
5. Drag **Sales** into **Values** (check it says \`Sum of Sales\`).
6. Review Total Sales by Region:

| Region | Total Sales |
| :--- | :--- |
| **North** | 50,000 |
| **South** | 50,500 |
| **East** | 1,500 |
| **West** | 12,000 |

## 2. Pivot Charts & Slicers
- Right-click \`Sum of Sales\` -> **Show Values As -> % of Grand Total** to compare regional share.
- Click **PivotTable Analyze -> PivotChart** to turn the summary into a sorted Bar/Column visual.
- Click **Insert Slicer** (\`Product\`, \`Region\`), then right-click each Slicer -> **Report Connections** -> link **all** Pivot Tables so one click filters your entire report.`,
  },

  // Module 8
  {
    id: 'excel_les_08_01',
    moduleId: 'excel_mod_08',
    weekNumber: 8,
    orderIndex: 1,
    title: 'Choosing Excel Charts: Bar, Column, Line, Pie & Combo Charts',
    summary:
      'Select the clearest chart for trends, comparisons, shares, and dual-metric views while removing distracting chart clutter.',
    durationMinutes: 40,
    videoUrl: 'https://www.youtube.com/watch?v=DAU0qqh_I-A',
    isPublished: true,
    content: `## 1. Analyst Chart Selection Guide
| Chart Type | Best Used For | Analyst Best Practice |
| :--- | :--- | :--- |
| **Bar Chart (Horizontal)** | Comparing Products or Regions | Always sort descending from #1 to last |
| **Column Chart (Vertical)** | Comparing 4–8 discrete time quarters/months | Avoid >12 crowded bars |
| **Line Chart** | Continuous Monthly / Daily sales trends | Keep gridlines light; label key peaks |
| **Pie / Donut Chart** | Simple 2–4 category part-to-whole share | Never use for >5 slices |
| **Combo Chart (Bar + Line)** | Revenue bars + Profit Margin % on secondary axis | Synchronize clear axis labels |

## 2. De-Cluttering Every Chart
Delete 3D bevels, heavy borders, angled text labels, and redundant legends. Write clear insight titles like *"North & South Regions Generated 88% of Q1 Sales"* instead of *"Sales Chart"*.`,
  },
  {
    id: 'excel_les_08_02',
    moduleId: 'excel_mod_08',
    weekNumber: 8,
    orderIndex: 2,
    title: 'Interactive Sales Dashboard, KPI Cards & Executive Business Insights',
    summary:
      'Assemble a 3-tab interactive dashboard with linked KPI cards, Slicer controls, sales reporting tables, and 5 executive insights.',
    durationMinutes: 50,
    videoUrl: 'https://www.youtube.com/watch?v=K74_FNnlIF8',
    isPublished: true,
    content: `## 1. 3-Tab Dashboard Workbook Architecture
1. **\`01_Raw_Data\`:** Clean, untouched source Excel Table (\`regional_sales_dashboard.csv\`).
2. **\`02_Pivot_Engine\`:** Helper Pivot Tables (Regional Revenue, Monthly Trend, Top Products, Overall KPIs).
3. **\`03_Dashboard\`:** Hide gridlines (\`View -> Uncheck Gridlines\`) and arrange cleanly:
   - **Top KPI Cards:** Link text boxes or formatted cells via \`=\` directly to Pivot cells (**Total Revenue**, **Total Units**, **Profit Margin %**, **Target Attainment %**).
   - **Left/Top Slicer Rail:** \`Month\`, \`Region\`, \`Category\` linked via **Report Connections** to every Pivot Table.
   - **Main Visual Grid:** Monthly Revenue Line Chart + Regional Sales vs Target Bar Chart + Top Products Summary.

## 2. Writing 5 Actionable Business Insights
Every executive dashboard should include a concise insights panel answering **"So what?"**:
1. Identify the #1 revenue-driving region and product category.
2. Highlight underperforming regions missing target revenue.
3. Quantify monthly growth momentum from Jan to Mar.
4. Spot high-margin vs. high-discount SKUs.
5. Recommend one concrete inventory or marketing reallocation for next quarter.`,
  },
];

export const EXCEL_COURSE_RESOURCES: Omit<LessonResource, 'createdAt'>[] = [
  {
    id: 'excel_res_01_sales',
    lessonId: 'excel_les_01_01',
    moduleId: 'excel_mod_01',
    title: 'Excel Sales Practice Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/excel-course-sales-sample',
    fileName: 'excel_sales_practice.csv',
    isPublished: true,
  },
  {
    id: 'excel_res_02_cheatsheet',
    lessonId: 'excel_les_02_01',
    moduleId: 'excel_mod_02',
    title: 'Excel Analyst Formula Reference Guide',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/excel-course-cheatsheet',
    fileName: 'excel_analyst_formula_reference.txt',
    isPublished: true,
  },
  {
    id: 'excel_res_03_sales',
    lessonId: 'excel_les_03_01',
    moduleId: 'excel_mod_03',
    title: 'Logical & Lookup Practice Sales CSV',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/excel-course-sales-sample',
    fileName: 'excel_sales_practice.csv',
    isPublished: true,
  },
  {
    id: 'excel_res_04_lookup',
    lessonId: 'excel_les_04_01',
    moduleId: 'excel_mod_04',
    title: 'Lookup Functions Practice Sales CSV',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/excel-course-sales-sample',
    fileName: 'excel_sales_practice.csv',
    isPublished: true,
  },
  {
    id: 'excel_res_05_dirty',
    lessonId: 'excel_les_05_01',
    moduleId: 'excel_mod_05',
    title: 'Dirty Customer Cleaning Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/excel-customer-dirty',
    fileName: 'customer_data_cleaning_dirty.csv',
    isPublished: true,
  },
  {
    id: 'excel_res_06_cond',
    lessonId: 'excel_les_06_01',
    moduleId: 'excel_mod_06',
    title: 'Conditional Formulas Practice Sales CSV',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/excel-course-sales-sample',
    fileName: 'excel_sales_practice.csv',
    isPublished: true,
  },
  {
    id: 'excel_res_07_regional',
    lessonId: 'excel_les_07_02',
    moduleId: 'excel_mod_07',
    title: 'Regional Sales Pivot & Dashboard Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/excel-regional-dashboard',
    fileName: 'regional_sales_dashboard.csv',
    isPublished: true,
  },
  {
    id: 'excel_res_08_dash',
    lessonId: 'excel_les_08_02',
    moduleId: 'excel_mod_08',
    title: 'Executive Dashboard Dataset & Reference Guide',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/excel-regional-dashboard',
    fileName: 'regional_sales_dashboard.csv',
    isPublished: true,
  },
];

export const EXCEL_COURSE_QUIZZES: Omit<Quiz, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'excel_quiz_01',
    title: 'Excel Module 1 Quiz: Workbook & Formatting Basics',
    description: 'Check your understanding of Excel workbooks, ranges, formatting, and file types.',
    weekNumber: 1,
    moduleId: 'excel_mod_01',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'excel_quiz_02',
    title: 'Excel Module 2 Quiz: Basic Formulas & Cell References',
    description: 'Test SUM, AVERAGE, COUNT vs. COUNTA, MIN/MAX, and absolute $ references.',
    weekNumber: 2,
    moduleId: 'excel_mod_02',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'excel_quiz_03',
    title: 'Excel Module 3 Quiz: Logical Functions (IF, AND, OR, IFS, IFERROR)',
    description: 'Validate multi-tier business classification and defensive error handling.',
    weekNumber: 3,
    moduleId: 'excel_mod_03',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'excel_quiz_04',
    title: 'Excel Module 4 Quiz: Lookup Functions (VLOOKUP, HLOOKUP, XLOOKUP, INDEX/MATCH)',
    description: 'Assess exact-match lookups, column index rules, and bidirectional matching.',
    weekNumber: 4,
    moduleId: 'excel_mod_04',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'excel_quiz_05',
    title: 'Excel Module 5 Quiz: Data Cleaning & Validation',
    description: 'Test TRIM, CLEAN, Remove Duplicates, Text to Columns, Flash Fill, and Data Validation.',
    weekNumber: 5,
    moduleId: 'excel_mod_05',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'excel_quiz_06',
    title: 'Excel Module 6 Quiz: Conditional Functions (SUMIFS, COUNTIFS, AVERAGEIFS)',
    description: 'Verify single- and multi-criteria conditional aggregations and quotation syntax.',
    weekNumber: 6,
    moduleId: 'excel_mod_06',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'excel_quiz_07',
    title: 'Excel Module 7 Quiz: Pivot Tables, Conditional Formatting & Slicers',
    description: 'Check Pivot Table areas, SUBTOTAL filtering, Conditional Formatting, and Slicer connections.',
    weekNumber: 7,
    moduleId: 'excel_mod_07',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'excel_quiz_08',
    title: 'Excel Module 8 Quiz: Charts & Executive Dashboard Design',
    description: 'Evaluate chart selection, KPI card linking, Combo charts, and executive storytelling.',
    weekNumber: 8,
    moduleId: 'excel_mod_08',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
];

export const EXCEL_COURSE_QUESTIONS: Omit<QuizQuestion, 'createdAt'>[] = [
  // Quiz 1
  {
    id: 'excel_qq_01_01',
    quizId: 'excel_quiz_01',
    questionType: 'mcq',
    prompt: 'Which keyboard shortcut converts a raw data range into a Structured Excel Table?',
    options: ['Ctrl + S', 'Ctrl + T', 'Ctrl + H', 'Ctrl + E'],
    correctIndex: 1,
    explanation: 'Ctrl + T (or Cmd + T on Mac) creates an expanding Structured Excel Table.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'excel_qq_01_02',
    quizId: 'excel_quiz_01',
    questionType: 'mcq',
    prompt: 'Which file format preserves Excel formulas, multiple worksheets, formatting, and Pivot Tables?',
    options: ['.csv', '.txt', '.xlsx', '.json'],
    correctIndex: 2,
    explanation: '.xlsx saves the complete Excel workbook, whereas .csv stores plain comma-separated text only.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'excel_qq_01_03',
    quizId: 'excel_quiz_01',
    questionType: 'mcq',
    prompt: 'In Excel cell notation, what does A1:E6 represent?',
    options: [
      'Only cells A1 and E6',
      'A rectangular range from column A row 1 through column E row 6',
      'Division of cell A1 by E6',
      'Five separate workbooks',
    ],
    correctIndex: 1,
    explanation: 'The colon (:) defines a continuous rectangular cell range.',
    points: 10,
    orderIndex: 3,
    isPublished: 1 === 1,
  },
  // Quiz 2
  {
    id: 'excel_qq_02_01',
    quizId: 'excel_quiz_02',
    questionType: 'mcq',
    prompt: 'What is the difference between COUNT(B2:B6) and COUNTA(B2:B6) when B2:B6 contains product names ("Laptop", "Mouse")?',
    options: [
      'Both return 5',
      'COUNT returns 0 while COUNTA returns 5',
      'COUNT returns 5 while COUNTA returns 0',
      'Both return an error on text',
    ],
    correctIndex: 1,
    explanation: 'COUNT counts only numeric values; COUNTA counts all non-empty cells including text.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'excel_qq_02_02',
    quizId: 'excel_quiz_02',
    questionType: 'mcq',
    prompt: 'Which formula locks cell D7 so its row and column never shift when copied down?',
    options: ['=D2/D7', '=D2/$D$7', '=D2/#D#7', '=D2/@D7'],
    correctIndex: 1,
    explanation: '$D$7 is an absolute reference (toggled via F4) that stays fixed when copied.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'excel_qq_02_03',
    quizId: 'excel_quiz_02',
    questionType: 'mcq',
    prompt: 'Which formula returns the highest sales value in D2:D6?',
    options: ['=TOP(D2:D6)', '=HIGH(D2:D6)', '=MAX(D2:D6)', '=LARGE(D2:D6)'],
    correctIndex: 2,
    explanation: 'MAX(D2:D6) returns the largest numeric value in the range.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 3
  {
    id: 'excel_qq_03_01',
    quizId: 'excel_quiz_03',
    questionType: 'mcq',
    prompt: 'For D2 = 12000, what does =IF(D2>=10000,"High Sales","Low Sales") return?',
    options: ['Low Sales', 'High Sales', 'TRUE', '#VALUE!'],
    correctIndex: 1,
    explanation: '12000 >= 10000 evaluates to TRUE, so the second argument ("High Sales") is returned.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'excel_qq_03_02',
    quizId: 'excel_quiz_03',
    questionType: 'mcq',
    prompt: 'Why should analysts end an IFS() formula with TRUE, "Default"?',
    options: [
      'To make the sheet load faster',
      'To avoid #N/A when none of the earlier conditions match',
      'To convert text to uppercase automatically',
      'Because IFS cannot take numbers otherwise',
    ],
    correctIndex: 1,
    explanation: 'IFS returns #N/A if no condition is true; adding TRUE, "Default" acts like a final ELSE branch.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'excel_qq_03_03',
    quizId: 'excel_quiz_03',
    questionType: 'mcq',
    prompt: 'Which formula safely returns "Not Found" instead of #N/A when a lookup fails?',
    options: [
      '=IFNA_CHECK(...)',
      '=IFERROR(VLOOKUP(999,A2:E6,2,FALSE),"Not Found")',
      '=AND(VLOOKUP(999,A2:E6,2,FALSE))',
      '=TRIM("Not Found")',
    ],
    correctIndex: 1,
    explanation: 'IFERROR catches #N/A, #DIV/0!, and other formula errors and returns your fallback value.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 4
  {
    id: 'excel_qq_04_01',
    quizId: 'excel_quiz_04',
    questionType: 'mcq',
    prompt: 'In =VLOOKUP(101, A2:E6, 2, FALSE), what does the 4th argument FALSE ensure?',
    options: [
      'Case-sensitive match',
      'Exact match lookup',
      'Approximate match lookup',
      'Lookup from right to left',
    ],
    correctIndex: 1,
    explanation: 'FALSE (or 0) enforces an exact match so IDs never match nearby values accidentally.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'excel_qq_04_02',
    quizId: 'excel_quiz_04',
    questionType: 'mcq',
    prompt: 'Which lookup approach works in any direction (left or right) and includes a built-in not-found fallback?',
    options: ['VLOOKUP', 'HLOOKUP', 'XLOOKUP', 'SUMIF'],
    correctIndex: 2,
    explanation: 'XLOOKUP takes separate lookup_array and return_array ranges plus an optional 4th fallback argument.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'excel_qq_04_03',
    quizId: 'excel_quiz_04',
    questionType: 'mcq',
    prompt: 'In =INDEX(B2:B6, MATCH(101, A2:A6, 0)), what does MATCH(101, A2:A6, 0) return?',
    options: [
      'The text "Laptop"',
      'The row position number (1) where 101 appears in A2:A6',
      'The sum of A2:A6',
      'TRUE or FALSE',
    ],
    correctIndex: 1,
    explanation: 'MATCH returns the relative integer position, which INDEX then uses to pull the corresponding item from B2:B6.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 5
  {
    id: 'excel_qq_05_01',
    quizId: 'excel_quiz_05',
    questionType: 'mcq',
    prompt: 'Which formula removes leading, trailing, and extra double spaces inside messy text cells?',
    options: ['=CLEAN(A2)', '=TRIM(A2)', '=LEFT(A2, 5)', '=FLASH(A2)'],
    correctIndex: 1,
    explanation: 'TRIM() strips outer and repeated internal spaces; CLEAN() removes non-printable control characters.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'excel_qq_05_02',
    quizId: 'excel_quiz_05',
    questionType: 'mcq',
    prompt: 'What keyboard shortcut triggers Flash Fill to auto-complete a pattern typed beside raw data?',
    options: ['Ctrl + T', 'Ctrl + E', 'Ctrl + H', 'Ctrl + L'],
    correctIndex: 1,
    explanation: 'Ctrl + E runs Flash Fill across the column based on your example cell.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'excel_qq_05_03',
    quizId: 'excel_quiz_05',
    questionType: 'mcq',
    prompt: 'Which Excel feature restricts a column to valid dropdown choices like North, South, East, West?',
    options: ['Conditional Formatting', 'Data Validation (List)', 'Text to Columns', 'Goal Seek'],
    correctIndex: 1,
    explanation: 'Data Validation -> List prevents typos by constraining entries to approved values.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 6
  {
    id: 'excel_qq_06_01',
    quizId: 'excel_quiz_06',
    questionType: 'mcq',
    prompt: 'In SUMIFS(), where is the range of numbers to be summed placed?',
    options: [
      'As the very last argument',
      'As the FIRST argument before criteria pairs',
      'Inside quotation marks',
      'SUMIFS does not take a sum range',
    ],
    correctIndex: 1,
    explanation: 'Unlike SUMIF (sum_range last), SUMIFS always puts sum_range FIRST.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'excel_qq_06_02',
    quizId: 'excel_quiz_06',
    questionType: 'mcq',
    prompt: 'Using C2:C6 for Region ("North", "South", "East", "West", "South"), what does =COUNTIF(C2:C6,"South") return?',
    options: ['1', '2', '3', '50500'],
    correctIndex: 1,
    explanation: '"South" appears twice in C2:C6 (Order 102 and Order 105), so COUNTIF returns 2.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'excel_qq_06_03',
    quizId: 'excel_quiz_06',
    questionType: 'mcq',
    prompt: 'Which syntax correctly counts orders in D2:D6 with sales >= 10000?',
    options: [
      '=COUNTIF(D2:D6, >=10000)',
      '=COUNTIF(D2:D6, ">=10000")',
      '=COUNT(D2:D6, ">=10000")',
      '=COUNTA(D2:D6, >=10000)',
    ],
    correctIndex: 1,
    explanation: 'Comparison operators in COUNTIF/SUMIF criteria must be enclosed in double quotes.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 7
  {
    id: 'excel_qq_07_01',
    quizId: 'excel_quiz_07',
    questionType: 'mcq',
    prompt: 'To show Total Sales by Region in a Pivot Table, where do you drag Region and Sales?',
    options: [
      'Region -> Values, Sales -> Rows',
      'Region -> Rows, Sales -> Values',
      'Both into Filters',
      'Region -> Columns, Sales -> Slicers',
    ],
    correctIndex: 1,
    explanation: 'Dimensions go into Rows (or Columns) and numeric metrics go into Values.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'excel_qq_07_02',
    quizId: 'excel_quiz_07',
    questionType: 'mcq',
    prompt: 'How do you make a single Slicer filter three different Pivot Tables on your dashboard simultaneously?',
    options: [
      'Copy and paste the Slicer three times',
      'Right-click Slicer -> Report Connections -> check all Pivot Tables',
      'Use VLOOKUP inside the Slicer',
      'Enable Text to Columns',
    ],
    correctIndex: 1,
    explanation: 'Report Connections links one Slicer across multiple Pivot Tables sharing the cache.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'excel_qq_07_03',
    quizId: 'excel_quiz_07',
    questionType: 'mcq',
    prompt: 'Which formula sums ONLY the visible rows after an AutoFilter is applied?',
    options: ['=SUM(D2:D100)', '=SUBTOTAL(9, D2:D100)', '=COUNTA(D2:D100)', '=VLOOKUP(...)'],
    correctIndex: 1,
    explanation: 'SUBTOTAL with function_num 9 (or 109) skips filtered-out hidden rows.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 8
  {
    id: 'excel_qq_08_01',
    quizId: 'excel_quiz_08',
    questionType: 'mcq',
    prompt: 'Which chart type is best when displaying Revenue bars alongside Profit Margin % on a secondary axis?',
    options: ['Pie Chart', 'Combo Chart (Clustered Column + Line)', '3D Stacked Area', 'Doughnut Chart'],
    correctIndex: 1,
    explanation: 'A Combo Chart plots large dollar bars on the primary axis and % margins cleanly as a line on the secondary axis.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'excel_qq_08_02',
    quizId: 'excel_quiz_08',
    questionType: 'mcq',
    prompt: 'Why should an Executive Dashboard separate Raw Data, Pivot Engine, and Dashboard onto three tabs?',
    options: [
      'Because Excel allows max 1 chart per sheet',
      'To keep raw data protected, calculations organized, and the executive presentation clutter-free',
      'Because Slicers cannot exist on Pivot sheets',
      'To convert formulas into CSV automatically',
    ],
    correctIndex: 1,
    explanation: 'Separating ingestion, Pivot logic, and UI keeps dashboards resilient and easy to audit.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'excel_qq_08_03',
    quizId: 'excel_quiz_08',
    questionType: 'mcq',
    prompt: 'Which chart is best for showing monthly sales growth continuously from January to December?',
    options: ['Pie Chart', 'Line Chart', 'Scatter Plot of Region Names', 'Radar Chart'],
    correctIndex: 1,
    explanation: 'Line charts clearly convey continuous time-series trends and seasonality.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
];

export const EXCEL_COURSE_ASSIGNMENTS: Omit<Assignment, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'excel_asgn_01',
    title: 'Excel Assignment 1: Basic Excel Operations',
    instructions:
      'Download excel_sales_practice.csv (or enter the Sales Data table in Excel), format Currency and Dates properly, calculate Total Revenue (=SUM), Average Sales (=AVERAGE), Highest Sales (=MAX), and Lowest Sales (=MIN), and upload your completed workbook (.xlsx) or PDF export.',
    moduleId: 'excel_mod_02',
    weekNumber: 2,
    dueDate: '2026-12-20',
    maxMarks: 100,
    tasks: [
      'Enter sales data and format as an Excel Table (Ctrl+T)',
      'Calculate total revenue using =SUM()',
      'Calculate average sales using =AVERAGE()',
      'Find highest and lowest sales using =MAX() and =MIN()',
      'Count numeric orders with =COUNT() and products with =COUNTA()',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_02',
    title: 'Excel Assignment 2: Excel Functions (IF, SUMIF, COUNTIF, XLOOKUP)',
    instructions:
      'Use excel_sales_practice.csv to classify orders with IF(), calculate regional sales totals with SUMIF()/SUMIFS(), count South/North orders with COUNTIF(), and retrieve product details using XLOOKUP() and VLOOKUP().',
    moduleId: 'excel_mod_04',
    weekNumber: 4,
    dueDate: '2026-12-24',
    maxMarks: 100,
    tasks: [
      'Use IF() to classify sales (>=10000 High Sales vs Low Sales)',
      'Use SUMIF() / SUMIFS() to calculate regional and product sales',
      'Use COUNTIF() / COUNTIFS() to count orders by region',
      'Use XLOOKUP() (and VLOOKUP/INDEX-MATCH) to retrieve product details by Order ID',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_03',
    title: 'Excel Assignment 3: Data Cleaning',
    instructions:
      'Download customer_data_cleaning_dirty.csv, remove duplicate Customer_ID records, inspect and handle blank Email/Total_Spend cells, fix inconsistent spacing and capitalization with TRIM/CLEAN/PROPER, and standardize Signup_Date and Currency formatting.',
    moduleId: 'excel_mod_05',
    weekNumber: 5,
    dueDate: '2026-12-28',
    maxMarks: 100,
    tasks: [
      'Remove duplicate records cleanly while preserving an untouched Raw_Data tab',
      'Handle blank cells (document or flag missing values)',
      'Correct inconsistent text using TRIM(), CLEAN(), and PROPER()/LOWER()',
      'Format dates to YYYY-MM-DD and numbers to Currency, plus add Data Validation',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_04',
    title: 'Excel Assignment 4: Sales Dashboard Project',
    instructions:
      'Download regional_sales_dashboard.csv, build Pivot Tables summarizing regional sales and top-selling products, add KPI cards, Bar/Line/Combo charts, and interactive Slicers on a Dashboard tab, and present five written business insights.',
    moduleId: 'excel_mod_08',
    weekNumber: 8,
    dueDate: '2027-01-04',
    maxMarks: 100,
    tasks: [
      'Create Pivot Tables analyzing regional sales and monthly trends',
      'Identify top-selling products and Revenue vs Target variance',
      'Create interactive charts (Bar, Line, Combo) connected to Slicers',
      'Design clean top KPI cards on a 3-tab workbook',
      'Present five concise, quantified business insights',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_05',
    title: 'Excel Assignment 5: Workbook Architecture, Tables & Cell References',
    instructions:
      'Download excel_sales_practice.csv, structure a formatted Excel Table (Ctrl+T), configure Currency, Date (YYYY-MM-DD), and Percentage number formats, and compute tax-adjusted revenue using both Relative and Absolute ($F$1) references.',
    moduleId: 'excel_mod_01',
    weekNumber: 1,
    dueDate: '2026-12-18',
    maxMarks: 100,
    tasks: [
      'Convert the raw CSV import into a named Excel Table (tbl_Sales)',
      'Apply Currency formatting to Sales and YYYY-MM-DD formatting to Order Date',
      'Store a 10% tax rate in cell K1 and reference it via absolute lock ($K$1)',
      'Freeze header panes and set clean print-ready column widths',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_06',
    title: 'Excel Assignment 6: Logical Rules with IF, IFS, AND/OR & IFERROR',
    instructions:
      'Use excel_sales_practice.csv to build automated deal-size tiers with IFS(), flag Priority North/Enterprise deals with IF(AND(...)), and guard unit-price division calculations against #DIV/0! with IFERROR().',
    moduleId: 'excel_mod_03',
    weekNumber: 3,
    dueDate: '2026-12-22',
    maxMarks: 100,
    tasks: [
      'Classify Sales into VIP (>=40000), High (>=10000), and Standard using IFS()',
      'Flag Priority orders where Region="North" AND Discount_Pct<=0.05 using IF(AND())',
      'Compute Unit Net Price safely wrapped in IFERROR(..., 0)',
      'Test edge cases in the Excel Simulator and upload your .xlsx workbook',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_07',
    title: 'Excel Assignment 7: Multi-Criteria SUMIFS, COUNTIFS & AVERAGEIFS',
    instructions:
      'Download employee_attendance_analysis.csv and build a department KPI matrix calculating Present days, Late counts, Total Hours Worked, and Average Overtime by Department using COUNTIFS(), SUMIFS(), and AVERAGEIFS().',
    moduleId: 'excel_mod_06',
    weekNumber: 6,
    dueDate: '2026-12-30',
    maxMarks: 100,
    tasks: [
      'Use COUNTIFS() to count Present vs. Absent records per Department',
      'Calculate total Hours_Worked per Department using SUMIF() / SUMIFS()',
      'Compute average Overtime_Hours for Present employees with AVERAGEIFS()',
      'Use comparison criteria (">0") to count employees with Late_Minutes > 0',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_08',
    title: 'Excel Assignment 8: Pivot Tables, Conditional Formatting & Slicers',
    instructions:
      'Using regional_sales_dashboard.csv, create a multi-Pivot analysis tab comparing Region x Category Revenue, add % of Grand Total calculations, apply Top-3 and Data Bar Conditional Formatting, and connect interactive Slicers.',
    moduleId: 'excel_mod_07',
    weekNumber: 7,
    dueDate: '2027-01-02',
    maxMarks: 100,
    tasks: [
      'Build a Pivot Table showing Revenue and Gross Margin across Region (Rows) and Category (Columns)',
      'Add a second Value column showing % of Grand Total Revenue',
      'Apply Conditional Formatting Color Scales or Data Bars to highlight top regions',
      'Attach a Month Slicer and Pivot Chart synced to your summary table',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_09',
    title: 'Excel Assignment 9: Inventory Stock Sheet & Custom Number Formatting',
    instructions:
      'Download inventory_stock_audit.csv, convert the dataset into a structured Excel Table (Ctrl+T) with a Total Row, format Unit_Cost and Stock_Value as Currency, Last_Restock_Date as YYYY-MM-DD, and compute insured stock valuation using an absolute tax/insurance cell reference ($L$1).',
    moduleId: 'excel_mod_01',
    weekNumber: 1,
    dueDate: '2026-12-19',
    maxMarks: 100,
    tasks: [
      'Format inventory_stock_audit.csv as a named Excel Table (tbl_Inventory)',
      'Apply Currency ($#,##0.00) to Unit_Cost and Date (YYYY-MM-DD) to Last_Restock_Date',
      'Compute Stock_Value = Stock_Qty * Unit_Cost and Insured_Value using an absolute $L$1 rate',
      'Enable the Excel Table Total Row and freeze the top header row',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_10',
    title: 'Excel Assignment 10: Monthly Expense Tracker & Variance Formulas',
    instructions:
      'Download monthly_department_expenses.csv and calculate Variance (=Actual_Spend - Planned_Budget), Total Planned & Actual Spend (=SUM), Average Variance (=AVERAGE), Peak Overspend (=MAX), Lowest Spend (=MIN), and % Share of Total Spend using absolute ($F$15) cell locks.',
    moduleId: 'excel_mod_02',
    weekNumber: 2,
    dueDate: '2026-12-21',
    maxMarks: 100,
    tasks: [
      'Compute Total Planned_Budget and Actual_Spend using =SUM()',
      'Calculate Variance and % Variance per line item without hardcoding values',
      'Find Average, Highest, and Lowest Actual_Spend with =AVERAGE(), =MAX(), and =MIN()',
      'Compute each expense row’s % Share of Total Spend using an absolute $ denominator',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_11',
    title: 'Excel Assignment 11: Inventory Reorder Alerts & Budget Threshold Logic',
    instructions:
      'Use inventory_stock_audit.csv to build automated inventory risk flags: classify Stock_Qty <= Reorder_Level as "Reorder Now" with IF(), build a 3-tier stock priority label with IFS() + OR(), and wrap Unit_Cost / Stock_Qty ratio checks inside IFERROR().',
    moduleId: 'excel_mod_03',
    weekNumber: 3,
    dueDate: '2026-12-23',
    maxMarks: 100,
    tasks: [
      'Write =IF(E2<=F2, "Reorder Now", "Healthy") to flag low-stock SKUs',
      'Use IFS() and AND()/OR() to tag Critical (Tier-1 AND below reorder), Watch, and Normal SKUs',
      'Calculate Stock Deficit = MAX(0, Reorder_Level - Stock_Qty) cleanly',
      'Guard division formulas against #DIV/0! using IFERROR(..., 0)',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_12',
    title: 'Excel Assignment 12: Cross-Sheet SKU Pricing Lookup (XLOOKUP & INDEX/MATCH)',
    instructions:
      'Using excel_sales_practice.csv and inventory_stock_audit.csv, build a 2-tab workbook where Orders pull Warehouse and Unit_Cost from Inventory_Master using XLOOKUP() with fallback text, and verify bidirectional lookup using INDEX + MATCH.',
    moduleId: 'excel_mod_04',
    weekNumber: 4,
    dueDate: '2026-12-25',
    maxMarks: 100,
    tasks: [
      'Create a separate Inventory_Master sheet indexed by Product_Name',
      'Pull Unit_Cost and Warehouse into Sales rows using XLOOKUP(..., "Not Cataloged")',
      'Replicate the exact lookup using INDEX(..., MATCH(..., 0)) for compatibility',
      'Compute Gross Margin per order and flag missing SKUs cleanly',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_13',
    title: 'Excel Assignment 13: Text Parsing (LEFT, RIGHT, MID) & Date Hygiene',
    instructions:
      'Download customer_data_cleaning_dirty.csv, separate First_Name and Last_Name using Text to Columns or LEFT/FIND/MID formulas, extract Email domains, standardize inconsistent Signup_Date formats, and apply Data Validation dropdowns on Segment.',
    moduleId: 'excel_mod_05',
    weekNumber: 5,
    dueDate: '2026-12-29',
    maxMarks: 100,
    tasks: [
      'Clean Full_Name whitespace/casing with =PROPER(TRIM(CLEAN(...)))',
      'Split cleaned Full_Name into First_Name and Last_Name columns dynamically',
      'Extract Email domain after "@" using RIGHT(), LEN(), and FIND()',
      'Add a Data Validation dropdown list (Enterprise, Corporate, SMB, Consumer) to Segment',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_14',
    title: 'Excel Assignment 14: Budget Variance Summary with SUMIFS & AVERAGEIFS',
    instructions:
      'Use monthly_department_expenses.csv to build a Department x Status summary table computing Approved vs. Review spend using SUMIFS(), over-budget item counts using COUNTIFS(), average spend per department using AVERAGEIFS(), and wildcard Cloud spend ("*Cloud*").',
    moduleId: 'excel_mod_06',
    weekNumber: 6,
    dueDate: '2027-01-01',
    maxMarks: 100,
    tasks: [
      'Compute Total Actual_Spend per Department & Approval_Status with SUMIFS()',
      'Count Review-flagged items by Department using COUNTIFS()',
      'Calculate Average Actual_Spend per Department using AVERAGEIFS()',
      'Use wildcard criteria ("*Cloud*") inside SUMIF() to quantify total Cloud spend',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_15',
    title: 'Excel Assignment 15: Workforce Attendance Pivot Report & Top-N Formatting',
    instructions:
      'Download employee_attendance_analysis.csv, build Pivot Tables summarizing Hours_Worked and Overtime_Hours by Department and Status, apply Icon Set / Color Scale Conditional Formatting to Late_Minutes, and connect a Department Slicer.',
    moduleId: 'excel_mod_07',
    weekNumber: 7,
    dueDate: '2027-01-03',
    maxMarks: 100,
    tasks: [
      'Create a Pivot Table showing Headcount Status (Present, Absent, Leave) by Department',
      'Summarize Total Hours_Worked and Overtime_Hours with % of Column Total',
      'Highlight Late_Minutes > 0 using Conditional Formatting rules',
      'Insert a Clustered Bar Pivot Chart paired with an interactive Department Slicer',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'excel_asgn_16',
    title: 'Excel Assignment 16: Department Budget vs. Actual Executive Dashboard',
    instructions:
      'Using monthly_department_expenses.csv, design a 3-tab executive workbook (Raw_Expenses, Pivot_Engine, Exec_Dashboard) featuring 4 dynamic KPI cards, a Planned vs. Actual Clustered Column chart, a Monthly Spend Trend line, Slicers, and 5 cost-optimization recommendations.',
    moduleId: 'excel_mod_08',
    weekNumber: 8,
    dueDate: '2027-01-06',
    maxMarks: 120,
    tasks: [
      'Build 4 top KPI cards (Planned Budget, Actual Spend, Net Variance, % Overrun)',
      'Create a Department Planned vs. Actual Combo/Clustered Bar chart',
      'Add a Month trend line and wire Department & Approval_Status Slicers to all charts',
      'Write 5 quantified cost-governance insights directly on the Dashboard tab',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
];

export const EXCEL_COURSE_ASSIGNMENT_FILES: Omit<AssignmentFile, 'createdAt'>[] = [
  {
    id: 'excel_af_01',
    assignmentId: 'excel_asgn_01',
    title: 'Excel Sales Practice Dataset (CSV)',
    fileName: 'excel_sales_practice.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-course-sales-sample',
    fileSize: 820,
    isPublished: true,
  },
  {
    id: 'excel_af_02',
    assignmentId: 'excel_asgn_02',
    title: 'Excel Sales Practice Dataset (CSV)',
    fileName: 'excel_sales_practice.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-course-sales-sample',
    fileSize: 820,
    isPublished: true,
  },
  {
    id: 'excel_af_03',
    assignmentId: 'excel_asgn_03',
    title: 'Dirty Customer Cleaning Dataset (CSV)',
    fileName: 'customer_data_cleaning_dirty.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-customer-dirty',
    fileSize: 740,
    isPublished: true,
  },
  {
    id: 'excel_af_04',
    assignmentId: 'excel_asgn_04',
    title: 'Regional Sales Dashboard Dataset (CSV)',
    fileName: 'regional_sales_dashboard.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-regional-dashboard',
    fileSize: 960,
    isPublished: true,
  },
  {
    id: 'excel_af_05',
    assignmentId: 'excel_asgn_05',
    title: 'Excel Sales Practice Dataset (CSV)',
    fileName: 'excel_sales_practice.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-course-sales-sample',
    fileSize: 820,
    isPublished: true,
  },
  {
    id: 'excel_af_06',
    assignmentId: 'excel_asgn_06',
    title: 'Excel Formula Reference Guide (.txt)',
    fileName: 'excel_analyst_formula_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/excel-course-cheatsheet',
    fileSize: 1240,
    isPublished: true,
  },
  {
    id: 'excel_af_07',
    assignmentId: 'excel_asgn_07',
    title: 'Employee Attendance Analysis Dataset (CSV)',
    fileName: 'employee_attendance_analysis.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-employee-attendance',
    fileSize: 790,
    isPublished: true,
  },
  {
    id: 'excel_af_08',
    assignmentId: 'excel_asgn_08',
    title: 'Regional Sales Dashboard Dataset (CSV)',
    fileName: 'regional_sales_dashboard.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-regional-dashboard',
    fileSize: 960,
    isPublished: true,
  },
  {
    id: 'excel_af_09',
    assignmentId: 'excel_asgn_09',
    title: 'Inventory Stock Audit Dataset (CSV)',
    fileName: 'inventory_stock_audit.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-inventory-stock',
    fileSize: 780,
    isPublished: true,
  },
  {
    id: 'excel_af_10',
    assignmentId: 'excel_asgn_10',
    title: 'Monthly Department Expenses Dataset (CSV)',
    fileName: 'monthly_department_expenses.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-monthly-expenses',
    fileSize: 890,
    isPublished: true,
  },
  {
    id: 'excel_af_11',
    assignmentId: 'excel_asgn_11',
    title: 'Inventory Stock Audit Dataset (CSV)',
    fileName: 'inventory_stock_audit.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-inventory-stock',
    fileSize: 780,
    isPublished: true,
  },
  {
    id: 'excel_af_12',
    assignmentId: 'excel_asgn_12',
    title: 'Excel Sales Practice Dataset (CSV)',
    fileName: 'excel_sales_practice.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-course-sales-sample',
    fileSize: 820,
    isPublished: true,
  },
  {
    id: 'excel_af_13',
    assignmentId: 'excel_asgn_13',
    title: 'Dirty Customer Cleaning Dataset (CSV)',
    fileName: 'customer_data_cleaning_dirty.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-customer-dirty',
    fileSize: 740,
    isPublished: true,
  },
  {
    id: 'excel_af_14',
    assignmentId: 'excel_asgn_14',
    title: 'Monthly Department Expenses Dataset (CSV)',
    fileName: 'monthly_department_expenses.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-monthly-expenses',
    fileSize: 890,
    isPublished: true,
  },
  {
    id: 'excel_af_15',
    assignmentId: 'excel_asgn_15',
    title: 'Employee Attendance Analysis Dataset (CSV)',
    fileName: 'employee_attendance_analysis.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-employee-attendance',
    fileSize: 790,
    isPublished: true,
  },
  {
    id: 'excel_af_16',
    assignmentId: 'excel_asgn_16',
    title: 'Monthly Department Expenses Dataset (CSV)',
    fileName: 'monthly_department_expenses.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/excel-monthly-expenses',
    fileSize: 890,
    isPublished: true,
  },
];

export const EXCEL_COURSE_PROJECTS: Omit<Project, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'proj_excel_01_sales_performance',
    title: 'Excel Project 1: Sales Performance Analysis',
    description:
      'Analyze transaction-level sales using SUMIFS, COUNTIFS, AVERAGEIFS, IF tiers, and XLOOKUP pricing validation to pinpoint top products and seasonal peaks.',
    tools: ['Excel'],
    deliverables: [
      'Structured Excel workbook (.xlsx) with formulas and summary tab',
      'Regional & Product performance table',
      '3 key findings memo (.pdf or workbook notes)',
    ],
    datasetUrl: '/api/datasets/excel-course-sales-sample',
    datasetName: 'excel_sales_practice.csv',
    dueDate: '2027-01-08',
    maxMarks: 100,
    isPublished: true,
  },
  {
    id: 'proj_excel_02_employee_attendance',
    title: 'Excel Project 2: Employee Attendance Analysis',
    description:
      'Audit workforce attendance logs across Analytics, Sales, Operations, and Engineering using COUNTIFS, SUMIFS, IF late/overtime flags, and department Pivot Tables.',
    tools: ['Excel'],
    deliverables: [
      'Cleaned attendance tracker (.xlsx) with Attendance % and Overtime formulas',
      'Department attendance Pivot Table & Conditional Formatting alerts',
    ],
    datasetUrl: '/api/datasets/excel-employee-attendance',
    datasetName: 'employee_attendance_analysis.csv',
    dueDate: '2027-01-12',
    maxMarks: 100,
    isPublished: true,
  },
  {
    id: 'proj_excel_03_customer_cleaning',
    title: 'Excel Project 3: Customer Data Cleaning',
    description:
      'Clean a noisy CRM export containing duplicate accounts, extra spaces, inconsistent casing, missing emails/spend values, and mixed date formats into an analysis-ready master sheet.',
    tools: ['Excel'],
    deliverables: [
      '2-tab workbook (.xlsx): 01_Raw_Data and 02_Cleaned_Master',
      'Data Validation rules & written Data Hygiene Audit log',
    ],
    datasetUrl: '/api/datasets/excel-customer-dirty',
    datasetName: 'customer_data_cleaning_dirty.csv',
    dueDate: '2027-01-16',
    maxMarks: 100,
    isPublished: true,
  },
  {
    id: 'proj_excel_04_regional_dashboard',
    title: 'Excel Project 4: Regional Sales Dashboard',
    description:
      'Design a complete interactive Executive Sales Dashboard featuring Revenue vs. Target variance, KPI cards, Line + Bar + Combo charts, Slicers, and 5 strategic business insights.',
    tools: ['Excel'],
    deliverables: [
      '3-tab interactive dashboard workbook (.xlsx)',
      'Exported Dashboard PDF snapshot with 5 Business Insights',
    ],
    datasetUrl: '/api/datasets/excel-regional-dashboard',
    datasetName: 'regional_sales_dashboard.csv',
    dueDate: '2027-01-20',
    maxMarks: 120,
    isPublished: true,
  },
];

export function getAssignmentIdForExcelModule(moduleId: string): string {
  const mod = EXCEL_COURSE_MODULES.find((m) => m.id === moduleId);
  return mod?.linkedAssignmentId || 'excel_asgn_01';
}

export function getQuizIdForExcelModule(moduleId: string): string {
  const mod = EXCEL_COURSE_MODULES.find((m) => m.id === moduleId);
  return mod?.linkedQuizId || 'excel_quiz_01';
}
