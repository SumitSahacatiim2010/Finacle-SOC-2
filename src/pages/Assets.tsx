import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Server,
  Plus,
  Shield,
  Activity,
  Database,
  Loader2,
  ChevronRight,
  Filter,
} from 'lucide-react';

export default function Assets() {
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('asset')
      .select('*, control_asset(control(code, title))')
      .order('createdat', { ascending: false });

    if (!error) setAssets(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const createDummyAssets = async () => {
    setLoading(true);
    const { data } = await supabase.from('asset').insert([
      {
        name: 'AWS Production VPC',
        description: 'Main virtual private cloud hosting core Finacle services.',
        asset_type: 'Infrastructure',
        criticality: 'High',
        environment: 'Production',
        owner_email: 'infrastructure@finacle.com',
        in_scope_flag: true
      },
      {
        name: 'PostgreSQL Primary Database',
        description: 'Stores all customer and transaction data.',
        asset_type: 'Database',
        criticality: 'High',
        environment: 'Production',
        owner_email: 'dba@finacle.com',
        in_scope_flag: true
      },
      {
        name: 'GitHub Enterprise',
        description: 'Source code repository and CI/CD pipelines.',
        asset_type: 'Third-Party SaaS',
        criticality: 'Medium',
        environment: 'Corporate',
        owner_email: 'engineering@finacle.com',
        in_scope_flag: true
      }
    ]).select();
    
    if (data) {
      setAssets(data);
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

  const inScopeCount = assets.filter(a => a.in_scope_flag).length;
  const highCriticality = assets.filter(a => a.criticality === 'High').length;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div className="section-header !mb-0">
          <h2 className="section-title">Asset & Scope Registry</h2>
          <p className="section-subtitle">Manage in-scope systems, databases, and third-party vendors.</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-ghost flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filter
          </button>
          <button className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add Asset
          </button>
        </div>
      </div>

      {assets.length === 0 ? (
        <div className="glass-card p-12 text-center flex flex-col items-center">
          <Server className="w-12 h-12 text-gray-500 mb-4" />
          <h3 className="text-lg font-bold text-gray-200 mb-2">No Assets Registered</h3>
          <p className="text-sm text-gray-400 mb-6">Create your asset inventory to map controls to specific systems.</p>
          <button onClick={createDummyAssets} className="btn-primary">
            Populate Sample Assets
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-4">
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
                <Server className="w-5 h-5 text-brand-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-brand-400">{assets.length}</p>
                <p className="text-xs text-gray-500 font-medium">Total Assets</p>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-emerald-400">{inScopeCount}</p>
                <p className="text-xs text-gray-500 font-medium">In-Scope</p>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-rose-400">{highCriticality}</p>
                <p className="text-xs text-gray-500 font-medium">High Criticality</p>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Asset Name</th>
                  <th>Type</th>
                  <th>Environment</th>
                  <th>Criticality</th>
                  <th>Owner</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {assets.map(asset => (
                  <tr key={asset.id}>
                    <td>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-200">{asset.name}</p>
                          {asset.in_scope_flag && (
                            <span className="badge badge-brand text-[9px] px-1.5 py-0">IN SCOPE</span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 truncate max-w-[250px] mt-0.5">{asset.description}</p>
                      </div>
                    </td>
                    <td>
                      <span className="text-sm text-gray-300 flex items-center gap-1.5">
                        {asset.asset_type === 'Database' && <Database className="w-3.5 h-3.5 text-gray-400" />}
                        {asset.asset_type === 'Infrastructure' && <Server className="w-3.5 h-3.5 text-gray-400" />}
                        {asset.asset_type}
                      </span>
                    </td>
                    <td>
                      <span className={`text-xs px-2 py-1 rounded-md font-medium ${
                        asset.environment === 'Production' ? 'bg-rose-500/10 text-rose-400' :
                        asset.environment === 'Staging' ? 'bg-amber-500/10 text-amber-400' :
                        'bg-surface-200 text-gray-400'
                      }`}>
                        {asset.environment}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${
                        asset.criticality === 'High' ? 'badge-red' :
                        asset.criticality === 'Medium' ? 'badge-amber' : 'badge-neutral'
                      }`}>
                        {asset.criticality}
                      </span>
                    </td>
                    <td className="text-xs text-gray-400">{asset.owner_email || 'Unassigned'}</td>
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
