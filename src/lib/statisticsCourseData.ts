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

export const STATISTICS_COURSE_PROGRAM_ID = 'prog_stats_course_2026';

export type StatisticsSectionKey =
  | 'Descriptive Statistics'
  | 'Probability & Distributions'
  | 'Hypothesis Testing & A/B'
  | 'Correlation, Regression & Forecasting';

export interface StatisticsCourseModuleSpec
  extends Omit<SyllabusModule, 'createdAt' | 'updatedAt'> {
  sectionName: StatisticsSectionKey;
  linkedAssignmentId: string;
  linkedQuizId: string;
  sampleDatasetSlug: string;
  sampleDatasetName: string;
}

export const STATISTICS_COURSE_MODULES: StatisticsCourseModuleSpec[] = [
  {
    id: 'stats_mod_01',
    programId: STATISTICS_COURSE_PROGRAM_ID,
    weekNumber: 1,
    orderIndex: 1,
    sectionName: 'Descriptive Statistics',
    title: 'Module 1: Data Types, Sampling Methods & Central Tendency',
    description:
      'Classify nominal, ordinal, interval, and ratio variables, select unbiased sampling frames, and choose between Mean, Median, and Mode on skewed business metrics.',
    objectives: [
      'Classify KPIs into Nominal, Ordinal, Interval, and Ratio measurement scales',
      'Spot selection bias and survivorship bias in survey and product telemetry',
      'Compare Mean vs. Median on right-skewed order values and salaries',
      'Select weighted averages when aggregating conversion or margin rates',
    ],
    practicalExercise:
      'Load order_value_usd in the Descriptive Lab, compare Mean vs. Median before and after an extreme VIP outlier ($420), and explain which center metric belongs on an executive report.',
    isPublished: true,
    linkedAssignmentId: 'stats_asgn_05',
    linkedQuizId: 'stats_quiz_01',
    sampleDatasetSlug: 'statistics-retail-experiments',
    sampleDatasetName: 'statistics_retail_experiments.csv',
  },
  {
    id: 'stats_mod_02',
    programId: STATISTICS_COURSE_PROGRAM_ID,
    weekNumber: 2,
    orderIndex: 2,
    sectionName: 'Descriptive Statistics',
    title: 'Module 2: Spread, Variance, IQR & Tukey Outlier Detection',
    description:
      'Quantify metric volatility with Range, Sample Variance (s²), Standard Deviation (s), Quartiles, and 1.5×IQR Tukey fences to isolate data entry errors vs. VIP segments.',
    objectives: [
      'Compute Sample Variance (n−1 Bessel correction) and Standard Deviation',
      'Calculate Q1, Q3, and Interquartile Range (IQR = Q3 − Q1)',
      'Flag statistical outliers programmatically using Lower and Upper Tukey Fences',
      'Compare Coefficient of Variation (CV) across datasets with different scales',
    ],
    practicalExercise:
      'Inspect session_duration_sec and order_value_usd in the Descriptive & IQR Outlier Lab to identify Upper Fence breaches and measure how removing an outlier shifts s.',
    isPublished: true,
    linkedAssignmentId: 'stats_asgn_01',
    linkedQuizId: 'stats_quiz_02',
    sampleDatasetSlug: 'statistics-retail-experiments',
    sampleDatasetName: 'statistics_retail_experiments.csv',
  },
  {
    id: 'stats_mod_03',
    programId: STATISTICS_COURSE_PROGRAM_ID,
    weekNumber: 3,
    orderIndex: 3,
    sectionName: 'Probability & Distributions',
    title: 'Module 3: Probability Rules, Conditional Odds & Bayes Theorem',
    description:
      'Apply addition/multiplication probability rules, compute funnel conditional probabilities P(Purchase|AddToCart), and update churn or fraud risk beliefs using Bayes Theorem.',
    objectives: [
      'Separate mutually exclusive vs. independent business events',
      'Compute joint and conditional probabilities from contingency tables',
      'Apply Bayes Theorem to calibrate fraud alerts and churn classifiers',
      'Explain base-rate fallacy when rare events generate high false positives',
    ],
    practicalExercise:
      'Compute P(Converted | Variant = B) vs. P(Converted | Variant = A) from statistics_retail_experiments.csv and evaluate relative conversion odds.',
    isPublished: true,
    linkedAssignmentId: 'stats_asgn_06',
    linkedQuizId: 'stats_quiz_03',
    sampleDatasetSlug: 'statistics-retail-experiments',
    sampleDatasetName: 'statistics_retail_experiments.csv',
  },
  {
    id: 'stats_mod_04',
    programId: STATISTICS_COURSE_PROGRAM_ID,
    weekNumber: 4,
    orderIndex: 4,
    sectionName: 'Probability & Distributions',
    title: 'Module 4: Normal Distribution, Z-Scores & Central Limit Theorem',
    description:
      'Master Binomial, Poisson, and Normal probability distributions, standardize metrics via Z-scores, and apply the Central Limit Theorem (CLT) and Standard Error.',
    objectives: [
      'Match conversion counts (Binomial), ticket arrivals (Poisson), and latency (Normal)',
      'Calculate Z = (x − μ) / σ and convert Z-scores into tail probabilities',
      'Apply the 68-95-99.7 Empirical Rule for anomaly alerting thresholds',
      'Use Standard Error SE = σ / √n to quantify sampling uncertainty',
    ],
    practicalExercise:
      'Use the Z-Score Explorer with μ = 180s and σ = 45s to find the exact percentile rank and upper-tail probability for a 270-second customer session.',
    isPublished: true,
    linkedAssignmentId: 'stats_asgn_02',
    linkedQuizId: 'stats_quiz_04',
    sampleDatasetSlug: 'statistics-cheatsheet',
    sampleDatasetName: 'statistics_for_analysts_reference.txt',
  },
  {
    id: 'stats_mod_05',
    programId: STATISTICS_COURSE_PROGRAM_ID,
    weekNumber: 5,
    orderIndex: 5,
    sectionName: 'Hypothesis Testing & A/B',
    title: 'Module 5: Confidence Intervals, Margins of Error & Sample Size',
    description:
      'Construct 90%, 95%, and 99% confidence intervals for means and proportions, interpret overlapping intervals, and size A/B experiments with Minimum Detectable Effect (MDE).',
    objectives: [
      'Construct and interpret 95% confidence intervals around sample conversion rates',
      'Balance Confidence Level (1 − α), Power (1 − β = 80%), and Minimum Detectable Effect',
      'Explain why doubling precision requires 4× the sample size',
      'Avoid peeking bias and early stopping errors in live product tests',
    ],
    practicalExercise:
      'Test Control vs. Treatment sample sizes in the A/B Hypothesis Calculator and observe how increasing n narrows the 95% Confidence Interval around lift.',
    isPublished: true,
    linkedAssignmentId: 'stats_asgn_07',
    linkedQuizId: 'stats_quiz_05',
    sampleDatasetSlug: 'statistics-ab-test',
    sampleDatasetName: 'ab_test_campaign_metrics.csv',
  },
  {
    id: 'stats_mod_06',
    programId: STATISTICS_COURSE_PROGRAM_ID,
    weekNumber: 6,
    orderIndex: 6,
    sectionName: 'Hypothesis Testing & A/B',
    title: 'Module 6: Hypothesis Testing, p-Values, t-Tests & Chi-Square',
    description:
      'Formulate null/alternative hypotheses, select Z-test, Welch t-test, ANOVA, or Chi-Square tests, interpret p-values accurately, and guard against Type I/II errors.',
    objectives: [
      'State H₀ and H₁ cleanly for one-tailed vs. two-tailed experiments',
      'Select two-proportion Z-test, independent t-test, or Chi-Square based on data type',
      'Interpret p-value properly without confusing statistical and practical significance',
      'Control Type I (α false positive) and Type II (β false negative) error trade-offs',
    ],
    practicalExercise:
      'Run a two-proportion Z-test on Control (1,200 visitors, 108 conversions) vs. Treatment (1,200 visitors, 144 conversions) at α = 0.05 and report your shipping decision.',
    isPublished: true,
    linkedAssignmentId: 'stats_asgn_03',
    linkedQuizId: 'stats_quiz_06',
    sampleDatasetSlug: 'statistics-ab-test',
    sampleDatasetName: 'ab_test_campaign_metrics.csv',
  },
  {
    id: 'stats_mod_07',
    programId: STATISTICS_COURSE_PROGRAM_ID,
    weekNumber: 7,
    orderIndex: 7,
    sectionName: 'Correlation, Regression & Forecasting',
    title: 'Module 7: Covariance, Pearson r, Spearman Rank & Spurious Links',
    description:
      'Measure linear strength with Pearson r and monotonic rank correlation with Spearman ρ, audit lurking confounding variables, and detect Simpson Paradox reversals.',
    objectives: [
      'Compute Pearson r and distinguish direction vs. strength (−1 to +1)',
      'Choose Spearman rank correlation when variables are ordinal or outlier-heavy',
      'Identify confounding variables and avoid mistaking correlation for causation',
      'Spot Simpson Paradox where segmented trends reverse aggregated averages',
    ],
    practicalExercise:
      'Switch between Marketing Spend vs. Order Value and Session Duration vs. Order Value in the Correlation & OLS Lab, toggling outlier ST-12 to inspect Pearson r stability.',
    isPublished: true,
    linkedAssignmentId: 'stats_asgn_08',
    linkedQuizId: 'stats_quiz_07',
    sampleDatasetSlug: 'statistics-retail-experiments',
    sampleDatasetName: 'statistics_retail_experiments.csv',
  },
  {
    id: 'stats_mod_08',
    programId: STATISTICS_COURSE_PROGRAM_ID,
    weekNumber: 8,
    orderIndex: 8,
    sectionName: 'Correlation, Regression & Forecasting',
    title: 'Module 8: OLS Linear Regression, R² Diagnostics & Forecasting',
    description:
      'Fit Ordinary Least Squares regression models ŷ = mx + b, interpret slope coefficients, R², Adjusted R², residual plots, and evaluate forecasting error with MAE and RMSE.',
    objectives: [
      'Estimate OLS slope m and intercept b from covariance and x-variance',
      'Interpret R² (variance explained) and recognize overfitting risks',
      'Check residual homoscedasticity and non-linear curvature warnings',
      'Evaluate forecast accuracy using MAE, RMSE, and MAPE',
    ],
    practicalExercise:
      'Fit an OLS line predicting Order Value from Marketing Spend in the Regression Lab, inspect R², and predict revenue at $40 marketing spend.',
    isPublished: true,
    linkedAssignmentId: 'stats_asgn_04',
    linkedQuizId: 'stats_quiz_08',
    sampleDatasetSlug: 'statistics-retail-experiments',
    sampleDatasetName: 'statistics_retail_experiments.csv',
  },
];

export const STATISTICS_COURSE_LESSONS: Omit<Lesson, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'stats_les_01',
    moduleId: 'stats_mod_01',
    weekNumber: 1,
    orderIndex: 1,
    title: 'Measurement Scales & Sampling Without Bias',
    summary:
      'Distinguish Nominal, Ordinal, Interval, and Ratio variables and design unbiased samples for reliable analytics.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. The Four Measurement Scales (NOIR)
Selecting the wrong chart or hypothesis test usually happens because an analyst misclassifies variable types:
- **Nominal:** Unordered categories (\`Region\`, \`Payment_Method\`, \`Variant\`). Summarize with counts & Mode.
- **Ordinal:** Ordered ranks with unequal spacing (\`NPS_Tier\`, \`Ticket_Priority\`). Summarize with Median & percentiles.
- **Interval:** Ordered numeric scale without a true zero (\`Temperature_C\`, \`Calendar_Year\`). Differences are valid, ratios are not.
- **Ratio:** Numeric scale with an absolute zero (\`Order_Value_USD\`, \`Marketing_Spend\`, \`Session_Duration_Sec\`). All arithmetic and ratios apply.

## 2. Common Sampling Traps
- **Selection Bias:** Surveying only active power users overstates satisfaction.
- **Survivorship Bias:** Analyzing only non-churned accounts ignores why early cohorts left.
- **Stratified Sampling Fix:** Partition traffic by \`Region\` or \`Device\` first so small segments stay proportionally represented.`,
  },
  {
    id: 'stats_les_02',
    moduleId: 'stats_mod_01',
    weekNumber: 1,
    orderIndex: 2,
    title: 'Mean, Median, Mode & Skewness in Business KPIs',
    summary:
      'Know when skewed revenue or latency data makes Median dramatically more trustworthy than Arithmetic Mean.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 25,
    isPublished: true,
    content: `## 1. Choosing the Right Measure of Center
- **Mean (\`x̄ = Σx / n\`):** Sensitive to every value. Ideal for total revenue capacity planning (\`Total = n × Mean\`), risky for skewed distributions.
- **Median (50th Percentile):** Immune to extreme outliers. Always report Median alongside Mean for \`Order Value\`, \`Household Income\`, and \`Support Resolution Time\`.
- **Mode:** Most frequent value; essential for discrete/nominal fields like top \`Sub_Category\`.

## 2. Diagnosing Skewness Quickly
- \`Mean > Median\` → **Right-skewed** (few huge enterprise orders pull the Mean upward).
- \`Mean < Median\` → **Left-skewed** (few zero-value failed sessions pull the Mean downward).
- \`Mean ≈ Median\` → **Symmetric** (bell-shaped distribution).`,
  },
  {
    id: 'stats_les_03',
    moduleId: 'stats_mod_02',
    weekNumber: 2,
    orderIndex: 1,
    title: 'Sample Variance, Standard Deviation & Bessel Correction',
    summary:
      'Measure spread around the mean cleanly and understand why sample formulas divide by n−1 instead of n.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Why Averages Alone Lie
Two marketing channels can both average \`$120\` revenue per campaign—one steady between \`$115–$125\`, another swinging wildly from \`$10\` to \`$230\`.

## 2. Sample Variance & Standard Deviation
For sample data (almost all business tables), divide squared deviations by \`n − 1\` (**Bessel's Correction**) so sample variance doesn't underestimate population variance:
\`\`\`
s² = Σ(xᵢ − x̄)² / (n − 1)
s  = √s²
\`\`\`
- **Coefficient of Variation (\`CV = s / x̄\`):** Standardizes dispersion so you can compare volatility between \`Order_Value ($)\` and \`Session_Duration (sec)\`.`,
  },
  {
    id: 'stats_les_04',
    moduleId: 'stats_mod_02',
    weekNumber: 2,
    orderIndex: 2,
    title: 'Quartiles, IQR & 1.5×IQR Outlier Fences',
    summary:
      'Build robust anomaly filters using Q1, Q3, Interquartile Range, and Tukey fences.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Non-Parametric Spread with IQR
Just as Median resists outliers, **IQR** measures spread of the middle 50% of observations:
- \`Q1\` = 25th percentile
- \`Q3\` = 75th percentile
- \`IQR = Q3 − Q1\`

## 2. Tukey Outlier Fences
- **Lower Fence:** \`Q1 − 1.5 × IQR\`
- **Upper Fence:** \`Q3 + 1.5 × IQR\`

> **Analyst Workflow:** Never delete an outlier blindly! Flag rows breaching Tukey fences, check whether they are telemetry bugs (e.g., negative duration) or genuine high-value B2B bulk orders, and document both views.`,
  },
  {
    id: 'stats_les_05',
    moduleId: 'stats_mod_03',
    weekNumber: 3,
    orderIndex: 1,
    title: 'Joint, Marginal & Conditional Funnel Probabilities',
    summary:
      'Read contingency tables accurately and measure P(Conversion | Variant) across funnel steps.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Conditional Probability in Funnels
\`P(B | A) = P(A ∩ B) / P(A)\` answers: *"Given a visitor entered checkout (A), what is the probability they completed purchase (B)?"*
- **Independence Check:** Two events are independent only if \`P(B | A) = P(B)\`. If conversion differs strongly by device (\`Mobile\` vs \`Desktop\`), conversion is **dependent** on device.

## 2. Contingency Table Sanity
Always verify denominators carefully:
- \`P(Variant B ∩ Converted)\` divides by **all sessions**.
- \`P(Converted | Variant B)\` divides only by **Variant B sessions**.`,
  },
  {
    id: 'stats_les_06',
    moduleId: 'stats_mod_03',
    weekNumber: 3,
    orderIndex: 2,
    title: 'Bayes Theorem & Avoiding the Base-Rate Fallacy',
    summary:
      'Update prior risk probabilities using observed evidence without overreacting to false alarms.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Bayes Formula for Analysts
\`\`\`
P(Fraud | Alert) = [ P(Alert | Fraud) × P(Fraud) ] / P(Alert)
\`\`\`
Suppose fraud occurs in only **1%** of transactions (\`P(Fraud) = 0.01\`), and a rule catches **95%** of fraud but flags **5%** of legitimate orders:
- Out of 1,000 orders: \`10\` true frauds → \`9.5\` flagged; \`990\` legitimate → \`49.5\` false alarms!
- Actual \`P(Fraud | Alert) = 9.5 / (9.5 + 49.5) ≈ 16.1%\`.
Understanding base rates prevents operations teams from shutting down valid customers.`,
  },
  {
    id: 'stats_les_07',
    moduleId: 'stats_mod_04',
    weekNumber: 4,
    orderIndex: 1,
    title: 'Binomial, Poisson & Normal Distributions in Practice',
    summary:
      'Select the right theoretical distribution for conversion rates, support ticket arrivals, and continuous KPIs.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Three Workhorse Distributions
1. **Binomial \`B(n, p)\`:** Number of successes in \`n\` independent trials (e.g., 144 conversions out of 1,200 visitors).
2. **Poisson \`Pois(λ)\`:** Count of events in a fixed interval (e.g., average \`λ = 18\` support chats per hour).
3. **Normal \`N(μ, σ²)\`:** Symmetric continuous bell curve governed by mean \`μ\` and standard deviation \`σ\`.

## 2. Empirical Rule (68–95–99.7)
For normally distributed KPIs:
- **68.3%** lie within \`μ ± 1σ\`
- **95.4%** lie within \`μ ± 2σ\`
- **99.7%** lie within \`μ ± 3σ\` (classic anomaly threshold).`,
  },
  {
    id: 'stats_les_08',
    moduleId: 'stats_mod_04',
    weekNumber: 4,
    orderIndex: 2,
    title: 'Z-Scores & The Central Limit Theorem (CLT)',
    summary:
      'Standardize values onto a universal Z-scale and explain why sample means become Normal as n grows.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Standardizing with Z-Scores
\`Z = (x − μ) / σ\` tells you how many standard deviations an observation sits above or below the mean.
- \`Z = +1.96\` marks the **97.5th percentile** (top 2.5% upper tail).

## 2. Why the Central Limit Theorem Enables A/B Testing
Even when individual order values are skewed, the **sampling distribution of sample means \`x̄\`** approaches a Normal distribution as \`n ≥ 30\`, with:
\`\`\`
Standard Error (SE) = s / √n
\`\`\`
As \`n\` grows by \`4×\`, \`SE\` shrinks by half!`,
  },
  {
    id: 'stats_les_09',
    moduleId: 'stats_mod_05',
    weekNumber: 5,
    orderIndex: 1,
    title: 'Confidence Intervals & Margins of Error',
    summary:
      'Quantify uncertainty around point estimates with 90%, 95%, and 99% confidence intervals.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Point Estimate ± Margin of Error
Never report a conversion lift as a single naked number! Pair it with a 95% Confidence Interval:
\`\`\`
95% CI for Proportion p̂ = p̂ ± 1.96 × √[ p̂(1 − p̂) / n ]
\`\`\`
- If Treatment lift CI is **[+0.4%, +3.6%]**, zero is outside the interval—evidence favors a positive effect.
- If CI is **[-1.1%, +2.9%]**, the result includes zero and remains inconclusive.`,
  },
  {
    id: 'stats_les_10',
    moduleId: 'stats_mod_05',
    weekNumber: 5,
    orderIndex: 2,
    title: 'Statistical Power, MDE & Sample Size Planning',
    summary:
      'Size A/B tests before launch using baseline conversion, Minimum Detectable Effect (MDE), α=0.05, and Power=80%.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Pre-Experiment Sample Sizing
Before starting an A/B test, fix four parameters:
1. **Baseline rate \`p₀\`** (e.g., 10% checkout conversion)
2. **Minimum Detectable Effect (MDE)** worth engineering cost (e.g., +2 percentage points)
3. **Significance level \`α = 0.05\`** (5% max false positive risk)
4. **Statistical Power \`1 − β = 0.80\`** (80% chance to detect a real lift of size MDE)

## 2. Avoid Peeking Bias
Checking p-values daily and stopping the moment \`p < 0.05\` inflates false-positive rates above 25%. Commit to your target sample size upfront.`,
  },
  {
    id: 'stats_les_11',
    moduleId: 'stats_mod_06',
    weekNumber: 6,
    orderIndex: 1,
    title: 'Hypothesis Testing Framework, p-Values & Error Types',
    summary:
      'Formulate null hypotheses cleanly, interpret p-values accurately, and balance Type I vs Type II errors.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Five-Step Hypothesis Test Workflow
1. Define **H₀** (no difference: \`p_B = p_A\`) and **H₁** (two-tailed: \`p_B ≠ p_A\`).
2. Fix significance threshold **\`α = 0.05\`** before running queries.
3. Compute test statistic (\`Z\` or \`t\`).
4. Derive **p-value**: probability of seeing data at least as extreme **assuming H₀ is true**.
5. If \`p < α\`, reject H₀; check **practical business lift** before shipping.

## 2. Type I vs. Type II Errors
- **Type I Error (\`α\`):** False Positive — shipping a useless feature thinking it worked.
- **Type II Error (\`β\`):** False Negative — discarding a genuinely winning redesign because \`n\` was too small.`,
  },
  {
    id: 'stats_les_12',
    moduleId: 'stats_mod_06',
    weekNumber: 6,
    orderIndex: 2,
    title: 'Choosing Two-Proportion Z, Welch t-Test, ANOVA & Chi-Square',
    summary:
      'Match test families to continuous vs. categorical business metrics cleanly.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Analyst Test Selection Cheat Sheet
- **Conversion / Binary Rate (2 groups):** Two-Proportion Z-Test
- **Continuous Mean (2 groups, e.g., AOV):** Welch Two-Sample t-Test (no equal-variance assumption needed)
- **Continuous Mean (3+ groups, e.g., 4 Regions):** One-Way ANOVA (\`F\`-test)
- **Categorical Counts (e.g., Device × Plan Tier):** Chi-Square Test of Independence (\`χ²\`)

> **Pro Tip:** Always verify **Sample Ratio Mismatch (SRM)** first—if a 50/50 split delivers 1,400 vs. 900 users, fix telemetry tracking before trusting any p-value.`,
  },
  {
    id: 'stats_les_13',
    moduleId: 'stats_mod_07',
    weekNumber: 7,
    orderIndex: 1,
    title: 'Pearson r vs. Spearman Rank Correlation',
    summary:
      'Quantify linear vs. monotonic relationships accurately while testing sensitivity to extreme outliers.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Pearson Correlation (\`r\`)
Measures **linear** association on a fixed \`[-1, +1]\` scale:
\`\`\`
r = Σ[(xᵢ − x̄)(yᵢ − ȳ)] / √[ Σ(xᵢ − x̄)² × Σ(yᵢ − ȳ)² ]
\`\`\`
- \`r > +0.7\`: Strong positive linear relationship
- \`|r| < 0.2\`: Weak/no linear link (still plot a scatter chart in case of curved non-linear relationships!)

## 2. Spearman Rank (\`ρ\`)
Converts both columns to ranks before correlating—robust against outliers and non-linear monotonic curves.`,
  },
  {
    id: 'stats_les_14',
    moduleId: 'stats_mod_07',
    weekNumber: 7,
    orderIndex: 2,
    title: 'Confounders, Spurious Correlations & Simpson Paradox',
    summary:
      'Avoid causal traps by segmenting aggregated KPIs and checking lurking third variables.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 30,
    isPublished: true,
    content: `## 1. Correlation ≠ Causation
Ice cream sales and sunscreen purchases correlate strongly because **Summer Temperature** is a confounding variable driving both. Always ask: *"What third factor drives both X and Y?"*

## 2. Simpson Paradox
A trend appearing inside **every subgroup** can completely **reverse** when groups are combined if subgroup sample sizes differ dramatically. Always stratify A/B tests and conversion tables by \`Region\`, \`Device\`, or \`Customer_Segment\` before publishing.`,
  },
  {
    id: 'stats_les_15',
    moduleId: 'stats_mod_08',
    weekNumber: 8,
    orderIndex: 1,
    title: 'OLS Simple Linear Regression & R² Interpretation',
    summary:
      'Fit least-squares trend lines ŷ = mx + b, interpret marginal slope impact, and evaluate explanatory fit via R².',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Fitting Ordinary Least Squares (OLS)
OLS chooses slope \`m\` and intercept \`b\` to minimize the Sum of Squared Residuals \`Σ(yᵢ − ŷᵢ)²\`:
\`\`\`
m = Σ[(xᵢ − x̄)(yᵢ − ȳ)] / Σ(xᵢ − x̄)²
b = ȳ − m × x̄
\`\`\`
**Business Interpretation:** If \`ŷ = 3.2x + 42\` predicts Order Value from Marketing Spend, each additional \`$1\` of spend corresponds to **\`$3.20\`** higher order value inside the observed range.

## 2. Coefficient of Determination (\`R²\`)
\`R² = r²\` measures the percentage of variation in \`Y\` explained by \`X\`.`,
  },
  {
    id: 'stats_les_16',
    moduleId: 'stats_mod_08',
    weekNumber: 8,
    orderIndex: 2,
    title: 'Residual Diagnostics & Forecast Accuracy (MAE, RMSE, MAPE)',
    summary:
      'Inspect residual patterns, avoid dangerous extrapolation, and benchmark regression models using MAE and RMSE.',
    videoUrl: 'https://www.youtube.com/watch?v=xxpc-HPKN28',
    durationMinutes: 35,
    isPublished: true,
    content: `## 1. Checking Residual Plots
Plot residuals \`eᵢ = yᵢ − ŷᵢ\` against predicted \`ŷᵢ\`:
- **Healthy:** Random scatter centered around zero with constant spread.
- **Warning Signs:** U-shaped curves (missing non-linear term) or funnel shapes (heteroscedasticity).

## 2. Forecasting Error Metrics
- **MAE:** Average absolute dollar error (easy for stakeholders to interpret).
- **RMSE:** Penalizes large forecast misses heavily due to squaring errors.
- **Avoid Extrapolation:** Never predict \`x = $500\` using a regression fit strictly on \`$10–$45\` spend.`,
  },
];

export const STATISTICS_COURSE_RESOURCES: Omit<LessonResource, 'createdAt'>[] = [
  {
    id: 'stats_res_01',
    lessonId: 'stats_les_01',
    moduleId: 'stats_mod_01',
    title: 'Retail Experiments & Conversion Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/statistics-retail-experiments',
    fileName: 'statistics_retail_experiments.csv',
    isPublished: true,
  },
  {
    id: 'stats_res_02',
    lessonId: 'stats_les_03',
    moduleId: 'stats_mod_02',
    title: 'Statistics Formula & Test Selection Guide (.txt)',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/statistics-cheatsheet',
    fileName: 'statistics_for_analysts_reference.txt',
    isPublished: true,
  },
  {
    id: 'stats_res_03',
    lessonId: 'stats_les_05',
    moduleId: 'stats_mod_03',
    title: 'Retail Experiments Dataset for Funnel Odds (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/statistics-retail-experiments',
    fileName: 'statistics_retail_experiments.csv',
    isPublished: true,
  },
  {
    id: 'stats_res_04',
    lessonId: 'stats_les_07',
    moduleId: 'stats_mod_04',
    title: 'Z-Score & Distribution Reference Sheet (.txt)',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/statistics-cheatsheet',
    fileName: 'statistics_for_analysts_reference.txt',
    isPublished: true,
  },
  {
    id: 'stats_res_05',
    lessonId: 'stats_les_09',
    moduleId: 'stats_mod_05',
    title: 'A/B Campaign Metrics Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/statistics-ab-test',
    fileName: 'ab_test_campaign_metrics.csv',
    isPublished: true,
  },
  {
    id: 'stats_res_06',
    lessonId: 'stats_les_11',
    moduleId: 'stats_mod_06',
    title: 'Hypothesis Testing & A/B Campaign Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/statistics-ab-test',
    fileName: 'ab_test_campaign_metrics.csv',
    isPublished: true,
  },
  {
    id: 'stats_res_07',
    lessonId: 'stats_les_13',
    moduleId: 'stats_mod_07',
    title: 'Spend vs. Order Value Correlation Dataset (CSV)',
    resourceType: 'Dataset',
    fileUrl: '/api/datasets/statistics-retail-experiments',
    fileName: 'statistics_retail_experiments.csv',
    isPublished: true,
  },
  {
    id: 'stats_res_08',
    lessonId: 'stats_les_15',
    moduleId: 'stats_mod_08',
    title: 'Regression & Forecasting Cheat Sheet (.txt)',
    resourceType: 'Guide',
    fileUrl: '/api/datasets/statistics-cheatsheet',
    fileName: 'statistics_for_analysts_reference.txt',
    isPublished: true,
  },
];

export const STATISTICS_COURSE_QUIZZES: Omit<Quiz, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'stats_quiz_01',
    title: 'Statistics Module 1 Quiz: Data Types & Central Tendency',
    description: 'Assess NOIR scales, sampling biases, and Mean vs. Median selection.',
    weekNumber: 1,
    moduleId: 'stats_mod_01',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'stats_quiz_02',
    title: 'Statistics Module 2 Quiz: Variance, IQR & Outliers',
    description: 'Assess Bessel correction, IQR calculation, and Tukey outlier fences.',
    weekNumber: 2,
    moduleId: 'stats_mod_02',
    durationMinutes: 10,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'stats_quiz_03',
    title: 'Statistics Module 3 Quiz: Probability & Bayes Theorem',
    description: 'Assess conditional probability, independence, and base-rate updates.',
    weekNumber: 3,
    moduleId: 'stats_mod_03',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'stats_quiz_04',
    title: 'Statistics Module 4 Quiz: Normal Distribution & CLT',
    description: 'Assess Binomial/Poisson/Normal fit, Z-scores, and Standard Error.',
    weekNumber: 4,
    moduleId: 'stats_mod_04',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'stats_quiz_05',
    title: 'Statistics Module 5 Quiz: Confidence Intervals & Power',
    description: 'Assess margin of error, statistical power, MDE, and peeking bias.',
    weekNumber: 5,
    moduleId: 'stats_mod_05',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'stats_quiz_06',
    title: 'Statistics Module 6 Quiz: Hypothesis Tests & p-Values',
    description: 'Assess p-values, Type I/II errors, t-tests, ANOVA, and Chi-Square.',
    weekNumber: 6,
    moduleId: 'stats_mod_06',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'stats_quiz_07',
    title: 'Statistics Module 7 Quiz: Correlation & Simpson Paradox',
    description: 'Assess Pearson r vs. Spearman rho, confounders, and segment reversals.',
    weekNumber: 7,
    moduleId: 'stats_mod_07',
    durationMinutes: 12,
    passingPercentage: 70,
    isPublished: true,
  },
  {
    id: 'stats_quiz_08',
    title: 'Statistics Module 8 Quiz: OLS Regression & Forecasting',
    description: 'Assess slope/intercept estimation, R², residual checks, and RMSE.',
    weekNumber: 8,
    moduleId: 'stats_mod_08',
    durationMinutes: 15,
    passingPercentage: 70,
    isPublished: true,
  },
];

export const STATISTICS_COURSE_QUESTIONS: Omit<QuizQuestion, 'createdAt'>[] = [
  // Module 1
  {
    id: 'stats_qq_01',
    quizId: 'stats_quiz_01',
    questionType: 'mcq',
    prompt: 'Which measure of center should you highlight when reporting right-skewed SaaS order values with extreme enterprise outliers?',
    options: ['Arithmetic Mean', 'Median', 'Range', 'Maximum'],
    correctIndex: 1,
    explanation: 'The Median is resistant to extreme right-tail outliers and better reflects a typical order.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'stats_qq_02',
    quizId: 'stats_quiz_01',
    questionType: 'mcq',
    prompt: 'What measurement scale describes customer segment labels such as "North", "South", "East", and "West"?',
    options: ['Ordinal', 'Nominal', 'Interval', 'Ratio'],
    correctIndex: 1,
    explanation: 'Geographic regions have no inherent numeric order, making them Nominal data.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'stats_qq_03',
    quizId: 'stats_quiz_01',
    questionType: 'true_false',
    prompt: 'True or False: Surveying only active 12-month subscribers to estimate onboarding satisfaction introduces survivorship bias.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Churned customers are excluded from the sample, biasing satisfaction upward.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 2
  {
    id: 'stats_qq_04',
    quizId: 'stats_quiz_02',
    questionType: 'mcq',
    prompt: 'Why does the sample variance formula divide by (n − 1) instead of n?',
    options: [
      'To force variance to always equal 1',
      'Bessel correction removes downward bias when estimating population variance from a sample',
      'Because n cannot be odd',
      'To convert standard deviation into IQR',
    ],
    correctIndex: 1,
    explanation: 'Using (n − 1) degrees of freedom yields an unbiased estimator of true population variance.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'stats_qq_05',
    quizId: 'stats_quiz_02',
    questionType: 'mcq',
    prompt: 'If Q1 = 80 and Q3 = 120, what is the Tukey Upper Outlier Fence?',
    options: ['140', '160', '180', '200'],
    correctIndex: 2,
    explanation: 'IQR = 120 − 80 = 40; Upper Fence = Q3 + 1.5 × IQR = 120 + 60 = 180.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'stats_qq_06',
    quizId: 'stats_quiz_02',
    questionType: 'true_false',
    prompt: 'True or False: Coefficient of Variation (s / mean) lets you compare volatility between two metrics measured in different units.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Dividing standard deviation by mean cancels units, yielding a dimensionless ratio.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 3
  {
    id: 'stats_qq_07',
    quizId: 'stats_quiz_03',
    questionType: 'mcq',
    prompt: 'If 40% of Variant B users convert, whereas overall site conversion is 25%, what is P(Converted | Variant B)?',
    options: ['0.10', '0.25', '0.40', '0.65'],
    correctIndex: 2,
    explanation: 'P(Converted | Variant B) conditions directly on users inside Variant B, which is 40% (0.40).',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'stats_qq_08',
    quizId: 'stats_quiz_03',
    questionType: 'mcq',
    prompt: 'When rare fraud affects only 0.5% of orders, ignoring the low prior probability when reading alert precision causes:',
    options: [
      'Multicollinearity',
      'Base-rate fallacy',
      'Survivorship bias',
      'Overfitting',
    ],
    correctIndex: 1,
    explanation: 'Ignoring low prior prevalence leads analysts to overestimate P(Fraud | Alert).',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'stats_qq_09',
    quizId: 'stats_quiz_03',
    questionType: 'true_false',
    prompt: 'True or False: Two events A and B are statistically independent whenever P(A ∩ B) = P(A) × P(B).',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Independence means knowing A occurred does not change the probability of B.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 4
  {
    id: 'stats_qq_10',
    quizId: 'stats_quiz_04',
    questionType: 'mcq',
    prompt: 'If session duration has μ = 180s and σ = 45s, what is the Z-score of a 270s session?',
    options: ['+1.0', '+1.5', '+2.0', '+2.5'],
    correctIndex: 2,
    explanation: 'Z = (270 − 180) / 45 = 90 / 45 = +2.0 standard deviations above the mean.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'stats_qq_11',
    quizId: 'stats_quiz_04',
    questionType: 'mcq',
    prompt: 'According to the Central Limit Theorem, if you quadruple your sample size (4× n), what happens to the Standard Error?',
    options: [
      'It stays the same',
      'It is cut in half (÷ 2)',
      'It shrinks by 4×',
      'It doubles',
    ],
    correctIndex: 1,
    explanation: 'SE = σ / √n; multiplying n by 4 doubles √n, halving the Standard Error.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'stats_qq_12',
    quizId: 'stats_quiz_04',
    questionType: 'mcq',
    prompt: 'Which distribution best models the count of customer support tickets arriving per hour?',
    options: ['Poisson Distribution', 'Uniform Distribution', 'Log-Normal Distribution', 'Chi-Square'],
    correctIndex: 0,
    explanation: 'Poisson models independent discrete event arrivals over a fixed window of time.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 5
  {
    id: 'stats_qq_13',
    quizId: 'stats_quiz_05',
    questionType: 'mcq',
    prompt: 'A 95% confidence interval for A/B lift is [-0.8%, +3.2%]. What should an analyst recommend?',
    options: [
      'Ship immediately because +3.2% is positive',
      'Do not claim significance yet; 0% falls inside the interval',
      'Lower confidence to 50%',
      'Remove the Control group',
    ],
    correctIndex: 1,
    explanation: 'Because 0% (no effect) lies inside the 95% CI, we cannot rule out zero lift.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'stats_qq_14',
    quizId: 'stats_quiz_05',
    questionType: 'mcq',
    prompt: 'Which change increases required sample size the MOST when planning an A/B test?',
    options: [
      'Detecting a tiny Minimum Detectable Effect (MDE)',
      'Accepting a larger MDE',
      'Reducing statistical power from 90% to 70%',
      'Using a wider significance alpha of 0.10',
    ],
    correctIndex: 0,
    explanation: 'Required sample size scales inversely with MDE²—halving MDE requires ~4× traffic.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'stats_qq_15',
    quizId: 'stats_quiz_05',
    questionType: 'true_false',
    prompt: 'True or False: Stopping an A/B test early the first time p drops below 0.05 reduces false-positive errors.',
    options: ['True', 'False'],
    correctIndex: 1,
    explanation: 'False. Repeated peeking without sequential correction dramatically inflates Type I false positives.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 6
  {
    id: 'stats_qq_16',
    quizId: 'stats_quiz_06',
    questionType: 'mcq',
    prompt: 'What does a p-value of 0.02 mean at α = 0.05?',
    options: [
      'There is only a 2% chance the Null Hypothesis is true',
      'If the Null Hypothesis were true, observing results this extreme would occur 2% of the time',
      'Treatment will increase revenue by 2%',
      '98% of customers prefer Treatment',
    ],
    correctIndex: 1,
    explanation: 'A p-value is P(Data as extreme | H₀ is true), not the probability that H₀ itself is true.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'stats_qq_17',
    quizId: 'stats_quiz_06',
    questionType: 'mcq',
    prompt: 'Which statistical test compares average order value (continuous) across 4 marketing regions simultaneously?',
    options: ['Two-Proportion Z-test', 'One-Way ANOVA', 'Chi-Square Goodness of Fit', 'Mann-Whitney U'],
    correctIndex: 1,
    explanation: 'One-Way ANOVA tests whether means differ significantly across 3 or more groups.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'stats_qq_18',
    quizId: 'stats_quiz_06',
    questionType: 'mcq',
    prompt: 'Shipping a bad checkout variant when no true improvement exists is an example of:',
    options: ['Type I Error (False Positive)', 'Type II Error (False Negative)', 'Selection Bias', 'Homoscedasticity'],
    correctIndex: 0,
    explanation: 'Rejecting a true Null Hypothesis is a Type I Error with probability α.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 7
  {
    id: 'stats_qq_19',
    quizId: 'stats_quiz_07',
    questionType: 'mcq',
    prompt: 'When a dataset contains heavy outliers or non-linear monotonic ranks, which correlation coefficient is more robust?',
    options: ['Pearson r', 'Spearman rank rho (ρ)', 'Coefficient of Variation', 'Intercept b'],
    correctIndex: 1,
    explanation: 'Spearman correlates rank orders instead of raw values, dampening extreme outlier leverage.',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'stats_qq_20',
    quizId: 'stats_quiz_07',
    questionType: 'mcq',
    prompt: 'Variant B wins in Desktop AND wins in Mobile, yet Variant A appears higher in total blended conversion. What occurred?',
    options: ['Bessel Correction', 'Simpson Paradox', 'Type I Error', 'Central Limit Theorem'],
    correctIndex: 1,
    explanation: 'Simpson Paradox occurs when imbalanced subgroup weights reverse subgroup-level trends when pooled.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'stats_qq_21',
    quizId: 'stats_quiz_07',
    questionType: 'true_false',
    prompt: 'True or False: A Pearson correlation r = 0 always guarantees two variables have zero relationship of any kind.',
    options: ['True', 'False'],
    correctIndex: 1,
    explanation: 'False. Pearson r measures only linear strength; a symmetric U-shaped curve can have r ≈ 0.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
  // Module 8
  {
    id: 'stats_qq_22',
    quizId: 'stats_quiz_08',
    questionType: 'mcq',
    prompt: 'If a simple linear regression achieves Pearson r = 0.80, what is its R² (variance explained)?',
    options: ['0.40 (40%)', '0.64 (64%)', '0.80 (80%)', '0.89 (89%)'],
    correctIndex: 1,
    explanation: 'In simple OLS regression, R² equals r² = 0.80² = 0.64 (64%).',
    points: 10,
    orderIndex: 1,
    isPublished: true,
  },
  {
    id: 'stats_qq_23',
    quizId: 'stats_quiz_08',
    questionType: 'mcq',
    prompt: 'Which forecast accuracy metric penalizes rare large prediction errors most heavily?',
    options: ['MAE (Mean Absolute Error)', 'RMSE (Root Mean Squared Error)', 'Mode', 'Median Residual'],
    correctIndex: 1,
    explanation: 'Squaring residuals before averaging amplifies large misses in RMSE.',
    points: 10,
    orderIndex: 2,
    isPublished: true,
  },
  {
    id: 'stats_qq_24',
    quizId: 'stats_quiz_08',
    questionType: 'true_false',
    prompt: 'True or False: Predicting revenue at $500 ad spend using a regression fit strictly on $10–$45 spend is risky extrapolation.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True. Linear relationships often saturate or bend far outside the observed training domain.',
    points: 10,
    orderIndex: 3,
    isPublished: true,
  },
];

export const STATISTICS_COURSE_ASSIGNMENTS: Omit<Assignment, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'stats_asgn_01',
    title: 'Statistics Lab 1: Descriptive Profiling & Outlier Diagnostics',
    instructions:
      'Download statistics_retail_experiments.csv and summarize Mean, Median, Sample Std Dev, IQR, and 1.5×IQR Tukey outlier fences for session duration and order value.',
    moduleId: 'stats_mod_02',
    weekNumber: 2,
    dueDate: '2027-01-24',
    maxMarks: 100,
    tasks: [
      'Classify every column in statistics_retail_experiments.csv by NOIR scale',
      'Compute Mean, Median, Variance, and Std Dev for order_value_usd',
      'Calculate Q1, Q3, IQR, and Tukey Upper Fence to flag statistical outliers',
      'Write a 4-bullet executive note comparing metrics with vs. without ST-12',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'stats_asgn_02',
    title: 'Statistics Lab 2: Funnel Conditional Probability & Z-Score Alerting',
    instructions:
      'Analyze Variant A vs. Variant B conversion probabilities, check Bayes false-positive risk, and apply Normal Z-score thresholds to flag unusual sessions.',
    moduleId: 'stats_mod_04',
    weekNumber: 4,
    dueDate: '2027-02-07',
    maxMarks: 100,
    tasks: [
      'Compute P(Converted | Variant A) and P(Converted | Variant B)',
      'Calculate Standard Error (SE) for session_duration_sec across all 12 rows',
      'Flag any session with |Z| > 1.96 as a 95% anomaly threshold breach',
      'Upload your annotated analysis report (.pdf, .csv, or .txt)',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'stats_asgn_03',
    title: 'Statistics Lab 3: A/B Hypothesis Testing & 95% Confidence Intervals',
    instructions:
      'Download ab_test_campaign_metrics.csv and evaluate Control vs. Treatment conversion rates with pooled Z-statistic, two-tailed p-value, and 95% CI lift.',
    moduleId: 'stats_mod_06',
    weekNumber: 6,
    dueDate: '2027-02-21',
    maxMarks: 100,
    tasks: [
      'State H₀ and H₁ at α = 0.05 before testing ab_test_campaign_metrics.csv',
      'Compute Control vs. Treatment conversion rates and relative lift %',
      'Calculate Z-statistic, two-tailed p-value, and 95% Confidence Interval',
      'Deliver a clear Ship / Hold decision noting both statistical and practical lift',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'stats_asgn_04',
    title: 'Statistics Lab 4: Correlation Audit & OLS Revenue Regression',
    instructions:
      'Measure Pearson r between marketing_spend_usd and order_value_usd, fit an OLS regression model ŷ = mx + b, inspect R², and quantify prediction residuals.',
    moduleId: 'stats_mod_08',
    weekNumber: 8,
    dueDate: '2027-03-07',
    maxMarks: 100,
    tasks: [
      'Compute Pearson r for Marketing Spend vs. Order Value (with and without ST-12)',
      'Calculate OLS slope m, intercept b, and R² variance explained',
      'Predict expected Order Value for $35 Marketing Spend and evaluate residuals',
      'Upload your completed statistical memo or workbook',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'stats_asgn_05',
    title: 'Statistics Lab 5: Measurement Scales, Sampling Bias & Central Tendency',
    instructions:
      'Audit statistics_retail_experiments.csv by classifying every variable on the NOIR scale, identifying potential sampling bias risks, and comparing Mean vs. Median order_value_usd when an extreme VIP order is injected.',
    moduleId: 'stats_mod_01',
    weekNumber: 1,
    dueDate: '2027-01-20',
    maxMarks: 100,
    tasks: [
      'Classify all 8 fields in statistics_retail_experiments.csv into Nominal, Ordinal, Interval, or Ratio',
      'Compute Mean, Median, and Mode for order_value_usd and pages_viewed',
      'Simulate adding a $450 VIP order and measure % shift in Mean vs. Median',
      'Document 2 sampling bias risks (e.g., survivorship or weekday bias) in web analytics',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'stats_asgn_06',
    title: 'Statistics Lab 6: Conditional Conversion Odds & Bayes Risk Calibration',
    instructions:
      'Using statistics_retail_experiments.csv, compute conditional conversion probabilities across Control vs. Treatment and Region, and apply Bayes Theorem to calculate positive predictive value for a churn alert model.',
    moduleId: 'stats_mod_03',
    weekNumber: 3,
    dueDate: '2027-02-02',
    maxMarks: 100,
    tasks: [
      'Build a 2x2 contingency table of Variant x Converted and compute marginal probabilities',
      'Calculate P(Converted | Treatment) vs. P(Converted | Control) and relative lift',
      'Apply Bayes Theorem assuming 8% base churn, 85% sensitivity, and 10% false positive rate',
      'Explain why base rates matter before launching automated retention emails',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'stats_asgn_07',
    title: 'Statistics Lab 7: Confidence Intervals & Experiment Sample Sizing',
    instructions:
      'Analyze ab_test_campaign_metrics.csv to build 90%, 95%, and 99% confidence intervals around mean session duration and conversion rate, and compute the required sample size for a 3% MDE at 80% power.',
    moduleId: 'stats_mod_05',
    weekNumber: 5,
    dueDate: '2027-02-14',
    maxMarks: 100,
    tasks: [
      'Compute 95% Confidence Intervals for Control and Treatment conversion proportions',
      'Compare interval width at 90% vs. 95% vs. 99% confidence levels',
      'Estimate sample size per arm needed to detect a +3% absolute lift (80% power, alpha=0.05)',
      'Explain why peeking early inflates Type I false-positive errors',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
  {
    id: 'stats_asgn_08',
    title: 'Statistics Lab 8: Pearson vs. Spearman Correlation & Confounder Audit',
    instructions:
      'Using statistics_retail_experiments.csv, compare Pearson r and Spearman rank correlation between session_duration_sec, pages_viewed, marketing_spend_usd, and order_value_usd, and test outlier sensitivity.',
    moduleId: 'stats_mod_07',
    weekNumber: 7,
    dueDate: '2027-02-28',
    maxMarks: 100,
    tasks: [
      'Compute a 4x4 Pearson correlation matrix across numeric engagement & revenue columns',
      'Compare Pearson r vs. Spearman rho before and after removing outlier ST-12',
      'Identify a potential confounding variable linking marketing_spend_usd and order_value_usd',
      'Summarize why correlation alone cannot justify marketing budget reallocation',
    ],
    submissionsEnabled: true,
    assignedToAll: true,
    assignedStudentUids: [],
    isPublished: true,
  },
];

export const STATISTICS_COURSE_ASSIGNMENT_FILES: Omit<AssignmentFile, 'createdAt'>[] = [
  {
    id: 'stats_af_01',
    assignmentId: 'stats_asgn_01',
    title: 'statistics_retail_experiments.csv',
    fileName: 'statistics_retail_experiments.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/statistics-retail-experiments',
    fileSize: 820,
    isPublished: true,
  },
  {
    id: 'stats_af_02',
    assignmentId: 'stats_asgn_02',
    title: 'statistics_for_analysts_reference.txt',
    fileName: 'statistics_for_analysts_reference.txt',
    fileType: 'TXT',
    fileUrl: '/api/datasets/statistics-cheatsheet',
    fileSize: 1620,
    isPublished: true,
  },
  {
    id: 'stats_af_03',
    assignmentId: 'stats_asgn_03',
    title: 'ab_test_campaign_metrics.csv',
    fileName: 'ab_test_campaign_metrics.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/statistics-ab-test',
    fileSize: 980,
    isPublished: true,
  },
  {
    id: 'stats_af_04',
    assignmentId: 'stats_asgn_04',
    title: 'statistics_retail_experiments.csv',
    fileName: 'statistics_retail_experiments.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/statistics-retail-experiments',
    fileSize: 820,
    isPublished: true,
  },
  {
    id: 'stats_af_05',
    assignmentId: 'stats_asgn_05',
    title: 'statistics_retail_experiments.csv',
    fileName: 'statistics_retail_experiments.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/statistics-retail-experiments',
    fileSize: 820,
    isPublished: true,
  },
  {
    id: 'stats_af_06',
    assignmentId: 'stats_asgn_06',
    title: 'statistics_retail_experiments.csv',
    fileName: 'statistics_retail_experiments.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/statistics-retail-experiments',
    fileSize: 820,
    isPublished: true,
  },
  {
    id: 'stats_af_07',
    assignmentId: 'stats_asgn_07',
    title: 'ab_test_campaign_metrics.csv',
    fileName: 'ab_test_campaign_metrics.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/statistics-ab-test',
    fileSize: 980,
    isPublished: true,
  },
  {
    id: 'stats_af_08',
    assignmentId: 'stats_asgn_08',
    title: 'statistics_retail_experiments.csv',
    fileName: 'statistics_retail_experiments.csv',
    fileType: 'CSV',
    fileUrl: '/api/datasets/statistics-retail-experiments',
    fileSize: 820,
    isPublished: true,
  },
];

export const STATISTICS_COURSE_PROJECTS: Omit<Project, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'proj_stats_01',
    title: 'Statistics Project 1: Skewness, Variance & Outlier Governance Report',
    description:
      'Audit right-skewed retail order values and session telemetry using Mean vs. Median, Bessel Std Dev, and Tukey IQR fences to separate anomalies from VIP buyers.',
    tools: ['Statistics', 'Descriptive EDA', 'IQR Fences'],
    deliverables: [
      'Full descriptive summary table (Mean, Median, s, Q1/Q3, IQR)',
      'Outlier treatment decision log',
      'Executive summary brief (PDF/Markdown)',
    ],
    datasetUrl: '/api/datasets/statistics-retail-experiments',
    datasetName: 'statistics_retail_experiments.csv',
    dueDate: '2027-02-14',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_stats_02',
    title: 'Statistics Project 2: Funnel Probability & Anomaly Z-Score Monitor',
    description:
      'Construct regional conditional conversion probabilities and Normal Z-score control bands to detect checkout drop-offs and outlier session durations automatically.',
    tools: ['Statistics', 'Probability & Bayes', 'Z-Scores'],
    deliverables: [
      'Regional conditional conversion matrix',
      'Z-score anomaly flagging rules (±2σ / ±3σ)',
      'Operational escalation playbook',
    ],
    datasetUrl: '/api/datasets/statistics-retail-experiments',
    datasetName: 'statistics_retail_experiments.csv',
    dueDate: '2027-02-28',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_stats_03',
    title: 'Statistics Project 3: End-to-End Marketing A/B Test Readout',
    description:
      'Evaluate a live multi-day checkout experiment using two-proportion Z-testing, 95% confidence intervals, Sample Ratio Mismatch checks, and segment stratification.',
    tools: ['Statistics', 'A/B Testing', 'Confidence Intervals'],
    deliverables: [
      'Complete hypothesis test calculation sheet (Z, p-value, 95% CI)',
      'Segment-level Simpson Paradox check',
      'Executive Ship / Iterate recommendation memo',
    ],
    datasetUrl: '/api/datasets/statistics-ab-test',
    datasetName: 'ab_test_campaign_metrics.csv',
    dueDate: '2027-03-12',
    maxMarks: 150,
    isPublished: true,
  },
  {
    id: 'proj_stats_04',
    title: 'Statistics Project 4: Spend-to-Revenue OLS Regression & Forecast Study',
    description:
      'Model marketing spend return using Pearson correlation, Ordinary Least Squares regression, R² sensitivity analysis, and RMSE forecast evaluation.',
    tools: ['Statistics', 'OLS Regression', 'Forecasting'],
    deliverables: [
      'Correlation matrix & outlier sensitivity comparison',
      'OLS regression equation (ŷ = mx + b) & R² diagnostics',
      'Forecast accuracy evaluation report (MAE & RMSE)',
    ],
    datasetUrl: '/api/datasets/statistics-retail-experiments',
    datasetName: 'statistics_retail_experiments.csv',
    dueDate: '2027-03-24',
    maxMarks: 150,
    isPublished: true,
  },
];

export function getQuizIdForStatisticsModule(moduleId: string): string {
  const found = STATISTICS_COURSE_MODULES.find((m) => m.id === moduleId);
  return found?.linkedQuizId || 'stats_quiz_01';
}

export function getAssignmentIdForStatisticsModule(moduleId: string): string {
  const found = STATISTICS_COURSE_MODULES.find((m) => m.id === moduleId);
  return found?.linkedAssignmentId || 'stats_asgn_01';
}
