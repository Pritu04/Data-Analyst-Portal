// Comprehensive text-first syllabus content for all 10 modules (37 lessons).
// Designed for self-contained reading without external video lectures.

import { CORE_SUBJECT_LESSONS } from './coreSubjectsSyllabus.ts';

export interface DetailedLessonSpec {
  title?: string;
  summary: string;
  content: string;
  durationMinutes: number;
}

const CORE_SUBJECT_MAP: Record<string, DetailedLessonSpec> = Object.fromEntries(
  CORE_SUBJECT_LESSONS.map((les) => [
    les.id,
    {
      title: les.title,
      summary: les.summary,
      content: les.content,
      durationMinutes: les.durationMinutes,
    },
  ])
);

export const DETAILED_LESSONS: Record<string, DetailedLessonSpec> = {
  ...CORE_SUBJECT_MAP,
  les_m01_01: {
    summary:
      'Deep dive into Descriptive, Diagnostic, Predictive, and Prescriptive analytics with business case studies, KPI framing, and decision workflows.',
    durationMinutes: 35,
    content: `## 1. What is Data Analytics?
Data Analytics is the structured process of collecting, cleaning, transforming, and modeling raw operational data to discover actionable patterns and guide business decisions. Unlike raw reporting (which only prints numbers), analytics answers **what happened**, **why it changed**, **what will happen next**, and **what action creates the highest impact**.

> **Key Takeaway:** Every business question must be translated into a measurable **KPI (Key Performance Indicator)**, a clear **granularity** (daily, customer-level, SKU-level), and a **decision owner** before you write a single formula or query.

## 2. The Four Types of Data Analytics

| Analytics Type | Core Question | Typical Techniques | Real Business Example |
| :--- | :--- | :--- | :--- |
| **Descriptive** | What happened? | Totals, averages, YoY growth, pivot dashboards | Monthly revenue dropped 8% in the North region |
| **Diagnostic** | Why did it happen? | Drill-downs, cohort segmentation, correlation | Churn spiked among Month-to-Month mobile users after a fee hike |
| **Predictive** | What is likely to happen? | Regression, time-series forecasting, churn scoring | Forecasting Q4 holiday demand and identifying at-risk accounts |
| **Prescriptive** | What should we do? | A/B test optimization, price elasticity, rules | Offering a 10% annual-plan discount only to high-LTV churn risks |

## 3. Worked Business Scenario: E-Commerce Checkout Drop
Suppose an online retailer notices revenue fell by 14% last month:
1. **Descriptive:** Build a weekly KPI summary showing Orders, Traffic, Conversion Rate, and Average Order Value (AOV). Discover that Traffic stayed flat, while Conversion Rate fell from 3.4% to 2.7%.
2. **Diagnostic:** Segment Conversion Rate by device (Desktop vs. Mobile) and funnel step (Cart -> Shipping -> Payment). Find that Mobile Payment completion dropped 40% after a checkout UI update.
3. **Predictive:** Estimate how much monthly revenue will be lost over the next 90 days if the bug remains unfixed.
4. **Prescriptive:** Roll back the mobile payment form change and run an A/B test on a simplified 1-click checkout flow.

## 4. How Analysts Frame Business Problems
Before touching Excel, SQL, or Python, write a 4-line **Analysis Brief**:
- **Business Goal:** Reduce quarterly customer churn from 6.2% to 4.5%.
- **Primary Metric:** Monthly logo churn rate \`(Churned Customers / Starting Active Customers) * 100\`.
- **Dimensions to Slice:** Plan type, tenure bucket, support ticket count, region.
- **Decision Threshold:** Which segment justifies an automated retention campaign?

## 5. Self-Check Practice
- Pick an app you use daily (food delivery, streaming, or e-commerce) and write one **Descriptive**, **Diagnostic**, **Predictive**, and **Prescriptive** question for its operations team.`,
  },

  les_m01_02: {
    summary:
      'End-to-end Data Analytics lifecycle, analyst responsibilities vs. Data Engineers/Scientists, and classifying structured, semi-structured, and unstructured data sources.',
    durationMinutes: 30,
    content: `## 1. Data Analyst vs. Adjacent Data Roles

| Role | Primary Focus | Core Daily Tools | Primary Output |
| :--- | :--- | :--- | :--- |
| **Data Engineer** | Pipelines, warehousing, ETL reliability | SQL, Python, Spark, Airflow | Clean, governed warehouse tables |
| **Data Analyst** | KPIs, ad-hoc insights, BI dashboards, experimentation | Excel, SQL, Python (Pandas), Power BI/Tableau | Dashboards, root-cause memos, A/B readouts |
| **Data Scientist** | Predictive ML models, deep experimentation | Python, Scikit-learn, PyTorch, SQL | Production scoring models & algorithms |

## 2. The 6-Stage Data Analytics Lifecycle
1. **Requirement Gathering:** Align with stakeholders on the decision, deadline, and metric definitions (avoiding vague requests like "check sales").
2. **Data Collection & Ingestion:** Pull extracts from SQL databases, CSV exports, SaaS APIs (Stripe, HubSpot), or ERP/CRM tools.
3. **Data Cleaning & Validation:** Handle missing values, duplicate IDs, inconsistent date formats, currency mismatches, and impossible outliers.
4. **Exploratory Data Analysis (EDA):** Profile distributions, segment cohorts, check correlations, and validate hypotheses.
5. **Visualization & Storytelling:** Present clear charts (bar, line, funnel) with concise annotations highlighting the "So What?"
6. **Action & Monitoring:** Ship recommendations and track post-launch KPI impact on a recurring dashboard.

## 3. Data Types & Sources Explained
- **Structured Data:** Fixed rows and columns with strict schemas (e.g., PostgreSQL \`orders\` table, CSV sales logs, Excel spreadsheets). Easiest to query with SQL.
- **Semi-Structured Data:** Flexible key-value or nested schemas (e.g., JSON API payloads, web clickstream logs, XML feeds). Often flattened before BI reporting.
- **Unstructured Data:** No predefined tabular schema (e.g., customer support chat transcripts, product reviews, PDFs, images).

## 4. Data Granularity & Grain Checks
Always verify the **grain** (what one row represents) of every table you inspect:
- In \`orders\`, one row = one order ID.
- In \`order_items\`, one row = one SKU inside an order (multiple rows per order!).
- Joining \`orders\` to \`order_items\` without understanding grain causes **fan-out duplication** where order revenue gets counted multiple times.

> **Key Takeaway:** Always run a quick row-count and primary-key uniqueness check on every new dataset before calculating totals.`,
  },

  les_m05_01: {
    summary:
      'Measures of central tendency (mean, median, mode), spread (range, variance, standard deviation, IQR), percentiles/quartiles, and detecting skewed distributions.',
    durationMinutes: 45,
    content: `## 1. Measures of Center: Mean vs. Median vs. Mode
- **Mean (\`μ\` or \`x̄\`):** Sum of values divided by count. Sensitive to extreme outliers (e.g., one billionaire customer inflates average spend).
- **Median (50th percentile):** Middle value when sorted. **Always report Median alongside Mean** for revenue, salary, session duration, and house prices.
- **Mode:** Most frequent value—useful for categorical data (most common payment method or subscription tier).

## 2. Measures of Spread: Variance, Standard Deviation & IQR
Two teams can both have an average order value of $100—one consistently around $95–$105, and another swinging wildly between $10 and $500. Spread measures that volatility:
- **Variance (\`s²\`):** Average squared deviation from the mean: \`Σ(xᵢ - x̄)² / (n - 1)\`.
- **Standard Deviation (\`s\`):** Square root of variance—expressed in the original units (e.g., dollars or seconds).
- **Quartiles & Percentiles:**
  - **Q1 (25th percentile):** 25% of observations fall below this value.
  - **Q2 (50th percentile):** The Median.
  - **Q3 (75th percentile):** 75% of observations fall below this value.
  - **Interquartile Range (IQR):** \`Q3 - Q1\`, capturing the middle 50% of data without outlier distortion.

## 3. Worked Numerical Example
Consider 9 session durations (in seconds): \`[45, 60, 70, 80, 90, 100, 110, 130, 950]\`
1. **Mean:** \`1635 / 9 = 181.7s\` (heavily pulled upward by \`950s\`).
2. **Median (5th value):** \`90s\` (far more representative of a typical user).
3. **Q1:** \`65s\`, **Q3:** \`120s\`, so **IQR = 55s**.
4. **Tukey Outlier Upper Fence:** \`Q3 + 1.5 * IQR = 120 + 82.5 = 202.5s\`. The \`950s\` session is clearly flagged as an outlier!

> **Key Takeaway:** When \`Mean >> Median\`, the distribution is **right-skewed** (typical of spend and income). Report **Median + IQR** as your primary summary.`,
  },

  les_m05_02: {
    summary:
      'Applied probability rules, Bayes intuition, Normal Distribution & Z-scores (68-95-99.7 rule), Central Limit Theorem, and choosing unbiased sampling methods.',
    durationMinutes: 45,
    content: `## 1. Probability Fundamentals for Business Decisions
- **Marginal Probability \`P(A)\`:** Overall conversion rate across all visitors (e.g., \`3%\`).
- **Conditional Probability \`P(A | B)\`:** Probability of conversion *given* the user came from Organic Search (e.g., \`6.5%\`).
- **Bayes Intuition:** Always check the base rate! If only 1% of users are fraudsters, even a 95%-accurate alert rule produces many false positives—combine precision and base rate before blocking users automatically.

## 2. Normal Distribution & Z-Scores
Many natural and aggregated metrics follow a symmetric bell curve defined by Mean (\`μ\`) and Standard Deviation (\`σ\`):
- **68%** of values lie within \`±1σ\` of the mean.
- **95%** of values lie within \`±2σ\` of the mean.
- **99.7%** of values lie within \`±3σ\` of the mean.

### Calculating a Z-Score
\`Z = (x - μ) / σ\` tells you how many standard deviations a point is from the mean:
- If daily orders average \`500\` with \`σ = 40\`, a day with \`600\` orders has \`Z = (600 - 500) / 40 = +2.5\` (top ~0.6% spike—worth investigating!).

## 3. Central Limit Theorem (Why A/B Testing Works)
Even if individual user revenue is heavily skewed, the **sampling distribution of sample means** approaches a Normal distribution as sample size \`n\` grows (\`n >= 30\`). That lets us compute reliable confidence intervals and hypothesis tests.

## 4. Sampling Techniques & Bias Prevention

| Technique | How It Works | When to Use |
| :--- | :--- | :--- |
| **Simple Random** | Every user has equal chance of selection | Uniform populations, baseline experiments |
| **Stratified Sampling** | Sample proportionally within key strata (Region, Plan) | Ensuring small enterprise segments aren't missed |
| **Cluster Sampling** | Sample whole stores/cities randomly | Operational field audits |

> **Common Pitfall:** **Survivorship bias** (analyzing only currently active customers while ignoring churned accounts) and **selection bias** (surveying only app power users) invalidate conclusions even with millions of rows.`,
  },

  les_m05_03: {
    summary:
      'Formulating H0/H1 hypotheses, p-values and Type I/II errors, Pearson correlation vs. covariance, simple linear regression (R²), and designing valid A/B experiments.',
    durationMinutes: 50,
    content: `## 1. Hypothesis Testing Step-by-Step
1. **State Hypotheses:**
   - **Null Hypothesis (\`H₀\`):** There is no difference between Control and Treatment conversion rates.
   - **Alternative Hypothesis (\`H₁\`):** Treatment changes conversion rate compared to Control.
2. **Choose Significance Level (\`α\`):** Standard business threshold is \`α = 0.05\` (5% tolerated false-positive risk).
3. **Compute Test Statistic & p-value:** Run a two-sample t-test (for continuous metrics like revenue/session) or z-test / chi-square (for proportions like conversion rate).
4. **Decision Rule:** If \`p-value < 0.05\`, reject \`H₀\` (statistically significant). Always inspect **practical significance** (dollar lift vs. engineering cost) too!

### Error Types
- **Type I Error (False Positive, \`α\`):** Shipping a winning feature when there was actually no real lift.
- **Type II Error (False Negative, \`β\`):** Missing a genuinely helpful feature because the sample size was too small (low statistical power; target \`80%\` power).

## 2. Covariance, Correlation & Linear Regression
- **Covariance:** Indicates direction (\`+\` or \`-\`) of two variables moving together, but depends on scale.
- **Pearson Correlation (\`r\`):** Standardized between \`-1\` and \`+1\`. Remember: **correlation does not prove causation** (ice cream sales and sunburns correlate because of summer temperature, a confounding variable!).
- **Simple Linear Regression (\`y = β₀ + β₁x + ε\`):**
  - \`β₁\` (slope): expected change in \`y\` for a 1-unit increase in \`x\`.
  - \`R²\` (Coefficient of Determination): proportion of variance in \`y\` explained by \`x\`.

## 3. A/B Testing Checklist (Using \`ab_test_campaign_metrics.csv\`)
- **Randomize cleanly** at the user level (so one user doesn't see both variants).
- **Avoid peeking early:** Stopping a test the moment \`p < 0.05\` inflates false positives drastically—lock sample size up front.
- **Check Sample Ratio Mismatch (SRM):** If you planned a 50/50 split and get 54/46, debug tracking before trusting results.
- **Monitor Guardrail Metrics:** Verify a conversion lift didn't spike refund rates or page load latency.`,
  },

  les_m07_01: {
    summary:
      'Tableau workspace architecture, connecting files/databases, Blue (Discrete) vs. Green (Continuous) pills, Marks card encoding, and core analytical chart patterns.',
    durationMinutes: 40,
    content: `## 1. Tableau Workspace & Data Connections
Tableau supports **Live** connections (queries run directly against the database) and **Extracts (\`.hyper\`)** (compressed local snapshot for ultra-fast interactive exploration).

In the Data Pane, fields are grouped into two core types:
- **Dimensions (Top, Blue by default):** Qualitative categories used to slice data (\`Region\`, \`Category\`, \`Order Date\`).
- **Measures (Bottom, Green by default):** Quantitative numbers that can be aggregated (\`Revenue\`, \`Quantity\`, \`Unit Price\`).

## 2. Discrete (Blue) vs. Continuous (Green) Pills
Understanding pill colors is the secret to mastering Tableau:
- **Blue (Discrete):** Draws **headers/labels** for distinct buckets (e.g., \`YEAR(Order Date)\` creates separate columns \`2025\`, \`2026\`).
- **Green (Continuous):** Draws a **continuous numerical axis** (e.g., continuous \`MONTH(Order Date)\` draws an unbroken timeline).

## 3. Marks Card & Core Charts
Use the **Marks Card** to encode extra insights without adding clutter:
- **Bar Chart:** Dimension on Rows, \`SUM(Revenue)\` on Columns, sorted descending.
- **Line Trend:** Continuous Month on Columns, \`SUM(Revenue)\` on Rows, \`Category\` on Color.
- **Scatter Plot:** \`AVG(Discount)\` on Columns, \`SUM(Revenue)\` on Rows, \`Product Name\` on Detail to spot high-discount low-revenue outliers.
- **Dual-Axis Combo Chart:** Drag a second measure to Columns -> right-click pill -> **Dual Axis** -> **Synchronize Axis** (e.g., Revenue Bars + Profit Margin % Line).`,
  },

  les_m07_02: {
    summary:
      'Building Calculated Fields, Level of Detail (LOD) basics, interactive Filters vs. Parameters, Dashboard Actions, and narrative Tableau Stories.',
    durationMinutes: 45,
    content: `## 1. Calculated Fields & Parameters

\`\`\`text
// 1. Calculated Field: Profitable Discount Flag
IF [Discount Pct] > 0.15 THEN "High Discount"
ELSEIF [Discount Pct] > 0 THEN "Standard Discount"
ELSE "Full Price"
END

// 2. Fixed LOD (Level of Detail): Total Revenue per Customer regardless of sheet filters
{ FIXED [Customer Segment] : SUM([Revenue]) }
\`\`\`

### Using Parameters for What-If & Top-N Analysis
Unlike Filters (which simply include/exclude rows), **Parameters** are user-controlled variables (e.g., \`Top N Products = 5\` or \`Simulated Price Lift = +5%\`):
1. Create Parameter \`p_Top_N\` (Integer, range \`3\` to \`20\`).
2. Right-click -> **Show Parameter**.
3. Drag \`Product Name\` to Filters -> **Top** tab -> By field: Top \`[p_Top_N]\` by \`SUM(Revenue)\`.

## 2. Filter Execution Order in Tableau
Knowing Tableau's Order of Operations avoids subtle bugs:
1. Extract & Data Source Filters
2. **Context Filters** (grey pills—executed *before* Top-N and Fixed LODs!)
3. Dimension Filters & Fixed LODs
4. Measure Filters

> **Common Pitfall:** If you filter to \`Region = "West"\` and also apply a \`Top 5 Products\` filter, Tableau finds the Top 5 products *globally* first and then keeps only those sold in West—unless you right-click Region and select **Add to Context**.

## 3. Interactive Dashboards & Stories
- Use **Tiled** containers (Horizontal / Vertical) for responsive, non-overlapping layouts.
- Enable **Use as Filter** on a summary map/bar chart so clicking a Region dynamically filters all detail sheets.
- Assemble sequential findings into a **Tableau Story** (Tab 1: *Overview*, Tab 2: *Root Cause*, Tab 3: *Action Plan*) for executive walkthroughs.`,
  },

  les_m08_01: {
    summary:
      'Structured Exploratory Data Analysis (EDA) framework, systematic missing-value imputation strategies, and statistical outlier detection (IQR & Z-score) with documentation.',
    durationMinutes: 50,
    content: `## 1. Structured 4-Step EDA Framework
Never jump straight to charts or models. Execute EDA systematically:
1. **Structural Audit:** Row count, column types, primary key uniqueness, date coverage gaps.
2. **Univariate Profiling:** Check distributions of every numeric column (mean, median, min, max, skewness) and value counts of categorical columns (\`df["region"].value_counts(dropna=False)\`).
3. **Bivariate & Cohort Analysis:** Compare target metrics across segments (e.g., churn rate by contract type, AOV by acquisition channel).
4. **Anomaly & Data-Leakage Audit:** Spot sentinel values (\`-999\`, \`99999\`, \`1970-01-01\`) or post-event columns that shouldn't exist at prediction time.

## 2. Missing Value Treatment Matrix

| Missingness Pattern | Recommended Strategy | When to Avoid |
| :--- | :--- | :--- |
| **< 3% random missingness** | Drop affected rows (\`dropna\`) | Small datasets where every row matters |
| **Symmetric numeric column** | Impute with **Mean** | Heavily skewed spend/income data |
| **Skewed numeric column** | Impute with **Median** + add \`_was_missing\` flag | When missingness itself carries zero signal |
| **Categorical column** | Fill with \`"Unknown"\` or mode | Guessing a category without domain basis |
| **Time-series metric** | Forward-fill (\`ffill\`) or linear interpolation | Across unrelated entities (always group by ID first!) |

## 3. Outlier Detection: IQR vs. Z-Score

\`\`\`python
# Method A: Tukey IQR Fence (Best for skewed business data)
q1 = df["order_value"].quantile(0.25)
q3 = df["order_value"].quantile(0.75)
iqr = q3 - q1
outliers_iqr = df[(df["order_value"] < q1 - 1.5 * iqr) | (df["order_value"] > q3 + 1.5 * iqr)]

# Method B: Z-Score (Best for roughly normal distributions)
z_scores = (df["session_sec"] - df["session_sec"].mean()) / df["session_sec"].std()
outliers_z = df[z_scores.abs() > 3]
\`\`\`

> **Key Takeaway:** **Never delete an outlier automatically!** First verify whether it is a *data entry error* (e.g., \`age = 290\`) or a *real high-value VIP customer*—deleting VIPs destroys your revenue analysis!`,
  },

  les_m08_02: {
    summary:
      'KPI driver trees, trend & seasonality decomposition, moving averages and baseline forecasting, plus practical Machine Learning concepts (regression vs. classification) for analysts.',
    durationMinutes: 50,
    content: `## 1. KPI Driver Trees (Turning Metrics into Levers)
Never report a top-line KPI in isolation—decompose it into mathematical drivers:
- \`E-Commerce Revenue = Traffic × Conversion Rate × Average Order Value (AOV)\`
- \`SaaS MRR = Active Customers × ARPU\` (driven by \`New + Expansion - Churned MRR\`)
When Revenue drops 10%, a driver tree immediately isolates which lever moved.

## 2. Trend Analysis & Baseline Forecasting
Time-series data combines **Trend** (long-term direction), **Seasonality** (weekly/holiday cycles), and **Noise**:

\`\`\`python
# 7-day rolling average smooths daily noise to reveal true trend
daily["rev_7d_ma"] = daily["revenue"].rolling(window=7).mean()

# Year-over-Year (YoY) comparison removes seasonal bias
monthly["yoy_growth_pct"] = monthly["revenue"].pct_change(periods=12) * 100
\`\`\`

### Simple Forecasting Methods
- **Moving Average / Seasonal Naive:** Baseline benchmark (\`Forecast_Dec = Last_Year_Dec × YoY_Growth_Factor\`).
- **Linear Trend / Exponential Smoothing (Holt-Winters):** Captures trend + recurring seasonal peaks for quarterly budget planning. Always measure forecast accuracy with **MAPE** (Mean Absolute Percentage Error).

## 3. Introduction to Machine Learning for Data Analysts
You don't need to build deep neural networks to use ML concepts effectively:

| Problem Type | Goal | Classic Models | Evaluation Metrics |
| :--- | :--- | :--- | :--- |
| **Regression** | Predict a continuous number (revenue, LTV, delivery time) | Linear Regression, Random Forest Regressor | **MAE, RMSE, R²** |
| **Classification** | Predict a category (churn Yes/No, fraud Yes/No) | Logistic Regression, Decision Tree, XGBoost | **Precision, Recall, F1, ROC-AUC** |
| **Clustering** | Group similar customers without labels (RFM segments) | K-Means Clustering | Silhouette Score, Elbow Plot |

> **Critical ML Rule:** Always split data into **Train (80%)** and **Test (20%)** (or chronological time split for time-series) *before* scaling or imputing, so your evaluation reflects true unseen performance.`,
  },

  les_m09_01: {
    summary:
      'Step-by-step execution blueprints for Projects 1–4: Excel Sales Dashboard, SQL Customer Analysis, Python Data Cleaning & EDA, and Power BI Sales Dashboard.',
    durationMinutes: 45,
    content: `## Portfolio Blueprint Structure (Use for Every Project)
Every project in your portfolio should follow a crisp 4-part narrative that hiring managers can scan in 60 seconds:
1. **Business Problem & KPIs:** 2–3 sentences defining the stakeholder question and primary metrics.
2. **Data Cleaning & Preparation:** Document duplicates removed, nulls imputed, and schema joins.
3. **Analysis & Visuals:** Clean charts, SQL queries, or interactive dashboard screenshots.
4. **Actionable Recommendations:** Quantified insights (e.g., *"Shifting 15% of discount budget from low-margin Accessories to Enterprise Software boosts net margin by +2.4 pts"*).

## Project 1: Sales Analysis Dashboard using Excel
- **Dataset:** \`retail_sales_2025_2026.csv\`
- **Required Steps:** Convert to Table (\`Ctrl+T\`), compute Net Revenue & Discount Impact, enrich with \`XLOOKUP\`/\`SUMIFS\`, create 3 Pivot Tables (Monthly Trend, Category Mix, Regional Performance), connect Slicers, and assemble a 1-page Dashboard tab.

## Project 2: SQL-Based Customer Analysis
- **Dataset:** \`customer_orders_schema_and_seed.sql\`
- **Required Steps:** Write queries computing total spend per customer, \`LEFT JOIN\` inactive accounts, \`CASE\` tier segmentation (\`VIP/Core/Starter\`), \`DENSE_RANK()\` top customers per city, and a reusable monthly revenue \`VIEW\`.

## Project 3: Python Data Cleaning and EDA
- **Dataset:** \`raw_customer_churn_dirty.csv\`
- **Required Steps:** Load in Pandas, audit \`isna()\` and \`duplicated()\`, deduplicate \`customer_id\`, impute \`age\`/\`tenure_months\`, flag \`99999.00\` spend outlier via IQR, and plot Matplotlib/Seaborn charts comparing churned vs. retained cohorts.

## Project 4: Power BI Sales Dashboard
- **Dataset:** \`powerbi_regional_sales_fact.csv\`
- **Required Steps:** Clean in Power Query, model Star Schema (\`Dim_Date\`, \`Dim_Region\`, \`Dim_Product\`), author DAX measures (\`Net Sales\`, \`Gross Margin %\`, \`Prior Month Sales\`), and build an interactive multi-slicer report.`,
  },

  les_m09_02: {
    summary:
      'Step-by-step execution blueprints for Projects 5–7: HR Analytics Dashboard, E-Commerce Business Analysis, and Customer Churn Analysis with statistical & BI deliverables.',
    durationMinutes: 50,
    content: `## Project 5: HR Analytics Dashboard
- **Dataset:** \`hr_employee_attrition.csv\`
- **Core Questions:** What is the overall Attrition Rate? Which departments, salary bands, and overtime groups exhibit the highest turnover? How does tenure correlate with attrition?
- **Execution Plan:**
  1. Profile attrition rate overall and by \`Department\`, \`OverTime\`, and \`JobSatisfaction\`.
  2. Test whether overtime employees churn significantly more than non-overtime peers.
  3. Build an interactive dashboard featuring Attrition Rate KPI card, Department Heatmap, and Satisfaction vs. Tenure breakdown + a 3-point retention memo.

## Project 6: E-Commerce Business Analysis
- **Dataset:** \`ecommerce_transactions_cohort.csv\`
- **Core Questions:** Which countries and SKUs generate the top 80% of revenue (Pareto analysis)? What does Month-1 vs. Month-3 repeat purchase retention look like?
- **Execution Plan:**
  1. Clean negative/canceled quantities and missing customer IDs.
  2. Calculate **RFM** (Recency, Frequency, Monetary) scores per customer in SQL/Python.
  3. Build a cohort retention matrix and an executive strategy PDF prioritizing top repeat-buyer segments.

## Project 7: Customer Churn Analysis (Flagship Capstone)
- **Dataset:** \`customer_churn_analytics.csv\`
- **Core Questions:** Which contract types, monthly charge thresholds, and support-ticket frequencies drive churn? How much annual recurring revenue (ARR) is at risk?
- **Execution Plan:**
  1. Run Python EDA comparing churn rate across \`Contract_Type\` (Month-to-Month vs. Annual) and \`Support_Tickets\`.
  2. Validate statistical significance with a hypothesis test (\`p < 0.05\`).
  3. Build a Power BI / Executive Scorecard quantifying **At-Risk ARR** and recommending targeted annual-upgrade incentives.`,
  },

  les_m10_01: {
    summary:
      'Crafting an ATS-ready Data Analyst resume with quantified impact bullets, optimizing LinkedIn headline/skills, and structuring recruiter-friendly GitHub project READMEs.',
    durationMinutes: 40,
    content: `## 1. Writing Quantified Data Analyst Resume Bullets
Recruiters spend ~7 seconds scanning a resume. Replace vague duties (*"Analyzed sales data in SQL"*) with the **Action + Tool + Quantified Business Result** formula:
- *"Built an interactive Power BI Star Schema dashboard across 12 regional SKUs using Power Query and DAX, surfacing $18K in margin leakage from excessive discounting."*
- *"Cleaned 50K+ dirty customer records in Python (Pandas) and automated IQR anomaly checks, cutting weekly reporting prep time by 60%."*
- *"Wrote SQL cohort retention queries (CTEs & Window Functions) to isolate high-churn Month-to-Month segments, informing a targeted retention offer."*

### ATS Resume Structure
1. **Header:** Name, City, Email, LinkedIn URL, GitHub Portfolio URL.
2. **Technical Skills:** Group cleanly: \`SQL (PostgreSQL, MySQL) · Excel (XLOOKUP, Pivots) · Python (Pandas, NumPy, Seaborn) · Power BI (DAX, Power Query) · Statistics (A/B Testing)\`.
3. **Projects (Top 3–4):** Include tools used, dataset scale, and quantified findings.
4. **Experience / Internship & Education:** Highlight coursework, certifications, and measurable deliverables.

## 2. LinkedIn & GitHub Portfolio Optimization
- **LinkedIn Headline:** \`Data Analyst | SQL · Python · Power BI · Excel | Turning Raw Data into Revenue & Retention Insights\` (avoid *"Aspiring"*—present the skills you have already demonstrated!).
- **GitHub Repository Standard:** Pin your top 3–4 projects. Every repo MUST include:
  - Problem statement & business context
  - Tools & data pipeline steps
  - **Embedded dashboard screenshots / charts** right in \`README.md\`
  - Key insights & business recommendations at the top (so non-technical hiring managers read them immediately).`,
  },

  les_m10_02: {
    summary:
      'Comprehensive interview prep: must-know SQL, Excel, Python, Statistics, and Power BI technical questions, structured business case-study frameworks, and mock interview strategy.',
    durationMinutes: 55,
    content: `## 1. High-Frequency Technical Interview Q&A

### SQL
- **\`WHERE\` vs. \`HAVING\`:** \`WHERE\` filters rows before grouping; \`HAVING\` filters aggregated groups after \`GROUP BY\`.
- **\`RANK()\` vs. \`DENSE_RANK()\` vs. \`ROW_NUMBER()\`:** With ties \`[100, 100, 80]\`, \`ROW_NUMBER\` gives \`1,2,3\`, \`RANK\` gives \`1,1,3\`, and \`DENSE_RANK\` gives \`1,1,2\`.
- **Handling NULLs in Joins/Aggregates:** \`COUNT(*)\` counts NULLs while \`COUNT(col)\` skips them; \`LEFT JOIN\` + \`WHERE right.id IS NULL\` finds unmatched records.

### Excel & Power BI
- **\`XLOOKUP\` vs. \`VLOOKUP\`:** \`XLOOKUP\` searches left or right, defaults to exact match, and includes native fallback without breaking on inserted columns.
- **Star Schema & DAX \`CALCULATE\`:** Dimensions (\`1\`) filter Facts (\`*\`); \`CALCULATE\` evaluates an expression under modified filter context; \`DIVIDE(a, b, 0)\` prevents zero-division errors.

### Python & Statistics
- **Pandas \`loc\` vs. \`iloc\`:** \`loc\` selects by label/boolean mask; \`iloc\` selects by integer position.
- **Mean vs. Median:** Use Median + IQR on skewed commercial metrics; verify \`p < 0.05\` AND practical business lift in A/B tests.

## 2. Structured Framework for Business Case Study Interviews
When asked: *"Checkout conversion dropped 15% this week—how do you investigate?"* follow these 5 steps out loud:
1. **Clarify & Scope:** Is it across all regions/devices or localized? Was tracking/logging changed?
2. **Check External & Seasonality Factors:** Holiday ending, competitor promo, marketing campaign mix shift?
3. **Segment Internal Funnel:** Break conversion down by Acquisition Channel -> Device (iOS/Android/Web) -> Funnel Step (Cart -> Shipping -> Payment).
4. **Formulate & Test Hypotheses:** e.g., *"Mobile iOS payment gateway timed out after Tuesday's release."*
5. **Recommend Action & Success Metric:** Roll back/patch payment API and monitor 7-day Mobile Conversion Rate + Error Rate.

## 3. Final Readiness Action Plan
- Complete all **5 Practical Assignments** and **7 Real-World Projects**.
- Score **>= 70%** on the **25-minute Final Job-Ready Mock Test** in the Assessments tab.
- Verify all modules are marked complete in the Syllabus tab to unlock your verifiable Internship Certificate.`,
  },
};
