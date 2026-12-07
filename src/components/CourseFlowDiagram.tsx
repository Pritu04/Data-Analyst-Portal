import React, { useState } from 'react';
import { GitBranch } from 'lucide-react';

export interface CourseFlowCounts {
  programs?: number;
  modules?: number;
  lessons?: number;
  projects?: number;
  assignments?: number;
  projectSubmissions?: number;
  assignmentSubmissions?: number;
  evaluations?: number;
  certificates?: number;
}

interface CourseFlowDiagramProps {
  counts?: CourseFlowCounts;
  onSelectTarget?: (tab: string) => void;
  compact?: boolean;
}

interface FlowNode {
  id: string;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tab?: string;
  countKey?: keyof CourseFlowCounts;
  description: string;
}

const FLOW_NODES: FlowNode[] = [
  {
    id: 'programs',
    label: 'INTERNSHIP_PROGRAMS',
    subtitle: '6-Month Job-Ready Track',
    x: 560,
    y: 22,
    w: 200,
    h: 54,
    tab: 'excel-course',
    countKey: 'programs',
    description: 'Defines the Data Analyst internship tracks (Excel, SQL, Statistics, Power BI, Tableau, Python) and certification standards.',
  },
  {
    id: 'modules',
    label: 'MODULES',
    subtitle: 'Track Curriculum Units',
    x: 590,
    y: 126,
    w: 140,
    h: 54,
    tab: 'sql-course',
    countKey: 'modules',
    description: 'Progressive hands-on modules across Excel, SQL, Statistics, Python, Power BI, and Tableau.',
  },
  {
    id: 'projects',
    label: 'PROJECTS',
    subtitle: '7 Real-World Projects',
    x: 40,
    y: 238,
    w: 130,
    h: 54,
    tab: 'projects',
    countKey: 'projects',
    description: '7 applied projects: Excel Sales, SQL Customer Analysis, Python EDA, Power BI Sales, HR Analytics, E-commerce, and Customer Churn.',
  },
  {
    id: 'lessons',
    label: 'LESSONS',
    subtitle: 'Detailed Study Guides',
    x: 228,
    y: 238,
    w: 130,
    h: 54,
    tab: 'sql-course',
    countKey: 'lessons',
    description: 'Interactive text-based lessons with code/formula labs, datasets, and progress tracking.',
  },
  {
    id: 'students',
    label: 'STUDENTS',
    subtitle: 'Enrolled Interns',
    x: 416,
    y: 238,
    w: 130,
    h: 54,
    tab: 'profile',
    description: 'Authenticated students progressing through lessons, labs, projects, and timed quizzes.',
  },
  {
    id: 'assignments',
    label: 'ASSIGNMENTS',
    subtitle: 'Practical Labs',
    x: 590,
    y: 238,
    w: 140,
    h: 54,
    tab: 'assignments',
    countKey: 'assignments',
    description: 'Weekly applied tasks in Excel, SQL, Statistics, Python, Power BI, and Tableau with sample datasets.',
  },
  {
    id: 'project_submissions',
    label: 'PROJECT_SUBMISSIONS',
    subtitle: 'Capstone Deliverables',
    x: 34,
    y: 356,
    w: 190,
    h: 54,
    tab: 'projects',
    countKey: 'projectSubmissions',
    description: 'Uploaded notebooks, dashboards, and repository links submitted for capstone review.',
  },
  {
    id: 'certificates',
    label: 'CERTIFICATES',
    subtitle: 'QR-Verified Credentials',
    x: 298,
    y: 356,
    w: 146,
    h: 54,
    tab: 'certificate',
    countKey: 'certificates',
    description: 'Official completion certificates issued by administrators with public QR verification.',
  },
  {
    id: 'assignment_submissions',
    label: 'ASSIGNMENT_SUBMISSIONS',
    subtitle: 'Uploaded Workbooks & SQL',
    x: 560,
    y: 356,
    w: 204,
    h: 54,
    tab: 'assignments',
    countKey: 'assignmentSubmissions',
    description: 'Submitted .xlsx, .sql, .py, .ipynb, .pdf, .pbix, and .twbx deliverables tracked per student.',
  },
  {
    id: 'evaluations',
    label: 'EVALUATIONS',
    subtitle: 'Mentor Marks & Feedback',
    x: 592,
    y: 468,
    w: 144,
    h: 54,
    tab: 'progress',
    countKey: 'evaluations',
    description: 'Mentor grading, rubric scores, and feedback or resubmission decisions.',
  },
];

function CrowsFootEnd({
  x,
  y,
  dir,
}: {
  x: number;
  y: number;
  dir: 'down' | 'up' | 'left' | 'right';
}) {
  if (dir === 'down') {
    return (
      <g stroke="#64748b" strokeWidth="1.4" fill="none">
        <circle cx={x} cy={y - 12} r="3.2" fill="#ffffff" />
        <path d={`M ${x} ${y - 9} L ${x - 5} ${y} M ${x} ${y - 9} L ${x} ${y} M ${x} ${y - 9} L ${x + 5} ${y}`} />
      </g>
    );
  }
  if (dir === 'up') {
    return (
      <g stroke="#64748b" strokeWidth="1.4" fill="none">
        <circle cx={x} cy={y + 12} r="3.2" fill="#ffffff" />
        <path d={`M ${x} ${y + 9} L ${x - 5} ${y} M ${x} ${y + 9} L ${x} ${y} M ${x} ${y + 9} L ${x + 5} ${y}`} />
      </g>
    );
  }
  return null;
}

function OneBarStart({
  x,
  y,
  dir,
}: {
  x: number;
  y: number;
  dir: 'down' | 'left' | 'right';
}) {
  if (dir === 'down') {
    return (
      <g stroke="#64748b" strokeWidth="1.4">
        <line x1={x - 5} y1={y + 6} x2={x + 5} y2={y + 6} />
        <line x1={x - 5} y1={y + 10} x2={x + 5} y2={y + 10} />
      </g>
    );
  }
  return null;
}

export function CourseFlowDiagram({
  counts,
  onSelectTarget,
  compact = false,
}: CourseFlowDiagramProps) {
  const [selectedId, setSelectedId] = useState<string>('programs');
  const activeNode = FLOW_NODES.find((n) => n.id === selectedId) || FLOW_NODES[0];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-blue-600" />
            Data Analyst Internship Course Flow
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            End-to-end learning, submission, mentor evaluation, and certification workflow.
            {onSelectTarget ? ' Click any block to open that section.' : ''}
          </p>
        </div>
        <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 max-w-md">
          <span className="font-mono font-semibold text-blue-800">{activeNode.label}:</span>{' '}
          <span>{activeNode.description}</span>
        </div>
      </div>

      <div className={`w-full overflow-x-auto ${compact ? '' : 'pb-1'}`}>
        <svg
          viewBox="0 0 800 544"
          className="w-full min-w-[660px] h-auto select-none"
          role="img"
          aria-label="Data Analyst Internship Course Flow Diagram"
        >
          {/* Orthogonal Connectors matching the Course Flow ER Architecture */}
          <g stroke="#94a3b8" strokeWidth="1.4" fill="none">
            {/* INTERNSHIP_PROGRAMS -> MODULES */}
            <path d="M 660 76 L 660 126" />
            {/* MODULES -> LESSONS (orthogonal left & down) */}
            <path d="M 636 180 L 636 202 L 293 202 L 293 238" />
            {/* MODULES -> ASSIGNMENTS */}
            <path d="M 660 180 L 660 238" />
            {/* PROJECTS -> PROJECT_SUBMISSIONS */}
            <path d="M 96 292 L 96 356" />
            {/* STUDENTS -> PROJECT_SUBMISSIONS */}
            <path d="M 442 292 L 442 318 L 164 318 L 164 356" />
            {/* STUDENTS -> CERTIFICATES */}
            <path d="M 481 292 L 481 334 L 371 334 L 371 356" />
            {/* STUDENTS -> ASSIGNMENT_SUBMISSIONS */}
            <path d="M 520 292 L 520 318 L 620 318 L 620 356" />
            {/* ASSIGNMENTS -> ASSIGNMENT_SUBMISSIONS */}
            <path d="M 664 292 L 664 356" />
            {/* ASSIGNMENT_SUBMISSIONS -> EVALUATIONS */}
            <path d="M 664 410 L 664 468" />
          </g>

          {/* Cardinality Markers */}
          <OneBarStart x={660} y={76} dir="down" />
          <CrowsFootEnd x={660} y={126} dir="down" />

          <OneBarStart x={636} y={180} dir="down" />
          <CrowsFootEnd x={293} y={238} dir="down" />

          <OneBarStart x={660} y={180} dir="down" />
          <CrowsFootEnd x={660} y={238} dir="down" />

          <OneBarStart x={96} y={292} dir="down" />
          <CrowsFootEnd x={96} y={356} dir="down" />

          <OneBarStart x={442} y={292} dir="down" />
          <CrowsFootEnd x={164} y={356} dir="down" />

          <OneBarStart x={481} y={292} dir="down" />
          <CrowsFootEnd x={371} y={356} dir="down" />

          <OneBarStart x={520} y={292} dir="down" />
          <CrowsFootEnd x={620} y={356} dir="down" />

          <OneBarStart x={664} y={292} dir="down" />
          <CrowsFootEnd x={664} y={356} dir="down" />

          <OneBarStart x={664} y={410} dir="down" />
          <CrowsFootEnd x={664} y={468} dir="down" />

          {/* Relationship Labels */}
          <g fontSize="11" fontFamily="DM Sans, system-ui, sans-serif" fill="#475569" textAnchor="middle">
            <rect x="633" y="92" width="54" height="16" fill="#ffffff" />
            <text x="660" y="104">contains</text>

            <rect x="266" y="194" width="54" height="16" fill="#ffffff" />
            <text x="293" y="206">contains</text>

            <rect x="633" y="200" width="54" height="16" fill="#ffffff" />
            <text x="660" y="212">includes</text>

            <rect x="69" y="316" width="54" height="16" fill="#ffffff" />
            <text x="96" y="328">receives</text>

            <rect x="132" y="310" width="64" height="16" fill="#ffffff" />
            <text x="164" y="322">completes</text>

            <rect x="348" y="326" width="46" height="16" fill="#ffffff" />
            <text x="371" y="338">earns</text>

            <rect x="572" y="310" width="52" height="16" fill="#ffffff" />
            <text x="598" y="322">submits</text>

            <rect x="638" y="316" width="52" height="16" fill="#ffffff" />
            <text x="664" y="328">contains</text>

            <rect x="637" y="431" width="54" height="16" fill="#ffffff" />
            <text x="664" y="443">receives</text>
          </g>

          {/* Entity Boxes */}
          {FLOW_NODES.map((node) => {
            const isSelected = node.id === selectedId;
            const countValue = node.countKey && counts ? counts[node.countKey] : undefined;
            const clickable = Boolean(onSelectTarget && node.tab);
            return (
              <g
                key={node.id}
                className={clickable ? 'cursor-pointer' : 'cursor-default'}
                onMouseEnter={() => setSelectedId(node.id)}
                onClick={() => {
                  setSelectedId(node.id);
                  if (onSelectTarget && node.tab) {
                    onSelectTarget(node.tab);
                  }
                }}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="6"
                  fill={isSelected ? '#dbeafe' : '#eff6ff'}
                  stroke={isSelected ? '#2563eb' : '#93c5fd'}
                  strokeWidth={isSelected ? '2' : '1.4'}
                />
                <text
                  x={node.x + node.w / 2}
                  y={node.y + (countValue !== undefined ? 22 : 24)}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#1e3a8a"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + node.w / 2}
                  y={node.y + (countValue !== undefined ? 39 : 41)}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontFamily="DM Sans, system-ui, sans-serif"
                  fill="#475569"
                >
                  {countValue !== undefined ? `${node.subtitle} (${countValue})` : node.subtitle}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
