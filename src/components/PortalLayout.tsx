import React, { useState } from 'react';
import {
  Award,
  BarChart2,
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  TrendingUp,
  User,
  Users,
  X,
  Layers,
  GraduationCap,
  CheckSquare,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  section?: string;
}

export const STUDENT_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard, section: 'Overview' },
  { id: 'announcements', label: 'Announcements', icon: Megaphone, section: 'Overview' },
  { id: 'excel-course', label: 'Excel Course', icon: FileSpreadsheet, section: 'Learn & Practice' },
  { id: 'powerbi-course', label: 'Power BI Course', icon: BarChart2, section: 'Learn & Practice' },
  { id: 'syllabus', label: 'Syllabus & Study Guides', icon: BookOpen, section: 'Learn & Practice' },
  { id: 'assignments', label: 'Assignments', icon: FileSpreadsheet, section: 'Learn & Practice' },
  { id: 'projects', label: 'Projects', icon: FolderKanban, section: 'Learn & Practice' },
  { id: 'assessments', label: 'Quizzes', icon: ClipboardCheck, section: 'Learn & Practice' },
  { id: 'progress', label: 'My Progress', icon: TrendingUp, section: 'Outcomes' },
  { id: 'certificate', label: 'Certificate', icon: Award, section: 'Outcomes' },
  { id: 'profile', label: 'Profile', icon: User, section: 'Outcomes' },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'Overview' },
  { id: 'reports', label: 'Reports', icon: BarChart2, section: 'Overview' },
  { id: 'announcements', label: 'Announcements', icon: Megaphone, section: 'Overview' },
  { id: 'programs', label: 'Programs', icon: GraduationCap, section: 'Curriculum' },
  { id: 'syllabus', label: 'Modules', icon: Layers, section: 'Curriculum' },
  { id: 'lessons', label: 'Lessons', icon: BookOpen, section: 'Curriculum' },
  { id: 'assignments', label: 'Assignments', icon: FileSpreadsheet, section: 'Coursework' },
  { id: 'projects', label: 'Projects', icon: FolderKanban, section: 'Coursework' },
  { id: 'assessments', label: 'Quizzes', icon: ClipboardCheck, section: 'Coursework' },
  { id: 'submissions', label: 'Grading Queue', icon: CheckSquare, section: 'Coursework' },
  { id: 'students', label: 'Students', icon: Users, section: 'Cohort' },
  { id: 'certificates', label: 'Certificates', icon: Award, section: 'Cohort' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'Cohort' },
];

interface PortalLayoutProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  navItems: NavItem[];
  children: React.ReactNode;
}

export function PortalLayout({
  activeTab,
  onSelectTab,
  navItems,
  children,
}: PortalLayoutProps) {
  const {
    profile,
    isAdmin,
    emailVerified,
    logout,
    resendVerificationEmail,
    refreshVerificationStatus,
  } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [verifyingCheck, setVerifyingCheck] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');

  const activeLabel = navItems.find((item) => item.id === activeTab)?.label || 'Home';

  const groupedSections = navItems.reduce<{ section: string; items: NavItem[] }[]>(
    (acc, item) => {
      const sec = item.section || 'Menu';
      const existing = acc.find((g) => g.section === sec);
      if (existing) {
        existing.items.push(item);
      } else {
        acc.push({ section: sec, items: [item] });
      }
      return acc;
    },
    []
  );

  const handleResend = async () => {
    try {
      await resendVerificationEmail();
      setVerifyNotice('Verification email sent. Check your inbox and click the link.');
    } catch {
      setVerifyNotice('Unable to send verification email right now.');
    }
  };

  const handleRefreshVerified = async () => {
    setVerifyingCheck(true);
    try {
      const ok = await refreshVerificationStatus();
      setVerifyNotice(
        ok ? 'Email verified successfully.' : 'Email not verified yet. Please check your inbox.'
      );
    } finally {
      setVerifyingCheck(false);
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64">
      <div className="px-5 py-5 border-b border-slate-200">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 block">
          Data Analyst Portal
        </span>
        <span className="text-xs text-slate-500 mt-0.5 block">
          {isAdmin ? 'Administrator Console' : 'Self-Paced Learning Track'}
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groupedSections.map((group) => (
          <div key={group.section}>
            <div className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 tracking-wide">
              {group.section}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? isAdmin
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? (isAdmin ? 'text-indigo-600' : 'text-blue-600') : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="mb-3">
          <div className="text-sm font-semibold text-slate-900 truncate">
            {profile?.fullName || 'Portal User'}
          </div>
          <div className="text-xs text-slate-500 truncate">{profile?.email}</div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex">
            {SidebarContent}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="ml-2 mt-3 w-9 h-9 bg-white rounded-lg flex items-center justify-center text-slate-700 shadow-sm h-fit"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                {isAdmin ? 'Admin' : 'Student Portal'}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 truncate">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="text-xs text-slate-500 hidden md:inline whitespace-nowrap">
              {profile?.collegeName} · {profile?.internshipStatus || 'Active'}
            </span>
            <button
              type="button"
              onClick={logout}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        {!emailVerified && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Please verify your email address to enable assignment submissions, quiz scoring,
                and lesson progress tracking. {verifyNotice && <strong>{verifyNotice}</strong>}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResend}
                className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-md transition-colors"
              >
                Resend Email
              </button>
              <button
                type="button"
                disabled={verifyingCheck}
                onClick={handleRefreshVerified}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-amber-700 hover:bg-amber-800 rounded-md transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${verifyingCheck ? 'animate-spin' : ''}`} />
                I&apos;ve Verified
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
