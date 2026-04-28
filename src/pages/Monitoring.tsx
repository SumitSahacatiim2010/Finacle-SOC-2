import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  ActivitySquare,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Loader2,
  RefreshCw,
  Zap,
  Shield,
  Cpu,
} from 'lucide-react';

// Static mock connector definitions
const CONNECTORS = [
  {
    name: 'AWS Security Hub',
    icon: '☁️',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    checks: [
      { check_name: 'S3 Buckets Require Server-Side Encryption', connector_name: 'AWS Security Hub', status: 'Pass', message: 'All 14 S3 buckets are encrypted with AES-256.' },
      { check_name: 'CloudTrail Enabled in All Regions', connector_name: 'AWS Security Hub', status: 'Pass', message: 'CloudTrail logging is active across 4 regions.' },
      { check_name: 'Root Account MFA Enforced', connector_name: 'AWS Security Hub', status: 'Fail', message: 'Root account is missing hardware MFA token.' },
    ]
  },
  {
    name: 'GitHub Dependabot',
    icon: '🐙',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    checks: [
      { check_name: 'No Critical Dependency Vulnerabilities', connector_name: 'GitHub Dependabot', status: 'Warning', message: '2 high-severity CVEs detected in lodash@4.17.20.' },
      { check_name: 'Branch Protection Enabled on main', connector_name: 'GitHub Dependabot', status: 'Pass', message: 'Requires 2 approvals and CI pass before merge.' },
    ]
  },
  {
    name: 'Okta Identity Platform',
    icon: '🔐',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    checks: [
      { check_name: 'MFA Enforced for All Users', connector_name: 'Okta Identity Platform', status: 'Pass', message: '100% of 48 active users have MFA enrolled.' },
      { check_name: 'No Dormant Accounts (90 Days)', connector_name: 'Okta Identity Platform', status: 'Fail', message: '3 user accounts inactive for >90 days and not suspended.' },
      { check_name: 'Password Policy Complexity Requirements', connector_name: 'Okta Identity Platform', status: 'Pass', message: 'Minimum 14 characters, uppercase, number, symbol enforced.' },
    ]
  },
  {
    name: 'Internal Backup Monitor',
    icon: '💾',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    checks: [
      { check_name: 'Daily Database Backup Succeeded', connector_name: 'Internal Backup Monitor', status: 'Pass', message: 'Last backup completed at 02:00 UTC, 1.2GB.' },
      { check_name: 'Backup Restore Tested in Last 30 Days', connector_name: 'Internal Backup Monitor', status: 'Warning', message: 'Last restore test was 42 days ago (threshold: 30 days).' },
    ]
  }
];

export default function Monitoring() {
  const [checks, setChecks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const fetchChecks = async () => {
    const { data } = await supabase.from('automated_check').select('*').order('last_run_date', { ascending: false });
    setChecks(data || []);
    setLoading(false);
  };

  const syncConnectors = async () => {
    setSyncing(true);
    // Delete existing and re-insert to simulate a live sync
    await supabase.from('automated_check').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    const allChecks = CONNECTORS.flatMap(c => c.checks.map(chk => ({
      ...chk,
      last_run_date: new Date().toISOString(),
    })));

    const { data } = await supabase.from('automated_check').insert(allChecks).select();
    setChecks(data || []);
    setSyncing(false);
  };

  useEffect(() => {
    fetchChecks();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
      </div>
    );
  }

  const passCount = checks.filter(c => c.status === 'Pass').length;
  const failCount = checks.filter(c => c.status === 'Fail').length;
  const warnCount = checks.filter(c => c.status === 'Warning').length;
  const totalCount = checks.length;

  const getStatusIcon = (status: string) => {
    if (status === 'Pass') return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    if (status === 'Fail') return <XCircle className="w-4 h-4 text-rose-400" />;
    if (status === 'Warning') return <AlertTriangle className="w-4 h-4 text-amber-400" />;
    return <Clock className="w-4 h-4 text-gray-400" />;
  };



  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div className="section-header !mb-0">
          <h2 className="section-title">Continuous Monitoring</h2>
          <p className="section-subtitle">Automated assurance signals from integrated compliance connectors.</p>
        </div>
        <button
          onClick={syncConnectors}
          disabled={syncing}
          className="btn-primary flex items-center gap-2"
        >
          {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {syncing ? 'Syncing...' : 'Run All Checks'}
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Checks', value: totalCount, icon: Cpu, color: 'text-brand-400', bg: 'bg-brand-500/10' },
          { label: 'Passing', value: passCount, icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'Warnings', value: warnCount, icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'Failing', value: failCount, icon: XCircle, color: 'text-rose-400', bg: 'bg-rose-500/10' },
        ].map(s => (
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

      {checks.length === 0 ? (
        <div className="glass-card p-12 text-center flex flex-col items-center">
          <ActivitySquare className="w-12 h-12 text-gray-500 mb-4" />
          <h3 className="text-lg font-bold text-gray-200 mb-2">No Checks Executed Yet</h3>
          <p className="text-sm text-gray-400 mb-6">Click "Run All Checks" to pull live signals from all connected sources.</p>
          <button onClick={syncConnectors} disabled={syncing} className="btn-primary flex items-center gap-2">
            {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            Run All Checks Now
          </button>
        </div>
      ) : (
        /* Connector Cards */
        <div className="space-y-5">
          {CONNECTORS.map(connector => {
            const connectorChecks = checks.filter(c => c.connector_name === connector.name);
            if (connectorChecks.length === 0) return null;
            
            const connectorPass = connectorChecks.filter(c => c.status === 'Pass').length;
            const connectorFail = connectorChecks.filter(c => c.status === 'Fail').length;
            const connectorWarn = connectorChecks.filter(c => c.status === 'Warning').length;

            return (
              <div key={connector.name} className="glass-card overflow-hidden">
                {/* Connector Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-surface-300/20">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${connector.bg} flex items-center justify-center text-lg`}>
                      {connector.icon}
                    </div>
                    <div>
                      <p className={`font-bold text-sm ${connector.color}`}>{connector.name}</p>
                      <p className="text-[11px] text-gray-500">{connectorChecks.length} checks configured</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {connectorFail > 0 && <span className="badge badge-red">{connectorFail} Failed</span>}
                    {connectorWarn > 0 && <span className="badge badge-amber">{connectorWarn} Warning</span>}
                    {connectorPass > 0 && <span className="badge badge-emerald">{connectorPass} Passed</span>}
                    <div className="flex items-center gap-1.5 ml-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[11px] text-gray-400">Live</span>
                    </div>
                  </div>
                </div>

                {/* Checks List */}
                <div className="divide-y divide-surface-300/10">
                  {connectorChecks.map((check, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-4 px-6 py-4 border-l-2 ${
                        check.status === 'Pass' ? 'border-l-emerald-500/30' :
                        check.status === 'Fail' ? 'border-l-rose-500/50' :
                        'border-l-amber-500/40'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">{getStatusIcon(check.status)}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-200">{check.check_name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{check.message}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-gray-600 flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          Automated
                        </span>
                        <span className="text-[10px] text-gray-600">
                          {new Date(check.last_run_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
