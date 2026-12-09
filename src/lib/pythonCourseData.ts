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

export const PYTHON_COURSE_PROGRAM_ID = 'prog_python_course_2026';

export type PythonSectionKey =
  | 'Python Foundations'
  | 'NumPy & Pandas'
  | 'Data Cleaning & EDA'
  | 'Visualization & Projects';

export interface PythonCourseModuleSpec
  extends Omit<SyllabusModule, 'createdAt' | 'updatedAt'> {
  sectionName: PythonSectionKey;
  linkedAssignmentId: string;
  linkedQuizId: string;
  sampleDatasetSlug: string;
  sampleDatasetName: string;
}

export const PYTHON_COURSE_MODULES: PythonCourseModuleSpec[] = [
  {
    id: 'py_mod_01',
    programId: PYTHON_COURSE_PROGRAM_ID,
    weekNumber: 1,
    orderIndex: 1,
    sectionName: 'Python Foundations',
    title: 'Module 1: Python Basics, Variables, Data Types & Control Flow',
    description:
      'Beginner to Advanced (Suggested Duration: 2 Weeks / 14 Days). Build fluency in Python variables, numeric/string types, type casting, f-strings, conditional logic (if/elif/else), and for/while loops for automating data checks.',
    objectives: [
      'Declare clean snake_case variables and work with int, float, str, and bool types',
      'Format analyst summary metrics using f-strings (e.g., f"${rev:,.2f}")',
      'Write branching business rules with if, elif, else, and logical operators',
      'Iterate over transaction records using for loops, range(), and enumerate()',
    ],
    practicalExercise:
      'Write a Python script that iterates through a list of daily order revenues, classifies orders >= $500 as "Enterprise", and prints total revenue, average ticket size, and Enterprise count.',
    isPublished: true,
    linkedAssignmentId: 'py_asgn_05',
    linkedQuizId: 'py_quiz_01',
    sampleDatasetSlug: 'python-sales-sample',
    sampleDatasetName: 'python_ecommerce_orders.csv',
  },
  {
    id: 'py_mod_02',
    programId: PYTHON_COURSE_PROGRAM_ID,
    weekNumber: 2,
    orderIndex: 2,
    sectionName: 'Python Foundations',
    title: 'Module 2: Data Structures, Comprehensions, Functions & Exceptions',
    description:
      'Master Python lists, tuples, dictionaries, sets, list/dict comprehensions, reusable functions with default arguments, CSV/JSON file handling, and defensive try/except blocks.',
    objectives: [
      'Choose accurately between lists, immutable tuples, key-value dicts, and unique sets',
      'Transform lists concisely using list and dictionary comprehensions',
      'Encapsulate KPI logic in reusable def functions with type hints and docstrings',
      'Guard file reads and numeric parsing using try/except/else blocks',
    ],
    practicalExercise:
      'Build a clean_price(raw_str) function with try/except fallback, convert dirty price strings into floats via a list comprehension, and aggregate totals by region in a dictionary.',
    isPublished: true,
    linkedAssignmentId: 'py_asgn_01',
    linkedQuizId: 'py_quiz_02',
    sampleDatasetSlug: 'python-sales-sample',
    sampleDatasetName: 'python_ecommerce_orders.csv',
  },
  {
    id: 'py_mod_03',
    programId: PYTHON_COURSE_PROGRAM_ID,
    weekNumber: 3,
    orderIndex: 3,
    sectionName: 'NumPy & Pandas',
    title: 'Module 3: NumPy Arrays, Vectorization & Statistical Computing',
    description:
      'Replace slow Python loops with high-speed NumPy ndarrays: array creation, shape/dtype inspection, broadcasting, boolean masking, np.where() vector logic, and percentile/standard deviation calculations.',
    objectives: [
      'Create 1D and 2D NumPy arrays and inspect .shape, .ndim, and .dtype',
      'Apply vectorized arithmetic and broadcasting across arrays without loops',
      'Filter outliers using boolean masks and np.where() conditional expressions',
      'Compute mean, median, std, variance, and quartiles (np.percentile)',
    ],
    practicalExercise:
      'Given unit_price, units, and discount NumPy arrays from python_ecommerce_orders.csv, compute net_revenue vectorially, flag high-value orders via np.where, and calculate the 75th percentile.',
    isPublished: true,
    linkedAssignmentId: 'py_asgn_06',
    linkedQuizId: 'py_quiz_03',
    sampleDatasetSlug: 'python-sales-sample',
    sampleDatasetName: 'python_ecommerce_orders.csv',
  },
  {
    id: 'py_mod_04',
    programId: PYTHON_COURSE_PROGRAM_ID,
    weekNumber: 4,
    orderIndex: 4,
    sectionName: 'NumPy & Pandas',
    title: 'Module 4: Pandas Series, DataFrames & Indexing (loc / iloc)',
    description:
      'Import CSV/Excel/JSON data into Pandas DataFrames, profile schemas with .head(), .info(), and .describe(), select rows/columns using .loc and .iloc, and create derived analytical columns.',
    objectives: [
      'Load CSV datasets with pd.read_csv() and parse date columns cleanly',
      'Audit dataset health using .shape, .dtypes, .info(), and .describe()',
      'Filter rows with boolean conditions, .isin(), .between(), and .query()',
      'Slice labels with .loc[] and integer positions with .iloc[] accurately',
    ],
    practicalExercise:
      'Load python_ecommerce_orders.csv into df, compute net_revenue = units * unit_price * (1 - discount), and extract North & South Enterprise orders sorted by descending net_revenue.',
    isPublished: true,
    linkedAssignmentId: 'py_asgn_02',
    linkedQuizId: 'py_quiz_04',
    sampleDatasetSlug: 'python-sales-sample',
    sampleDatasetName: 'python_ecommerce_orders.csv',
  },
  {
    id: 'py_mod_05',
    programId: PYTHON_COURSE_PROGRAM_ID,
    weekNumber: 5,
    orderIndex: 5,
    sectionName: 'Data Cleaning & EDA',
    title: 'Module 5: Data Cleaning, Missing Values, Duplicates & Outliers',
    description:
      'Clean messy production exports systematically: detect nulls with .isna().sum(), decide between dropna() and median/mode fillna(), deduplicate records, standardize messy strings with .str accessors, and cap outliers using IQR.',
    objectives: [
      'Audit missing values per column using .isna().sum() and percentage shares',
      'Apply .drop_duplicates(subset=...) and retain the latest valid record',
      'Impute skewed numeric columns with median and categorical columns with mode',
      'Standardize inconsistent text casing and whitespace using df[col].str.strip().str.title()',
    ],
    practicalExercise:
      'Download raw_customer_churn_dirty.csv, remove duplicate customer_id rows, replace the 99999 monthly_spend outlier using IQR bounds, impute missing age/tenure with medians, and verify zero remaining nulls.',
    isPublished: true,
    linkedAssignmentId: 'py_asgn_07',
    linkedQuizId: 'py_quiz_05',
    sampleDatasetSlug: 'python-dirty-customers',
    sampleDatasetName: 'raw_customer_churn_dirty.csv',
  },
  {
    id: 'py_mod_06',
    programId: PYTHON_COURSE_PROGRAM_ID,
    weekNumber: 6,
    orderIndex: 6,
    sectionName: 'Data Cleaning & EDA',
    title: 'Module 6: Grouping, Aggregation, Merging & Pivot Tables in Pandas',
    description:
      'Summarize business KPIs with groupby().agg(), build multi-metric executive tables, join operational DataFrames with pd.merge() (left, inner, outer), stack monthly exports with pd.concat(), and reshape with pd.pivot_table().',
    objectives: [
      'Write named aggregations with df.groupby(...).agg(total_rev=("rev", "sum"))',
      'Join fact and dimension DataFrames safely using pd.merge(..., validate="many_to_one")',
      'Stack multiple period CSVs vertically using pd.concat(..., ignore_index=True)',
      'Create cross-tabbed KPI matrices with pd.pivot_table() and margins=True',
    ],
    practicalExercise:
      'Group python_ecommerce_orders.csv by region and category to compute total revenue, order count, and average unit price, then build a Region x Category pivot table with subtotals.',
    isPublished: true,
    linkedAssignmentId: 'py_asgn_03',
    linkedQuizId: 'py_quiz_06',
    sampleDatasetSlug: 'python-sales-sample',
    sampleDatasetName: 'python_ecommerce_orders.csv',
  },
  {
    id: 'py_mod_07',
    programId: PYTHON_COURSE_PROGRAM_ID,
    weekNumber: 7,
    orderIndex: 7,
    sectionName: 'Visualization & Projects',
    title: 'Module 7: Exploratory Data Analysis & Matplotlib / Seaborn',
    description:
      'Communicate patterns visually and statistically: build publication-grade line, bar, histogram, boxplot, scatter, and correlation heatmap charts with Matplotlib and Seaborn, and structure a repeatable EDA checklist.',
    objectives: [
      'Select the right chart type for distributions, comparisons, trends, and correlations',
      'Configure Matplotlib fig, ax objects with clear titles, axis labels, and saved PNGs',
      'Plot grouped bar charts, boxplots, and annotated correlation heatmaps in Seaborn',
      'Formulate data-backed hypotheses from visual outliers and segment differences',
    ],
    practicalExercise:
      'Perform EDA on python_ecommerce_orders.csv: plot monthly revenue trends, compare category revenue with a Seaborn barplot, inspect numeric correlations with a heatmap, and write 3 business findings.',
    isPublished: true,
    linkedAssignmentId: 'py_asgn_08',
    linkedQuizId: 'py_quiz_07',
    sampleDatasetSlug: 'python-sales-sample',
    sampleDatasetName: 'python_ecommerce_orders.csv',
  },
  {
    id: 'py_mod_08',
    programId: PYTHON_COURSE_PROGRAM_ID,
    weekNumber: 8,
    orderIndex: 8,
    sectionName: 'Visualization & Projects',
    title: 'Module 8: End-to-End Python Analytics Pipeline & Automation',
    description:
      'Combine everything into a modular, reproducible Python analytics script: ingest raw CSVs, run automated validation assertions, clean and enrich features, compute cohort/churn KPIs, and export clean CSV & summary reports.',
    objectives: [
      'Organize notebook prototypes into clean modular functions (load, clean, analyze, export)',
      'Add automated data quality checks (assert no duplicates, non-negative prices)',
      'Compute business metrics like churn rate, revenue share %, and moving averages',
      'Export analysis-ready CSVs and formatted executive summary tables reliably',
    ],
    practicalExercise:
      'Build an end-to-end Python pipeline that ingests raw_customer_churn_dirty.csv, runs data validation assertions, cleans nulls/outliers, computes churn rate by city, and exports a clean summary CSV.',
    isPublished: true,
    linkedAssignmentId: 'py_asgn_04',
    linkedQuizId: 'py_quiz_08',
    sampleDatasetSlug: 'python-dirty-customers',
    sampleDatasetName: 'raw_customer_churn_dirty.csv',
  },
];

export const PYTHON_COURSE_LESSONS: Omit<Lesson, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'py_les_01',
    moduleId: 'py_mod_01',
    weekNumber: 1,
    orderIndex: 1,
    title: 'Variables, Data Types, Type Casting & f-Strings',
    summary:
      'Master Python naming conventions, core primitive types (int, float, str, bool), explicit casting, and formatted output with f-strings.',
    videoUrl: 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Why Python for Data Analysts?
Python is the industry standard for automating repetitive spreadsheet cleanup, analyzing datasets larger than Excel's row limit, and running statistical EDA.

## 2. Variables & Core Data Types
Use descriptive \`snake_case\` variable names:

\`\`\`python
order_count = 142           # int
total_revenue = 48250.75    # float
region_name = "North"       # str
is_vip_cohort = True        # bool

# Type inspection & casting
raw_price = "199.50"
unit_price = float(raw_price)
print(f"{region_name} Revenue: \${total_revenue:,.2f} across {order_count} orders")
\`\`\`

> **Analyst Tip:** Always use \`f"\${value:,.2f}"\` for currency and \`f"{ratio:.1%}"\` for percentages when printing KPI summaries.`,
  },
  {
    id: 'py_les_02',
    moduleId: 'py_mod_01',
    weekNumber: 1,
    orderIndex: 2,
    title: 'Conditional Logic (if/elif/else) & Loops (for/while)',
    summary:
      'Classify transactions with multi-branch conditionals and iterate cleanly over lists of records using for loops and enumerate().',
    videoUrl: 'https://www.youtube.com/watch?v=DZwmZ8Usvnk',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. Branching Business Rules
\`\`\`python
order_value = 1250.00
if order_value >= 2000:
    tier = "Enterprise"
elif order_value >= 500:
    tier = "Mid-Market"
else:
    tier = "Standard"
\`\`\`

## 2. Automating Checks with \`for\` Loops
\`\`\`python
revenues = [320, 1450, 890, 2400, 195]
high_value_total = 0

for idx, rev in enumerate(revenues, start=1):
    if rev >= 500:
        high_value_total += rev
        print(f"Row {idx}: High value order (\${rev})")
\`\`\`

Use \`continue\` to skip invalid/cancelled rows and \`break\` when searching for a first match.`,
  },
  {
    id: 'py_les_03',
    moduleId: 'py_mod_02',
    weekNumber: 2,
    orderIndex: 1,
    title: 'Lists, Tuples, Dictionaries, Sets & Comprehensions',
    summary:
      'Store structured data with Python collections, deduplicate IDs with sets, map lookups with dicts, and write concise comprehensions.',
    videoUrl: 'https://www.youtube.com/watch?v=W8KRzm-HUcc',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. Choosing the Right Data Structure
- **List (\`[]\`):** Ordered, mutable sequence of rows or metrics.
- **Tuple (\`()\`):** Immutable fixed record (e.g., \`("ORD-101", 499.0)\`).
- **Dictionary (\`{}\`):** Fast \`O(1)\` key-value mapping (like a Python VLOOKUP).
- **Set (\`set()\`):** Unique unordered items — ideal for finding distinct \`customer_id\` values or set differences between tables.

## 2. List & Dict Comprehensions
\`\`\`python
prices = [120, 450, 85, 620]
discounted = [round(p * 0.9, 2) for p in prices if p >= 100]

region_targets = {"North": 50000, "South": 42000, "West": 48000}
high_targets = {k: v for k, v in region_targets.items() if v >= 45000}
\`\`\``,
  },
  {
    id: 'py_les_04',
    moduleId: 'py_mod_02',
    weekNumber: 2,
    orderIndex: 2,
    title: 'Reusable Functions, File I/O & Exception Handling',
    summary:
      'Package business calculations into clean def functions and protect data ingestion pipelines with try/except error handling.',
    videoUrl: 'https://www.youtube.com/watch?v=9Os0o3wzS_I',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. Modular Analyst Functions
\`\`\`python
def calculate_net_revenue(units: int, unit_price: float, discount: float = 0.0) -> float:
    """Compute net order revenue after percentage discount."""
    if units < 0 or unit_price < 0:
        raise ValueError("Units and price must be non-negative")
    return round(units * unit_price * (1 - discount), 2)
\`\`\`

## 2. Defensive \`try / except\` Parsing
Real CSVs contain strings like \`"N/A"\` or \`"$1,200"\` in numeric columns:
\`\`\`python
def safe_float(raw_value: str, default: float = 0.0) -> float:
    try:
        cleaned = str(raw_value).replace("$", "").replace(",", "").strip()
        return float(cleaned)
    except (ValueError, TypeError):
        return default
\`\`\``,
  },
  {
    id: 'py_les_05',
    moduleId: 'py_mod_03',
    weekNumber: 3,
    orderIndex: 1,
    title: 'NumPy Arrays, Shapes & Vectorized Arithmetic',
    summary:
      'Understand why NumPy arrays outperform Python lists by 50x and perform element-wise math and broadcasting across datasets.',
    videoUrl: 'https://www.youtube.com/watch?v=QUT1VHiLmmI',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. Vectorization vs. Python Loops
NumPy stores homogeneous C-level arrays in contiguous memory, enabling instant column-wide math without writing \`for\` loops:

\`\`\`python
import numpy as np

units = np.array([4, 2, 6, 3, 5])
prices = np.array([35.0, 240.0, 48.0, 115.0, 160.0])
discounts = np.array([0.05, 0.10, 0.00, 0.05, 0.10])

net_revenue = units * prices * (1 - discounts)
print("Total Revenue:", net_revenue.sum())
print("Shape:", net_revenue.shape, "Dtype:", net_revenue.dtype)
\`\`\``,
  },
  {
    id: 'py_les_06',
    moduleId: 'py_mod_03',
    weekNumber: 3,
    orderIndex: 2,
    title: 'Boolean Masking, np.where() & NumPy Aggregations',
    summary:
      'Filter anomalies using boolean masks, segment metrics with np.where(), and compute descriptive statistics.',
    videoUrl: 'https://www.youtube.com/watch?v=8JfDAm9y_7s',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. Conditional Logic with \`np.where\`
\`\`\`python
import numpy as np

revenues = np.array([133.0, 432.0, 288.0, 327.75, 720.0])
tiers = np.where(revenues >= 400, "Enterprise", "Standard")

# Boolean masking
high_orders = revenues[revenues >= 400]
\`\`\`

## 2. Core Statistical Methods
\`\`\`python
mean_val = np.mean(revenues)
median_val = np.median(revenues)
std_val = np.std(revenues)
q75 = np.percentile(revenues, 75)
\`\`\``,
  },
  {
    id: 'py_les_07',
    moduleId: 'py_mod_04',
    weekNumber: 4,
    orderIndex: 1,
    title: 'Loading DataFrames & Auditing Schemas (info, describe)',
    summary:
      'Read CSV/Excel files into Pandas DataFrames, parse dates on load, and inspect shapes, missing counts, and summary stats.',
    videoUrl: 'https://www.youtube.com/watch?v=vmEHCJofslg',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. Reading & Profiling Tabular Data
\`\`\`python
import pandas as pd

df = pd.read_csv("python_ecommerce_orders.csv", parse_dates=["order_date"])
print(df.shape)      # (rows, columns)
print(df.info())     # column types & non-null counts
print(df.describe()) # count, mean, std, min, quartiles, max
\`\`\`

## 2. Creating Derived KPI Columns
\`\`\`python
df["gross_revenue"] = df["units"] * df["unit_price"]
df["net_revenue"] = df["gross_revenue"] * (1 - df["discount"])
df["order_month"] = df["order_date"].dt.to_period("M")
\`\`\``,
  },
  {
    id: 'py_les_08',
    moduleId: 'py_mod_04',
    weekNumber: 4,
    orderIndex: 2,
    title: 'Filtering, Sorting & Precision Slicing with loc / iloc',
    summary:
      'Extract exact subsets of rows and columns using boolean masks, .isin(), .loc[] label indexing, and .iloc[] positional indexing.',
    videoUrl: 'https://www.youtube.com/watch?v=xvpNA7bC8cs',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. \`loc\` (Label-Based) vs. \`iloc\` (Position-Based)
\`\`\`python
# Filter rows by condition and pick specific columns
north_software = df.loc[
    (df["region"] == "North") & (df["category"] == "Software"),
    ["order_id", "product", "net_revenue"]
]

# Positional slice: first 5 rows, first 4 columns
preview = df.iloc[:5, :4]
\`\`\`

## 2. Sorting & Top-N Analysis
\`\`\`python
top_orders = df.sort_values(by="net_revenue", ascending=False).head(5)
focus_regions = df[df["region"].isin(["North", "South"])]
\`\`\``,
  },
  {
    id: 'py_les_09',
    moduleId: 'py_mod_05',
    weekNumber: 5,
    orderIndex: 1,
    title: 'Handling Missing Values (isna, dropna, fillna) & Duplicates',
    summary:
      'Diagnose null patterns, drop unrecoverable rows, impute numeric gaps with median, and deduplicate repeated exports.',
    videoUrl: 'https://www.youtube.com/watch?v=P_q0tkYsvYs',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. Null Audit & Strategic Imputation
\`\`\`python
# Count nulls per column
print(df.isna().sum())

# Drop rows missing critical primary keys
df = df.dropna(subset=["customer_id"])

# Impute numeric columns with median (robust to outliers)
df["age"] = df["age"].fillna(df["age"].median())
df["tenure_months"] = df["tenure_months"].fillna(df["tenure_months"].median())
\`\`\`

## 2. Removing Duplicate Records
\`\`\`python
print("Duplicates found:", df.duplicated(subset=["customer_id"]).sum())
df = df.drop_duplicates(subset=["customer_id"], keep="first")
\`\`\``,
  },
  {
    id: 'py_les_10',
    moduleId: 'py_mod_05',
    weekNumber: 5,
    orderIndex: 2,
    title: 'String Normalization, Date Parsing & IQR Outlier Detection',
    summary:
      'Clean inconsistent text with .str methods, convert object columns to numeric/datetime, and detect anomalies via IQR fences.',
    videoUrl: 'https://www.youtube.com/watch?v=bofS4_hL3vU',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. Cleaning Messy Text & Currencies
\`\`\`python
df["city"] = df["city"].astype(str).str.strip().str.title()
df["churned"] = df["churned"].str.strip().map({"Yes": 1, "No": 0})
\`\`\`

## 2. IQR Outlier Detection
\`\`\`python
q1 = df["monthly_spend"].quantile(0.25)
q3 = df["monthly_spend"].quantile(0.75)
iqr = q3 - q1
upper_fence = q3 + 1.5 * iqr

outliers = df[df["monthly_spend"] > upper_fence]
df["monthly_spend"] = df["monthly_spend"].clip(upper=upper_fence)
\`\`\``,
  },
  {
    id: 'py_les_11',
    moduleId: 'py_mod_06',
    weekNumber: 6,
    orderIndex: 1,
    title: 'GroupBy Aggregations & Multi-Metric Summary Tables',
    summary:
      'Summarize revenue, order counts, averages, and shares by segment using named aggregations in Pandas groupby().agg().',
    videoUrl: 'https://www.youtube.com/watch?v=txMdrV1Ut64',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. Named Aggregations with \`groupby().agg()\`
\`\`\`python
regional_summary = (
    df.groupby("region", as_index=False)
      .agg(
          total_orders=("order_id", "count"),
          total_units=("units", "sum"),
          total_revenue=("net_revenue", "sum"),
          avg_order_value=("net_revenue", "mean"),
      )
      .sort_values("total_revenue", ascending=False)
)
regional_summary["revenue_share_pct"] = (
    regional_summary["total_revenue"] / regional_summary["total_revenue"].sum() * 100
).round(1)
\`\`\``,
  },
  {
    id: 'py_les_12',
    moduleId: 'py_mod_06',
    weekNumber: 6,
    orderIndex: 2,
    title: 'Merging Tables (pd.merge), Concatenation & Pivot Tables',
    summary:
      'Perform SQL-style joins across DataFrames, stack multi-month exports with pd.concat(), and cross-tabulate KPIs with pd.pivot_table().',
    videoUrl: 'https://www.youtube.com/watch?v=wzN1uzfFL5I',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. Relational Joins with \`pd.merge()\`
\`\`\`python
enriched = pd.merge(
    orders_df,
    customers_df,
    on="customer_id",
    how="left",
    validate="many_to_one"
)
\`\`\`

## 2. Executive Pivot Tables in Python
\`\`\`python
matrix = pd.pivot_table(
    df,
    values="net_revenue",
    index="region",
    columns="category",
    aggfunc="sum",
    fill_value=0,
    margins=True,
)
\`\`\``,
  },
  {
    id: 'py_les_13',
    moduleId: 'py_mod_07',
    weekNumber: 7,
    orderIndex: 1,
    title: 'Matplotlib Architecture: Figures, Axes & Trend Charts',
    summary:
      'Build clean, annotated bar, line, and multi-panel Matplotlib visuals using the object-oriented fig, ax API.',
    videoUrl: 'https://www.youtube.com/watch?v=3Xc3CA655Y4',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. Object-Oriented Matplotlib (\`fig, ax\`)
\`\`\`python
import matplotlib.pyplot as plt

monthly = df.groupby("order_month")["net_revenue"].sum()

fig, ax = plt.subplots(figsize=(8, 4))
ax.plot(monthly.index.astype(str), monthly.values, marker="o", linewidth=2.5, color="#2563eb")
ax.set_title("Monthly Net Revenue Trend", fontsize=13, fontweight="bold")
ax.set_xlabel("Month")
ax.set_ylabel("Net Revenue ($)")
ax.grid(axis="y", linestyle="--", alpha=0.4)
plt.tight_layout()
plt.savefig("monthly_revenue.png", dpi=150)
\`\`\``,
  },
  {
    id: 'py_les_14',
    moduleId: 'py_mod_07',
    weekNumber: 7,
    orderIndex: 2,
    title: 'Seaborn Statistical Plots, Distributions & Correlation Heatmaps',
    summary:
      'Visualize distributions, segment variance, and feature correlations quickly using Seaborn histplot, boxplot, barplot, and heatmap.',
    videoUrl: 'https://www.youtube.com/watch?v=6GUZXDef2U0',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. Statistical EDA with Seaborn
\`\`\`python
import seaborn as sns
import matplotlib.pyplot as plt

# Category distribution & outliers
sns.boxplot(data=df, x="category", y="net_revenue")
plt.title("Revenue Distribution by Product Category")
plt.show()

# Correlation Heatmap
corr = df[["units", "unit_price", "discount", "net_revenue"]].corr()
sns.heatmap(corr, annot=True, fmt=".2f", cmap="YlGnBu")
plt.title("Numeric Feature Correlation Matrix")
plt.show()
\`\`\``,
  },
  {
    id: 'py_les_15',
    moduleId: 'py_mod_08',
    weekNumber: 8,
    orderIndex: 1,
    title: 'Modular Pipeline Architecture & Data Quality Assertions',
    summary:
      'Refactor exploratory notebook cells into maintainable Python pipeline functions with automated schema and sanity assertions.',
    videoUrl: 'https://www.youtube.com/watch?v=SugvnHA7ElY',
    durationMinutes: 40,
    isPublished: true,
    content: `## 1. Automated Data Quality Gates
Before exporting or feeding a BI dashboard, enforce automated assertions:

\`\`\`python
def validate_clean_orders(df: pd.DataFrame) -> None:
    required_cols = {"order_id", "region", "category", "net_revenue"}
    missing = required_cols - set(df.columns)
    assert not missing, f"Missing columns: {missing}"
    assert df["order_id"].is_unique, "Duplicate order_id detected!"
    assert (df["net_revenue"] >= 0).all(), "Negative revenue found!"
\`\`\``,
  },
  {
    id: 'py_les_16',
    moduleId: 'py_mod_08',
    weekNumber: 8,
    orderIndex: 2,
    title: 'Automated Churn / Cohort KPI Reporting & CSV Export',
    summary:
      'Run an end-to-end Python pipeline that cleans raw churn data, computes city-level churn KPIs, and exports stakeholder deliverables.',
    videoUrl: 'https://www.youtube.com/watch?v=r-uOLxNrNk8',
    durationMinutes: 45,
    isPublished: true,
    content: `## 1. End-to-End Pipeline Script
\`\`\`python
def run_churn_pipeline(input_csv: str, output_csv: str) -> pd.DataFrame:
    df = pd.read_csv(input_csv)
    df = df.drop_duplicates(subset=["customer_id"]).copy()
    df["age"] = df["age"].fillna(df["age"].median())
    df["tenure_months"] = df["tenure_months"].fillna(df["tenure_months"].median())
    upper = df["monthly_spend"].quantile(0.75) * 2.5
    df["monthly_spend"] = df["monthly_spend"].clip(upper=upper)
    df["churn_flag"] = (df["churned"].str.strip() == "Yes").astype(int)

    summary = df.groupby("city", as_index=False).agg(
        customers=("customer_id", "count"),
        avg_spend=("monthly_spend", "mean"),
        churn_rate_pct=("churn_flag", lambda s: round(s.mean() * 100, 1)),
    )
    summary.to_csv(output_csv, index=False)
    return summary
\`\`\``,
  },
];

export const PYTHON_COURSE_RESOURCES: Omit<LessonResource, 'createdAt'>[] = [
  {
    id: 'py_res_01',
    lessonId: 'py_les_01',
    moduleId: 'py_mod_01',
    title: 'E-Commerce Orders Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/python-sales-sample',
    fileName: 'python_ecommerce_orders.csv',
    isPublished: true,
  },
  {
    id: 'py_res_02',
    lessonId: 'py_les_03',
    moduleId: 'py_mod_02',
    title: 'Python, NumPy & Pandas Quick Reference Guide',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/python-cheatsheet',
    fileName: 'python_pandas_numpy_reference.txt',
    isPublished: true,
  },
  {
    id: 'py_res_03',
    lessonId: 'py_les_05',
    moduleId: 'py_mod_03',
    title: 'E-Commerce Orders Dataset for NumPy Vector Lab',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/python-sales-sample',
    fileName: 'python_ecommerce_orders.csv',
    isPublished: true,
  },
  {
    id: 'py_res_04',
    lessonId: 'py_les_07',
    moduleId: 'py_mod_04',
    title: 'Pandas DataFrame Practice Dataset',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/python-sales-sample',
    fileName: 'python_ecommerce_orders.csv',
    isPublished: true,
  },
  {
    id: 'py_res_05',
    lessonId: 'py_les_09',
    moduleId: 'py_mod_05',
    title: 'Dirty Customer Churn Dataset (Cleaning Lab)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/python-dirty-customers',
    fileName: 'raw_customer_churn_dirty.csv',
    isPublished: true,
  },
  {
    id: 'py_res_06',
    lessonId: 'py_les_11',
    moduleId: 'py_mod_06',
    title: 'GroupBy & Pivot Practice Orders Dataset',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/python-sales-sample',
    fileName: 'python_ecommerce_orders.csv',
    isPublished: true,
  },
  {
    id: 'py_res_07',
    lessonId: 'py_les_13',
    moduleId: 'py_mod_07',
    title: 'EDA Visualization & Seaborn Reference',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/python-cheatsheet',
    fileName: 'python_pandas_numpy_reference.txt',
    isPublished: true,
  },
  {
    id: 'py_res_08',
    lessonId: 'py_les_15',
    moduleId: 'py_mod_08',
    title: 'Raw Customer Churn Pipeline Input (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/python-dirty-customers',
    fileName: 'raw_customer_churn_dirty.csv',
    isPublished: true,
  },
];

export const PYTHON_COURSE_QUIZZES: Omit<Quiz, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'py_quiz_01',
    title: 'Python Module 1 Quiz: Basics, Types & Control Flow',
    description: 'Check your understanding of Python variables, type casting, f-strings, conditionals, and loops.',
    weekNumber: 1,
    moduleId: 'py_mod_01',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'py_quiz_02',
    title: 'Python Module 2 Quiz: Data Structures & Functions',
    description: 'Assess fluency with lists, tuples, dicts, sets, comprehensions, functions, and try/except.',
    weekNumber: 2,
    moduleId: 'py_mod_02',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'py_quiz_03',
    title: 'Python Module 3 Quiz: NumPy Vectorization & Stats',
    description: 'Evaluate NumPy array creation, broadcasting, np.where(), boolean masks, and percentiles.',
    weekNumber: 3,
    moduleId: 'py_mod_03',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'py_quiz_04',
    moduleId: 'py_mod_04',
    title: 'Python Module 4 Quiz: Pandas DataFrames & Indexing',
    description: 'Test pd.read_csv(), .info(), .describe(), boolean filtering, .loc[], and .iloc[].',
    weekNumber: 4,
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'py_quiz_05',
    title: 'Python Module 5 Quiz: Data Cleaning & Outliers',
    description: 'Verify missing value imputation, deduplication, .str text cleaning, and IQR outlier fences.',
    weekNumber: 5,
    moduleId: 'py_mod_05',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'py_quiz_06',
    title: 'Python Module 6 Quiz: GroupBy, Merge & Pivot Tables',
    description: 'Test multi-metric groupby().agg(), pd.merge() join validation, concat, and pivot_table.',
    weekNumber: 6,
    moduleId: 'py_mod_06',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'py_quiz_07',
    title: 'Python Module 7 Quiz: EDA, Matplotlib & Seaborn',
    description: 'Check chart selection, Matplotlib fig/ax customization, Seaborn plots, and correlation heatmaps.',
    weekNumber: 7,
    moduleId: 'py_mod_07',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'py_quiz_08',
    title: 'Python Module 8 Quiz: Analytics Pipelines & Automation',
    description: 'Verify data validation assertions, modular pipeline functions, and automated KPI exports.',
    weekNumber: 8,
    moduleId: 'py_mod_08',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
];

export const PYTHON_COURSE_QUESTIONS: Omit<QuizQuestion, 'createdAt'>[] = [
  // Quiz 1
  {
    id: 'py_qq_01',
    quizId: 'py_quiz_01',
    questionType: 'mcq',
    prompt: 'What is the output type of float("199.50") in Python?',
    options: ['str', 'int', 'float', 'decimal'],
    correctIndex: 2,
    explanation: 'float() explicitly converts a numeric string into a floating-point number.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'py_qq_02',
    quizId: 'py_quiz_01',
    questionType: 'mcq',
    prompt: 'Which f-string formats revenue = 48250.75 as "$48,250.75"?',
    options: [
      'f"${revenue:,.2f}"',
      'f"${revenue:.2d}"',
      'f"${revenue,2f}"',
      'f"${revenue:%2f}"',
    ],
    correctIndex: 0,
    explanation: 'The format specifier :,.2f adds thousands comma separators and two decimal places.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'py_qq_03',
    quizId: 'py_quiz_01',
    questionType: 'true_false',
    prompt: 'In an if/elif/else chain, Python executes every matching branch even after the first True condition.',
    options: ['True', 'False'],
    correctIndex: 1,
    explanation: 'Python short-circuits and executes only the first matching branch in an if/elif/else block.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 2
  {
    id: 'py_qq_04',
    quizId: 'py_quiz_02',
    questionType: 'mcq',
    prompt: 'Which Python collection automatically stores only unique values?',
    options: ['list', 'tuple', 'set', 'dict values'],
    correctIndex: 2,
    explanation: 'A Python set enforces uniqueness, making it ideal for distinct ID checks.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'py_qq_05',
    quizId: 'py_quiz_02',
    questionType: 'mcq',
    prompt: 'What does [x * 2 for x in [1, 2, 3, 4] if x > 2] return?',
    options: ['[2, 4, 6, 8]', '[6, 8]', '[3, 4]', '[4, 6, 8]'],
    correctIndex: 1,
    explanation: 'Only 3 and 4 satisfy x > 2, and multiplying by 2 yields [6, 8].',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'py_qq_06',
    quizId: 'py_quiz_02',
    questionType: 'true_false',
    prompt: 'A try/except block prevents a malformed numeric string like "N/A" from crashing an entire CSV ingestion script.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'Catching ValueError inside a helper function lets you log or assign a safe fallback.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 3
  {
    id: 'py_qq_07',
    quizId: 'py_quiz_03',
    questionType: 'mcq',
    prompt: 'Why are NumPy vectorized operations preferred over Python for-loops on large arrays?',
    options: [
      'They run in compiled C loops over contiguous memory',
      'They automatically save charts to PNG',
      'They only support string columns',
      'They skip floating-point decimals',
    ],
    correctIndex: 0,
    explanation: 'NumPy vectorization avoids Python interpreter overhead by executing C-level array operations.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'py_qq_08',
    quizId: 'py_quiz_03',
    questionType: 'mcq',
    prompt: 'Which NumPy function assigns "High" when arr >= 500 and "Low" otherwise?',
    options: [
      'np.select_if(arr >= 500)',
      'np.where(arr >= 500, "High", "Low")',
      'np.case(arr >= 500, "High", "Low")',
      'np.filter(arr >= 500)',
    ],
    correctIndex: 1,
    explanation: 'np.where(condition, true_val, false_val) evaluates vectorized conditional branching.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'py_qq_09',
    quizId: 'py_quiz_03',
    questionType: 'true_false',
    prompt: 'np.percentile(arr, 50) returns the same value as np.median(arr).',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'The 50th percentile is by definition the median of a distribution.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 4
  {
    id: 'py_qq_10',
    quizId: 'py_quiz_04',
    questionType: 'mcq',
    prompt: 'Which DataFrame method prints column names, data types, and non-null counts?',
    options: ['df.summary()', 'df.info()', 'df.schema()', 'df.meta()'],
    correctIndex: 1,
    explanation: 'df.info() displays the index range, column names, non-null counts, dtypes, and memory usage.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'py_qq_11',
    quizId: 'py_quiz_04',
    questionType: 'mcq',
    prompt: 'What is the key difference between .loc[] and .iloc[] in Pandas?',
    options: [
      '.loc uses label/boolean indexing; .iloc uses 0-based integer positions',
      '.iloc only works on strings; .loc only works on numbers',
      '.loc mutates the CSV file on disk',
      'There is no difference between them',
    ],
    correctIndex: 0,
    explanation: '.loc selects by row/column labels or boolean masks, while .iloc selects by integer position.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'py_qq_12',
    quizId: 'py_quiz_04',
    questionType: 'true_false',
    prompt: 'When combining two conditions in Pandas filtering (e.g. North AND Software), you should wrap each condition in parentheses and use & instead of Python "and".',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'Pandas Series require element-wise & / | operators with parentheses around each comparison.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 5
  {
    id: 'py_qq_13',
    quizId: 'py_quiz_05',
    questionType: 'mcq',
    prompt: 'Which imputation statistic is safest for a skewed numeric column like monthly_spend with extreme outliers?',
    options: ['Mean', 'Median', 'Maximum', 'Zero'],
    correctIndex: 1,
    explanation: 'The median is resistant to extreme outliers, unlike the mean.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'py_qq_14',
    quizId: 'py_quiz_05',
    questionType: 'mcq',
    prompt: 'Which chain removes leading/trailing spaces and standardizes "  new york " to "New York"?',
    options: [
      's.str.clean().str.upper()',
      's.str.strip().str.title()',
      's.str.trim().str.proper()',
      's.strip().capitalize()',
    ],
    correctIndex: 1,
    explanation: 'In Pandas, Series.str.strip().str.title() trims whitespace and title-cases each word.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'py_qq_15',
    quizId: 'py_quiz_05',
    questionType: 'true_false',
    prompt: 'df.drop_duplicates(subset=["customer_id"]) removes rows that share the same customer_id.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'Passing subset=["customer_id"] deduplicates based on the key column rather than requiring all columns to match.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 6
  {
    id: 'py_qq_16',
    quizId: 'py_quiz_06',
    questionType: 'mcq',
    prompt: 'Which parameter in pd.merge(orders, customers, on="customer_id", how="left", validate=...) catches accidental duplicate keys in the customers dimension?',
    options: [
      'validate="many_to_one"',
      'check_unique=True',
      'strict="left"',
      'dedupe=True',
    ],
    correctIndex: 0,
    explanation: 'validate="many_to_one" raises a MergeError if the right lookup table has duplicate join keys.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'py_qq_17',
    quizId: 'py_quiz_06',
    questionType: 'mcq',
    prompt: 'Which function stacks January, February, and March DataFrames with identical columns vertically?',
    options: ['pd.merge()', 'pd.concat([jan, feb, mar], ignore_index=True)', 'pd.pivot_table()', 'pd.join()'],
    correctIndex: 1,
    explanation: 'pd.concat() appends rows vertically across matching columns when axis=0 (default).',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'py_qq_18',
    quizId: 'py_quiz_06',
    questionType: 'true_false',
    prompt: 'Passing margins=True to pd.pivot_table() adds Grand Total row and column summaries.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'margins=True appends an "All" row and column summarizing totals.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 7
  {
    id: 'py_qq_19',
    quizId: 'py_quiz_07',
    questionType: 'mcq',
    prompt: 'Which chart best reveals median, interquartile range (IQR), and outliers across product categories?',
    options: ['Pie chart', 'Boxplot', 'Stacked area chart', 'Donut chart'],
    correctIndex: 1,
    explanation: 'A boxplot displays Q1, median, Q3, whiskers, and outlier points clearly by category.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'py_qq_20',
    quizId: 'py_quiz_07',
    questionType: 'mcq',
    prompt: 'What does annot=True do in sns.heatmap(corr, annot=True)?',
    options: [
      'Sorts columns alphabetically',
      'Prints the numeric correlation coefficient inside each cell',
      'Removes negative correlations',
      'Exports the chart to CSV',
    ],
    correctIndex: 1,
    explanation: 'annot=True writes the numeric correlation value directly onto every heatmap tile.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'py_qq_21',
    quizId: 'py_quiz_07',
    questionType: 'true_false',
    prompt: 'Calling plt.tight_layout() before plt.savefig() helps prevent axis labels from getting clipped.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'tight_layout() automatically adjusts subplot padding so titles and tick labels fit cleanly.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Quiz 8
  {
    id: 'py_qq_22',
    quizId: 'py_quiz_08',
    questionType: 'mcq',
    prompt: 'Why should an analytics pipeline include assert checks such as assert df["order_id"].is_unique?',
    options: [
      'To fail fast if upstream data breaks primary key or schema assumptions',
      'To speed up Matplotlib rendering',
      'To convert CSVs into Excel macros',
      'To bypass try/except blocks',
    ],
    correctIndex: 0,
    explanation: 'Assertions catch silent upstream corruption before bad KPIs reach stakeholders.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'py_qq_23',
    quizId: 'py_quiz_08',
    questionType: 'mcq',
    prompt: 'What does summary.to_csv("output.csv", index=False) prevent?',
    options: [
      'Preventing column headers from saving',
      'Writing an extra unnamed numeric row-index column into the CSV',
      'Compressing floating-point decimals',
      'Sorting rows alphabetically',
    ],
    correctIndex: 1,
    explanation: 'index=False omits Pandas row indices so the exported CSV opens cleanly in Excel or BI tools.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'py_qq_24',
    quizId: 'py_quiz_08',
    questionType: 'true_false',
    prompt: 'Separating ingestion, cleaning, KPI aggregation, and export into small functions makes Python pipelines easier to test and reuse.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'Modular functions allow unit testing each stage independently and reusing logic across cohorts.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
];

export const PYTHON_COURSE_ASSIGNMENTS: Omit<Assignment, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'py_asgn_01',
    title: 'Python Assignment 1: Control Flow, Functions & Safe Price Parser',
    instructions:
      'Using python_ecommerce_orders.csv, write a Python script (.py or .ipynb) using loops, dictionaries, comprehensions, and a try/except safe parser to classify orders by size and summarize total revenue per region.',
    moduleId: 'py_mod_02',
    weekNumber: 2,
    dueDate: '2027-03-15',
    maxMarks: 100,
    tasks: [
      'Write a calculate_net_revenue(units, unit_price, discount) function with docstring',
      'Classify each order into Standard (<$400) or Enterprise (>=$400) using if/elif/else',
      'Compute total revenue per region using a Python dictionary',
      'Format final KPI output with f-strings and upload your .py / .ipynb file',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'py_asgn_02',
    title: 'Python Assignment 2: NumPy Vectorization & Pandas DataFrame Filtering',
    instructions:
      'Load python_ecommerce_orders.csv with Pandas and NumPy. Compute vectorized net_revenue, calculate the 25th/50th/75th percentiles with NumPy, and extract top North & South Enterprise orders using .loc[].',
    moduleId: 'py_mod_04',
    weekNumber: 4,
    dueDate: '2027-03-22',
    maxMarks: 100,
    tasks: [
      'Audit schema with df.info() and df.describe()',
      'Compute vectorized net_revenue and flag High-Value orders with np.where()',
      'Filter North & South Enterprise orders using .loc[] and sort descending',
      'Report mean, median, and 75th percentile order revenue',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'py_asgn_03',
    title: 'Python Assignment 3: Cleaning Dirty Churn Data & GroupBy KPIs',
    instructions:
      'Download raw_customer_churn_dirty.csv. Build a reproducible Pandas cleaning workflow that removes duplicates, caps the 99999 monthly_spend outlier via IQR, imputes missing age/tenure with medians, and summarizes churn rate by city.',
    moduleId: 'py_mod_06',
    weekNumber: 6,
    dueDate: '2027-03-29',
    maxMarks: 100,
    tasks: [
      'Audit nulls and duplicates on raw_customer_churn_dirty.csv',
      'Drop duplicate customer_id rows and impute numeric nulls with median',
      'Detect and cap monthly_spend outliers using Q1, Q3, and 1.5*IQR',
      'Build a groupby("city").agg(...) table showing customer count, avg spend, and churn rate %',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'py_asgn_04',
    title: 'Python Assignment 4: EDA Visualization & Automated Pipeline Export',
    instructions:
      'Perform full Exploratory Data Analysis on python_ecommerce_orders.csv using Matplotlib and Seaborn (bar chart, monthly trend line, and correlation heatmap), and package your cleaning + KPI export into an automated Python script with assertions.',
    moduleId: 'py_mod_08',
    weekNumber: 8,
    dueDate: '2027-04-05',
    maxMarks: 100,
    tasks: [
      'Plot Region vs. Net Revenue bar chart and Monthly Revenue trend line in Matplotlib/Seaborn',
      'Generate an annotated numeric correlation heatmap',
      'Add assert statements verifying unique order_id and non-negative net_revenue',
      'Export clean summary CSV with index=False and submit notebook/script',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'py_asgn_05',
    title: 'Python Assignment 5: Loops, Conditionals & F-String KPI Reports',
    instructions:
      'Using python_ecommerce_orders.csv, write a pure-Python script (using the csv module) that loops through orders, tags high-margin orders with if/elif/else, and prints formatted f-string executive totals.',
    moduleId: 'py_mod_01',
    weekNumber: 1,
    dueDate: '2027-03-11',
    maxMarks: 100,
    tasks: [
      'Read python_ecommerce_orders.csv using Python’s built-in csv.DictReader',
      'Classify each order into Small (<$150), Medium ($150–$499), or Large (>=$500)',
      'Track count and total net revenue across tiers using a for loop',
      'Print formatted summary metrics with f-strings (e.g., f"${rev:,.2f}")',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'py_asgn_06',
    title: 'Python Assignment 6: NumPy Vectorized Pricing & Quantile Benchmarks',
    instructions:
      'Convert the units, unit_price, and discount columns from python_ecommerce_orders.csv into NumPy arrays and perform vectorized net revenue, standard deviation, and np.where() tier flagging without Python loops.',
    moduleId: 'py_mod_03',
    weekNumber: 3,
    dueDate: '2027-03-19',
    maxMarks: 100,
    tasks: [
      'Create NumPy ndarrays for units, unit_price, and discount and inspect .shape/.dtype',
      'Compute vectorized net_revenue = units * unit_price * (1 - discount)',
      'Calculate mean, median, std, and 25th/75th/90th percentiles with np.percentile()',
      'Flag High-Priority orders (>= $400) using np.where() and boolean masks',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'py_asgn_07',
    title: 'Python Assignment 7: Missing Value Imputation & String Hygiene Lab',
    instructions:
      'Download raw_customer_churn_dirty.csv, write a dedicated Pandas cleaning module that audits nulls with .isna().sum(), standardizes city names with .str methods, removes exact duplicates, and flags IQR outliers.',
    moduleId: 'py_mod_05',
    weekNumber: 5,
    dueDate: '2027-03-26',
    maxMarks: 100,
    tasks: [
      'Produce a before-and-after null audit report using df.isna().sum()',
      'Remove duplicate customer_id rows while keeping the first valid observation',
      'Normalize city text using .str.strip().str.title() and impute missing age/tenure',
      'Export the cleaned table to cleaned_churn_audit.csv and upload your .py/.ipynb',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'py_asgn_08',
    title: 'Python Assignment 8: Visual EDA Storytelling with Matplotlib & Seaborn',
    instructions:
      'Create a multi-chart visual EDA notebook on python_ecommerce_orders.csv featuring side-by-side Matplotlib subplots, Seaborn category boxplots, and an annotated correlation heatmap with 4 written insights.',
    moduleId: 'py_mod_07',
    weekNumber: 7,
    dueDate: '2027-04-02',
    maxMarks: 100,
    tasks: [
      'Build a 1x2 Matplotlib figure comparing Regional Revenue and Category Order Count',
      'Plot a Seaborn boxplot showing net_revenue spread across customer_tier',
      'Render an annotated Seaborn correlation heatmap across numeric columns',
      'Include 4 quantified business insights in Markdown cells',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
];

export const PYTHON_COURSE_ASSIGNMENT_FILES: Omit<AssignmentFile, 'createdAt'>[] = [
  {
    id: 'py_af_01',
    assignmentId: 'py_asgn_01',
    title: 'E-Commerce Orders Dataset (CSV)',
    fileName: 'python_ecommerce_orders.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/python-sales-sample',
    fileSize: 980,
    isPublished: true,
  },
  {
    id: 'py_af_02',
    assignmentId: 'py_asgn_02',
    title: 'E-Commerce Orders Dataset (CSV)',
    fileName: 'python_ecommerce_orders.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/python-sales-sample',
    fileSize: 980,
    isPublished: true,
  },
  {
    id: 'py_af_03',
    assignmentId: 'py_asgn_03',
    title: 'Dirty Customer Churn Dataset (CSV)',
    fileName: 'raw_customer_churn_dirty.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/python-dirty-customers',
    fileSize: 640,
    isPublished: true,
  },
  {
    id: 'py_af_04',
    assignmentId: 'py_asgn_04',
    title: 'Python & Pandas Quick Reference',
    fileName: 'python_pandas_numpy_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/python-cheatsheet',
    fileSize: 1650,
    isPublished: true,
  },
  {
    id: 'py_af_05',
    assignmentId: 'py_asgn_05',
    title: 'E-Commerce Orders Dataset (CSV)',
    fileName: 'python_ecommerce_orders.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/python-sales-sample',
    fileSize: 980,
    isPublished: true,
  },
  {
    id: 'py_af_06',
    assignmentId: 'py_asgn_06',
    title: 'E-Commerce Orders Dataset (CSV)',
    fileName: 'python_ecommerce_orders.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/python-sales-sample',
    fileSize: 980,
    isPublished: true,
  },
  {
    id: 'py_af_07',
    assignmentId: 'py_asgn_07',
    title: 'Dirty Customer Churn Dataset (CSV)',
    fileName: 'raw_customer_churn_dirty.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/python-dirty-customers',
    fileSize: 640,
    isPublished: true,
  },
  {
    id: 'py_af_08',
    assignmentId: 'py_asgn_08',
    title: 'E-Commerce Orders Dataset (CSV)',
    fileName: 'python_ecommerce_orders.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/python-sales-sample',
    fileSize: 980,
    isPublished: true,
  },
];

export const PYTHON_COURSE_PROJECTS: Omit<Project, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'proj_py_01',
    title: 'Python Project 1: E-Commerce Revenue & Discount Sensitivity EDA',
    description:
      'Analyze python_ecommerce_orders.csv using Pandas and NumPy to evaluate how discount tiers affect order volume, regional revenue share, and category performance.',
    tools: ['Python', 'NumPy', 'Pandas', 'Seaborn'],
    deliverables: [
      'Clean Jupyter Notebook (.ipynb) or Python script (.py)',
      'Regional & Category groupby KPI table exported to CSV',
      '3 executive insights supported by Seaborn charts',
    ],
    datasetUrl: '/api/datasets/python-sales-sample',
    datasetName: 'python_ecommerce_orders.csv',
    dueDate: '2027-04-12',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_py_02',
    title: 'Python Project 2: Automated Customer Churn Data Cleaning Pipeline',
    description:
      'Build an end-to-end automated Python pipeline that ingests raw_customer_churn_dirty.csv, removes duplicates, handles IQR outliers and missing medians, runs schema assertions, and outputs a clean retention report.',
    tools: ['Python', 'Pandas', 'Data Cleaning', 'Assertions'],
    deliverables: [
      'Modular Python pipeline script with data quality assertions',
      'Before-vs-after data quality audit report',
      'City-level churn rate summary CSV',
    ],
    datasetUrl: '/api/datasets/python-dirty-customers',
    datasetName: 'raw_customer_churn_dirty.csv',
    dueDate: '2027-04-19',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_py_03',
    title: 'Python Project 3: Telecom Churn Driver Analysis & Visualization Suite',
    description:
      'Explore customer_churn_analytics.csv with Pandas, Matplotlib, and Seaborn to uncover churn drivers across contract types, payment methods, tenure, and support tickets.',
    tools: ['Python', 'Pandas', 'Matplotlib', 'Seaborn'],
    deliverables: [
      'EDA notebook with boxplot, barplot, and correlation heatmap',
      'Churn rate breakdown by contract_type and payment_method',
      'Retention recommendations report (PDF or Markdown)',
    ],
    datasetUrl: '/api/datasets/customer-churn-dataset',
    datasetName: 'customer_churn_analytics.csv',
    dueDate: '2027-04-26',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_py_04',
    title: 'Python Project 4: HR Attrition & Compensation Statistical EDA',
    description:
      'Use Pandas and NumPy on hr_employee_attrition.csv to investigate department attrition rates, overtime impact, income quartiles, and satisfaction correlations.',
    tools: ['Python', 'NumPy', 'Pandas', 'Statistics'],
    deliverables: [
      'Python EDA notebook analyzing attrition drivers',
      'Departmental KPI summary table',
      'Visual dashboard export (PNG/PDF) with actionable HR findings',
    ],
    datasetUrl: '/api/datasets/hr-attrition-dataset',
    datasetName: 'hr_employee_attrition.csv',
    dueDate: '2027-05-03',
    maxMarks: 150,
    isPublished: true,
  },
];

export function getQuizIdForPythonModule(moduleId: string): string {
  const found = PYTHON_COURSE_MODULES.find((m) => m.id === moduleId);
  return found?.linkedQuizId || 'py_quiz_01';
}

export function getAssignmentIdForPythonModule(moduleId: string): string {
  const found = PYTHON_COURSE_MODULES.find((m) => m.id === moduleId);
  return found?.linkedAssignmentId || 'py_asgn_01';
}
