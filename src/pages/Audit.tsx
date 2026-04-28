import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  FolderSync,
  Plus,
  FileCheck,
  Clock,
  ShieldAlert,
  Loader2,
  ChevronRight,
} from 'lucide-react';

export default function Audit() {
  const [engagements, setEngagements] = useState<any[]>([]);
  const [pbcRequests, setPbcRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const [engRes, pbcRes] = await Promise.all([
      supabase.from('audit_engagement').select('*').order('createdat', { ascending: false }),
      supabase.from('pbc_request').select('*, control(code, title)').order('createdat', { ascending: false })
    ]);

    if (!engRes.error) setEngagements(engRes.data || []);
    if (!pbcRes.error) setPbcRequests(pbcRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const createDummyEngagement = async () => {
    setLoading(true);
    const { data: eng } = await supabase.from('audit_engagement').insert({
      name: '2026 SOC 2 Type II Audit',
      audit_type: 'SOC 2 Type II',
      auditor_name: 'External Auditors LLC',
      status: 'Fieldwork'
    }).select().single();

    if (eng) {
      await supabase.from('pbc_request').insert([
        {
          engagementid: eng.id,
          request_code: 'PBC-001',
          description: 'Provide the Information Security Policy approved by management.',
          status: 'Open',
          assigned_to: 'admin@finacle.com'
        },
        {
          engagementid: eng.id,
          request_code: 'PBC-002',
          description: 'Provide evidence of quarterly access reviews for Q1 and Q2.',
          status: 'Submitted',
          assigned_to: 'admin@finacle.com'
        }
      ]);
      fetchData();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
      </div>
    );
  }

  const activeEngagement = engagements[0];

  if (!activeEngagement) {
    return (
      <div className="space-y-6">
        <div className="section-header">
          <h2 className="section-title">Audit Workspace</h2>
          <p className="section-subtitle">Manage external audits and PBC (Provided by Client) requests.</p>
        </div>
        <div className="glass-card p-12 text-center flex flex-col items-center">
          <FolderSync className="w-12 h-12 text-gray-500 mb-4" />
          <h3 className="text-lg font-bold text-gray-200 mb-2">No Active Audits</h3>
          <p className="text-sm text-gray-400 mb-6">Create an audit engagement to start tracking PBC requests.</p>
          <button onClick={createDummyEngagement} className="btn-primary">
            Start Sample Audit Engagement
          </button>
        </div>
      </div>
    );
  }

  const stats = [
    { label: 'Total Requests', value: pbcRequests.length, icon: FolderSync, color: 'text-brand-400', bg: 'bg-brand-500/10' },
    { label: 'Open', value: pbcRequests.filter(r => r.status === 'Open').length, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Submitted', value: pbcRequests.filter(r => r.status === 'Submitted' || r.status === 'Under Auditor Review').length, icon: FileCheck, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Accepted', value: pbcRequests.filter(r => r.status === 'Accepted' || r.status === 'Closed').length, icon: ShieldAlert, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div className="section-header !mb-0">
          <div className="flex items-center gap-3 mb-1">
            <h2 className="section-title text-2xl">{activeEngagement.name}</h2>
            <span className="badge badge-brand">{activeEngagement.status}</span>
          </div>
          <p className="section-subtitle">Auditor: {activeEngagement.auditor_name} • Type: {activeEngagement.audit_type}</p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New PBC Request
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        {stats.map(s => (
          <div key={s.label} className="glass-card p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center`}>
              <s.icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <div>
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* PBC Requests Table */}
      <div className="glass-card">
        <div className="section-header border-b border-surface-300/30 pb-4">
          <h3 className="section-title flex items-center gap-2">
            <FolderSync className="w-4 h-4 text-brand-400" />
            PBC Request Tracker
          </h3>
          <p className="section-subtitle">Manage evidence requests from the auditor.</p>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Request Code</th>
              <th>Description</th>
              <th>Linked Control</th>
              <th>Status</th>
              <th>Assignee</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {pbcRequests.map(req => (
              <tr key={req.id}>
                <td className="font-medium text-gray-300">{req.request_code}</td>
                <td className="text-sm text-gray-400 max-w-[300px] truncate" title={req.description}>
                  {req.description}
                </td>
                <td>
                  {req.control ? (
                    <span className="text-xs font-medium text-gray-300 bg-surface-200/50 px-2 py-1 rounded">
                      {req.control.code}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-500">-</span>
                  )}
                </td>
                <td>
                  <span className={`badge ${
                    req.status === 'Open' ? 'badge-amber' : 
                    req.status === 'Accepted' ? 'badge-emerald' : 
                    req.status === 'Submitted' ? 'badge-brand' : 'badge-neutral'
                  }`}>
                    {req.status}
                  </span>
                </td>
                <td className="text-xs text-gray-400">{req.assigned_to || 'Unassigned'}</td>
                <td className="text-right">
                  <button className="btn-ghost text-xs py-1 px-2 flex items-center gap-1 ml-auto">
                    Manage <ChevronRight className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
            {pbcRequests.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-8 text-gray-500 text-sm">
                  No PBC requests found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
