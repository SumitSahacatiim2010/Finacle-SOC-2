import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import {
  AlertTriangle,
  Shield,
  Clock,
  XCircle,
  FileQuestion,
  TrendingDown,
  ArrowRight,
  Loader2,
  Save,
} from 'lucide-react';

interface ControlWithEvidence {
  id: string;
  code: string;
  title: string;
  status: string;
  domain?: string;
  evidenceartifact: { id: string; aiconfidencescore: number; status: string; createdat: string }[];
}

type GapType = 'empty' | 'stale' | 'weak' | 'rejected';

interface GapItem {
  control: ControlWithEvidence;
  gapType: GapType;
  reason: string;
  severity: 'critical' | 'high' | 'medium';
}

const gapConfig = {
  empty: { icon: <FileQuestion className="w-4 h-4" />, label: 'No Evidence', color: 'text-rose-400', bg: 'bg-rose-500/10' },
  stale: { icon: <Clock className="w-4 h-4" />, label: 'Stale Evidence', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  weak: { icon: <TrendingDown className="w-4 h-4" />, label: 'Weak Coverage', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  rejected: { icon: <XCircle className="w-4 h-4" />, label: 'All Rejected', color: 'text-rose-400', bg: 'bg-rose-500/10' },
};

const sevConfig = {
  critical: { cls: 'badge-red', label: 'Critical' },
  high: { cls: 'badge-amber', label: 'High' },
  medium: { cls: 'badge-neutral', label: 'Medium' },
};

export default function Gaps() {
  const [controls, setControls] = useState<ControlWithEvidence[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState<any | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form states for the selected issue
  const [issueStatus, setIssueStatus] = useState('');
  const [issueOwner, setIssueOwner] = useState('');
  const [issueTargetDate, setIssueTargetDate] = useState('');

  const fetchData = async () => {
    setLoading(true);
    const [ctrlRes, issueRes] = await Promise.all([
      supabase.from('control').select('id, code, title, status, evidenceartifact(id, aiconfidencescore, status, createdat)').order('code', { ascending: true }),
      supabase.from('issue').select('*, control(code, title)')
    ]);

    if (!ctrlRes.error) setControls(ctrlRes.data as any);
    if (!issueRes.error) setIssues(issueRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const gaps = useMemo((): GapItem[] => {
    const result: GapItem[] = [];
    const now = Date.now();
    const ninetyDays = 90 * 24 * 60 * 60 * 1000;

    controls.forEach(control => {
      const evidence = control.evidenceartifact || [];
      const approved = evidence.filter(e => e.status === 'Approved');
      const rejected = evidence.filter(e => e.status === 'Rejected');

      // FR-SC-018: Empty — no evidence at all
      if (evidence.length === 0) {
        result.push({
          control,
          gapType: 'empty',
          reason: 'No evidence artifacts uploaded for this control.',
          severity: 'critical',
        });
        return;
      }

      // FR-SC-019: Stale — all evidence older than 90 days
      const latestDate = Math.max(...evidence.map(e => new Date(e.createdat).getTime()));
      if (now - latestDate > ninetyDays) {
        result.push({
          control,
          gapType: 'stale',
          reason: `Latest evidence is ${Math.round((now - latestDate) / (24 * 60 * 60 * 1000))} days old.`,
          severity: 'high',
        });
        return;
      }

      // FR-SC-020: Weak — average confidence < 70%
      if (approved.length > 0) {
        const avgScore = approved.reduce((sum, e) => sum + (e.aiconfidencescore || 0), 0) / approved.length;
        if (avgScore < 70) {
          result.push({
            control,
            gapType: 'weak',
            reason: `Average AI confidence is ${avgScore.toFixed(0)}% (threshold: 70%).`,
            severity: 'medium',
          });
          return;
        }
      }

      // Rejected — all evidence rejected, none approved
      if (approved.length === 0 && rejected.length > 0) {
        result.push({
          control,
          gapType: 'rejected',
          reason: `${rejected.length} evidence artifact(s) rejected, none approved.`,
          severity: 'high',
        });
      }
    });

    // Sort by severity
    const sevOrder = { critical: 0, high: 1, medium: 2 };
    return result.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);
  }, [controls]);

  const handleRemediate = async (gap: GapItem) => {
    setActionLoading(true);
    let existingIssue = issues.find(i => i.controlid === gap.control.id && i.status !== 'Closed');
    
    if (!existingIssue) {
      // Create new formal issue
      const mappedSeverity = gap.severity === 'critical' ? 'Critical' : gap.severity === 'high' ? 'High' : 'Medium';
      const { data, error } = await supabase.from('issue').insert({
        controlid: gap.control.id,
        title: `Gap: ${gap.control.code} - ${gapConfig[gap.gapType].label}`,
        description: gap.reason,
        severity: mappedSeverity,
        status: 'Open'
      }).select('*, control(code, title)').single();
      
      if (!error && data) {
        existingIssue = data;
        setIssues(prev => [...prev, data]);
      } else {
        console.error('Failed to create issue', error);
      }
    }
    
    if (existingIssue) {
      setSelectedIssue(existingIssue);
      setIssueStatus(existingIssue.status);
      setIssueOwner(existingIssue.remediation_owner || '');
      setIssueTargetDate(existingIssue.target_closure_date ? existingIssue.target_closure_date.split('T')[0] : '');
    }
    setActionLoading(false);
  };

  const saveIssue = async () => {
    if (!selectedIssue) return;
    setActionLoading(true);
    
    const updates = {
      status: issueStatus,
      remediation_owner: issueOwner || null,
      target_closure_date: issueTargetDate ? new Date(issueTargetDate).toISOString() : null,
    };

    const { error } = await supabase.from('issue').update(updates).eq('id', selectedIssue.id);
    
    if (!error) {
      // Update local state
      setIssues(prev => prev.map(i => i.id === selectedIssue.id ? { ...i, ...updates } : i));
      setSelectedIssue(null);
    } else {
      console.error('Failed to save issue', error);
    }
    setActionLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Summary Strip ── */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Gaps', val: gaps.length, cls: 'text-rose-400', bg: 'bg-rose-500/10', icon: AlertTriangle },
          { label: 'Empty Controls', val: gaps.filter(g => g.gapType === 'empty').length, cls: 'text-rose-400', bg: 'bg-rose-500/10', icon: FileQuestion },
          { label: 'Stale Evidence', val: gaps.filter(g => g.gapType === 'stale').length, cls: 'text-amber-400', bg: 'bg-amber-500/10', icon: Clock },
          { label: 'Active Issues', val: issues.filter(i => i.status !== 'Closed').length, cls: 'text-brand-400', bg: 'bg-brand-500/10', icon: AlertTriangle },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center`}>
              <s.icon className={`w-4 h-4 ${s.cls}`} />
            </div>
            <div>
              <p className={`text-xl font-bold ${s.cls}`}>{s.val}</p>
              <p className="text-[11px] text-gray-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-6 items-start relative">
        {/* ── Gap Table ── */}
        <div className={`glass-card flex-1 transition-all duration-300 ${selectedIssue ? '' : 'max-w-full'}`}>
          <div className="section-header">
            <h3 className="section-title flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Gap Analysis Results
            </h3>
            <p className="section-subtitle">Controls requiring immediate attention based on FR-SC-018 through FR-SC-020 criteria.</p>
          </div>

          {gaps.length === 0 ? (
            <div className="p-12 text-center">
              <Shield className="w-10 h-10 text-emerald-500/40 mx-auto mb-3" />
              <p className="text-sm text-gray-400">No gaps detected — all controls have adequate coverage.</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Control</th>
                  <th>Gap Type</th>
                  <th>Severity</th>
                  <th>Reason</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {gaps.map(gap => {
                  const gc = gapConfig[gap.gapType];
                  const sc = sevConfig[gap.severity];
                  const existingIssue = issues.find(i => i.controlid === gap.control.id && i.status !== 'Closed');

                  return (
                    <tr key={gap.control.id} className={selectedIssue?.controlid === gap.control.id ? '!bg-brand-500/5 ring-1 ring-inset ring-brand-500/20' : ''}>
                      <td>
                        <div>
                          <p className="font-semibold text-gray-200">{gap.control.code}</p>
                          <p className="text-[11px] text-gray-500 truncate max-w-[180px]">{gap.control.title}</p>
                        </div>
                      </td>
                      <td>
                        <div className={`inline-flex items-center gap-1.5 ${gc.color}`}>
                          <div className={`w-6 h-6 rounded-md ${gc.bg} flex items-center justify-center`}>
                            {gc.icon}
                          </div>
                          <span className="text-xs font-medium">{gc.label}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${sc.cls}`}>{sc.label}</span>
                      </td>
                      <td className="text-gray-400 text-xs max-w-[280px]">{gap.reason}</td>
                      <td className="text-right">
                        <button 
                          onClick={() => handleRemediate(gap)}
                          disabled={actionLoading}
                          className={`btn-ghost text-xs py-1.5 px-3 flex items-center gap-1.5 ml-auto ${existingIssue ? 'text-brand-400' : ''}`}
                        >
                          {existingIssue ? 'Manage Issue' : 'Log Issue'} <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* ── Issue Panel ── */}
        {selectedIssue && (
          <div className="w-[380px] glass-card flex flex-col max-h-[calc(100vh-180px)] sticky top-0 animate-slide-right shrink-0">
            <div className="section-header flex items-center justify-between border-b border-surface-300/20">
              <div>
                <h3 className="section-title flex items-center gap-2">
                  <Shield className="w-4 h-4 text-brand-400" />
                  {selectedIssue.control?.code} Issue
                </h3>
                <p className="section-subtitle truncate max-w-[250px]">{selectedIssue.title}</p>
              </div>
              <button onClick={() => setSelectedIssue(null)} className="text-gray-500 hover:text-gray-300 transition-colors shrink-0">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Context */}
              <div className="bg-surface-200/30 rounded-xl p-4 text-sm text-gray-300 leading-relaxed border border-surface-300/20">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Gap Description</p>
                {selectedIssue.description}
              </div>

              {/* Form */}
              <div className="space-y-4">
                <div>
                  <label className="input-label text-[11px] mb-1.5 text-gray-400">Workflow Status</label>
                  <select
                    className="w-full appearance-none bg-surface-200/50 border border-surface-300/50 rounded-lg px-3 py-2 text-sm font-medium text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                    value={issueStatus}
                    onChange={e => setIssueStatus(e.target.value)}
                  >
                    <option value="Open">Open</option>
                    <option value="Under Assessment">Under Assessment</option>
                    <option value="Remediation Planned">Remediation Planned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Pending Validation">Pending Validation</option>
                    <option value="Closed">Closed</option>
                    <option value="Accepted Risk">Accepted Risk</option>
                  </select>
                </div>

                <div>
                  <label className="input-label text-[11px] mb-1.5 text-gray-400">Remediation Owner (Email)</label>
                  <input
                    type="email"
                    className="w-full bg-surface-200/50 border border-surface-300/50 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                    placeholder="owner@finacle.com"
                    value={issueOwner}
                    onChange={e => setIssueOwner(e.target.value)}
                  />
                </div>

                <div>
                  <label className="input-label text-[11px] mb-1.5 text-gray-400">Target Closure Date</label>
                  <input
                    type="date"
                    className="w-full bg-surface-200/50 border border-surface-300/50 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                    value={issueTargetDate}
                    onChange={e => setIssueTargetDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-surface-300/30 bg-surface/50 backdrop-blur-md z-10">
              <button
                disabled={actionLoading}
                onClick={saveIssue}
                className="w-full btn-primary flex items-center justify-center gap-2 text-sm"
              >
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Issue Records
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
