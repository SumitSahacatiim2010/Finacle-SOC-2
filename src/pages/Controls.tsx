import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import {
  Database,
  Search,
  ChevronDown,
  Shield,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  Loader2,
} from 'lucide-react';

interface Control {
  id: string;
  code: string;
  title: string;
  status: string;
  domain?: string;
  description?: string;
}

export default function Controls() {
  const [controls, setControls] = useState<Control[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchControls() {
      const { data, error } = await supabase
        .from('control')
        .select('*')
        .order('code', { ascending: true });

      if (error) console.error('Error fetching controls:', error);
      else setControls(data || []);
      setLoading(false);
    }
    fetchControls();
  }, []);

  const filtered = useMemo(() => {
    return controls.filter(c => {
      const matchSearch =
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.title.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [controls, search, statusFilter]);

  const stats = useMemo(() => ({
    total: controls.length,
    compliant: controls.filter(c => c.status === 'Compliant').length,
    pending: controls.filter(c => c.status === 'Pending Review').length,
    nonCompliant: controls.filter(c => c.status === 'Non-Compliant').length,
    notStarted: controls.filter(c => c.status === 'Not Started' || !c.status).length,
  }), [controls]);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'Compliant': return { cls: 'badge-green', icon: <CheckCircle2 className="w-3 h-3" />, label: 'Compliant' };
      case 'Pending Review': return { cls: 'badge-amber', icon: <Clock className="w-3 h-3" />, label: 'Pending Review' };
      case 'Non-Compliant': return { cls: 'badge-red', icon: <XCircle className="w-3 h-3" />, label: 'Non-Compliant' };
      default: return { cls: 'badge-neutral', icon: <FileText className="w-3 h-3" />, label: status || 'Not Started' };
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Stats Strip ── */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total', val: stats.total, cls: 'text-brand-400', bg: 'bg-brand-500/10' },
          { label: 'Compliant', val: stats.compliant, cls: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'Pending', val: stats.pending, cls: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'At Risk', val: stats.nonCompliant + stats.notStarted, cls: 'text-rose-400', bg: 'bg-rose-500/10' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center`}>
              <Database className={`w-4 h-4 ${s.cls}`} />
            </div>
            <div>
              <p className={`text-xl font-bold ${s.cls}`}>{s.val}</p>
              <p className="text-[11px] text-gray-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Registry ── */}
      <div className="glass-card">
        <div className="section-header flex items-center justify-between">
          <div>
            <h3 className="section-title flex items-center gap-2">
              <Shield className="w-4 h-4 text-brand-400" />
              Controls Registry
            </h3>
            <p className="section-subtitle">Manage and view status of all SOC 2 controls.</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
              <input
                type="text"
                placeholder="Search controls..."
                className="bg-surface-200/40 border border-surface-300/40 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-300 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500/30 w-48 transition-all"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="relative">
              <select
                className="appearance-none bg-surface-200/50 border border-surface-300/50 rounded-lg pl-3 pr-8 py-1.5 text-xs font-medium text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="Compliant">Compliant</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Non-Compliant">Non-Compliant</option>
                <option value="Not Started">Not Started</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none" />
            </div>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Control ID</th>
              <th>Title</th>
              <th>Domain</th>
              <th>Status</th>
              <th className="text-right">Details</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center">
                  <Loader2 className="w-5 h-5 animate-spin text-brand-400 mx-auto" />
                  <p className="text-sm text-gray-500 mt-2">Loading controls...</p>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-500 text-sm">
                  No controls matching your filters.
                </td>
              </tr>
            ) : (
              filtered.map(control => {
                const sc = getStatusConfig(control.status);
                const isExpanded = expandedId === control.id;
                return (
                  <React.Fragment key={control.id}>
                    <tr className={isExpanded ? '!bg-surface-200/20' : ''}>
                      <td>
                        <span className="font-semibold text-gray-200">{control.code}</span>
                      </td>
                      <td className="text-gray-300 max-w-[300px] truncate">{control.title}</td>
                      <td>
                        <span className="badge badge-blue text-[10px]">{control.domain || 'Security'}</span>
                      </td>
                      <td>
                        <span className={`badge ${sc.cls}`}>
                          {sc.icon} {sc.label}
                        </span>
                      </td>
                      <td className="text-right">
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : control.id)}
                          className="btn-ghost text-xs py-1 px-3"
                        >
                          {isExpanded ? 'Close' : 'Workspace'}
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={5} className="!p-0 !border-b-2 !border-brand-500/20">
                          <ControlDetailWorkspace control={control} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ControlDetailWorkspace({ control }: { control: any }) {
  const [activeTab, setActiveTab] = useState('Overview');

  return (
    <div className="p-6 text-sm bg-surface-200/10 shadow-inner">
      <div className="flex gap-6 border-b border-surface-300/20 mb-6">
        {['Overview', 'Evidence', 'Testing', 'Activity Log'].map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 font-medium transition-colors relative ${activeTab === tab ? 'text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}
          >
            {tab}
            {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-500 rounded-t-full shadow-[0_0_8px_rgba(16,185,129,0.5)]" />}
          </button>
        ))}
      </div>

      <div className="animate-fade-in">
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-5 gap-8">
            <div className="col-span-3 space-y-5">
              <div>
                <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Description</h4>
                <p className="text-gray-300 leading-relaxed text-[13px]">{control.description || 'No description available.'}</p>
              </div>
              <div>
                <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Control Objective</h4>
                <p className="text-gray-300 leading-relaxed text-[13px]">{control.objective || 'Not defined'}</p>
              </div>
            </div>
            <div className="col-span-2 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-surface-300/10 border border-surface-300/20">
                  <span className="block text-[10px] uppercase text-gray-500 font-bold tracking-wider mb-1">Type</span>
                  <span className="text-sm font-medium text-gray-200">{control.control_type || 'Preventive'}</span>
                </div>
                <div className="p-3 rounded-xl bg-surface-300/10 border border-surface-300/20">
                  <span className="block text-[10px] uppercase text-gray-500 font-bold tracking-wider mb-1">Execution</span>
                  <span className="text-sm font-medium text-gray-200">{control.execution_type || 'Manual'}</span>
                </div>
                <div className="p-3 rounded-xl bg-surface-300/10 border border-surface-300/20">
                  <span className="block text-[10px] uppercase text-gray-500 font-bold tracking-wider mb-1">Frequency</span>
                  <span className="text-sm font-medium text-gray-200">{control.frequency || 'Annual'}</span>
                </div>
                <div className="p-3 rounded-xl bg-surface-300/10 border border-surface-300/20 flex flex-col justify-center">
                  <span className="block text-[10px] uppercase text-gray-500 font-bold tracking-wider mb-1">Maturity Score</span>
                  <span className="text-sm font-medium text-brand-400 flex items-center gap-1">{control.maturity_score || 3} <span className="text-gray-600 text-xs">/ 5</span></span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Evidence' && (
          <div className="text-center py-8">
            <FileText className="w-8 h-8 mx-auto text-gray-600 mb-3" />
            <p className="text-sm font-medium text-gray-300">Evidence Submission Rules</p>
            <p className="text-xs text-gray-500 mt-1">This control requires <strong className="text-gray-400">{control.frequency || 'Annual'}</strong> evidence collection.</p>
          </div>
        )}

        {activeTab === 'Testing' && (
          <div className="flex gap-4 max-w-md">
             <div className="flex-1 p-4 rounded-xl bg-surface-300/10 border border-surface-300/20">
               <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Last Tested</h4>
               <p className="text-gray-200 font-medium text-sm">{control.last_tested_date ? new Date(control.last_tested_date).toLocaleDateString() : 'Never'}</p>
             </div>
             <div className="flex-1 p-4 rounded-xl bg-surface-300/10 border border-surface-300/20">
               <h4 className="text-[10px] font-bold text-amber-500/70 uppercase tracking-wider mb-1">Next Due</h4>
               <p className="text-amber-400 font-medium text-sm">{control.next_due_date ? new Date(control.next_due_date).toLocaleDateString() : 'Pending'}</p>
             </div>
          </div>
        )}

        {activeTab === 'Activity Log' && (
          <div className="text-center py-8">
            <Clock className="w-8 h-8 mx-auto text-gray-600 mb-3" />
            <p className="text-sm font-medium text-gray-400">No recent activity</p>
          </div>
        )}
      </div>
    </div>
  );
}
