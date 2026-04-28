import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import {
  ShieldCheck,
  LayoutDashboard,
  FileUp,
  CheckCircle,
  Database,
  Settings,
  AlertTriangle,
  ChevronRight,
  Bell,
  Search,
  LogOut,
  FolderSync,
  Server,
  BookOpen,
  Flame,
  ActivitySquare,
} from 'lucide-react';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Readiness Dashboard', description: 'Compliance overview' },
  { path: '/ingestion', icon: FileUp, label: 'Evidence Ingestion', description: 'Upload artifacts' },
  { path: '/review', icon: CheckCircle, label: 'HITL Review', description: 'Approve mappings' },
  { path: '/controls', icon: Database, label: 'Controls Registry', description: 'TSC control library' },
  { path: '/gaps', icon: AlertTriangle, label: 'Gap Analysis', description: 'Empty & stale controls' },
  { path: '/audit', icon: FolderSync, label: 'Audit Workspace', description: 'PBC tracker & packets' },
  { path: '/assets', icon: Server, label: 'Scope Registry', description: 'In-scope systems' },
  { path: '/policies', icon: BookOpen, label: 'Policy Hub', description: 'Governing documents' },
  { path: '/risks', icon: Flame, label: 'Risk Register', description: 'Enterprise risk tracking' },
  { path: '/monitoring', icon: ActivitySquare, label: 'Monitoring', description: 'Automated connectors' },
  { path: '/settings', icon: Settings, label: 'Settings', description: 'Platform config' },
];

export function Layout() {
  const location = useLocation();
  const { user, signOut } = useAuth();
  const currentPage = navItems.find(i => i.path === location.pathname);

  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      {/* ── Sidebar ── */}
      <aside className="glass-sidebar w-[260px] flex flex-col shrink-0">
        {/* Logo */}
        <div className="h-[72px] flex items-center gap-3 px-5 border-b border-surface-300/30">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg shadow-brand-500/25">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-surface-50" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-sm text-gray-100 tracking-tight">Finacle SOC 2</span>
            <span className="text-[11px] text-gray-500 font-medium">Command Center</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-600 px-3 mb-2">Navigation</p>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-600/15 text-brand-400 shadow-sm shadow-brand-500/5'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-surface-200/40'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-600/20 text-brand-400'
                    : 'bg-surface-200/50 text-gray-500 group-hover:bg-surface-300/50 group-hover:text-gray-400'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className={`text-[13px] leading-tight ${isActive ? 'text-brand-400' : ''}`}>{item.label}</span>
                </div>
                {isActive && <ChevronRight className="w-3.5 h-3.5 ml-auto text-brand-500/60" />}
              </Link>
            );
          })}
        </nav>

        {/* User profile */}
        <div className="p-3 border-t border-surface-300/30">
          <div className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-200/30 transition-colors cursor-pointer group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500/30 to-brand-700/30 ring-1 ring-brand-500/20 flex items-center justify-center">
              <span className="text-xs font-bold text-brand-400">
                {user?.email?.[0].toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-sm font-semibold text-gray-200 truncate">
                {user?.user_metadata?.full_name || 'Authorized User'}
              </span>
              <span className="text-[11px] text-gray-500 truncate">
                {user?.email}
              </span>
            </div>
            <button 
              onClick={signOut}
              className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-[72px] flex items-center justify-between px-8 border-b border-surface-300/30 bg-surface/80 backdrop-blur-lg shrink-0">
          <div>
            <h1 className="text-lg font-bold text-gray-100">{currentPage?.label || 'SOC 2 Control Tower'}</h1>
            <p className="text-xs text-gray-500 mt-0.5">{currentPage?.description}</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                placeholder="Search controls, evidence..."
                className="w-64 bg-surface-200/40 border border-surface-300/40 rounded-xl pl-9 pr-4 py-2 text-sm text-gray-300 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
              />
            </div>
            {/* Notifications */}
            <button className="relative w-9 h-9 rounded-xl bg-surface-200/40 border border-surface-300/40 flex items-center justify-center text-gray-500 hover:text-gray-300 hover:bg-surface-200/60 transition-all">
              <Bell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center">3</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-8 max-w-[1400px] mx-auto animate-fade-in">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
