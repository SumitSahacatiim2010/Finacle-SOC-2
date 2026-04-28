import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  XCircle,
  FileText,
  ArrowUpRight,
} from 'lucide-react';

/* ── Radial Progress Ring ── */
function RadialProgress({ value, size = 160, strokeWidth = 12 }: { value: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  const color = value >= 80 ? '#10b981' : value >= 50 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={strokeWidth} className="progress-ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} style={{ transition: 'stroke-dashoffset 1.2s ease-out' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold text-gray-100">{value}%</span>
        <span className="text-[11px] text-gray-500 font-medium mt-0.5">Readiness</span>
      </div>
    </div>
  );
}

/* ── Horizontal Bar ── */
function Bar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-gray-400 font-medium">{label}</span>
        <span className="text-gray-500">{value}/{total} ({pct}%)</span>
      </div>
      <div className="h-2 bg-surface-300/40 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

interface ControlRecord {
  id: string;
  code: string;
  title: string;
  status: string;
  domain?: string;
}

export default function Dashboard() {
  const [controls, setControls] = useState<ControlRecord[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'Pending' | 'Failed' | 'NotStarted' | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [controlRes, pendingRes, activityRes] = await Promise.all([
          supabase.from('control').select('id, code, title, status, domain'),
          supabase.from('evidenceartifact').select('*', { count: 'exact', head: true }).eq('status', 'Pending Review'),
          supabase.from('reviewworkflow').select('id, action, createdat, reviewerid, evidenceartifact(filename, control(code))').order('createdat', { ascending: false }).limit(6),
        ]);

        if (controlRes.data) setControls(controlRes.data);
        setPendingCount(pendingRes.count || 0);
        if (activityRes.data) setActivities(activityRes.data);
      } catch (err) {
        console.error('Dashboard fetch error', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const metrics = useMemo(() => {
    const total = controls.length;
    const compliant = controls.filter(c => c.status === 'Compliant').length;
    const failed = controls.filter(c => c.status === 'Non-Compliant').length;
    const pending = controls.filter(c => c.status === 'Pending Review').length;
    const notStarted = controls.filter(c => !c.status || c.status === 'Not Started' || c.status === 'Not Implemented').length;
    const readiness = total > 0 ? Math.round((compliant / total) * 100) : 0;
    return { total, compliant, failed, pending, notStarted, readiness };
  }, [controls]);

  const filteredControls = useMemo(() => {
    if (activeFilter === 'Pending') return controls.filter(c => c.status === 'Pending Review');
    if (activeFilter === 'Failed') return controls.filter(c => c.status === 'Non-Compliant');
    if (activeFilter === 'NotStarted') return controls.filter(c => !c.status || c.status === 'Not Started' || c.status === 'Not Implemented');
    return [];
  }, [controls, activeFilter]);

  const tscCategories = useMemo(() => {
    const domains = ['Security', 'Availability', 'Processing Integrity', 'Confidentiality', 'Privacy'];
    return domains.map(d => {
      const inDomain = controls.filter(c => (c.domain || 'Security') === d);
      const compliant = inDomain.filter(c => c.status === 'Compliant').length;
      return { label: d, compliant, total: inDomain.length };
    }).filter(d => d.total > 0);
  }, [controls]);

  const gapControls = useMemo(() => controls.filter(c => c.status !== 'Compliant').slice(0, 5), [controls]);

  const exportReport = () => {
    const headers = ['Control Code', 'Title', 'Domain', 'Status'];
    const rows = controls.map(c => [
      c.code,
      `"${c.title.replace(/"/g, '""')}"`,
      c.domain || 'Security',
      c.status || 'Not Started'
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `soc2-board-pack-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-4">{[...Array(4)].map((_, i) => <div key={i} className="metric-card h-28 skeleton" />)}</div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 glass-card h-80 skeleton" />
          <div className="glass-card h-80 skeleton" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-100 tracking-tight">Readiness Dashboard</h2>
          <p className="text-sm text-gray-500 mt-1">Live SOC2 compliance metrics</p>
        </div>
        <button onClick={exportReport} className="btn-primary flex items-center gap-2 px-4 py-2 text-sm">
          <FileText className="w-4 h-4" /> Export Board Pack (CSV)
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 md:grid-cols-4">
        <MetricCard label="Overall Readiness" value={`${metrics.readiness}%`} subtext={`${metrics.compliant} of ${metrics.total} controls`} icon={<ShieldCheck className="w-5 h-5" />} trend={metrics.readiness >= 80 ? 'positive' : metrics.readiness >= 50 ? 'neutral' : 'negative'} delay={0} />
        <MetricCard label="Pending Reviews" value={String(pendingCount)} subtext="Awaiting HITL approval" icon={<Clock className="w-5 h-5" />} trend="neutral" delay={1} onClick={() => setActiveFilter('Pending')} />
        <MetricCard label="Controls at Risk" value={String(metrics.failed)} subtext="Non-compliant controls" icon={<AlertTriangle className="w-5 h-5" />} trend={metrics.failed === 0 ? 'positive' : 'negative'} delay={2} onClick={() => setActiveFilter('Failed')} />
        <MetricCard label="Not Started" value={String(metrics.notStarted)} subtext="Require evidence upload" icon={<FileText className="w-5 h-5" />} trend={metrics.notStarted === 0 ? 'positive' : 'neutral'} delay={3} onClick={() => setActiveFilter('NotStarted')} />
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Readiness Overview */}
        <div className="lg:col-span-2 glass-card">
          <div className="section-header flex items-center justify-between">
            <div>
              <h3 className="section-title">Audit Readiness Overview</h3>
              <p className="section-subtitle">Compliance status by TSC category</p>
            </div>
            <span className="badge badge-blue"><TrendingUp className="w-3 h-3" /> Live</span>
          </div>
          <div className="p-6 flex gap-10">
            <div className="flex flex-col items-center gap-4">
              <RadialProgress value={metrics.readiness} />
              <div className="flex gap-4 text-xs">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Compliant</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" /> Pending</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> At Risk</span>
              </div>
            </div>
            <div className="flex-1 space-y-4 pt-2">
              {tscCategories.map(cat => {
                const pct = cat.total > 0 ? Math.round((cat.compliant / cat.total) * 100) : 0;
                const color = pct >= 80 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#f43f5e';
                return <Bar key={cat.label} label={cat.label} value={cat.compliant} total={cat.total} color={color} />;
              })}
            </div>
          </div>
        </div>

        {/* Controls Needing Attention */}
        <div className="glass-card flex flex-col">
          <div className="section-header">
            <h3 className="section-title">Controls Needing Attention</h3>
            <p className="section-subtitle">Top priority gaps</p>
          </div>
          <div className="flex-1 divide-y divide-surface-300/20">
            {gapControls.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-sm text-gray-500 p-6">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 mr-2" /> All controls are compliant
              </div>
            ) : (
              gapControls.map(c => (
                <div key={c.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-surface-200/20 transition-colors cursor-pointer">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${c.status === 'Non-Compliant' ? 'bg-rose-500' : c.status === 'Pending Review' ? 'bg-amber-500' : 'bg-gray-500'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-200 truncate">{c.code}</p>
                    <p className="text-xs text-gray-500 truncate">{c.title}</p>
                  </div>
                  <span className={`badge text-[10px] ${c.status === 'Non-Compliant' ? 'badge-red' : c.status === 'Pending Review' ? 'badge-amber' : 'badge-neutral'}`}>{c.status || 'Not Started'}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="glass-card">
        <div className="section-header">
          <h3 className="section-title">Recent Activity</h3>
          <p className="section-subtitle">Latest review decisions</p>
        </div>
        <div className="divide-y divide-surface-300/20">
          {activities.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No recent activity recorded.</div>
          ) : (
            activities.map((a: any) => {
              const isApproved = a.action === 'Approve';
              return (
                <div key={a.id} className="px-6 py-4 flex items-start gap-4 hover:bg-surface-200/15 transition-colors">
                  <div className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isApproved ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
                    {isApproved ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-300">
                      <span className="font-medium text-gray-200">{a.reviewerid}</span>{' '}
                      {isApproved ? 'approved' : 'rejected'} evidence for{' '}
                      <span className="font-semibold text-brand-400">{a.evidenceartifact?.control?.code}</span>
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{a.evidenceartifact?.filename}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 shrink-0">
                    <Clock className="w-3 h-3" />
                    {a.createdat ? formatDistanceToNow(new Date(a.createdat), { addSuffix: true }) : ''}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Drill-Down Modal */}
      {activeFilter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-sm animate-fade-in">
          <div className="glass-card w-full max-w-2xl max-h-[80vh] flex flex-col relative overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-surface-300/30 bg-surface/50">
              <div>
                <h3 className="text-lg font-bold text-gray-100">
                  {activeFilter === 'Pending' ? 'Pending Reviews' : activeFilter === 'Failed' ? 'Controls at Risk' : 'Not Started Controls'}
                </h3>
                <p className="text-sm text-gray-500 mt-1">Showing {filteredControls.length} controls</p>
              </div>
              <button onClick={() => setActiveFilter(null)} className="p-2 rounded-xl text-gray-400 hover:text-gray-200 hover:bg-surface-300/30 transition-colors">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              <div className="divide-y divide-surface-300/20">
                {filteredControls.map(c => (
                  <div key={c.id} className="p-4 flex items-center gap-4 hover:bg-surface-200/20 transition-colors rounded-xl mx-2 my-1">
                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${c.status === 'Non-Compliant' ? 'bg-rose-500' : c.status === 'Pending Review' ? 'bg-amber-500' : 'bg-gray-500'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-200">{c.code}</p>
                      <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{c.title}</p>
                    </div>
                    <div className="shrink-0 flex items-center gap-3">
                      <span className="text-xs font-medium text-gray-500 bg-surface-300/30 px-2.5 py-1 rounded-md">{c.domain || 'Security'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Metric Card ── */
function MetricCard({ label, value, subtext, icon, trend, delay, onClick }: { label: string; value: string; subtext: string; icon: React.ReactNode; trend: 'positive' | 'negative' | 'neutral'; delay: number; onClick?: () => void }) {
  const colors = { positive: 'text-emerald-400', negative: 'text-rose-400', neutral: 'text-amber-400' };
  const bgs = { positive: 'bg-emerald-500/10', negative: 'bg-rose-500/10', neutral: 'bg-amber-500/10' };
  return (
    <div 
      className={`metric-card animate-slide-up ${onClick ? 'cursor-pointer hover:ring-1 hover:ring-brand-500/30 transition-all' : ''}`} 
      style={{ animationDelay: `${delay * 80}ms`, animationFillMode: 'both' }}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${bgs[trend]} ${colors[trend]}`}>{icon}</div>
        <ArrowUpRight className={`w-4 h-4 ${colors[trend]} opacity-60`} />
      </div>
      <div className="mt-4">
        <p className="text-2xl font-extrabold text-gray-100 tracking-tight">{value}</p>
        <p className="text-xs text-gray-500 mt-1">{subtext}</p>
      </div>
      <p className="text-[11px] font-medium text-gray-500 mt-3 uppercase tracking-wider">{label}</p>
    </div>
  );
}
