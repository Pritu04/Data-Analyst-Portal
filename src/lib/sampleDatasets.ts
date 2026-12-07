export interface SampleDatasetEntry {
  fileName: string;
  contentType: string;
  content: string;
}

export const SAMPLE_DATASETS: Record<string, SampleDatasetEntry> = {
  'excel-sales-dataset': {
    fileName: 'retail_sales_2025_2026.csv',
    contentType: 'text/csv; charset=utf-8',
    content: [
      'order_id,order_date,region,category,product_name,unit_price,quantity,discount_pct,revenue,customer_segment',
      'ORD-1001,2026-01-05,North,Electronics,ProMonitor 27-inch,320.00,4,0.05,1216.00,Corporate',
      'ORD-1002,2026-01-08,West,Office Supplies,Ergonomic Chair X2,245.00,6,0.10,1323.00,Enterprise',
      'ORD-1003,2026-01-14,South,Software,Analytics Suite Annual,499.00,3,0.00,1497.00,SMB',
      'ORD-1004,2026-02-02,East,Electronics,Mechanical Dock Pro,185.00,8,0.05,1406.00,Corporate',
      'ORD-1005,2026-02-11,North,Accessories,USB-C Hub Ultra,65.00,15,0.00,975.00,Consumer',
      'ORD-1006,2026-02-19,West,Electronics,ProMonitor 27-inch,320.00,5,0.05,1520.00,Enterprise',
      'ORD-1007,2026-03-04,South,Software,Analytics Suite Annual,499.00,4,0.10,1796.40,Corporate',
      'ORD-1008,2026-03-16,East,Office Supplies,Standing Desk Frame,410.00,3,0.00,1230.00,SMB',
      'ORD-1009,2026-04-03,North,Electronics,Noise-Cancel Headset,210.00,7,0.05,1396.50,Consumer',
      'ORD-1010,2026-04-18,West,Software,Cloud BI Connector,299.00,6,0.00,1794.00,Enterprise',
      'ORD-1011,2026-05-07,South,Electronics,ProMonitor 27-inch,320.00,9,0.10,2592.00,Corporate',
      'ORD-1012,2026-05-22,East,Accessories,Wireless Presenter,48.00,20,0.00,960.00,SMB',
    ].join('\n'),
  },
  'sql-customer-orders': {
    fileName: 'customer_orders_schema_and_seed.sql',
    contentType: 'application/sql; charset=utf-8',
    content: [
      '-- SQL Customer Analysis Dataset',
      'CREATE TABLE customers (customer_id INT PRIMARY KEY, full_name VARCHAR(100), city VARCHAR(60), signup_date DATE);',
      'CREATE TABLE orders (order_id INT PRIMARY KEY, customer_id INT, order_date DATE, order_total DECIMAL(10,2), status VARCHAR(30));',
      "INSERT INTO customers VALUES (1,'Aarav Mehta','Mumbai','2025-11-10'),(2,'Sophia Chen','Singapore','2025-12-01'),(3,'Liam Patel','Bengaluru','2026-01-12'),(4,'Nora Williams','London','2026-01-20');",
      "INSERT INTO orders VALUES (501,1,'2026-01-15',450.00,'Completed'),(502,1,'2026-02-18',780.50,'Completed'),(503,2,'2026-02-25',1240.00,'Completed'),(504,3,'2026-03-04',310.00,'Completed'),(505,1,'2026-03-19',520.00,'Completed'),(506,4,'2026-04-02',890.00,'Completed');",
    ].join('\n'),
  },
  'python-dirty-customers': {
    fileName: 'raw_customer_churn_dirty.csv',
    contentType: 'text/csv; charset=utf-8',
    content: [
      'customer_id,age,monthly_spend,tenure_months,city,churned',
      'C001,29,145.50,14,Mumbai,No',
      'C002,,210.00,22,Delhi,No',
      'C002,,210.00,22,Delhi,No',
      'C003,41,99999.00,36,Bengaluru,Yes',
      'C004,34,88.20,,Pune,No',
      'C005,26,112.00,8,Hyderabad,No',
      'C006,52,310.40,48,Chennai,Yes',
      'C007,31,,11,Mumbai,No',
      'C008,29,145.50,14,Mumbai,No',
    ].join('\n'),
  },
  'statistics-ab-test': {
    fileName: 'ab_test_campaign_metrics.csv',
    contentType: 'text/csv; charset=utf-8',
    content: [
      'user_id,variant,session_duration_sec,pages_viewed,converted,revenue_usd',
      'U101,Control,185,4,0,0',
      'U102,Control,240,6,1,49.99',
      'U103,Treatment,310,7,1,69.99',
      'U104,Treatment,295,6,1,49.99',
      'U105,Control,142,3,0,0',
      'U106,Treatment,350,8,1,89.99',
      'U107,Control,210,5,0,0',
      'U108,Treatment,275,6,0,0',
    ].join('\n'),
  },
  'powerbi-sales-star': {
    fileName: 'powerbi_regional_sales_fact.csv',
    contentType: 'text/csv; charset=utf-8',
    content: [
      'transaction_id,date_key,store_id,product_sku,units_sold,net_sales,cogs',
      'TX-9001,2026-01-12,ST-01,SKU-101,12,3600,2100',
      'TX-9002,2026-01-18,ST-02,SKU-104,8,2400,1360',
      'TX-9003,2026-02-09,ST-01,SKU-102,15,4500,2700',
      'TX-9004,2026-02-21,ST-03,SKU-101,20,6000,3500',
      'TX-9005,2026-03-11,ST-02,SKU-105,10,5200,2900',
    ].join('\n'),
  },
  'hr-attrition-dataset': {
    fileName: 'hr_employee_attrition.csv',
    contentType: 'text/csv; charset=utf-8',
    content: [
      'employee_id,department,job_role,years_at_company,monthly_income,job_satisfaction,overtime,attrition',
      'E001,Analytics,Data Analyst,3,6800,4,No,No',
      'E002,Sales,Account Exec,1,4900,2,Yes,Yes',
      'E003,Engineering,BI Engineer,5,9400,4,No,No',
      'E004,Operations,Ops Specialist,2,4200,1,Yes,Yes',
      'E005,Analytics,Senior Analyst,6,10500,3,No,No',
    ].join('\n'),
  },
  'ecommerce-cohort-dataset': {
    fileName: 'ecommerce_transactions_cohort.csv',
    contentType: 'text/csv; charset=utf-8',
    content: [
      'invoice_no,customer_id,invoice_date,category,sku,quantity,unit_price,country',
      'INV-401,CUST-11,2026-01-03,Apparel,AP-01,2,45.00,India',
      'INV-402,CUST-12,2026-01-09,Electronics,EL-09,1,299.00,USA',
      'INV-403,CUST-11,2026-02-14,Accessories,AC-04,3,25.00,India',
      'INV-404,CUST-14,2026-03-02,Home,HM-12,1,180.00,UK',
      'INV-405,CUST-12,2026-03-21,Electronics,EL-02,2,120.00,USA',
    ].join('\n'),
  },
  'customer-churn-dataset': {
    fileName: 'customer_churn_analytics.csv',
    contentType: 'text/csv; charset=utf-8',
    content: [
      'customer_id,contract_type,tenure_months,monthly_charges,total_charges,support_tickets,payment_method,churned',
      'CH-1001,Month-to-Month,3,79.50,238.50,4,Electronic Check,Yes',
      'CH-1002,Two Year,36,54.20,1951.20,0,Bank Transfer,No',
      'CH-1003,One Year,14,68.00,952.00,1,Credit Card,No',
      'CH-1004,Month-to-Month,2,92.00,184.00,5,Electronic Check,Yes',
      'CH-1005,Two Year,48,61.50,2952.00,1,Credit Card,No',
      'CH-1006,Month-to-Month,7,85.40,597.80,3,Electronic Check,Yes',
      'CH-1007,One Year,22,74.00,1628.00,1,Bank Transfer,No',
    ].join('\n'),
  },
};
