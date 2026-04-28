import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Flame,
  Plus,
  ShieldAlert,
  AlertTriangle,
  Loader2,
  ChevronRight,
  Filter,
} from 'lucide-react';

export default function Risks() {
  const [risks, setRisks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('risk')
      .select('*, risk_control(control(code, title))')
      .order('createdat', { ascending: false });

    if (!error) setRisks(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const createDummyRisks = async () => {
    setLoading(true);
    const { data } = await supabase.from('risk').insert([
      {
        title: 'Unauthorized Access to Production Environment',
        description: 'Risk of malicious actors gaining access to production servers via compromised credentials or misconfigurations.',
        category: 'Security',
        inherent_likelihood: 'High',
        inherent_impact: 'High',
        residual_likelihood: 'Low',
        residual_impact: 'High',
        status: 'Mitigated',
        owner_email: 'ciso@finacle.com'
      },
      {
        title: 'Third-Party Vendor Data Breach',
        description: 'Risk of a critical SaaS vendor suffering a breach exposing Finacle customer data.',
        category: 'Confidentiality',
        inherent_likelihood: 'Medium',
        inherent_impact: 'High',
        residual_likelihood: 'Medium',
        residual_impact: 'Medium',
        status: 'Open',
        owner_email: 'vendor-risk@finacle.com'
      },
      {
        title: 'Extended Downtime of Core Database',
        description: 'Risk of primary database failure causing prolonged unavailability of services.',
        category: 'Availability',
        inherent_likelihood: 'Low',
        inherent_impact: 'High',
        residual_likelihood: 'Low',
        residual_impact: 'Low',
        status: 'Accepted',
        owner_email: 'dba@finacle.com'
      }
    ]).select();
    
    if (data) {
      setRisks(data);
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

  const getSeverityBadge = (level: string) => {
    if (level === 'High') return 'badge-red';
    if (level === 'Medium') return 'badge-amber';
    return 'badge-neutral';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div className="section-header !mb-0">
          <h2 className="section-title">Enterprise Risk Register</h2>
          <p className="section-subtitle">Manage inherent and residual risks linked to SOC 2 controls.</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-ghost flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filter
          </button>
          <button className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Log New Risk
          </button>
        </div>
      </div>

      {risks.length === 0 ? (
        <div className="glass-card p-12 text-center flex flex-col items-center">
          <Flame className="w-12 h-12 text-gray-500 mb-4" />
          <h3 className="text-lg font-bold text-gray-200 mb-2">No Risks Logged</h3>
          <p className="text-sm text-gray-400 mb-6">Populate the risk register to map enterprise risks to your mitigating controls.</p>
          <button onClick={createDummyRisks} className="btn-primary">
            Populate Sample Risks
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-4">
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
                <Flame className="w-5 h-5 text-brand-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-brand-400">{risks.length}</p>
                <p className="text-xs text-gray-500 font-medium">Total Risks</p>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-rose-400">
                  {risks.filter(r => r.residual_impact === 'High').length}
                </p>
                <p className="text-xs text-gray-500 font-medium">High Residual Impact</p>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-amber-400">
                  {risks.filter(r => r.status === 'Open').length}
                </p>
                <p className="text-xs text-gray-500 font-medium">Open Risks</p>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Risk Title</th>
                  <th>Category</th>
                  <th className="text-center">Inherent Risk<br/><span className="text-[10px] text-gray-500 font-normal">(Likelihood × Impact)</span></th>
                  <th className="text-center">Residual Risk<br/><span className="text-[10px] text-gray-500 font-normal">(Likelihood × Impact)</span></th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {risks.map(risk => (
                  <tr key={risk.id}>
                    <td>
                      <div>
                        <p className="font-semibold text-gray-200">{risk.title}</p>
                        <p className="text-[11px] text-gray-500 truncate max-w-[280px] mt-0.5">{risk.description}</p>
                      </div>
                    </td>
                    <td>
                      <span className="text-xs text-gray-300 font-medium">{risk.category}</span>
                    </td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <span className={`badge ${getSeverityBadge(risk.inherent_likelihood)} text-[10px] px-1.5`}>{risk.inherent_likelihood.charAt(0)}</span>
                        <span className="text-gray-500 text-[10px]">×</span>
                        <span className={`badge ${getSeverityBadge(risk.inherent_impact)} text-[10px] px-1.5`}>{risk.inherent_impact.charAt(0)}</span>
                      </div>
                    </td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <span className={`badge ${getSeverityBadge(risk.residual_likelihood)} text-[10px] px-1.5`}>{risk.residual_likelihood.charAt(0)}</span>
                        <span className="text-gray-500 text-[10px]">×</span>
                        <span className={`badge ${getSeverityBadge(risk.residual_impact)} text-[10px] px-1.5`}>{risk.residual_impact.charAt(0)}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${
                        risk.status === 'Open' ? 'badge-amber' :
                        risk.status === 'Mitigated' ? 'badge-emerald' :
                        risk.status === 'Accepted' ? 'badge-neutral' : 'badge-brand'
                      }`}>
                        {risk.status}
                      </span>
                    </td>
                    <td className="text-right">
                      <button className="btn-ghost text-xs py-1 px-2 flex items-center gap-1 ml-auto">
                        Manage <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
