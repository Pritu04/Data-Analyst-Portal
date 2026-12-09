export type SqlRow = Record<string, string | number | null>;

export type SqlTableName = 'customers' | 'products' | 'orders' | 'support_tickets';

export const SQL_TABLES: Record<string, SqlRow[]> = {
  customers: [
    { customer_id: 1, full_name: 'Aarav Mehta', city: 'Mumbai', segment: 'Enterprise', signup_date: '2025-11-10' },
    { customer_id: 2, full_name: 'Sophia Chen', city: 'Singapore', segment: 'Enterprise', signup_date: '2025-12-01' },
    { customer_id: 3, full_name: 'Liam Patel', city: 'Bengaluru', segment: 'Pro', signup_date: '2026-01-12' },
    { customer_id: 4, full_name: 'Nora Williams', city: 'London', segment: 'Standard', signup_date: '2026-01-20' },
    { customer_id: 5, full_name: 'Rohan Verma', city: 'Delhi', segment: 'Pro', signup_date: '2026-02-05' },
  ],
  products: [
    { product_id: 101, product_name: 'CloudSuite Pro', category: 'Software', unit_price: 450.0 },
    { product_id: 102, product_name: 'Analytics Add-On', category: 'Software', unit_price: 240.0 },
    { product_id: 103, product_name: 'ProMonitor 27', category: 'Hardware', unit_price: 320.0 },
    { product_id: 104, product_name: 'USB-C Dock', category: 'Accessories', unit_price: 95.0 },
  ],
  orders: [
    { order_id: 501, customer_id: 1, product_id: 101, order_date: '2026-01-15', quantity: 1, order_total: 450.0, status: 'Completed' },
    { order_id: 502, customer_id: 1, product_id: 102, order_date: '2026-02-18', quantity: 3, order_total: 720.0, status: 'Completed' },
    { order_id: 503, customer_id: 2, product_id: 101, order_date: '2026-02-25', quantity: 2, order_total: 900.0, status: 'Completed' },
    { order_id: 504, customer_id: 3, product_id: 103, order_date: '2026-03-04', quantity: 1, order_total: 320.0, status: 'Completed' },
    { order_id: 505, customer_id: 1, product_id: 104, order_date: '2026-03-19', quantity: 2, order_total: 190.0, status: 'Completed' },
    { order_id: 506, customer_id: 4, product_id: 102, order_date: '2026-04-02', quantity: 2, order_total: 480.0, status: 'Pending' },
    { order_id: 507, customer_id: 5, product_id: 103, order_date: '2026-04-08', quantity: 3, order_total: 960.0, status: 'Completed' },
  ],
  support_tickets: [
    { ticket_id: 301, customer_id: 1, order_id: 502, priority: 'High', category: 'Billing', created_date: '2026-02-20', resolution_hours: 6, ticket_status: 'Resolved' },
    { ticket_id: 302, customer_id: 2, order_id: 503, priority: 'Medium', category: 'Onboarding', created_date: '2026-02-27', resolution_hours: 14, ticket_status: 'Resolved' },
    { ticket_id: 303, customer_id: 4, order_id: 506, priority: 'High', category: 'Delivery Delay', created_date: '2026-04-04', resolution_hours: null, ticket_status: 'Open' },
    { ticket_id: 304, customer_id: 1, order_id: 505, priority: 'Low', category: 'Warranty', created_date: '2026-03-22', resolution_hours: 28, ticket_status: 'Resolved' },
    { ticket_id: 305, customer_id: 5, order_id: 507, priority: 'Medium', category: 'Setup Help', created_date: '2026-04-09', resolution_hours: 9, ticket_status: 'Resolved' },
    { ticket_id: 306, customer_id: 4, order_id: 506, priority: 'High', category: 'Invoice Inquiry', created_date: '2026-04-06', resolution_hours: null, ticket_status: 'Escalated' },
  ],
};

export interface SqlLabPreset {
  id: string;
  label: string;
  query: string;
}

export const SQL_LAB_PRESETS: Record<string, SqlLabPreset[]> = {
  sql_mod_01: [
    {
      id: 's1_select',
      label: 'SELECT + Tax Alias',
      query: `SELECT
  order_id,
  customer_id,
  order_total,
  order_total * 0.18 AS estimated_tax
FROM orders
ORDER BY order_total DESC
LIMIT 5;`,
    },
    {
      id: 's1_distinct',
      label: 'DISTINCT Cities',
      query: `SELECT DISTINCT city, segment
FROM customers
ORDER BY city ASC;`,
    },
  ],
  sql_mod_02: [
    {
      id: 's2_where',
      label: 'WHERE + IN + BETWEEN',
      query: `SELECT order_id, order_date, order_total, status
FROM orders
WHERE status = 'Completed'
  AND order_total >= 400
  AND order_date BETWEEN '2026-01-01' AND '2026-03-31'
ORDER BY order_total DESC;`,
    },
    {
      id: 's2_like',
      label: 'LIKE & COALESCE',
      query: `SELECT
  customer_id,
  full_name,
  COALESCE(city, 'Unknown') AS clean_city,
  segment
FROM customers
WHERE segment IN ('Enterprise', 'Pro')
  AND full_name LIKE '%a%';`,
    },
  ],
  sql_mod_03: [
    {
      id: 's3_groupby',
      label: 'GROUP BY + HAVING',
      query: `SELECT
  customer_id,
  COUNT(*) AS order_count,
  SUM(order_total) AS total_spend,
  AVG(order_total) AS avg_order_value
FROM orders
WHERE status = 'Completed'
GROUP BY customer_id
HAVING SUM(order_total) >= 400
ORDER BY total_spend DESC;`,
    },
    {
      id: 's3_case',
      label: 'CASE WHEN Tiers',
      query: `SELECT
  order_id,
  order_total,
  CASE
    WHEN order_total >= 700 THEN 'VIP Order'
    WHEN order_total >= 400 THEN 'Mid-Tier'
    ELSE 'Standard'
  END AS order_tier
FROM orders
ORDER BY order_total DESC;`,
    },
  ],
  sql_mod_04: [
    {
      id: 's4_join',
      label: '3-Table INNER JOIN',
      query: `SELECT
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
ORDER BY o.order_date ASC;`,
    },
    {
      id: 's4_left',
      label: 'LEFT JOIN Summary',
      query: `SELECT
  c.full_name,
  c.segment,
  COUNT(o.order_id) AS total_orders,
  SUM(o.order_total) AS total_spend
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
GROUP BY c.full_name, c.segment
ORDER BY total_spend DESC;`,
    },
  ],
  sql_mod_05: [
    {
      id: 's5_cte',
      label: 'WITH Customer LTV CTE',
      query: `WITH customer_spend AS (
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
ORDER BY cs.lifetime_spend DESC;`,
    },
    {
      id: 's5_subquery',
      label: 'Above Avg Subquery',
      query: `SELECT order_id, customer_id, order_total
FROM orders
WHERE order_total > (
  SELECT AVG(order_total) FROM orders WHERE status = 'Completed'
)
ORDER BY order_total DESC;`,
    },
  ],
  sql_mod_06: [
    {
      id: 's6_window_rank',
      label: 'ROW_NUMBER & DENSE_RANK',
      query: `SELECT
  order_id,
  customer_id,
  order_date,
  order_total,
  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS order_seq,
  DENSE_RANK() OVER (ORDER BY order_total DESC) AS overall_rank
FROM orders;`,
    },
    {
      id: 's6_running',
      label: 'Running Customer Spend',
      query: `SELECT
  order_id,
  customer_id,
  order_date,
  order_total,
  SUM(order_total) OVER (PARTITION BY customer_id ORDER BY order_date) AS running_spend
FROM orders
ORDER BY customer_id, order_date;`,
    },
  ],
  sql_mod_07: [
    {
      id: 's7_qa',
      label: 'Data QA & Cleaning',
      query: `SELECT
  o.order_id,
  UPPER(TRIM(c.city)) AS normalized_city,
  o.order_date,
  o.order_total,
  o.status
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id
ORDER BY o.order_date ASC;`,
    },
  ],
  sql_mod_08: [
    {
      id: 's8_case_study',
      label: 'Executive LTV Ranking',
      query: `WITH cust_totals AS (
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
ORDER BY lifetime_spend DESC;`,
    },
  ],
};

export interface SqlCodingChallenge {
  id: string;
  moduleId: string;
  title: string;
  difficulty: 'Starter' | 'Intermediate' | 'Interview';
  prompt: string;
  hint: string;
  starterQuery: string;
  solutionQuery: string;
  orderSensitive?: boolean;
}

export const SQL_CODING_CHALLENGES: SqlCodingChallenge[] = [
  {
    id: 'sql_ch_01',
    moduleId: 'sql_mod_01',
    title: 'Top 3 Orders with 10% Service Fee',
    difficulty: 'Starter',
    prompt:
      'Return order_id, order_total, and a computed column service_fee (order_total * 0.10) from orders, sorted by order_total DESC and limited to 3 rows.',
    hint: 'Use arithmetic `order_total * 0.10 AS service_fee`, then `ORDER BY order_total DESC LIMIT 3`.',
    starterQuery: `SELECT
  order_id,
  order_total,
  -- Add service_fee alias here
FROM orders
ORDER BY order_total DESC
LIMIT 3;`,
    solutionQuery: `SELECT
  order_id,
  order_total,
  order_total * 0.10 AS service_fee
FROM orders
ORDER BY order_total DESC
LIMIT 3;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_02',
    moduleId: 'sql_mod_01',
    title: 'Distinct Customer Segments & Cities',
    difficulty: 'Starter',
    prompt:
      'Retrieve all unique combinations of segment and city from customers, sorted alphabetically by segment ASC, city ASC.',
    hint: 'Start with `SELECT DISTINCT segment, city FROM customers`.',
    starterQuery: `SELECT -- Add DISTINCT columns
FROM customers
ORDER BY segment ASC, city ASC;`,
    solutionQuery: `SELECT DISTINCT segment, city
FROM customers
ORDER BY segment ASC, city ASC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_03',
    moduleId: 'sql_mod_02',
    title: 'Unresolved Support Tickets Audit (IS NULL)',
    difficulty: 'Starter',
    prompt:
      'List ticket_id, customer_id, priority, and ticket_status from support_tickets where resolution_hours IS NULL, ordered by ticket_id ASC.',
    hint: 'Use `WHERE resolution_hours IS NULL` instead of `= NULL`.',
    starterQuery: `SELECT ticket_id, customer_id, priority, ticket_status
FROM support_tickets
WHERE -- Filter missing resolution_hours
ORDER BY ticket_id ASC;`,
    solutionQuery: `SELECT ticket_id, customer_id, priority, ticket_status
FROM support_tickets
WHERE resolution_hours IS NULL
ORDER BY ticket_id ASC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_04',
    moduleId: 'sql_mod_02',
    title: 'Q1 High-Value Completed Orders',
    difficulty: 'Intermediate',
    prompt:
      "Select order_id, order_date, and order_total from orders where status = 'Completed', order_date is between '2026-01-01' and '2026-03-31', and order_total >= 450. Sort by order_total DESC.",
    hint: "Combine `status = 'Completed'`, `order_date BETWEEN '2026-01-01' AND '2026-03-31'`, and `order_total >= 450` with AND.",
    starterQuery: `SELECT order_id, order_date, order_total
FROM orders
WHERE status = 'Completed'
  -- Add date range and order_total filters
ORDER BY order_total DESC;`,
    solutionQuery: `SELECT order_id, order_date, order_total
FROM orders
WHERE status = 'Completed'
  AND order_date BETWEEN '2026-01-01' AND '2026-03-31'
  AND order_total >= 450
ORDER BY order_total DESC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_05',
    moduleId: 'sql_mod_03',
    title: 'High-Spend Customer Cohort (GROUP BY + HAVING)',
    difficulty: 'Intermediate',
    prompt:
      "Using Completed orders in orders, return customer_id, COUNT(*) AS order_count, and SUM(order_total) AS total_spend for customers with total spend >= 700, ordered by total_spend DESC.",
    hint: "Filter `WHERE status = 'Completed'` before `GROUP BY customer_id`, then apply `HAVING SUM(order_total) >= 700`.",
    starterQuery: `SELECT
  customer_id,
  COUNT(*) AS order_count,
  SUM(order_total) AS total_spend
FROM orders
WHERE status = 'Completed'
GROUP BY customer_id
-- Add HAVING clause
ORDER BY total_spend DESC;`,
    solutionQuery: `SELECT
  customer_id,
  COUNT(*) AS order_count,
  SUM(order_total) AS total_spend
FROM orders
WHERE status = 'Completed'
GROUP BY customer_id
HAVING SUM(order_total) >= 700
ORDER BY total_spend DESC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_06',
    moduleId: 'sql_mod_03',
    title: 'Ticket SLA Bucketing with CASE WHEN',
    difficulty: 'Intermediate',
    prompt:
      "Select ticket_id, priority, and sla_bucket from support_tickets: 'Pending' when resolution_hours IS NULL, 'Fast' when resolution_hours <= 12, else 'Standard'. Sort by ticket_id ASC.",
    hint: 'Put `WHEN resolution_hours IS NULL THEN \'Pending\'` first inside `CASE ... END AS sla_bucket`.',
    starterQuery: `SELECT
  ticket_id,
  priority,
  CASE
    WHEN resolution_hours IS NULL THEN 'Pending'
    -- Add Fast and Standard branches
  END AS sla_bucket
FROM support_tickets
ORDER BY ticket_id ASC;`,
    solutionQuery: `SELECT
  ticket_id,
  priority,
  CASE
    WHEN resolution_hours IS NULL THEN 'Pending'
    WHEN resolution_hours <= 12 THEN 'Fast'
    ELSE 'Standard'
  END AS sla_bucket
FROM support_tickets
ORDER BY ticket_id ASC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_07',
    moduleId: 'sql_mod_04',
    title: 'Completed Revenue by Product Category (JOIN)',
    difficulty: 'Intermediate',
    prompt:
      "Join orders o with products p on o.product_id = p.product_id where o.status = 'Completed'. Return p.category, COUNT(o.order_id) AS completed_orders, and SUM(o.order_total) AS revenue ordered by revenue DESC.",
    hint: "Use `INNER JOIN products p ON o.product_id = p.product_id`, filter `WHERE o.status = 'Completed'`, and `GROUP BY p.category`.",
    starterQuery: `SELECT
  p.category,
  COUNT(o.order_id) AS completed_orders,
  SUM(o.order_total) AS revenue
FROM orders o
-- Join products and filter Completed
GROUP BY p.category
ORDER BY revenue DESC;`,
    solutionQuery: `SELECT
  p.category,
  COUNT(o.order_id) AS completed_orders,
  SUM(o.order_total) AS revenue
FROM orders o
INNER JOIN products p ON o.product_id = p.product_id
WHERE o.status = 'Completed'
GROUP BY p.category
ORDER BY revenue DESC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_08',
    moduleId: 'sql_mod_04',
    title: 'Zero-Ticket Customers (LEFT JOIN Anti-Join)',
    difficulty: 'Interview',
    prompt:
      'Find every customer who has never submitted a support ticket by LEFT JOINing customers c to support_tickets t on customer_id where t.ticket_id IS NULL. Return c.customer_id, c.full_name, and c.segment.',
    hint: 'Use `LEFT JOIN support_tickets t ON c.customer_id = t.customer_id` followed by `WHERE t.ticket_id IS NULL`.',
    starterQuery: `SELECT c.customer_id, c.full_name, c.segment
FROM customers c
-- Add LEFT JOIN support_tickets t and IS NULL filter
ORDER BY c.customer_id ASC;`,
    solutionQuery: `SELECT c.customer_id, c.full_name, c.segment
FROM customers c
LEFT JOIN support_tickets t ON c.customer_id = t.customer_id
WHERE t.ticket_id IS NULL
ORDER BY c.customer_id ASC;`,
    orderSensitive: false,
  },
  {
    id: 'sql_ch_09',
    moduleId: 'sql_mod_05',
    title: 'Orders Above Completed Average (Subquery)',
    difficulty: 'Intermediate',
    prompt:
      "Return order_id, customer_id, and order_total from orders where status = 'Completed' and order_total > (SELECT AVG(order_total) FROM orders WHERE status = 'Completed'), ordered by order_total DESC.",
    hint: 'Keep both `status = \'Completed\'` and the scalar subquery `order_total > (...)` in the WHERE clause.',
    starterQuery: `SELECT order_id, customer_id, order_total
FROM orders
WHERE status = 'Completed'
  AND order_total > (
    -- Subquery for average Completed order_total
  )
ORDER BY order_total DESC;`,
    solutionQuery: `SELECT order_id, customer_id, order_total
FROM orders
WHERE status = 'Completed'
  AND order_total > (
    SELECT AVG(order_total) FROM orders WHERE status = 'Completed'
  )
ORDER BY order_total DESC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_10',
    moduleId: 'sql_mod_05',
    title: 'Repeat Buyers Pipeline with WITH CTE',
    difficulty: 'Interview',
    prompt:
      "Build a CTE completed_summary grouping Completed orders by customer_id with COUNT(*) AS order_count and SUM(order_total) AS lifetime_spend. Join to customers c where order_count >= 2 and return c.full_name, cs.order_count, and cs.lifetime_spend.",
    hint: 'Define `WITH completed_summary AS (...)` then join with `customers c ON c.customer_id = cs.customer_id`.',
    starterQuery: `WITH completed_summary AS (
  SELECT
    customer_id,
    COUNT(*) AS order_count,
    SUM(order_total) AS lifetime_spend
  FROM orders
  WHERE status = 'Completed'
  GROUP BY customer_id
)
SELECT
  -- Select customer full_name, order_count, lifetime_spend
FROM customers c
INNER JOIN completed_summary cs ON c.customer_id = cs.customer_id
WHERE cs.order_count >= 2;`,
    solutionQuery: `WITH completed_summary AS (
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
  cs.order_count,
  cs.lifetime_spend
FROM customers c
INNER JOIN completed_summary cs ON c.customer_id = cs.customer_id
WHERE cs.order_count >= 2
ORDER BY cs.lifetime_spend DESC;`,
    orderSensitive: false,
  },
  {
    id: 'sql_ch_11',
    moduleId: 'sql_mod_06',
    title: 'Order Revenue Ranking with DENSE_RANK()',
    difficulty: 'Intermediate',
    prompt:
      'From orders, return order_id, product_id, order_total, and DENSE_RANK() OVER (ORDER BY order_total DESC) AS revenue_rank. Sort by revenue_rank ASC, order_id ASC.',
    hint: 'Use `DENSE_RANK() OVER (ORDER BY order_total DESC) AS revenue_rank` without GROUP BY.',
    starterQuery: `SELECT
  order_id,
  product_id,
  order_total,
  -- Add DENSE_RANK window function
FROM orders
ORDER BY revenue_rank ASC, order_id ASC;`,
    solutionQuery: `SELECT
  order_id,
  product_id,
  order_total,
  DENSE_RANK() OVER (ORDER BY order_total DESC) AS revenue_rank
FROM orders
ORDER BY revenue_rank ASC, order_id ASC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_12',
    moduleId: 'sql_mod_06',
    title: 'Customer Order Sequence & Running Spend',
    difficulty: 'Interview',
    prompt:
      "For Completed orders, return customer_id, order_id, order_date, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS order_seq, and SUM(order_total) OVER (PARTITION BY customer_id ORDER BY order_date) AS running_spend. Order by customer_id ASC, order_date ASC.",
    hint: 'Partition both `ROW_NUMBER()` and `SUM(order_total)` by `customer_id` ordered by `order_date`.',
    starterQuery: `SELECT
  customer_id,
  order_id,
  order_date,
  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS order_seq,
  -- Add cumulative SUM window function as running_spend
FROM orders
WHERE status = 'Completed'
ORDER BY customer_id ASC, order_date ASC;`,
    solutionQuery: `SELECT
  customer_id,
  order_id,
  order_date,
  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS order_seq,
  SUM(order_total) OVER (PARTITION BY customer_id ORDER BY order_date) AS running_spend
FROM orders
WHERE status = 'Completed'
ORDER BY customer_id ASC, order_date ASC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_13',
    moduleId: 'sql_mod_07',
    title: 'Standardized High-Priority Ticket Feed',
    difficulty: 'Intermediate',
    prompt:
      "Query support_tickets where priority = 'High', returning ticket_id, UPPER(TRIM(category)) AS clean_category, priority, and COALESCE(resolution_hours, 0) AS hours_logged, ordered by ticket_id ASC.",
    hint: 'Combine `UPPER(TRIM(category))` and `COALESCE(resolution_hours, 0)` with `WHERE priority = \'High\'`.',
    starterQuery: `SELECT
  ticket_id,
  UPPER(TRIM(category)) AS clean_category,
  priority,
  -- Add COALESCE for resolution_hours
FROM support_tickets
WHERE priority = 'High'
ORDER BY ticket_id ASC;`,
    solutionQuery: `SELECT
  ticket_id,
  UPPER(TRIM(category)) AS clean_category,
  priority,
  COALESCE(resolution_hours, 0) AS hours_logged
FROM support_tickets
WHERE priority = 'High'
ORDER BY ticket_id ASC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_14',
    moduleId: 'sql_mod_07',
    title: 'Resolved Ticket SLA Average by Priority',
    difficulty: 'Interview',
    prompt:
      "From support_tickets where ticket_status = 'Resolved', group by priority and return priority, COUNT(*) AS resolved_count, and AVG(resolution_hours) AS avg_hours, sorted by avg_hours ASC.",
    hint: "Filter `WHERE ticket_status = 'Resolved'` so NULL open tickets are excluded before `AVG(resolution_hours)`.",
    starterQuery: `SELECT
  priority,
  COUNT(*) AS resolved_count,
  AVG(resolution_hours) AS avg_hours
FROM support_tickets
WHERE -- Filter Resolved tickets
GROUP BY priority
ORDER BY avg_hours ASC;`,
    solutionQuery: `SELECT
  priority,
  COUNT(*) AS resolved_count,
  AVG(resolution_hours) AS avg_hours
FROM support_tickets
WHERE ticket_status = 'Resolved'
GROUP BY priority
ORDER BY avg_hours ASC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_15',
    moduleId: 'sql_mod_08',
    title: 'Create High-Priority Escalation BI View',
    difficulty: 'Interview',
    prompt:
      "Define CREATE VIEW vw_high_priority_tickets AS selecting t.ticket_id, c.full_name, c.city, t.category, and t.ticket_status from support_tickets t INNER JOIN customers c ON t.customer_id = c.customer_id where t.priority = 'High', sorted by t.ticket_id ASC.",
    hint: 'Start with `CREATE VIEW vw_high_priority_tickets AS` followed by the joined `SELECT` statement.',
    starterQuery: `CREATE VIEW vw_high_priority_tickets AS
SELECT
  t.ticket_id,
  c.full_name,
  c.city,
  t.category,
  t.ticket_status
FROM support_tickets t
INNER JOIN customers c ON t.customer_id = c.customer_id
WHERE -- Filter High priority
ORDER BY t.ticket_id ASC;`,
    solutionQuery: `CREATE VIEW vw_high_priority_tickets AS
SELECT
  t.ticket_id,
  c.full_name,
  c.city,
  t.category,
  t.ticket_status
FROM support_tickets t
INNER JOIN customers c ON t.customer_id = c.customer_id
WHERE t.priority = 'High'
ORDER BY t.ticket_id ASC;`,
    orderSensitive: true,
  },
  {
    id: 'sql_ch_16',
    moduleId: 'sql_mod_08',
    title: 'Executive Customer Spend Leaderboard (CTE + Window)',
    difficulty: 'Interview',
    prompt:
      "Create CTE spend_by_cust summarizing Completed orders by customer_id with SUM(order_total) AS total_spend. Join customers c to spend_by_cust s and return c.full_name, c.segment, s.total_spend, and DENSE_RANK() OVER (ORDER BY s.total_spend DESC) AS spend_rank, ordered by spend_rank ASC.",
    hint: 'Aggregate inside the CTE first, then apply `DENSE_RANK() OVER (ORDER BY s.total_spend DESC)` in the outer SELECT.',
    starterQuery: `WITH spend_by_cust AS (
  SELECT customer_id, SUM(order_total) AS total_spend
  FROM orders
  WHERE status = 'Completed'
  GROUP BY customer_id
)
SELECT
  c.full_name,
  c.segment,
  s.total_spend,
  -- Add DENSE_RANK window column as spend_rank
FROM customers c
INNER JOIN spend_by_cust s ON c.customer_id = s.customer_id
ORDER BY spend_rank ASC;`,
    solutionQuery: `WITH spend_by_cust AS (
  SELECT customer_id, SUM(order_total) AS total_spend
  FROM orders
  WHERE status = 'Completed'
  GROUP BY customer_id
)
SELECT
  c.full_name,
  c.segment,
  s.total_spend,
  DENSE_RANK() OVER (ORDER BY s.total_spend DESC) AS spend_rank
FROM customers c
INNER JOIN spend_by_cust s ON c.customer_id = s.customer_id
ORDER BY spend_rank ASC;`,
    orderSensitive: true,
  },
];

// Lightweight client-side SQL evaluator supporting CTEs, JOINs, WHERE, GROUP BY, HAVING, CASE, Window functions, ORDER BY, LIMIT
function splitTopLevel(str: string, delimiter = ','): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (inQuote) {
      current += ch;
      if (ch === inQuote && str[i - 1] !== '\\') inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      current += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && str.slice(i, i + delimiter.length).toUpperCase() === delimiter.toUpperCase()) {
      parts.push(current.trim());
      current = '';
      i += delimiter.length - 1;
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function stripOuterParens(s: string): string {
  const trimmed = s.trim();
  if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) return trimmed;
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0 && i < trimmed.length - 1) return trimmed;
    }
  }
  return trimmed.slice(1, -1).trim();
}

function resolveField(row: SqlRow, expr: string): string | number | null {
  const clean = expr.trim();
  if (clean in row) return row[clean];
  if (clean.includes('.')) {
    const [, col] = clean.split('.');
    if (clean in row) return row[clean];
    if (col in row) return row[col];
  }
  const lower = clean.toLowerCase();
  const key = Object.keys(row).find(
    (k) => k.toLowerCase() === lower || k.toLowerCase().endsWith(`.${lower}`)
  );
  return key ? row[key] : null;
}

function splitArithmetic(expr: string): { left: string; op: string; right: string } | null {
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = expr.length - 1; i >= 0; i--) {
    const ch = expr[i];
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      continue;
    }
    if (ch === ')') depth++;
    else if (ch === '(') depth--;
    if (depth === 0 && (ch === '+' || ch === '-' || ch === '*' || ch === '/') && i > 0) {
      return {
        left: expr.slice(0, i).trim(),
        op: ch,
        right: expr.slice(i + 1).trim(),
      };
    }
  }
  return null;
}

function splitLogicalTopLevel(expr: string, keyword: 'AND' | 'OR'): string[] {
  const results: string[] = [];
  let current = '';
  let depth = 0;
  let inQuote: string | null = null;
  let betweenLock = false;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (inQuote) {
      current += ch;
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      current += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);

    if (depth === 0) {
      if (/^\s+BETWEEN\s+/i.test(expr.slice(i))) {
        betweenLock = true;
      }
      const pattern = new RegExp(`^\\s+${keyword}\\s+`, 'i');
      const m = expr.slice(i).match(pattern);
      if (m) {
        if (keyword === 'AND' && betweenLock) {
          betweenLock = false;
        } else {
          results.push(current.trim());
          current = '';
          i += m[0].length - 1;
          continue;
        }
      }
    }
    current += ch;
  }
  if (current.trim()) results.push(current.trim());
  return results;
}

function parseLiteralOrCol(token: string, row: SqlRow, ctes: Record<string, SqlRow[]>): string | number | null {
  const t = token.trim();
  if (/^NULL$/i.test(t)) return null;
  if (/^'.*'$/.test(t) || /^".*"$/.test(t)) return t.slice(1, -1);
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);

  if (t.startsWith('(') && t.endsWith(')')) {
    const inner = stripOuterParens(t);
    if (/^SELECT\b/i.test(inner)) {
      const subRes = executeSelectQuery(inner, ctes);
      const firstRow = subRes.rows[0];
      if (!firstRow) return null;
      const firstKey = Object.keys(firstRow)[0];
      return firstKey ? firstRow[firstKey] : null;
    }
  }

  const fnMatch = t.match(/^([A-Za-z_]+)\(([\s\S]*)\)$/);
  if (fnMatch) {
    const fn = fnMatch[1].toUpperCase();
    const args = splitTopLevel(fnMatch[2], ',');
    if (fn === 'COALESCE') {
      for (const a of args) {
        const val = parseLiteralOrCol(a, row, ctes);
        if (val !== null && val !== undefined && val !== '') return val;
      }
      return null;
    }
    if (fn === 'UPPER') return String(parseLiteralOrCol(args[0] || '', row, ctes) ?? '').toUpperCase();
    if (fn === 'LOWER') return String(parseLiteralOrCol(args[0] || '', row, ctes) ?? '').toLowerCase();
    if (fn === 'TRIM') return String(parseLiteralOrCol(args[0] || '', row, ctes) ?? '').trim();
    if (fn === 'ROUND') {
      const n = Number(parseLiteralOrCol(args[0] || '0', row, ctes) ?? 0);
      const d = Number(args[1] || 0);
      const f = Math.pow(10, d);
      return Math.round(n * f) / f;
    }
  }

  if (/^CASE\b/i.test(t) && /\bEND$/i.test(t)) {
    const body = t.replace(/^CASE\s+/i, '').replace(/\s+END$/i, '').trim();
    const elseSplit = body.split(/\s+ELSE\s+/i);
    const whenPart = elseSplit[0];
    const elseExpr = elseSplit[1];
    const whenClauses = whenPart.split(/\s+WHEN\s+/i).filter(Boolean);
    for (const wc of whenClauses) {
      const thenSplit = wc.split(/\s+THEN\s+/i);
      if (thenSplit.length === 2) {
        if (evaluateCondition(thenSplit[0].trim(), row, ctes)) {
          return parseLiteralOrCol(thenSplit[1].trim(), row, ctes);
        }
      }
    }
    return elseExpr ? parseLiteralOrCol(elseExpr.trim(), row, ctes) : null;
  }

  const arithParts = splitArithmetic(t);
  if (arithParts) {
    const l = Number(parseLiteralOrCol(arithParts.left, row, ctes) ?? 0);
    const r = Number(parseLiteralOrCol(arithParts.right, row, ctes) ?? 0);
    if (arithParts.op === '+') return Number((l + r).toFixed(4));
    if (arithParts.op === '-') return Number((l - r).toFixed(4));
    if (arithParts.op === '*') return Number((l * r).toFixed(4));
    if (arithParts.op === '/') return r === 0 ? null : Number((l / r).toFixed(4));
  }

  return resolveField(row, t);
}

function evaluateCondition(condStr: string, row: SqlRow, ctes: Record<string, SqlRow[]>): boolean {
  const s = stripOuterParens(condStr);
  if (!s) return true;

  const orParts = splitLogicalTopLevel(s, 'OR');
  if (orParts.length > 1) {
    return orParts.some((p) => evaluateCondition(p, row, ctes));
  }

  const andParts = splitLogicalTopLevel(s, 'AND');
  if (andParts.length > 1) {
    return andParts.every((p) => evaluateCondition(p, row, ctes));
  }

  const isNullMatch = s.match(/^([\s\S]+?)\s+IS\s+(NOT\s+)?NULL$/i);
  if (isNullMatch) {
    const v = parseLiteralOrCol(isNullMatch[1], row, ctes);
    const isNull = v === null || v === undefined || v === '';
    return isNullMatch[2] ? !isNull : isNull;
  }

  const betweenMatch = s.match(/^([\s\S]+?)\s+BETWEEN\s+([\s\S]+?)\s+AND\s+([\s\S]+)$/i);
  if (betweenMatch) {
    const v = parseLiteralOrCol(betweenMatch[1], row, ctes);
    const lo = parseLiteralOrCol(betweenMatch[2], row, ctes);
    const hi = parseLiteralOrCol(betweenMatch[3], row, ctes);
    if (v === null || lo === null || hi === null) return false;
    return v >= lo && v <= hi;
  }

  const inMatch = s.match(/^([\s\S]+?)\s+(NOT\s+)?IN\s*\(([\s\S]+)\)$/i);
  if (inMatch) {
    const v = parseLiteralOrCol(inMatch[1], row, ctes);
    const items = splitTopLevel(inMatch[3], ',').map((x) => parseLiteralOrCol(x, row, ctes));
    const found = items.some((it) => String(it).toLowerCase() === String(v).toLowerCase());
    return inMatch[2] ? !found : found;
  }

  const likeMatch = s.match(/^([\s\S]+?)\s+(NOT\s+)?LIKE\s+([\s\S]+)$/i);
  if (likeMatch) {
    const lhs = String(parseLiteralOrCol(likeMatch[1], row, ctes) ?? '');
    const pat = String(parseLiteralOrCol(likeMatch[3], row, ctes) ?? '');
    const regexStr =
      '^' +
      pat
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/%/g, '.*')
        .replace(/_/g, '.') +
      '$';
    const ok = new RegExp(regexStr, 'i').test(lhs);
    return likeMatch[2] ? !ok : ok;
  }

  const cmpMatch = s.match(/^([\s\S]+?)\s*(<>|!=|>=|<=|=|>|<)\s*([\s\S]+)$/);
  if (cmpMatch) {
    const lhs = parseLiteralOrCol(cmpMatch[1], row, ctes);
    const op = cmpMatch[2];
    const rhs = parseLiteralOrCol(cmpMatch[3], row, ctes);
    if (lhs === null || rhs === null) return false;
    const ln = Number(lhs);
    const rn = Number(rhs);
    const bothNum = !Number.isNaN(ln) && !Number.isNaN(rn) && lhs !== '' && rhs !== '';
    const a = bothNum ? ln : String(lhs).toLowerCase();
    const b = bothNum ? rn : String(rhs).toLowerCase();
    if (op === '=') return a === b;
    if (op === '!=' || op === '<>') return a !== b;
    if (op === '>') return a > b;
    if (op === '>=') return a >= b;
    if (op === '<') return a < b;
    if (op === '<=') return a <= b;
  }

  return false;
}

function evalAggregate(expr: string, groupRows: SqlRow[], ctes: Record<string, SqlRow[]>): string | number | null {
  const m = expr.trim().match(/^(COUNT|SUM|AVG|MIN|MAX)\(\s*(DISTINCT\s+)?([\s\S]+?)\s*\)$/i);
  if (!m) return parseLiteralOrCol(expr, groupRows[0] || {}, ctes);
  const fn = m[1].toUpperCase();
  const isDistinct = Boolean(m[2]);
  const arg = m[3].trim();

  if (fn === 'COUNT' && arg === '*') return groupRows.length;

  const vals = groupRows
    .map((r) => parseLiteralOrCol(arg, r, ctes))
    .filter((v): v is string | number => v !== null && v !== undefined && v !== '');

  const targetVals = isDistinct ? Array.from(new Set(vals.map(String))) : vals;
  if (fn === 'COUNT') return targetVals.length;
  const nums = vals.map(Number).filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return 0;
  if (fn === 'SUM') return Number(nums.reduce((a, b) => a + b, 0).toFixed(2));
  if (fn === 'AVG') return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
  if (fn === 'MIN') return Math.min(...nums);
  if (fn === 'MAX') return Math.max(...nums);
  return null;
}

function hasAggregate(expr: string): boolean {
  if (/\bOVER\s*\(/i.test(expr)) return false;
  return /\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(expr);
}

function extractClauseIndices(sql: string) {
  const keywords = ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT'] as const;
  const found: { kw: string; idx: number }[] = [];
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth !== 0) continue;

    for (const kw of keywords) {
      const sub = sql.slice(i);
      const regex = new RegExp(`^${kw.replace(' ', '\\s+')}\\b`, 'i');
      if (regex.test(sub) && (i === 0 || /[\s)]/.test(sql[i - 1]))) {
        found.push({ kw, idx: i });
        break;
      }
    }
  }
  return found;
}

function evaluateHaving(havingStr: string, grpRows: SqlRow[], ctes: Record<string, SqlRow[]>): boolean {
  const cmp = havingStr.trim().match(/^(.+?)\s*(>=|<=|<>|!=|=|>|<)\s*(.+)$/);
  if (!cmp) return true;
  const lhs = Number(evalAggregate(cmp[1], grpRows, ctes) ?? 0);
  const rhs = Number(parseLiteralOrCol(cmp[3], grpRows[0] || {}, ctes) ?? 0);
  const op = cmp[2];
  if (op === '>=') return lhs >= rhs;
  if (op === '<=') return lhs <= rhs;
  if (op === '>') return lhs > rhs;
  if (op === '<') return lhs < rhs;
  if (op === '=') return lhs === rhs;
  if (op === '!=' || op === '<>') return lhs !== rhs;
  return true;
}

function executeSelectQuery(
  rawSql: string,
  ctes: Record<string, SqlRow[]>
): { headers: string[]; rows: SqlRow[] } {
  const sql = rawSql.trim().replace(/;+$/, '').trim();
  if (!/^SELECT\b/i.test(sql)) {
    throw new Error('Only SELECT / WITH CTE / CREATE VIEW queries are supported in this lab.');
  }

  const clauses = extractClauseIndices(sql);
  const getSection = (kw: string): string => {
    const pos = clauses.findIndex((c) => c.kw === kw);
    if (pos === -1) return '';
    const start = clauses[pos].idx + kw.length;
    const end = pos + 1 < clauses.length ? clauses[pos + 1].idx : sql.length;
    return sql.slice(start, end).trim();
  };

  const firstClauseIdx = clauses.length > 0 ? clauses[0].idx : sql.length;
  let selectPart = sql.slice(6, firstClauseIdx).trim();
  let isDistinct = false;
  if (/^DISTINCT\b/i.test(selectPart)) {
    isDistinct = true;
    selectPart = selectPart.slice(8).trim();
  }

  const fromPart = getSection('FROM');
  if (!fromPart) throw new Error('Missing FROM clause.');

  const getTableRows = (name: string): SqlRow[] => {
    const lower = name.toLowerCase();
    if (ctes[lower]) return ctes[lower];
    if (SQL_TABLES[lower]) return SQL_TABLES[lower];
    throw new Error(
      `Unknown table or CTE "${name}". Available tables: customers, products, orders, support_tickets.`
    );
  };

  const joinMatches = Array.from(fromPart.matchAll(/\b(?:INNER\s+JOIN|LEFT\s+JOIN|JOIN)\b/gi));
  const joinTokens: string[] = [];
  if (joinMatches.length === 0) {
    joinTokens.push(fromPart.trim());
  } else {
    joinTokens.push(fromPart.slice(0, joinMatches[0].index!).trim());
    for (let mIdx = 0; mIdx < joinMatches.length; mIdx++) {
      const start = joinMatches[mIdx].index!;
      const end = mIdx + 1 < joinMatches.length ? joinMatches[mIdx + 1].index! : fromPart.length;
      joinTokens.push(fromPart.slice(start, end).trim());
    }
  }
  const baseMatch = joinTokens[0].trim().match(/^([A-Za-z_][A-Za-z0-9_]*)(?:\s+(?:AS\s+)?([A-Za-z_][A-Za-z0-9_]*))?$/i);
  if (!baseMatch) throw new Error('Invalid FROM table reference.');
  const baseTableName = baseMatch[1];
  const baseAlias = baseMatch[2] || baseTableName;

  let workingRows: SqlRow[] = getTableRows(baseTableName).map((r) => {
    const prefixed: SqlRow = { ...r };
    for (const [k, v] of Object.entries(r)) {
      prefixed[`${baseAlias}.${k}`] = v;
    }
    return prefixed;
  });

  for (let j = 1; j < joinTokens.length; j++) {
    const jm = joinTokens[j]
      .trim()
      .match(/^(INNER\s+JOIN|LEFT\s+JOIN|JOIN)\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+(?:AS\s+)?([A-Za-z_][A-Za-z0-9_]*))?\s+ON\s+([\s\S]+)$/i);
    if (!jm) throw new Error(`Invalid JOIN syntax near: ${joinTokens[j]}`);
    const isLeft = /^LEFT/i.test(jm[1]);
    const rightTable = jm[2];
    const rightAlias = jm[3] || rightTable;
    const onExpr = jm[4].trim();
    const rightRows = getTableRows(rightTable);
    const rightCols = Object.keys(rightRows[0] || {});

    const nextRows: SqlRow[] = [];
    for (const lr of workingRows) {
      let matched = false;
      for (const rr of rightRows) {
        const combined: SqlRow = { ...lr };
        for (const [k, v] of Object.entries(rr)) {
          if (!(k in combined)) combined[k] = v;
          combined[`${rightAlias}.${k}`] = v;
        }
        if (evaluateCondition(onExpr, combined, ctes)) {
          matched = true;
          nextRows.push(combined);
        }
      }
      if (isLeft && !matched) {
        const padded: SqlRow = { ...lr };
        for (const col of rightCols) {
          if (!(col in padded)) padded[col] = null;
          padded[`${rightAlias}.${col}`] = null;
        }
        nextRows.push(padded);
      }
    }
    workingRows = nextRows;
  }

  const wherePart = getSection('WHERE');
  if (wherePart) {
    workingRows = workingRows.filter((r) => evaluateCondition(wherePart, r, ctes));
  }

  const groupPart = getSection('GROUP BY');
  const havingPart = getSection('HAVING');
  const selectColsRaw = splitTopLevel(selectPart, ',');
  const usesAggregates = Boolean(groupPart) || selectColsRaw.some((c) => hasAggregate(c));

  const parsedCols = selectColsRaw.map((raw) => {
    const asMatch = raw.match(/^([\s\S]+?)\s+AS\s+([A-Za-z_][A-Za-z0-9_]*|"[^"]+")$/i);
    if (asMatch) {
      return {
        expr: asMatch[1].trim(),
        alias: asMatch[2].replace(/^"|"$/g, ''),
      };
    }
    const bare = raw.trim();
    const fallbackName = bare.includes('.') ? bare.split('.').pop() || bare : bare;
    return { expr: bare, alias: fallbackName };
  });

  let outputRows: SqlRow[] = [];

  if (usesAggregates) {
    const groupKeys = groupPart ? splitTopLevel(groupPart, ',') : [];
    const groups = new Map<string, SqlRow[]>();
    if (groupKeys.length === 0) {
      groups.set('__all__', workingRows);
    } else {
      for (const r of workingRows) {
        const keyVal = groupKeys.map((gk) => String(parseLiteralOrCol(gk, r, ctes) ?? 'NULL')).join('||');
        const list = groups.get(keyVal) || [];
        list.push(r);
        groups.set(keyVal, list);
      }
    }

    for (const grpRows of groups.values()) {
      if (grpRows.length === 0) continue;
      if (havingPart) {
        const ok = evaluateHaving(havingPart, grpRows, ctes);
        if (!ok) continue;
      }
      const out: SqlRow = {};
      for (const col of parsedCols) {
        if (col.expr === '*') {
          Object.assign(out, grpRows[0]);
        } else {
          out[col.alias] = evalAggregate(col.expr, grpRows, ctes);
        }
      }
      outputRows.push(out);
    }
  } else {
    const windowCols = parsedCols.filter((c) => /\bOVER\s*\(/i.test(c.expr));
    const windowValues = new Map<string, (string | number | null)[]>();

    for (const wc of windowCols) {
      const wm = wc.expr.match(/^([A-Za-z_]+)\(([\s\S]*?)\)\s+OVER\s*\(([\s\S]*)\)$/i);
      if (!wm) continue;
      const wFn = wm[1].toUpperCase();
      const wArg = wm[2].trim();
      const overSpec = wm[3].trim();
      const partMatch = overSpec.match(/PARTITION\s+BY\s+([\s\S]+?)(?=\s+ORDER\s+BY|$)/i);
      const ordMatch = overSpec.match(/ORDER\s+BY\s+([\s\S]+)$/i);

      const partKeys = partMatch ? splitTopLevel(partMatch[1], ',') : [];
      const ordSpecs = ordMatch
        ? splitTopLevel(ordMatch[1], ',').map((o) => {
            const m = o.trim().match(/^(.+?)\s+(ASC|DESC)$/i);
            return m ? { expr: m[1].trim(), desc: m[2].toUpperCase() === 'DESC' } : { expr: o.trim(), desc: false };
          })
        : [];

      const indexed = workingRows.map((r, idx) => ({ r, idx }));
      const partitions = new Map<string, { r: SqlRow; idx: number }[]>();
      for (const item of indexed) {
        const pk = partKeys.length
          ? partKeys.map((k) => String(parseLiteralOrCol(k, item.r, ctes) ?? '')).join('||')
          : '__all__';
        const list = partitions.get(pk) || [];
        list.push(item);
        partitions.set(pk, list);
      }

      const computedArr: (string | number | null)[] = new Array(workingRows.length).fill(null);

      for (const items of partitions.values()) {
        items.sort((a, b) => {
          for (const os of ordSpecs) {
            const va = parseLiteralOrCol(os.expr, a.r, ctes);
            const vb = parseLiteralOrCol(os.expr, b.r, ctes);
            if (va === vb) continue;
            if (va === null) return 1;
            if (vb === null) return -1;
            const cmp = va < vb ? -1 : 1;
            return os.desc ? -cmp : cmp;
          }
          return 0;
        });

        let running = 0;
        let lastKey = '';
        let lastRank = 0;
        let denseRank = 0;

        items.forEach((item, pos) => {
          const ordValKey = ordSpecs
            .map((os) => String(parseLiteralOrCol(os.expr, item.r, ctes) ?? ''))
            .join('|');

          if (wFn === 'ROW_NUMBER') {
            computedArr[item.idx] = pos + 1;
          } else if (wFn === 'RANK') {
            if (pos === 0 || ordValKey !== lastKey) lastRank = pos + 1;
            lastKey = ordValKey;
            computedArr[item.idx] = lastRank;
          } else if (wFn === 'DENSE_RANK') {
            if (pos === 0 || ordValKey !== lastKey) denseRank += 1;
            lastKey = ordValKey;
            computedArr[item.idx] = denseRank;
          } else if (wFn === 'SUM') {
            running += Number(parseLiteralOrCol(wArg, item.r, ctes) ?? 0);
            computedArr[item.idx] = Number(running.toFixed(2));
          } else if (wFn === 'LAG') {
            computedArr[item.idx] = pos === 0 ? null : parseLiteralOrCol(wArg, items[pos - 1].r, ctes);
          }
        });
      }
      windowValues.set(wc.alias, computedArr);
    }

    outputRows = workingRows.map((row, rowIdx) => {
      const out: SqlRow = {};
      for (const col of parsedCols) {
        if (col.expr === '*') {
          for (const [k, v] of Object.entries(row)) {
            if (!k.includes('.')) out[k] = v;
          }
        } else if (windowValues.has(col.alias)) {
          out[col.alias] = windowValues.get(col.alias)![rowIdx];
        } else {
          out[col.alias] = parseLiteralOrCol(col.expr, row, ctes);
        }
      }
      return out;
    });
  }

  if (isDistinct) {
    const seen = new Set<string>();
    outputRows = outputRows.filter((r) => {
      const sig = JSON.stringify(r);
      if (seen.has(sig)) return false;
      seen.add(sig);
      return true;
    });
  }

  const orderPart = getSection('ORDER BY');
  if (orderPart) {
    const ordSpecs = splitTopLevel(orderPart, ',').map((o) => {
      const m = o.trim().match(/^(.+?)\s+(ASC|DESC)$/i);
      return m ? { expr: m[1].trim(), desc: m[2].toUpperCase() === 'DESC' } : { expr: o.trim(), desc: false };
    });
    outputRows.sort((a, b) => {
      for (const os of ordSpecs) {
        const va = resolveField(a, os.expr) ?? parseLiteralOrCol(os.expr, a, ctes);
        const vb = resolveField(b, os.expr) ?? parseLiteralOrCol(os.expr, b, ctes);
        if (va === vb) continue;
        if (va === null) return 1;
        if (vb === null) return -1;
        const cmp = va < vb ? -1 : 1;
        return os.desc ? -cmp : cmp;
      }
      return 0;
    });
  }

  const limitPart = getSection('LIMIT');
  if (limitPart) {
    const lim = parseInt(limitPart, 10);
    if (!Number.isNaN(lim) && lim >= 0) {
      outputRows = outputRows.slice(0, lim);
    }
  }

  const headers =
    parsedCols.some((c) => c.expr === '*') && outputRows[0]
      ? Object.keys(outputRows[0])
      : parsedCols.map((c) => c.alias);

  return { headers, rows: outputRows };
}

export interface SqlExecutionResult {
  status: 'ok' | 'error';
  message: string;
  headers?: string[];
  rows?: SqlRow[];
}

export function runSqlQuerySimulation(rawInput: string): SqlExecutionResult {
  const cleaned = rawInput
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .trim();

  if (!cleaned) {
    return { status: 'error', message: 'SQL editor is empty. Enter a SELECT or WITH query.' };
  }

  try {
    let queryBody = cleaned;
    let viewNotice = '';

    const viewMatch = queryBody.match(/^CREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+([A-Za-z_][A-Za-z0-9_]*)\s+AS\s+([\s\S]+)$/i);
    if (viewMatch) {
      viewNotice = `View "${viewMatch[1]}" compiled · `;
      queryBody = viewMatch[2].trim();
    }

    const ctes: Record<string, SqlRow[]> = {};
    if (/^WITH\b/i.test(queryBody)) {
      let rest = queryBody.slice(4).trim();
      while (true) {
        const cteHead = rest.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+AS\s*\(/i);
        if (!cteHead) break;
        const cteName = cteHead[1].toLowerCase();
        const openIdx = rest.indexOf('(');
        let depth = 0;
        let closeIdx = -1;
        let inQ: string | null = null;
        for (let i = openIdx; i < rest.length; i++) {
          const ch = rest[i];
          if (inQ) {
            if (ch === inQ) inQ = null;
            continue;
          }
          if (ch === "'" || ch === '"') {
            inQ = ch;
            continue;
          }
          if (ch === '(') depth++;
          else if (ch === ')') {
            depth--;
            if (depth === 0) {
              closeIdx = i;
              break;
            }
          }
        }
        if (closeIdx === -1) throw new Error('Unclosed parenthesis in WITH CTE block.');
        const cteSql = rest.slice(openIdx + 1, closeIdx).trim();
        const cteResult = executeSelectQuery(cteSql, ctes);
        ctes[cteName] = cteResult.rows;
        rest = rest.slice(closeIdx + 1).trim();
        if (rest.startsWith(',')) {
          rest = rest.slice(1).trim();
        } else {
          break;
        }
      }
      queryBody = rest;
    }

    const res = executeSelectQuery(queryBody, ctes);
    return {
      status: 'ok',
      message: `${viewNotice}Query executed successfully · ${res.rows.length} row(s) returned.`,
      headers: res.headers,
      rows: res.rows,
    };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Unable to execute SQL query.',
    };
  }
}

export interface SqlChallengeCheckResult {
  passed: boolean;
  feedback: string;
  execution: SqlExecutionResult;
}

function normalizeCellValue(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(Number(v.toFixed(4)));
  const num = Number(v);
  if (v.trim() !== '' && !Number.isNaN(num)) return String(Number(num.toFixed(4)));
  return v.trim();
}

export function verifySqlChallengeResult(
  challenge: SqlCodingChallenge,
  userSql: string
): SqlChallengeCheckResult {
  const actual = runSqlQuerySimulation(userSql);
  if (actual.status === 'error' || !actual.headers || !actual.rows) {
    return {
      passed: false,
      feedback: actual.message,
      execution: actual,
    };
  }

  const expected = runSqlQuerySimulation(challenge.solutionQuery);
  if (expected.status === 'error' || !expected.headers || !expected.rows) {
    return {
      passed: false,
      feedback: 'Internal challenge reference error.',
      execution: actual,
    };
  }

  if (actual.headers.length !== expected.headers.length) {
    return {
      passed: false,
      feedback: `Expected ${expected.headers.length} column(s) (${expected.headers.join(', ')}), but your query returned ${actual.headers.length} column(s).`,
      execution: actual,
    };
  }

  if (actual.rows.length !== expected.rows.length) {
    return {
      passed: false,
      feedback: `Expected ${expected.rows.length} row(s), but your query returned ${actual.rows.length} row(s). Check your WHERE, JOIN, or HAVING conditions.`,
      execution: actual,
    };
  }

  const actualLowerHeaders = new Map(actual.headers.map((h) => [h.toLowerCase(), h]));
  const allExpectedHeadersPresent = expected.headers.every((eh) =>
    actualLowerHeaders.has(eh.toLowerCase())
  );

  const toRowSignature = (row: SqlRow, headers: string[]) =>
    headers.map((h) => normalizeCellValue(row[h])).join('|');

  const expectedRowsSig = expected.rows.map((r) => toRowSignature(r, expected.headers!));
  const actualRowsSig = allExpectedHeadersPresent
    ? actual.rows.map((r) =>
        expected.headers!
          .map((eh) => normalizeCellValue(r[actualLowerHeaders.get(eh.toLowerCase())!]))
          .join('|')
      )
    : actual.rows.map((r) => toRowSignature(r, actual.headers!));

  const matches = challenge.orderSensitive
    ? expectedRowsSig.every((sig, idx) => sig === actualRowsSig[idx])
    : [...expectedRowsSig].sort().join('\n') === [...actualRowsSig].sort().join('\n');

  if (!matches) {
    return {
      passed: false,
      feedback: challenge.orderSensitive
        ? 'Row count and column count match, but values or sort order differ from the expected result. Check calculations and ORDER BY.'
        : 'Row count and column count match, but one or more cell values differ from the expected output.',
      execution: actual,
    };
  }

  return {
    passed: true,
    feedback: `Challenge passed! All ${expected.rows.length} row(s) and ${expected.headers.length} column(s) match expected output.`,
    execution: actual,
  };
}
