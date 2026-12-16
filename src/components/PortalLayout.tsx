import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart2,
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  ClipboardCheck,
  Code2,
  Database,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  ShieldCheck,
  Sigma,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  section?: string;
  minRole?: 'admin' | 'super_admin';
}

export const STUDENT_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'Student Portal' },
  { id: 'excel-course', label: 'Excel Course', icon: FileSpreadsheet, section: 'Learning Tracks' },
  { id: 'sql-course', label: 'SQL Track', icon: Database, section: 'Learning Tracks' },
  { id: 'statistics-course', label: 'Statistics Track', icon: Sigma, section: 'Learning Tracks' },
  { id: 'powerbi-course', label: 'Power BI Course', icon: BarChart2, section: 'Learning Tracks' },
  { id: 'tableau-course', label: 'Tableau Track', icon: BarChart3, section: 'Learning Tracks' },
  { id: 'python-course', label: 'Python Course', icon: Code2, section: 'Learning Tracks' },
  { id: 'assignments', label: 'Assignments', icon: FileSpreadsheet, section: 'Work & Outcomes' },
  { id: 'projects', label: 'Projects', icon: FolderKanban, section: 'Work & Outcomes' },
  { id: 'assessments', label: 'Quizzes', icon: ClipboardCheck, section: 'Work & Outcomes' },
  { id: 'announcements', label: 'Announcements', icon: Megaphone, section: 'Work & Outcomes' },
  { id: 'progress', label: 'My Progress', icon: TrendingUp, section: 'Work & Outcomes' },
  { id: 'certificate', label: 'Certificate', icon: Award, section: 'Work & Outcomes' },
  { id: 'profile', label: 'Profile', icon: User, section: 'Work & Outcomes' },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'Faculty Workspace' },
  { id: 'submissions', label: 'Grading Queue', icon: CheckSquare, section: 'Faculty Workspace' },
  { id: 'students', label: 'Assigned Students', icon: Users, section: 'Faculty Workspace' },
  { id: 'reports', label: 'Cohort Reports', icon: BarChart2, section: 'Faculty Workspace' },
  { id: 'announcements', label: 'Announcements', icon: Megaphone, section: 'Faculty Workspace' },
  { id: 'teaching', label: 'Teach & Read', icon: BookOpen, section: 'Curriculum' },
  { id: 'syllabus', label: 'Modules', icon: Layers, section: 'Curriculum' },
  { id: 'lessons', label: 'Edit Materials', icon: BookOpen, section: 'Curriculum' },
  { id: 'programs', label: 'Programs', icon: GraduationCap, section: 'Curriculum', minRole: 'super_admin' },
  { id: 'assignments', label: 'Assignments', icon: FileSpreadsheet, section: 'Coursework' },
  { id: 'projects', label: 'Projects', icon: FolderKanban, section: 'Coursework' },
  { id: 'assessments', label: 'Quizzes', icon: ClipboardCheck, section: 'Coursework' },
  { id: 'certificates', label: 'Certificates', icon: Award, section: 'Governance' },
  { id: 'credentials', label: 'Approvals & Passwords', icon: KeyRound, section: 'Governance', minRole: 'super_admin' },
  { id: 'staff', label: 'Faculty & Admins', icon: ShieldCheck, section: 'Governance', minRole: 'super_admin' },
  { id: 'tracking', label: 'Faculty & Student Tracker', icon: Activity, section: 'Governance', minRole: 'super_admin' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'Governance', minRole: 'super_admin' },
];

interface PortalLayoutProps {
  activeTab: string;
  previousTab?: string;
  onSelectTab: (tab: string) => void;
  onGoBack?: () => void;
  navItems: NavItem[];
  children: React.ReactNode;
}

export function PortalLayout({
  activeTab,
  previousTab,
  onSelectTab,
  onGoBack,
  navItems,
  children,
}: PortalLayoutProps) {
  const { profile, isAdmin, isSuperAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const staffPortalName = isSuperAdmin ? 'Super Admin Portal' : 'Faculty Portal';
  const staffDashboardName = isSuperAdmin ? 'Super Admin Dashboard' : 'Faculty Dashboard';

  const activeNav = navItems.find((item) => item.id === activeTab);
  const activeLabel =
    activeTab === 'dashboard'
      ? isAdmin
        ? staffDashboardName
        : 'Student Dashboard'
      : activeNav?.label || 'Dashboard';

  const previousLabel =
    previousTab === 'dashboard'
      ? isAdmin
        ? staffDashboardName
        : 'Student Dashboard'
      : navItems.find((item) => item.id === previousTab)?.label || 'Previous Page';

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

  const userInitial = (profile?.fullName || (isAdmin ? 'F' : 'S')).slice(0, 1).toUpperCase();
  const roleBadgeLabel = isSuperAdmin ? 'SUPER ADMIN' : isAdmin ? 'FACULTY' : 'STUDENT';

  const SidebarContent = (
    <div
      className="flex flex-col h-full w-64 text-slate-200 border-r border-white/10"
      style={{
        background:
          'linear-gradient(180deg, #0e224d 0%, #0a193b 52%, #07122b 100%)',
      }}
    >
      {/* Top Brand Header */}
      <div className="px-5 pt-5 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-blue-700 border border-white/25 shadow-lg flex items-center justify-center shrink-0">
            <span className="font-display font-extrabold text-lg text-white leading-none">
              D
            </span>
          </div>
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-tight leading-none truncate">
              <span className="text-white">data</span>
              <span className="text-sky-300 font-semibold">analyst</span>
            </div>
            <div className="mt-1 text-[9px] font-semibold tracking-[0.16em] uppercase text-blue-200/75 leading-tight">
              Internship &amp; Learning System
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groupedSections.map((group) => (
          <div key={group.section}>
            <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400/90">
              {group.section}
            </div>
            <div className="space-y-1">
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
                    className={`cursor-pointer w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px] font-medium rounded-xl transition-all whitespace-nowrap group ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-[0_8px_20px_rgba(37,99,235,0.42)]'
                        : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          active
                            ? 'text-white'
                            : 'text-slate-400 group-hover:text-sky-300'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-white/95 shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User Card & Tagline */}
      <div className="px-4 py-4 border-t border-white/10 bg-black/15">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 border border-white/25 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {userInitial}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">
              {profile?.fullName || 'Portal User'}
            </div>
            <div className="text-[10px] font-semibold tracking-[0.14em] uppercase text-sky-300 truncate">
              {roleBadgeLabel}
            </div>
          </div>
        </div>
        <div className="mt-3 pt-2.5 border-t border-white/10 text-[10px] font-semibold tracking-[0.2em] uppercase text-slate-400">
          {isAdmin ? 'Teach · Guide · Inspire' : 'Learn · Build · Grow'}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex print:bg-white print:block">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex">
            {SidebarContent}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="ml-2 mt-3 w-9 h-9 bg-white rounded-xl flex items-center justify-center text-slate-700 shadow-md h-fit"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            {onGoBack && (
              <button
                type="button"
                onClick={onGoBack}
                className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 rounded-xl transition-colors shrink-0 whitespace-nowrap"
                title={`Back to ${previousLabel}`}
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Back to {previousLabel}</span>
                <span className="sm:hidden">Back</span>
              </button>
            )}
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <span>Data Analyst</span>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => onSelectTab('dashboard')}
                  className="hover:text-blue-600 transition-colors cursor-pointer"
                >
                  {isAdmin ? staffPortalName : 'Student Portal'}
                </button>
              </div>
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('announcements')}
              className="cursor-pointer w-9 h-9 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-600 transition-colors"
              title="View Announcements"
              aria-label="View Announcements"
            >
              <Bell className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab(isSuperAdmin ? 'settings' : isAdmin ? 'dashboard' : 'profile')}
              className="cursor-pointer hidden sm:flex items-center gap-2.5 pl-1 pr-1.5 py-1 rounded-full hover:bg-slate-50 transition-colors text-right"
              title={isSuperAdmin ? 'Open Settings' : isAdmin ? 'Faculty Dashboard' : 'Open Profile'}
            >
              <div>
                <div className="text-xs font-semibold text-slate-900 leading-tight">
                  {profile?.fullName || 'Portal User'}
                </div>
                <div className="text-[10px] font-bold tracking-wider uppercase text-blue-600">
                  {roleBadgeLabel}
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                {userInitial}
              </div>
            </button>

            <button
              type="button"
              onClick={logout}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-xl transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1340px] w-full mx-auto print:p-0 print:max-w-none">
          {children}
        </main>
      </div>
    </div>
  );
}
