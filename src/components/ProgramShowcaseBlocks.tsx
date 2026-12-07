import React from 'react';
import { CalendarRange, CheckCircle2, Wrench } from 'lucide-react';

export const SIX_MONTH_ROADMAP = [
  {
    month: 1,
    topics: 'Excel + Statistics',
    detail: 'Formulas, XLOOKUP, Pivot Tables, Dashboards, Descriptive & Inferential Statistics',
    modules: 'Modules 1, 2 & 5',
  },
  {
    month: 2,
    topics: 'SQL',
    detail: 'DBMS/RDBMS, Joins, Subqueries, CTEs, Window Functions, Views & Procedures',
    modules: 'Module 3',
  },
  {
    month: 3,
    topics: 'Python + Pandas',
    detail: 'Core Python, NumPy, Pandas DataFrames, Data Cleaning, Matplotlib & Seaborn',
    modules: 'Module 4',
  },
  {
    month: 4,
    topics: 'Power BI + Tableau basics',
    detail: 'Power Query, Star Schema Modeling, DAX Measures, Interactive Dashboards & Tableau',
    modules: 'Modules 6 & 7',
  },
  {
    month: 5,
    topics: 'Projects + EDA',
    detail: 'Exploratory Data Analysis, KPI & Trend Forecasting + 7 Industry Projects',
    modules: 'Modules 8 & 9',
  },
  {
    month: 6,
    topics: 'Portfolio + Interview preparation',
    detail: 'Resume, LinkedIn, GitHub Portfolio, Case Studies, Mock Interviews & Final Eval',
    modules: 'Module 10',
  },
];

function ExcelLogo() {
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <rect x="24" y="10" width="32" height="44" rx="3" fill="#ffffff" stroke="#166534" strokeWidth="3" />
      <line x1="24" y1="21" x2="56" y2="21" stroke="#166534" strokeWidth="2.2" />
      <line x1="24" y1="32" x2="56" y2="32" stroke="#166534" strokeWidth="2.2" />
      <line x1="24" y1="43" x2="56" y2="43" stroke="#166534" strokeWidth="2.2" />
      <line x1="40" y1="10" x2="40" y2="54" stroke="#166534" strokeWidth="2.2" />
      <rect x="28" y="13" width="9" height="5" rx="1" fill="#15803d" />
      <rect x="43" y="13" width="9" height="5" rx="1" fill="#15803d" />
      <rect x="28" y="24" width="9" height="5" rx="1" fill="#15803d" />
      <rect x="43" y="24" width="9" height="5" rx="1" fill="#15803d" />
      <rect x="28" y="35" width="9" height="5" rx="1" fill="#15803d" />
      <rect x="43" y="35" width="9" height="5" rx="1" fill="#158034" />
      <rect x="28" y="46" width="9" height="5" rx="1" fill="#15803d" />
      <rect x="43" y="46" width="9" height="5" rx="1" fill="#15803d" />
      <path d="M8 12 L34 6 L34 58 L8 52 Z" fill="#166534" />
      <path
        d="M15.5 23 L21.2 32 L15.3 41 H19.2 L23.1 34.7 L26.8 41 H30.9 L25 31.8 L30.7 23 H26.8 L23.2 29.1 L19.6 23 Z"
        fill="#ffffff"
      />
    </svg>
  );
}

function SqlLogo() {
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <path d="M12 18 V48 C12 53.5 21 57 32 57 C43 57 52 53.5 52 48 V18 Z" fill="#0284c7" />
      <path d="M12 18 V48 C12 53.5 21 57 32 57 V24 C21 24 12 21.5 12 18 Z" fill="#1d4ed8" />
      <ellipse cx="32" cy="18" rx="20" ry="7.5" fill="#f8fafc" />
      <ellipse cx="32" cy="18" rx="15" ry="5" fill="#84cc16" />
      <ellipse cx="32" cy="16.5" rx="15" ry="4.2" fill="#a3e635" opacity="0.7" />
      <text
        x="32"
        y="43"
        textAnchor="middle"
        fontSize="16"
        fontWeight="800"
        fontFamily="DM Sans, system-ui, sans-serif"
        fill="#ffffff"
      >
        SQL
      </text>
    </svg>
  );
}

function PythonLogo() {
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <path
        d="M31.8 8 C22.5 8 23.1 12 23.1 12 L23.1 16.3 H32 V17.6 H19.5 C19.5 17.6 13.5 16.9 13.5 26.2 C13.5 35.5 18.7 35.2 18.7 35.2 H21.9 V30.8 C21.9 30.8 21.7 25.6 27 25.6 H35.9 C35.9 25.6 40.9 25.7 40.9 20.8 V12.9 C40.9 12.9 41.7 8 31.8 8 Z"
        fill="#2563eb"
      />
      <circle cx="27.2" cy="12.5" r="2.2" fill="#ffffff" />
      <path
        d="M32.2 56 C41.5 56 40.9 52 40.9 52 L40.9 47.7 H32 V46.4 H44.5 C44.5 46.4 50.5 47.1 50.5 37.8 C50.5 28.5 45.3 28.8 45.3 28.8 H42.1 V33.2 C42.1 33.2 42.3 38.4 37 38.4 H28.1 C28.1 38.4 23.1 38.3 23.1 43.2 V51.1 C23.1 51.1 22.3 56 32.2 56 Z"
        fill="#eab308"
      />
      <circle cx="36.8" cy="51.5" r="2.2" fill="#ffffff" />
    </svg>
  );
}

function PowerBiLogo() {
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="pbiBar1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>
        <linearGradient id="pbiBar2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="pbiBar3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <rect x="33" y="10" width="17" height="44" rx="3" fill="url(#pbiBar3)" />
      <rect x="23" y="21" width="16" height="33" rx="3" fill="url(#pbiBar2)" />
      <rect x="13" y="32" width="15" height="22" rx="3" fill="url(#pbiBar1)" />
    </svg>
  );
}

const CORE_TOOLS = [
  {
    name: 'Microsoft Excel',
    role: 'Spreadsheets & Pivot Dashboards',
    topics: 'XLOOKUP, INDEX/MATCH, Pivot Tables, Data Cleaning',
    Logo: ExcelLogo,
  },
  {
    name: 'SQL',
    role: 'Relational Databases & Querying',
    topics: 'Joins, CTEs, Window Functions, Views, Procedures',
    Logo: SqlLogo,
  },
  {
    name: 'Python',
    role: 'Data Wrangling & Visualization',
    topics: 'NumPy, Pandas, Matplotlib, Seaborn, EDA',
    Logo: PythonLogo,
  },
  {
    name: 'Power BI',
    role: 'Business Intelligence & DAX',
    topics: 'Power Query, Star Schema, DAX Measures, Service',
    Logo: PowerBiLogo,
  },
];

export function ToolsYouLearnGrid() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-blue-600" />
            Tools You Will Learn
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Core industry toolkit required for job-ready Data Analysts (Beginner to Advanced).
          </p>
        </div>
        <span className="text-xs font-medium text-blue-700">4 Core Stack Platforms</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CORE_TOOLS.map((tool) => {
          const Logo = tool.Logo;
          return (
            <div
              key={tool.name}
              className="p-4 border border-slate-200 rounded-lg bg-slate-50/50 flex items-start gap-3.5"
            >
              <div className="p-2 bg-white border border-slate-200 rounded-lg shrink-0">
                <Logo />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">{tool.name}</div>
                <div className="text-xs font-medium text-blue-700 mt-0.5">{tool.role}</div>
                <div className="text-xs text-slate-500 mt-1.5 leading-relaxed">{tool.topics}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SixMonthRoadmapCard({
  onSelectSyllabus,
}: {
  onSelectSyllabus?: () => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-indigo-600" />
            6-Month Job-Ready Learning Roadmap
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Structured Beginner-to-Advanced progression across all 10 curriculum modules.
          </p>
        </div>
        {onSelectSyllabus && (
          <button
            type="button"
            onClick={onSelectSyllabus}
            className="text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Open 10-Module Syllabus
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SIX_MONTH_ROADMAP.map((item) => (
          <div
            key={item.month}
            className="p-4 border border-slate-200 rounded-lg bg-slate-50/40 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-mono font-bold text-indigo-700">MONTH {item.month}</span>
                <span className="text-slate-500">{item.modules}</span>
              </div>
              <div className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{item.topics}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
