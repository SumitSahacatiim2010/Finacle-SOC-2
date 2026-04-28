import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  BookOpen,
  Plus,
  FileText,
  CalendarDays,
  Shield,
  Loader2,
  ChevronRight,
  Filter,
} from 'lucide-react';

export default function Policies() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('policy')
      .select('*, control_policy(control(code, title))')
      .order('createdat', { ascending: false });

    if (!error) setPolicies(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const createDummyPolicies = async () => {
    setLoading(true);
    const { data } = await supabase.from('policy').insert([
      {
        name: 'Information Security Policy',
        description: 'Master policy governing all security controls and practices.',
        version: '2.1',
        status: 'Active',
        owner_email: 'ciso@finacle.com',
        last_approved_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        next_review_date: new Date(Date.now() + 330 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        name: 'Access Control Policy',
        description: 'Defines rules for granting, reviewing, and revoking access.',
        version: '1.4',
        status: 'Active',
        owner_email: 'iam@finacle.com',
        last_approved_date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
        next_review_date: new Date(Date.now() + 300 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        name: 'Incident Response Plan',
        description: 'Procedures for responding to security incidents.',
        version: '3.0',
        status: 'Under Review',
        owner_email: 'soc@finacle.com',
        last_approved_date: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
        next_review_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // overdue
      }
    ]).select();
    
    if (data) {
      setPolicies(data);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
      </div>
    );
  }

  const activeCount = policies.filter(p => p.status === 'Active').length;
  const reviewCount = policies.filter(p => p.status === 'Under Review' || p.status === 'Draft').length;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div className="section-header !mb-0">
          <h2 className="section-title">Policy & Procedure Hub</h2>
          <p className="section-subtitle">Manage governing documents, handbooks, and review cycles.</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-ghost flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filter
          </button>
          <button className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            New Policy
          </button>
        </div>
      </div>

      {policies.length === 0 ? (
        <div className="glass-card p-12 text-center flex flex-col items-center">
          <BookOpen className="w-12 h-12 text-gray-500 mb-4" />
          <h3 className="text-lg font-bold text-gray-200 mb-2">No Policies Found</h3>
          <p className="text-sm text-gray-400 mb-6">Create your policy library to link governing documents to SOC 2 controls.</p>
          <button onClick={createDummyPolicies} className="btn-primary">
            Populate Sample Policies
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-4">
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-brand-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-brand-400">{policies.length}</p>
                <p className="text-xs text-gray-500 font-medium">Total Documents</p>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-emerald-400">{activeCount}</p>
                <p className="text-xs text-gray-500 font-medium">Active Policies</p>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-amber-400">{reviewCount}</p>
                <p className="text-xs text-gray-500 font-medium">Pending Review</p>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Policy Name</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Next Review</th>
                  <th>Owner</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {policies.map(policy => {
                  const nextReview = new Date(policy.next_review_date);
                  const isOverdue = nextReview < new Date();
                  
                  return (
                    <tr key={policy.id}>
                      <td>
                        <div>
                          <p className="font-semibold text-gray-200 flex items-center gap-2">
                            <FileText className="w-3.5 h-3.5 text-brand-400" />
                            {policy.name}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate max-w-[250px] mt-0.5">{policy.description}</p>
                        </div>
                      </td>
                      <td>
                        <span className="text-xs font-mono text-gray-400 bg-surface-200/50 px-2 py-1 rounded">
                          v{policy.version}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${
                          policy.status === 'Active' ? 'badge-emerald' :
                          policy.status === 'Under Review' ? 'badge-amber' : 'badge-neutral'
                        }`}>
                          {policy.status}
                        </span>
                      </td>
                      <td>
                        {policy.next_review_date ? (
                          <span className={`text-xs flex items-center gap-1.5 ${isOverdue ? 'text-rose-400 font-medium' : 'text-gray-400'}`}>
                            {isOverdue && <Shield className="w-3 h-3" />}
                            {nextReview.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-500">-</span>
                        )}
                      </td>
                      <td className="text-xs text-gray-400">{policy.owner_email || 'Unassigned'}</td>
                      <td className="text-right">
                        <button className="btn-ghost text-xs py-1 px-2 flex items-center gap-1 ml-auto">
                          Manage <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
