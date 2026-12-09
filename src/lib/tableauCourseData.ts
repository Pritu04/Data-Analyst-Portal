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

export const TABLEAU_COURSE_PROGRAM_ID = 'prog_tableau_course_2026';

export type TableauSectionKey =
  | 'Tableau Foundations'
  | 'Visual Analytics'
  | 'Calculations & LODs'
  | 'Dashboards & Stories';

export interface TableauCourseModuleSpec
  extends Omit<SyllabusModule, 'createdAt' | 'updatedAt'> {
  sectionName: TableauSectionKey;
  linkedAssignmentId: string;
  linkedQuizId: string;
  sampleDatasetSlug: string;
  sampleDatasetName: string;
}

export const TABLEAU_COURSE_MODULES: TableauCourseModuleSpec[] = [
  {
    id: 'tab_mod_01',
    programId: TABLEAU_COURSE_PROGRAM_ID,
    weekNumber: 1,
    orderIndex: 1,
    sectionName: 'Tableau Foundations',
    title: 'Module 1: Tableau Workspace, Blue vs. Green Pills & Data Connections',
    description:
      'Connect CSV and warehouse sources, master the Live vs. Extract (.hyper) trade-off, and understand Blue Discrete Dimensions vs. Green Continuous Measures on Columns and Rows shelves.',
    objectives: [
      'Differentiate Blue (Discrete headers) vs. Green (Continuous axes) pills cleanly',
      'Compare Dimensions (categorical slices) vs. Measures (aggregatable numeric metrics)',
      'Choose Live database connections vs. in-memory Hyper Extracts (.twbx)',
      'Clean field data types, geographic roles, and aliases inside the Data Source tab',
    ],
    practicalExercise:
      'Open the Tableau Shelf Studio, drag Discrete Dimensions onto Columns and Continuous SUM(Sales) onto Rows, and switch Marks to observe how Blue vs. Green changes axes vs. headers.',
    isPublished: true,
    linkedAssignmentId: 'tab_asgn_05',
    linkedQuizId: 'tab_quiz_01',
    sampleDatasetSlug: 'tableau-superstore-sales',
    sampleDatasetName: 'tableau_superstore_analytics.csv',
  },
  {
    id: 'tab_mod_02',
    programId: TABLEAU_COURSE_PROGRAM_ID,
    weekNumber: 2,
    orderIndex: 2,
    sectionName: 'Tableau Foundations',
    title: 'Module 2: Joins, Relationships (Noodles), Unions & Data Blending',
    description:
      'Combine multi-table analytical datasets safely using Tableau Logical Layer Relationships (Noodles), Physical Joins, Wildcard Unions, and secondary Data Blending.',
    objectives: [
      'Explain Tableau Logical Relationships (Noodles) vs. Physical INNER/LEFT Joins',
      'Prevent duplicate row inflation across mismatched table granularities',
      'Stack monthly CSV exports automatically using Wildcard Unions',
      'Configure primary/secondary linking keys when Data Blending disparate sources',
    ],
    practicalExercise:
      'Inspect the Superstore grain (Order_ID × Category) and test filtering Region + Category in the Shelf Studio to verify aggregate Sales and Profit never double-count.',
    isPublished: true,
    linkedAssignmentId: 'tab_asgn_01',
    linkedQuizId: 'tab_quiz_02',
    sampleDatasetSlug: 'tableau-superstore-sales',
    sampleDatasetName: 'tableau_superstore_analytics.csv',
  },
  {
    id: 'tab_mod_03',
    programId: TABLEAU_COURSE_PROGRAM_ID,
    weekNumber: 3,
    orderIndex: 3,
    sectionName: 'Visual Analytics',
    title: 'Module 3: Core Charts, Dual-Axis Combo Views & Marks Card Mastery',
    description:
      'Build sorted horizontal bars, continuous monthly line trends, dual-axis Sales vs. Profit Ratio charts, scatter plots, and treemaps with purposeful Color, Size, and Tooltip encodings.',
    objectives: [
      'Select optimal visual encodings (Bar for comparisons, Line for time, Scatter for 2 measures)',
      'Build synchronized Dual-Axis charts combining Sales bars and Profit Ratio lines',
      'Configure the Marks Card (Color, Size, Label, Detail, Tooltip) cleanly',
      'Use diverging color palettes on Profit to spotlight money-losing Sub-Categories',
    ],
    practicalExercise:
      'Plot Sub_Category by SUM(Sales) and SUM(Profit) in the Shelf Studio to spot why Tables (-$550 profit) and Bookcases (-$180 profit) underperform despite strong revenue.',
    isPublished: true,
    linkedAssignmentId: 'tab_asgn_06',
    linkedQuizId: 'tab_quiz_03',
    sampleDatasetSlug: 'tableau-superstore-sales',
    sampleDatasetName: 'tableau_superstore_analytics.csv',
  },
  {
    id: 'tab_mod_04',
    programId: TABLEAU_COURSE_PROGRAM_ID,
    weekNumber: 4,
    orderIndex: 4,
    sectionName: 'Visual Analytics',
    title: 'Module 4: Sorting, Groups, Sets, Filters & Order of Operations',
    description:
      'Master Tableau Filter Pipeline Order of Operations (Extract -> Data Source -> Context -> Dimension -> Measure -> Table Calc), Combined Sets, and Dynamic Top-N filtering.',
    objectives: [
      'Trace Tableau’s 6-stage Filter Order of Operations accurately',
      'Promote Dimension Filters to Context Filters so Top-N and FIXED LODs respect slices',
      'Create Dynamic Top-N Sets and In/Out customer comparisons',
      'Group noisy sub-categories into clean executive product buckets',
    ],
    practicalExercise:
      'Adjust the Top-N Parameter slider in the Calculations & LOD Studio and compare Context-filtered vs. global rankings across Regions.',
    isPublished: true,
    linkedAssignmentId: 'tab_asgn_02',
    linkedQuizId: 'tab_quiz_04',
    sampleDatasetSlug: 'tableau-cheatsheet',
    sampleDatasetName: 'tableau_calculations_and_lod_reference.txt',
  },
  {
    id: 'tab_mod_05',
    programId: TABLEAU_COURSE_PROGRAM_ID,
    weekNumber: 5,
    orderIndex: 5,
    sectionName: 'Calculations & LODs',
    title: 'Module 5: Calculated Fields, Row vs. Aggregate Logic & Quick Table Calcs',
    description:
      'Write bug-free Row-Level IF/ELSE classifications vs. Aggregate Profit Ratio formulas, avoiding "Cannot mix aggregate and non-aggregate" errors, plus Running Totals and YoY Table Calcs.',
    objectives: [
      'Contrast Row-Level SUM([Profit]/[Sales]) bugs vs. Aggregate SUM([Profit])/SUM([Sales])',
      'Build Discount Risk flags using IF/ELSEIF/END string & numeric logic',
      'Apply Running Total, Percent of Total, and Period Growth Quick Table Calculations',
      'Configure Compute Using (Table Across, Table Down, Specific Dimensions) reliably',
    ],
    practicalExercise:
      'Evaluate Profit Ratio = SUM([Profit]) / SUM([Sales]) and RUNNING_SUM(SUM([Sales])) inside the Calculations & LOD Studio across the 14 Superstore rows.',
    isPublished: true,
    linkedAssignmentId: 'tab_asgn_07',
    linkedQuizId: 'tab_quiz_05',
    sampleDatasetSlug: 'tableau-cheatsheet',
    sampleDatasetName: 'tableau_calculations_and_lod_reference.txt',
  },
  {
    id: 'tab_mod_06',
    programId: TABLEAU_COURSE_PROGRAM_ID,
    weekNumber: 6,
    orderIndex: 6,
    sectionName: 'Calculations & LODs',
    title: 'Module 6: Level of Detail (LOD) Expressions: FIXED, INCLUDE & EXCLUDE',
    description:
      'Control analytical granularity independently of worksheet visualizations using {FIXED}, {INCLUDE}, and {EXCLUDE} LOD expressions for Cohort LTV, Regional Share, and Benchmark comparisons.',
    objectives: [
      'Write {FIXED [Dimension] : AGG([Measure])} expressions for stable benchmarks',
      'Distinguish FIXED (runs before Dimension filters) from INCLUDE and EXCLUDE',
      'Use LODs to compute Regional Share % and Category Average Profit benchmarks',
      'Apply Context Filters cleanly whenever a Dimension filter must constrain FIXED',
    ],
    practicalExercise:
      'Test {FIXED [Region] : SUM([Sales])} and {FIXED [Category] : AVG([Profit])} in the LOD Evaluator Studio and see how granularity shifts from row-level to Region-level.',
    isPublished: true,
    linkedAssignmentId: 'tab_asgn_03',
    linkedQuizId: 'tab_quiz_06',
    sampleDatasetSlug: 'tableau-superstore-sales',
    sampleDatasetName: 'tableau_superstore_analytics.csv',
  },
  {
    id: 'tab_mod_07',
    programId: TABLEAU_COURSE_PROGRAM_ID,
    weekNumber: 7,
    orderIndex: 7,
    sectionName: 'Dashboards & Stories',
    title: 'Module 7: Dynamic Parameters, Sets & What-If Scenario Controls',
    description:
      'Empower executives with interactive KPI metric switchers, dynamic Top-N sliders, and What-If Discount Cap margin simulators driven by Tableau Parameters.',
    objectives: [
      'Create Integer, Float, and String Parameters with controlled allowable lists',
      'Wire a Metric Switcher Calculated Field to let users toggle Sales vs. Profit',
      'Build a What-If Discount Cap simulator showing margin recovery impact',
      'Connect Set Actions for asymmetrical drill-down on clicked categories',
    ],
    practicalExercise:
      'Drag the What-If Max Discount Cap slider in the Dashboard & Story Studio from 40% down to 15% and measure how much negative profit is eliminated across Texas and Pennsylvania.',
    isPublished: true,
    linkedAssignmentId: 'tab_asgn_08',
    linkedQuizId: 'tab_quiz_07',
    sampleDatasetSlug: 'tableau-superstore-sales',
    sampleDatasetName: 'tableau_superstore_analytics.csv',
  },
  {
    id: 'tab_mod_08',
    programId: TABLEAU_COURSE_PROGRAM_ID,
    weekNumber: 8,
    orderIndex: 8,
    sectionName: 'Dashboards & Stories',
    title: 'Module 8: Executive Dashboard Architecture, Actions & Tableau Stories',
    description:
      'Design responsive F-pattern executive dashboards using Tiled Containers, Filter/Highlight/URL Actions, Viz-in-Tooltip, Performance Recording, and narrative Tableau Story points.',
    objectives: [
      'Structure dashboards using Horizontal/Vertical Layout Containers and BAN KPI headers',
      'Wire interactive Filter and Highlight Dashboard Actions across sheets',
      'Embed supporting detail with Viz-in-Tooltip without cluttering canvases',
      'Sequence multi-point Tableau Stories to present recommendations to leadership',
    ],
    practicalExercise:
      'Explore the 2-Point Tableau Story Preview in the Studio: click Regions to cross-filter KPIs, then step from Regional Margin Overview to the Discount Leakage Audit.',
    isPublished: true,
    linkedAssignmentId: 'tab_asgn_04',
    linkedQuizId: 'tab_quiz_08',
    sampleDatasetSlug: 'tableau-superstore-sales',
    sampleDatasetName: 'tableau_superstore_analytics.csv',
  },
];

export const TABLEAU_COURSE_LESSONS: Omit<Lesson, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'tab_les_01',
    moduleId: 'tab_mod_01',
    weekNumber: 1,
    orderIndex: 1,
    title: 'Blue Discrete vs. Green Continuous Pills Explained',
    summary:
      'Understand Tableau’s visual grammar: how Blue pills draw categorical headers and Green pills draw continuous numeric axes.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Dimensions & Measures vs. Blue & Green
Beginners confuse **Dimensions vs. Measures** with **Blue vs. Green**:
- **Dimension vs. Measure** defines *what* a field represents (categorical label vs. numeric quantity).
- **Blue (Discrete) vs. Green (Continuous)** defines *how* Tableau draws it on a worksheet:
  - **Blue Pill:** Creates distinct categorical headers or panes (\`Region\`, \`Category\`, \`Segment\`).
  - **Green Pill:** Creates a continuous unbroken axis (\`SUM(Sales)\`, \`SUM(Profit)\`, continuous \`MONTH(Order_Date)\`).

## 2. Live vs. Hyper Extract (.twbx)
- **Live Connection:** Queries Snowflake/Postgres directly (best for minute-by-minute operational monitors).
- **Tableau Hyper Extract (.twbx):** Packages compressed columnar data locally for sub-second dashboard rendering and portable portfolio sharing.`,
  },
  {
    id: 'tab_les_02',
    moduleId: 'tab_mod_01',
    weekNumber: 1,
    orderIndex: 2,
    title: 'Shelves, Marks Card & Data Preparation Basics',
    summary:
      'Configure Columns, Rows, Filters, Pages, and Marks encodings cleanly inside Tableau Desktop or Public.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 25,
    isPublished: true,
    content: `## 1. Anatomy of a Tableau Worksheet
- **Columns Shelf:** Controls horizontal headers or X-axis metrics.
- **Rows Shelf:** Controls vertical headers or Y-axis metrics.
- **Marks Card:** Controls \`Color\`, \`Size\`, \`Label\`, \`Detail\`, and \`Tooltip\`—the secret to encoding 3–4 insights cleanly without chart clutter.

## 2. Clean Data Source Tab Habits
Rename cryptic warehouse columns (\`cust_seg_cd\` -> \`Segment\`), assign \`Geographic Role -> State/Province\` to enable instant filled maps, and hide unused ID columns before building sheets.`,
  },
  {
    id: 'tab_les_03',
    moduleId: 'tab_mod_02',
    weekNumber: 2,
    orderIndex: 1,
    title: 'Logical Relationships (Noodles) vs. Physical Joins',
    summary:
      'Use Tableau’s Logical Layer Noodles to preserve multi-grain Fact/Target metrics without duplicate row inflation.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Why Tableau Introduced Relationships (Noodles)
In classic Physical Joins, joining daily \`Orders\` to monthly \`Regional_Targets\` repeats every monthly target across dozens of order rows, inflating \`SUM(Target)\`.
- **Relationships (Flexible Noodles):** Keep tables separate at their native grain and only combine them dynamically at the level of detail required by each worksheet!

## 2. When Physical Joins Still Apply
Double-click a logical table to open the Physical Layer whenever you intentionally need row-level filtering or custom SQL staging.`,
  },
  {
    id: 'tab_les_04',
    moduleId: 'tab_mod_02',
    weekNumber: 2,
    orderIndex: 2,
    title: 'Wildcard Unions & Secondary Data Blending',
    summary:
      'Stack monthly CSV extracts automatically with Unions and link incompatible sources cleanly via Data Blending.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 25,
    isPublished: true,
    content: `## 1. Wildcard Unions
Have \`sales_2026_01.csv\`, \`sales_2026_02.csv\`, and \`sales_2026_03.csv\`? Use a **Wildcard Union** (\`sales_2026_*.csv\`) so Tableau appends new months automatically with a generated \`Table Name\` column.

## 2. Data Blending (Left-Aggregated Link)
When uniting two separate published data sources (e.g., Snowflake Sales + Excel Budget), Data Blending aggregates the secondary source first and links on orange chain icons—always prefer Relationships/Joins first when sources reside in the same workbook.`,
  },
  {
    id: 'tab_les_05',
    moduleId: 'tab_mod_03',
    weekNumber: 3,
    orderIndex: 1,
    title: 'High-Impact Executive Charts & Marks Encodings',
    summary:
      'Choose Bar, Line, Scatter, and Treemap visuals intentionally and apply diverging Profit color scales.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Chart Selection Discipline
- **Sorted Horizontal Bar:** Best for comparing \`Sub_Category\` Sales or Profit cleanly (labels read left-to-right without tilted text).
- **Line Chart:** Best for continuous \`Order_Date\` trend trajectories.
- **Scatter Plot:** Best for spotting correlations and outliers across two Green Measures (\`Discount\` vs. \`Profit\`).

## 2. Diverging Color Encoding
Put \`SUM(Profit)\` on Color with an **Orange–Blue Diverging** palette centered at \`0\`. Negative-profit sub-categories like \`Tables\` instantly jump off the canvas.`,
  },
  {
    id: 'tab_les_06',
    moduleId: 'tab_mod_03',
    weekNumber: 3,
    orderIndex: 2,
    title: 'Dual-Axis Combo Charts & Reference Lines',
    summary:
      'Overlay Revenue Bars with Profit Ratio Lines using synchronized Dual-Axis shelves and executive target benchmarks.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Building a Clean Dual-Axis Visual
1. Drag \`SUM(Sales)\` and \`[Profit Ratio]\` onto \`Rows\`.
2. Right-click the second pill and select **Dual Axis**.
3. Use independent Marks cards: render \`SUM(Sales)\` as soft slate Bars and \`[Profit Ratio]\` as a crisp Line.
4. Always verify whether axes share units—**Synchronize Axis** only when both measures use the same unit (e.g., \`Actual $\` vs. \`Budget $\`).

## 2. Analytics Pane Benchmarks
Drag an **Average Line** or **Reference Band** from the Analytics Pane to frame whether regions clear your 20% target margin.`,
  },
  {
    id: 'tab_les_07',
    moduleId: 'tab_mod_04',
    weekNumber: 4,
    orderIndex: 1,
    title: 'Tableau Order of Operations & Context Filters',
    summary:
      'Master why Top-N filters and FIXED LODs ignore regular Dimension filters unless promoted to Context.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Tableau’s 6-Stage Filter Pipeline
Tableau evaluates filters and calculations strictly from top to bottom:
1. **Extract Filters**
2. **Data Source Filters**
3. **Context Filters** (grey pills!)
4. **Top-N / Conditional Sets & \`{FIXED}\` LODs**
5. **Dimension Filters** (blue pills!)
6. **Measure Filters & Table Calculations**

## 2. The Classic Top-N Bug
Want **Top 3 Products *inside West Region***? Because Top-N evaluates **before** regular Dimension Filters, filtering \`Region = West\` as a blue pill filters *after* finding global Top 3! Right-click \`Region\` -> **Add to Context** (turns grey) so \`West\` runs first.`,
  },
  {
    id: 'tab_les_08',
    moduleId: 'tab_mod_04',
    weekNumber: 4,
    orderIndex: 2,
    title: 'Dynamic Sets, Hierarchies & Groups',
    summary:
      'Create interactive In/Out Sets, drillable Category hierarchies, and custom regional groupings.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 25,
    isPublished: true,
    content: `## 1. Hierarchies for Self-Service Drill-Down
Drag \`Sub_Category\` onto \`Category\` in the Data pane to build a **Product Hierarchy**. Users can click the \`+\` icon right on the axis to drill from high-level Category down to Sub-Category.

## 2. Sets vs. Groups
- **Groups:** Static manual consolidation (e.g., merging \`Copiers\` + \`Machines\` into \`Heavy Hardware\`).
- **Sets:** Dynamic boolean subsets (\`IN / OUT\`) driven by conditions like \`SUM([Profit]) > 500\` that update automatically as new orders arrive.`,
  },
  {
    id: 'tab_les_09',
    moduleId: 'tab_mod_05',
    weekNumber: 5,
    orderIndex: 1,
    title: 'Row-Level vs. Aggregate Calculated Fields',
    summary:
      'Avoid weighted average traps by aggregating Profit Ratio properly and classifying discount risk tiers.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Row-Level vs. Aggregate Rules
- **Wrong (Row-Level):** \`[Profit] / [Sales]\` -> When aggregated with \`AVG()\`, small $10 orders count as heavily as $5,400 Copiers!
- **Correct (Aggregate):** \`SUM([Profit]) / SUM([Sales])\` -> Weighted accurately by total dollars at any drill-down level.

## 2. Discount Risk Classification
\`\`\`tableau
IF [Discount] >= 0.25 THEN "High Discount Risk"
ELSEIF [Discount] > 0 THEN "Moderate Discount"
ELSE "Full Price"
END
\`\`\``,
  },
  {
    id: 'tab_les_10',
    moduleId: 'tab_mod_05',
    weekNumber: 5,
    orderIndex: 2,
    title: 'Quick Table Calculations & Compute Using Addressing',
    summary:
      'Compute Running Totals, Percent of Total, and Period-over-Period Growth directly on worksheet results.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Table Calculations Operate on the Viz Cache
Unlike row-level formulas, **Table Calculations** (\`RUNNING_SUM\`, \`WINDOW_AVG\`, \`RANK\`, \`LOOKUP\`) run last on the aggregated marks currently displayed on screen.

## 2. Partitioning vs. Addressing (Compute Using)
- **Compute Using -> Table (Across):** Accumulates left to right across months.
- **Compute Using -> Pane (Down):** Resets the running total inside every \`Region\` or \`Category\` pane!`,
  },
  {
    id: 'tab_les_11',
    moduleId: 'tab_mod_06',
    weekNumber: 6,
    orderIndex: 1,
    title: 'Mastering {FIXED}, {INCLUDE} & {EXCLUDE} LOD Expressions',
    summary:
      'Compute regional totals, customer first-order dates, and category benchmarks independent of view granularity.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. LOD Expression Syntax
\`{ FIXED | INCLUDE | EXCLUDE [Dimension1], [Dimension2] : AGGREGATE([Measure]) }\`
- **\`{FIXED [Region] : SUM([Sales])}\`:** Always aggregates strictly at Region level regardless of whether \`Sub_Category\` is on screen.
- **\`{INCLUDE [Customer] : SUM([Sales])}\`:** Computes Customer LTV *even if Customer isn't in the view*, letting you show \`AVG(Customer LTV)\` by Region!
- **\`{EXCLUDE [Sub_Category] : AVG([Profit])}\`:** Strips \`Sub_Category\` temporarily to compare a Sub-Category against its parent Category average.`,
  },
  {
    id: 'tab_les_12',
    moduleId: 'tab_mod_06',
    weekNumber: 6,
    orderIndex: 2,
    title: 'Real-World LOD Patterns: Cohort Acquisition & % of Regional Share',
    summary:
      'Apply FIXED LODs for first purchase date cohorts and clean share-of-parent KPIs that survive sub-category filtering.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Customer Cohort Acquisition Date
\`\`\`tableau
{ FIXED [Customer ID] : MIN([Order Date]) }
\`\`\`
Returns every customer's exact first order date across all rows—enabling multi-year retention heatmaps in two drags.

## 2. Resilient Share of Total
When a user filters out \`Furniture\`, Table Calc \`% of Total\` recalculates on remaining categories, whereas:
\`\`\`tableau
SUM([Sales]) / SUM({ FIXED : SUM([Sales]) })
\`\`\`
continues comparing against total company revenue (unless filtered by a Context Filter).`,
  },
  {
    id: 'tab_les_13',
    moduleId: 'tab_mod_07',
    weekNumber: 7,
    orderIndex: 1,
    title: 'Interactive Parameters & Dynamic Metric Switchers',
    summary:
      'Build user-controlled KPI dropdowns, Top-N sliders, and What-If sensitivity models using Tableau Parameters.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Two-Step Parameter Workflow
A Parameter does nothing alone until referenced inside a **Calculated Field**, **Filter**, or **Reference Line**:
1. Create Parameter \`[Select KPI]\` with String values \`"Sales"\`, \`"Profit"\`, \`"Quantity"\`.
2. Create Calculated Field \`[Dynamic Measure]\`:
\`\`\`tableau
CASE [Select KPI]
  WHEN "Sales" THEN SUM([Sales])
  WHEN "Profit" THEN SUM([Profit])
  WHEN "Quantity" THEN SUM([Quantity])
END
\`\`\``,
  },
  {
    id: 'tab_les_14',
    moduleId: 'tab_mod_07',
    weekNumber: 7,
    orderIndex: 2,
    title: 'What-If Discount Simulation & Parameter Actions',
    summary:
      'Model profit margin recovery under alternative pricing rules and wire click-to-update Parameter Actions.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Pricing What-If Margin Simulator
Let commercial leaders test capping maximum discounts with a Float Parameter \`[Max Discount Cap]\`:
\`\`\`tableau
IF [Discount] > [Max Discount Cap]
  THEN [Profit] + [Sales] * ([Discount] - [Max Discount Cap])
ELSE [Profit]
END
\`\`\`
In Superstore, capping discounts at 15% immediately flips unprofitable \`Tables\` and \`Bookcases\` back toward healthy margin!`,
  },
  {
    id: 'tab_les_15',
    moduleId: 'tab_mod_08',
    weekNumber: 8,
    orderIndex: 1,
    title: 'Executive Dashboard Layout, Containers & Filter Actions',
    summary:
      'Assemble clean F-pattern KPI dashboards using Tiled Containers, BAN headers, Filter Actions, and Viz-in-Tooltip.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. F-Pattern Executive Layout
Stakeholders scan top-left to bottom-right:
- **Top Strip:** 3–4 Big Angry Numbers (BAN KPI cards: \`Total Sales\`, \`Total Profit\`, \`Profit Ratio %\`, \`Avg Discount\`).
- **Middle Row:** Primary trend or Regional comparison + Margin risk breakdown.
- **Right/Top Strip:** Clean global Filters & Parameters.

## 2. Cross-Sheet Dashboard Actions
Enable **Use as Filter** on Regional cards or configure **Dashboard -> Actions -> Add Filter Action** so clicking \`East\` updates Sub-Category margin bars and tooltips instantly.`,
  },
  {
    id: 'tab_les_16',
    moduleId: 'tab_mod_08',
    weekNumber: 8,
    orderIndex: 2,
    title: 'Tableau Stories, Performance Tuning & Portfolio Publishing',
    summary:
      'Sequence multi-point Tableau Story narratives, optimize workbook speed, and publish interactive portfolios.',
    videoUrl: 'https://www.youtube.com/watch?v=aHaOIvR00So',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Data Storytelling with Tableau Stories
A **Story** chains dashboards and annotated worksheets into a guided sequence of **Story Points**—for example:
1. *Point 1 (Overview):* West leads overall Profit Ratio at 28.4%, while Central lags.
2. *Point 2 (Root Cause):* 30–40% Furniture discounts in Texas and Pennsylvania wiped out -$730 in profit.
3. *Point 3 (Action):* Capping discount authority at 15% recovers substantial margin.

## 2. Workbook Performance Checklist
- Hide unused fields before building \`.hyper\` Extracts.
- Prefer integer/boolean calculations over complex string RegEx.
- Keep worksheet marks concise and offload heavy detail into **Viz-in-Tooltip**.`,
  },
];

export const TABLEAU_COURSE_RESOURCES: Omit<LessonResource, 'createdAt'>[] = [
  {
    id: 'tab_res_01',
    lessonId: 'tab_les_01',
    moduleId: 'tab_mod_01',
    title: 'Superstore Retail Analytics Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileName: 'tableau_superstore_analytics.csv',
    isPublished: true,
  },
  {
    id: 'tab_res_02',
    lessonId: 'tab_les_03',
    moduleId: 'tab_mod_02',
    title: 'Tableau Pills, Calcs & LOD Reference (.txt)',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/tableau-cheatsheet',
    fileName: 'tableau_calculations_and_lod_reference.txt',
    isPublished: true,
  },
  {
    id: 'tab_res_03',
    lessonId: 'tab_les_05',
    moduleId: 'tab_mod_03',
    title: 'Superstore Multi-Region Sales Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileName: 'tableau_superstore_analytics.csv',
    isPublished: true,
  },
  {
    id: 'tab_res_04',
    lessonId: 'tab_les_07',
    moduleId: 'tab_mod_04',
    title: 'Order of Operations & Context Filter Guide (.txt)',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/tableau-cheatsheet',
    fileName: 'tableau_calculations_and_lod_reference.txt',
    isPublished: true,
  },
  {
    id: 'tab_res_05',
    lessonId: 'tab_les_09',
    moduleId: 'tab_mod_05',
    title: 'Calculated Fields & Table Calcs Cheat Sheet (.txt)',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/tableau-cheatsheet',
    fileName: 'tableau_calculations_and_lod_reference.txt',
    isPublished: true,
  },
  {
    id: 'tab_res_06',
    lessonId: 'tab_les_11',
    moduleId: 'tab_mod_06',
    title: 'LOD Superstore Workbook Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileName: 'tableau_superstore_analytics.csv',
    isPublished: true,
  },
  {
    id: 'tab_res_07',
    lessonId: 'tab_les_13',
    moduleId: 'tab_mod_07',
    title: 'Executive KPI Dataset for Parameter Scenarios (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/powerbi-executive-kpis',
    fileName: 'powerbi_executive_kpis.csv',
    isPublished: true,
  },
  {
    id: 'tab_res_08',
    lessonId: 'tab_les_15',
    moduleId: 'tab_mod_08',
    title: 'Dashboard & Story Portfolio Superstore CSV',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileName: 'tableau_superstore_analytics.csv',
    isPublished: true,
  },
];

export const TABLEAU_COURSE_QUIZZES: Omit<Quiz, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'tab_quiz_01',
    title: 'Tableau Module 1 Quiz: Pills, Shelves & Connections',
    description: 'Assess Blue Discrete vs. Green Continuous pills and Live vs. Extract modes.',
    weekNumber: 1,
    moduleId: 'tab_mod_01',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'tab_quiz_02',
    title: 'Tableau Module 2 Quiz: Relationships, Joins & Unions',
    description: 'Assess Logical Layer Noodles, Physical Joins, Wildcard Unions, and Blending.',
    weekNumber: 2,
    moduleId: 'tab_mod_02',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'tab_quiz_03',
    title: 'Tableau Module 3 Quiz: Visual Charts & Dual-Axis Views',
    description: 'Assess Marks card encodings, Dual-Axis synchronization, and diverging palettes.',
    weekNumber: 3,
    moduleId: 'tab_mod_03',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'tab_quiz_04',
    title: 'Tableau Module 4 Quiz: Order of Operations & Sets',
    description: 'Assess Context Filters, Top-N precedence, Groups vs. Sets, and Hierarchies.',
    weekNumber: 4,
    moduleId: 'tab_mod_04',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'tab_quiz_05',
    title: 'Tableau Module 5 Quiz: Calculated Fields & Table Calcs',
    description: 'Assess Row vs. Aggregate Profit Ratio and Quick Table Calc Compute Using.',
    weekNumber: 5,
    moduleId: 'tab_mod_05',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'tab_quiz_06',
    title: 'Tableau Module 6 Quiz: FIXED, INCLUDE & EXCLUDE LODs',
    description: 'Assess LOD syntax, filter interactions, and cohort/share patterns.',
    weekNumber: 6,
    moduleId: 'tab_mod_06',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'tab_quiz_07',
    title: 'Tableau Module 7 Quiz: Parameters & What-If Scenarios',
    description: 'Assess KPI switcher parameters, What-If discount sims, and Parameter Actions.',
    weekNumber: 7,
    moduleId: 'tab_mod_07',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'tab_quiz_08',
    title: 'Tableau Module 8 Quiz: Executive Dashboards & Stories',
    description: 'Assess layout containers, Filter Actions, Viz-in-Tooltip, and Stories.',
    weekNumber: 8,
    moduleId: 'tab_mod_08',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
];

export const TABLEAU_COURSE_QUESTIONS: Omit<QuizQuestion, 'createdAt'>[] = [
  // Module 1
  {
    id: 'tab_qq_01',
    quizId: 'tab_quiz_01',
    questionType: 'mcq',
    prompt: 'What does a Green pill represent on the Tableau Columns or Rows shelf?',
    options: [
      'A Discrete categorical header',
      'A Continuous numeric or date axis',
      'A primary key relationship',
      'A Context filter',
    ],
    correctIndex: 1,
    explanation: 'Green pills draw continuous unbroken axes, whereas Blue pills draw discrete headers/panes.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'tab_qq_02',
    quizId: 'tab_quiz_01',
    questionType: 'mcq',
    prompt: 'Which file format bundles both your workbook layout AND an embedded Hyper data snapshot for portable sharing?',
    options: ['.twb', '.twbx (Packaged Workbook)', '.tds', '.csv'],
    correctIndex: 1,
    explanation: '.twbx (Tableau Packaged Workbook) zips the workbook XML together with local Hyper extracts/CSV data.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'tab_qq_03',
    quizId: 'tab_quiz_01',
    questionType: 'true_false',
    prompt: 'True or False: Dimensions can only ever be Blue (Discrete) and Measures can only ever be Green (Continuous).',
    options: ['True', 'False'],
    correctIndex: 1,
    explanation: 'False! Date Dimensions can be Green continuous timelines, and Measures can be converted to Blue discrete headers.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 2
  {
    id: 'tab_qq_04',
    quizId: 'tab_quiz_02',
    questionType: 'mcq',
    prompt: 'What is the main advantage of Tableau Logical Layer Relationships (Noodles) over Physical Joins?',
    options: [
      'Noodles delete duplicate columns automatically',
      'Tables keep their native grain and only aggregate together dynamically at query time',
      'Noodles bypass Hyper Extract compression',
      'Noodles convert CSV files into SQL views',
    ],
    correctIndex: 1,
    explanation: 'Relationships avoid pre-flattening tables of different grains, preventing target/budget duplication.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'tab_qq_05',
    quizId: 'tab_quiz_02',
    questionType: 'mcq',
    prompt: 'Which Data Source feature stacks multiple monthly CSV files sharing identical columns vertically into one dataset?',
    options: ['Data Blending', 'Wildcard Union', 'Dual Axis', 'Context Filter'],
    correctIndex: 1,
    explanation: 'A Wildcard Union matches filename patterns (e.g., sales_2026_*.csv) and appends rows vertically.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'tab_qq_06',
    quizId: 'tab_quiz_02',
    questionType: 'true_false',
    prompt: 'True or False: In Data Blending, Tableau queries the primary and secondary sources independently and aggregates the secondary source before combining.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Data Blending behaves like a post-aggregation left join linked on shared dimensions.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 3
  {
    id: 'tab_qq_07',
    quizId: 'tab_quiz_03',
    questionType: 'mcq',
    prompt: 'Which Marks card color setup best highlights unprofitable Sub-Categories like Tables (-$550) alongside profitable ones?',
    options: [
      'Sequential Blues palette',
      'Categorical Region palette',
      'Orange–Blue Diverging palette centered at 0',
      'Fixed grey monochrome',
    ],
    correctIndex: 2,
    explanation: 'A diverging palette centered at 0 visually separates negative losses from positive profits instantly.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'tab_qq_08',
    quizId: 'tab_quiz_03',
    questionType: 'mcq',
    prompt: 'When should you click "Synchronize Axis" on a Dual-Axis Tableau chart?',
    options: [
      'Always, even when mixing Dollars and Percentages',
      'Only when both measures share identical scale/units (e.g., Sales vs. Target $)',
      'Whenever using a Blue Dimension on Rows',
      'Never on Bar + Line combos',
    ],
    correctIndex: 1,
    explanation: 'Synchronizing mismatched units like $10,000 Sales and 0.18 Profit Ratio crushes the percentage line flat.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'tab_qq_09',
    quizId: 'tab_quiz_03',
    questionType: 'true_false',
    prompt: 'True or False: Horizontal sorted bar charts are usually easier to read than pie charts when comparing 8+ Sub-Categories.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Human perception compares bar lengths along a common baseline far more accurately than pie angles.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 4
  {
    id: 'tab_qq_10',
    quizId: 'tab_quiz_04',
    questionType: 'mcq',
    prompt: 'Why must a Region filter be promoted to a Context Filter (grey pill) to display the Top 3 Sub-Categories WITHIN West Region?',
    options: [
      'Context filters color bars green',
      'In Tableau’s Order of Operations, Context Filters execute BEFORE Top-N filters, whereas regular Dimension Filters execute AFTER',
      'Regular Dimension Filters cannot filter text strings',
      'Top-N filters only work with Parameters',
    ],
    correctIndex: 1,
    explanation: 'Promoting Region to Context ensures West filtering happens prior to computing Top 3.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'tab_qq_11',
    quizId: 'tab_quiz_04',
    questionType: 'mcq',
    prompt: 'In Tableau’s Filter Order of Operations, which calculation type executes LAST?',
    options: ['Extract Filters', 'FIXED LOD Expressions', 'Dimension Filters', 'Table Calculations'],
    correctIndex: 3,
    explanation: 'Table Calculations (RUNNING_SUM, RANK, LOOKUP) evaluate last on aggregated marks in the viz.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'tab_qq_12',
    quizId: 'tab_quiz_04',
    questionType: 'true_false',
    prompt: 'True or False: Dynamic Sets update IN/OUT membership automatically when underlying dataset numbers refresh.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Conditional and Top-N Dynamic Sets re-evaluate whenever data refreshes.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 5
  {
    id: 'tab_qq_13',
    quizId: 'tab_quiz_05',
    questionType: 'mcq',
    prompt: 'Which Tableau formula computes a mathematically accurate Profit Ratio across aggregated views?',
    options: [
      '[Profit] / [Sales]',
      'SUM([Profit]) / SUM([Sales])',
      'AVG([Profit]) - AVG([Sales])',
      'RUNNING_SUM([Profit])',
    ],
    correctIndex: 1,
    explanation: 'Aggregating numerator and denominator before dividing guarantees dollar-weighted accuracy.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'tab_qq_14',
    quizId: 'tab_quiz_05',
    questionType: 'mcq',
    prompt: 'Why does IF [Region] = "West" THEN SUM([Sales]) ELSE 0 END fail syntax validation in Tableau?',
    options: [
      'ELSE must be omitted in Tableau',
      'It mixes non-aggregate [Region] with aggregate SUM([Sales]) in the same expression',
      'Quotes must be single quotes only',
      'IF cannot return 0',
    ],
    correctIndex: 1,
    explanation: 'All branches must stay either row-level (SUM(IF [Region]="West" THEN [Sales] END)) or aggregate (ATTR([Region])).',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'tab_qq_15',
    quizId: 'tab_quiz_05',
    questionType: 'mcq',
    prompt: 'Which setting resets a RUNNING_SUM Table Calculation inside each Regional pane?',
    options: [
      'Compute Using -> Table (Across)',
      'Compute Using -> Pane (Down)',
      'Show Missing Values',
      'Edit Alias',
    ],
    correctIndex: 1,
    explanation: 'Pane (Down) restarts the running cumulative calculation at every pane boundary.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 6
  {
    id: 'tab_qq_16',
    quizId: 'tab_quiz_06',
    questionType: 'mcq',
    prompt: 'What does { FIXED [Region] : SUM([Sales]) } return when placed on a Sub-Category table?',
    options: [
      'Only Sub-Category sales',
      'Total sales for that Sub-Category’s Region repeated on each row of that Region',
      'The overall global company average',
      'A syntax error because Sub-Category is missing',
    ],
    correctIndex: 1,
    explanation: 'FIXED locks aggregation strictly to the declared dimension ([Region]), ignoring Sub-Category on the view.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'tab_qq_17',
    quizId: 'tab_quiz_06',
    questionType: 'mcq',
    prompt: 'Which LOD keyword computes metrics at a finer grain than the worksheet without adding that dimension to the canvas?',
    options: ['FIXED', 'INCLUDE', 'EXCLUDE', 'WINDOW_AVG'],
    correctIndex: 1,
    explanation: 'INCLUDE adds finer dimensions (like [Order_ID] or [Customer]) into the calculation before re-aggregating.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'tab_qq_18',
    quizId: 'tab_quiz_06',
    questionType: 'true_false',
    prompt: 'True or False: A FIXED LOD expression ignores regular blue Dimension Filters unless those filters are added to Context.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Context filters sit above FIXED LODs in Tableau’s Order of Operations; regular Dimension filters sit below.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 7
  {
    id: 'tab_qq_19',
    quizId: 'tab_quiz_07',
    questionType: 'mcq',
    prompt: 'After creating a Parameter like [Max Discount Cap], what is required before it affects any chart?',
    options: [
      'Restart Tableau Desktop',
      'Reference the Parameter inside a Calculated Field, Filter, or Reference Line',
      'Convert it into a Context Filter',
      'Save the file as .csv',
    ],
    correctIndex: 1,
    explanation: 'Parameters are standalone user input variables until wired into a calculation, filter, or reference line.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'tab_qq_20',
    quizId: 'tab_quiz_07',
    questionType: 'mcq',
    prompt: 'How do you allow executives to switch a chart dynamically between Sales, Profit, and Quantity using one dropdown?',
    options: [
      'Use a String Parameter paired with a CASE [Select KPI] Calculated Field',
      'Apply a Wildcard Union',
      'Use a Geographic Role',
      'Disable Marks tooltips',
    ],
    correctIndex: 0,
    explanation: 'Pairing a String Parameter with a CASE Calculated Field swaps the plotted Measure cleanly.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'tab_qq_21',
    quizId: 'tab_quiz_07',
    questionType: 'true_false',
    prompt: 'True or False: Parameter Actions allow users to update a Parameter simply by clicking or hovering over a mark on a dashboard.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Parameter Actions pass values from clicked marks straight into target Parameters.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 8
  {
    id: 'tab_qq_22',
    quizId: 'tab_quiz_08',
    questionType: 'mcq',
    prompt: 'Which Tableau dashboard feature reveals a detailed mini-chart on hover without consuming permanent canvas space?',
    options: ['Wildcard Union', 'Viz-in-Tooltip', 'Context Filter', 'Page Shelf'],
    correctIndex: 1,
    explanation: 'Viz-in-Tooltip embeds another filtered worksheet directly inside the hover tooltip.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'tab_qq_23',
    quizId: 'tab_quiz_08',
    questionType: 'mcq',
    prompt: 'Why should analysts prefer Tiled Layout Containers over dozens of unaligned Floating objects?',
    options: [
      'Floating objects cannot display numbers',
      'Tiled Containers auto-align, resize cleanly across screen sizes, and support dynamic show/hide zones',
      'Tiled Containers allow live SQL queries',
      'Floating objects disable Parameter sliders',
    ],
    correctIndex: 1,
    explanation: 'Horizontal and Vertical Tiled Containers maintain crisp responsive grids across monitor resolutions.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'tab_qq_24',
    quizId: 'tab_quiz_08',
    questionType: 'true_false',
    prompt: 'True or False: Tableau Stories let you combine multiple dashboards and annotated sheets into a sequential executive presentation.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Story Points step stakeholders through a curated narrative of findings and action items.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
];

export const TABLEAU_COURSE_ASSIGNMENTS: Omit<Assignment, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'tab_asgn_01',
    title: 'Tableau Lab 1: Blue vs. Green Shelves & Superstore Exploration',
    instructions:
      'Connect tableau_superstore_analytics.csv, classify Dimensions vs. Measures, build sorted Regional Sales and Category Profit bar views, and configure clean number/currency formats.',
    moduleId: 'tab_mod_02',
    weekNumber: 2,
    dueDate: '2027-01-26',
    maxMarks: 100,
    tasks: [
      'Connect tableau_superstore_analytics.csv and verify State geographic roles',
      'Build a sorted horizontal bar sheet comparing Sub_Category SUM(Sales)',
      'Create a Category Profit breakdown colored by positive vs. negative margin',
      'Package as .twbx or export PDF/screenshots + notes summarizing top/bottom regions',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'tab_asgn_02',
    title: 'Tableau Lab 2: Dual-Axis Margin Combo & Context-Filtered Top-N',
    instructions:
      'Construct a Dual-Axis Sales vs. Profit Ratio visual, build a Scatter Plot of Discount vs. Profit to diagnose loss-making orders, and configure a Context-filtered Top-N view.',
    moduleId: 'tab_mod_04',
    weekNumber: 4,
    dueDate: '2027-02-09',
    maxMarks: 100,
    tasks: [
      'Build a Discount vs. Profit scatter plot highlighting TB-2003, TB-2008, and TB-2014',
      'Configure a diverging Orange-Blue color scale centered at $0 Profit',
      'Add a Region Context Filter paired with a Top 5 Sub-Category filter',
      'Upload your .twbx workbook or annotated PDF export',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'tab_asgn_03',
    title: 'Tableau Lab 3: Calculated Fields, Table Calcs & FIXED LODs',
    instructions:
      'Implement aggregate Profit Ratio, Discount Risk Tier classifications, Running Total sales over Order_Date, and a {FIXED [Region] : SUM([Sales])} Regional Share LOD.',
    moduleId: 'tab_mod_06',
    weekNumber: 6,
    dueDate: '2027-02-23',
    maxMarks: 100,
    tasks: [
      'Create Calculated Field: Profit Ratio = SUM([Profit]) / SUM([Sales])',
      'Build IF/ELSE Discount Risk buckets (>25% High, >0% Moderate, 0% Full Price)',
      'Add a Running Total table calculation over Order_Date',
      'Create {FIXED [Region] : SUM([Sales])} and verify Regional Share % accuracy',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'tab_asgn_04',
    title: 'Tableau Lab 4: Executive Dashboard, What-If Parameter & 2-Point Story',
    instructions:
      'Assemble an interactive Superstore Executive Dashboard with BAN KPI cards, cross-filtering actions, a What-If Max Discount Cap parameter, and a 2-point Tableau Story.',
    moduleId: 'tab_mod_08',
    weekNumber: 8,
    dueDate: '2027-03-09',
    maxMarks: 100,
    tasks: [
      'Arrange 4 BAN KPI cards (Sales, Profit, Profit Ratio %, Avg Discount) in a tiled header',
      'Wire interactive Filter Actions between Region and Sub-Category sheets',
      'Add a What-If [Max Discount Cap] parameter showing recovered margin at 15%',
      'Publish or upload a 2-Point Story summarizing Margin Performance & Discount Leakage',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'tab_asgn_05',
    title: 'Tableau Lab 5: Workspace Pills, Extracts & Geographic Maps',
    instructions:
      'Connect tableau_superstore_analytics.csv in Tableau Public, configure State geographic roles, build a filled U.S. Profit map, and compare Blue Discrete headers vs. Green Continuous axes.',
    moduleId: 'tab_mod_01',
    weekNumber: 1,
    dueDate: '2027-01-22',
    maxMarks: 100,
    tasks: [
      'Assign State geographic role and verify Latitude/Longitude generation',
      'Build a filled map colored by SUM(Profit) with diverging Orange-Blue palette',
      'Create a companion Discrete vs. Continuous date trend sheet',
      'Export workbook (.twbx) or annotated PDF screenshots',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'tab_asgn_06',
    title: 'Tableau Lab 6: Dual-Axis Combo Charts & Marks Card Storytelling',
    instructions:
      'Using tableau_superstore_analytics.csv, build a synchronized Dual-Axis monthly chart pairing Sales bars with a Profit Ratio line, and format clean dynamic Tooltips on the Marks card.',
    moduleId: 'tab_mod_03',
    weekNumber: 3,
    dueDate: '2027-02-04',
    maxMarks: 100,
    tasks: [
      'Plot monthly SUM(Sales) bars and SUM(Profit) line on a Dual-Axis view',
      'Encode Sub_Category margin tiers using Marks Card Color and Size',
      'Customize Tooltip text to display Order Count, Sales, Profit, and Discount %',
      'Spotlight money-losing Sub-Categories (Tables, Bookcases) in annotations',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'tab_asgn_07',
    title: 'Tableau Lab 7: Quick Table Calculations & Cumulative Growth',
    instructions:
      'Apply Running Total, Percent of Total, and Dense Rank Quick Table Calculations to tableau_superstore_analytics.csv and verify Compute Using (Table Down vs. Pane Down) partitioning.',
    moduleId: 'tab_mod_05',
    weekNumber: 5,
    dueDate: '2027-02-17',
    maxMarks: 100,
    tasks: [
      'Create a RUNNING_SUM(SUM([Sales])) cumulative curve across Order_Date',
      'Compute % of Total Sales within each Region using Pane Down partitioning',
      'Rank Sub-Categories by Profit inside each Category using RANK_DENSE()',
      'Document how Table Calculations differ from Row-Level formulas',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'tab_asgn_08',
    title: 'Tableau Lab 8: Metric Switcher Parameter & What-If Discount Simulator',
    instructions:
      'Empower stakeholders with a String Parameter switching between Sales, Profit, and Quantity, plus a Float Parameter simulating a 15% Maximum Discount Cap on Superstore margin.',
    moduleId: 'tab_mod_07',
    weekNumber: 7,
    dueDate: '2027-03-03',
    maxMarks: 100,
    tasks: [
      'Create a [Select Metric] String Parameter wired to a CASE Calculated Field',
      'Create a [Max Discount Cap] Float Parameter ranging from 0.00 to 0.40',
      'Calculate Simulated Profit when discounts above the cap are clamped',
      'Submit your .twbx or PDF report quantifying margin recovered at 15% cap',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
];

export const TABLEAU_COURSE_ASSIGNMENT_FILES: Omit<AssignmentFile, 'createdAt'>[] = [
  {
    id: 'tab_af_01',
    assignmentId: 'tab_asgn_01',
    title: 'tableau_superstore_analytics.csv',
    fileName: 'tableau_superstore_analytics.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileSize: 960,
    isPublished: true,
  },
  {
    id: 'tab_af_02',
    assignmentId: 'tab_asgn_02',
    title: 'tableau_calculations_and_lod_reference.txt',
    fileName: 'tableau_calculations_and_lod_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/tableau-cheatsheet',
    fileSize: 1560,
    isPublished: true,
  },
  {
    id: 'tab_af_03',
    assignmentId: 'tab_asgn_03',
    title: 'tableau_superstore_analytics.csv',
    fileName: 'tableau_superstore_analytics.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileSize: 960,
    isPublished: true,
  },
  {
    id: 'tab_af_04',
    assignmentId: 'tab_asgn_04',
    title: 'tableau_superstore_analytics.csv',
    fileName: 'tableau_superstore_analytics.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileSize: 960,
    isPublished: true,
  },
  {
    id: 'tab_af_05',
    assignmentId: 'tab_asgn_05',
    title: 'tableau_superstore_analytics.csv',
    fileName: 'tableau_superstore_analytics.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileSize: 960,
    isPublished: true,
  },
  {
    id: 'tab_af_06',
    assignmentId: 'tab_asgn_06',
    title: 'tableau_superstore_analytics.csv',
    fileName: 'tableau_superstore_analytics.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileSize: 960,
    isPublished: true,
  },
  {
    id: 'tab_af_07',
    assignmentId: 'tab_asgn_07',
    title: 'tableau_calculations_and_lod_reference.txt',
    fileName: 'tableau_calculations_and_lod_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/tableau-cheatsheet',
    fileSize: 1560,
    isPublished: true,
  },
  {
    id: 'tab_af_08',
    assignmentId: 'tab_asgn_08',
    title: 'tableau_superstore_analytics.csv',
    fileName: 'tableau_superstore_analytics.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/tableau-superstore-sales',
    fileSize: 960,
    isPublished: true,
  },
];

export const TABLEAU_COURSE_PROJECTS: Omit<Project, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'proj_tab_01',
    title: 'Tableau Project 1: Superstore Regional Revenue & Margin Scorecard',
    description:
      'Build an executive Tableau workbook mapping Regional Sales, State Profit Concentration, and Sub-Category performance with clean Blue/Green shelf structure.',
    tools: ['Tableau', 'Visual Analytics', 'Marks Card'],
    deliverables: [
      'Packaged .twbx workbook or Tableau Public link',
      'Sorted Regional & Sub-Category bar views',
      'Executive summary of top profit drivers',
    ],
    datasetUrl: '/api/datasets/tableau-superstore-sales',
    datasetName: 'tableau_superstore_analytics.csv',
    dueDate: '2027-02-16',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_tab_02',
    title: 'Tableau Project 2: Discount Leakage & Profitability Diagnostic',
    description:
      'Investigate how aggressive 30–40% discounts erase profits in Furniture (Tables & Bookcases) using scatter plots, Context Filters, and dynamic Top-N Sets.',
    tools: ['Tableau', 'Context Filters', 'Scatter Plots'],
    deliverables: [
      'Discount vs. Profit scatter diagnostic sheet',
      'Context-filtered Top/Bottom Sub-Category analysis',
      'Commercial pricing policy brief',
    ],
    datasetUrl: '/api/datasets/tableau-superstore-sales',
    datasetName: 'tableau_superstore_analytics.csv',
    dueDate: '2027-03-02',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_tab_03',
    title: 'Tableau Project 3: LOD Customer & Category Share Analytics Suite',
    description:
      'Implement {FIXED}, {INCLUDE}, and {EXCLUDE} Level of Detail expressions alongside Running Totals and aggregate Profit Ratio calculations.',
    tools: ['Tableau', 'LOD Expressions', 'Table Calcs'],
    deliverables: [
      'LOD benchmark comparison dashboard',
      'Calculated Field documentation',
      'Order of Operations verification notes',
    ],
    datasetUrl: '/api/datasets/tableau-superstore-sales',
    datasetName: 'tableau_superstore_analytics.csv',
    dueDate: '2027-03-14',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_tab_04',
    title: 'Tableau Project 4: Interactive What-If Executive Story Capstone',
    description:
      'Combine BAN KPI cards, Filter Actions, Viz-in-Tooltip, a What-If Max Discount Cap parameter, and a multi-point Tableau Story into a flagship portfolio dashboard.',
    tools: ['Tableau', 'Parameters', 'Tableau Stories'],
    deliverables: [
      'Full interactive .twbx dashboard & 3-point Story',
      'What-If discount margin recovery model',
      'Portfolio presentation summary PDF',
    ],
    datasetUrl: '/api/datasets/powerbi-executive-kpis',
    datasetName: 'powerbi_executive_kpis.csv',
    dueDate: '2027-03-26',
    maxMarks: 150,
    isPublished: true,
  },
];

export function getQuizIdForTableauModule(moduleId: string): string {
  const found = TABLEAU_COURSE_MODULES.find((m) => m.id === moduleId);
  return found?.linkedQuizId || 'tab_quiz_01';
}

export function getAssignmentIdForTableauModule(moduleId: string): string {
  const found = TABLEAU_COURSE_MODULES.find((m) => m.id === moduleId);
  return found?.linkedAssignmentId || 'tab_asgn_01';
}
