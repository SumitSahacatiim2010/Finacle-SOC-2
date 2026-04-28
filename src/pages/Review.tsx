import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Eye,
  Clock,
  Shield,
  FileText,
  ChevronDown,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface ReviewItem {
  id: string;
  filename: string;
  aiconfidencescore: number;
  status: string;
  sizebytes?: number;
  mimetype?: string;
  uploadedby?: string;
  createdat?: string;
  control: { code: string; title: string };
  reasoningtoken: { analysis: string; identifiedentities: any }[];
}

const REJECTION_CODES = [
  'Completeness',
  'Wrong Period',
  'Inadequate Support',
  'Illegible',
  'Mapping Incorrect',
  'Policy Exception',
  'Other'
];

export default function Review() {
  const { user } = useAuth();
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<ReviewItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectReasonText, setRejectReasonText] = useState('');
  const [rejectReasonCode, setRejectReasonCode] = useState('');
  const [validationError, setValidationError] = useState('');
  const [filter, setFilter] = useState<'all' | 'high' | 'low'>('all');

  const fetchItems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('evidenceartifact')
      .select('id, filename, aiconfidencescore, status, sizebytes, mimetype, uploadedby, createdat, control(code, title), reasoningtoken(analysis, identifiedentities)')
      .eq('status', 'Pending Review')
      .order('createdat', { ascending: false });

    if (error) console.error(error);
    else setItems((data as any) || []);
    setLoading(false);
  };

  useEffect(() => { fetchItems(); }, []);

  const filteredItems = items.filter(item => {
    if (filter === 'high') return item.aiconfidencescore >= 80;
    if (filter === 'low') return item.aiconfidencescore < 80;
    return true;
  });

  const handleAction = async (action: 'Approve' | 'Reject') => {
    if (!selectedItem) return;
    
    setValidationError('');
    if (action === 'Reject') {
      if (!rejectReasonCode) {
        setValidationError('You must select a reason code to reject evidence.');
        return;
      }
      if (rejectReasonCode === 'Other' && !rejectReasonText.trim()) {
        setValidationError('Please provide notes when selecting "Other".');
        return;
      }
    }

    setActionLoading(true);

    try {
      await supabase.from('reviewworkflow').insert({
        evidenceid: selectedItem.id,
        reviewerid: user?.email || 'admin@finacle.com',
        action,
        comments: action === 'Reject' ? rejectReasonText || 'Rejected during HITL review.' : 'Approved during HITL review.',
        reason_code: action === 'Reject' ? rejectReasonCode : null,
      });

      const newStatus = action === 'Approve' ? 'Approved' : 'Rejected';
      await supabase.from('evidenceartifact').update({ status: newStatus }).eq('id', selectedItem.id);

      if (action === 'Approve') {
        const { data: ev } = await supabase.from('evidenceartifact').select('controlid').eq('id', selectedItem.id).single();
        if (ev) {
          await supabase.from('control').update({ status: 'Compliant' }).eq('id', ev.controlid);
        }
      }

      setSelectedItem(null);
      setRejectReasonText('');
      setRejectReasonCode('');
      setValidationError('');
      fetchItems();
    } catch (e) {
      console.error(e);
      setValidationError('An error occurred while saving the review decision.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex gap-6 items-start relative">
      {/* ── Queue Panel ── */}
      <div className={`glass-card flex-1 transition-all duration-300 ${selectedItem ? '' : 'max-w-full'}`}>
        <div className="section-header flex items-center justify-between">
          <div>
            <h3 className="section-title">HITL Review Queue</h3>
            <p className="section-subtitle">Review AI-analyzed evidence and approve or reject mappings.</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Filter */}
            <div className="relative">
              <select
                className="appearance-none bg-surface-200/50 border border-surface-300/50 rounded-lg pl-3 pr-8 py-1.5 text-xs font-medium text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                value={filter}
                onChange={e => setFilter(e.target.value as any)}
              >
                <option value="all">All ({items.length})</option>
                <option value="high">High Conf ≥80%</option>
                <option value="low">Low Conf &lt;80%</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none" />
            </div>
            <span className="badge badge-amber text-[10px]">
              <Clock className="w-3 h-3" /> {items.length} Pending
            </span>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Control</th>
              <th>Evidence</th>
              <th>AI Score</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="py-12 text-center">
                  <Loader2 className="w-5 h-5 animate-spin text-brand-400 mx-auto" />
                  <p className="text-sm text-gray-500 mt-2">Loading review queue...</p>
                </td>
              </tr>
            ) : filteredItems.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500/40 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Queue is empty — all evidence reviewed.</p>
                </td>
              </tr>
            ) : (
              filteredItems.map(item => (
                <tr
                  key={item.id}
                  className={`cursor-pointer ${selectedItem?.id === item.id ? '!bg-brand-500/5 ring-1 ring-inset ring-brand-500/20' : ''}`}
                  onClick={() => {
                    setSelectedItem(item);
                    setValidationError('');
                    setRejectReasonCode('');
                    setRejectReasonText('');
                  }}
                >
                  <td>
                    <div className="flex items-center gap-2.5">
                      <Shield className="w-4 h-4 text-brand-400 shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-200">{item.control?.code || 'N/A'}</p>
                        <p className="text-[11px] text-gray-500 truncate max-w-[160px]">{item.control?.title}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-gray-500" />
                      <span className="text-gray-300 truncate max-w-[200px]">{item.filename}</span>
                    </div>
                  </td>
                  <td>
                    <ConfidenceBadge score={item.aiconfidencescore} />
                  </td>
                  <td className="text-right">
                    <button className="btn-ghost text-xs py-1.5 px-3 flex items-center gap-1.5 ml-auto">
                      <Eye className="w-3.5 h-3.5" /> Review
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Detail / Reasoning Panel ── */}
      {selectedItem && (
        <div className="w-[420px] glass-card flex flex-col max-h-[calc(100vh-180px)] sticky top-0 animate-slide-right shrink-0">
          {/* Header */}
          <div className="section-header flex items-center justify-between">
            <div>
              <h3 className="section-title flex items-center gap-2">
                <Shield className="w-4 h-4 text-brand-400" />
                {selectedItem.control?.code}
              </h3>
              <p className="section-subtitle truncate max-w-[300px]">{selectedItem.filename}</p>
            </div>
            <button onClick={() => setSelectedItem(null)} className="text-gray-500 hover:text-gray-300 transition-colors shrink-0">
              <XCircle className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Confidence Score */}
            <div className="flex items-center justify-between bg-surface-200/30 rounded-xl p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">AI Confidence</p>
                <p className="text-2xl font-extrabold text-gray-100 mt-1">{selectedItem.aiconfidencescore}%</p>
              </div>
              <ConfidenceBadge score={selectedItem.aiconfidencescore} large />
            </div>

            {/* AI Reasoning */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-brand-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">AI Reasoning</h4>
              </div>
              <div className="bg-surface-200/30 rounded-xl p-4 text-sm text-gray-300 leading-relaxed border border-surface-300/20">
                {selectedItem.reasoningtoken?.[0]?.analysis || 'No AI analysis available for this artifact.'}
              </div>
            </div>

            {/* Identified Entities */}
            {selectedItem.reasoningtoken?.[0]?.identifiedentities && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Identified Entities</h4>
                <div className="flex flex-wrap gap-1.5">
                  {(() => {
                    const entities = selectedItem.reasoningtoken[0].identifiedentities;
                    const tags = Array.isArray(entities) ? entities : (typeof entities === 'object' ? Object.values(entities).flat() : []);
                    return (tags as string[]).map((tag, i) => (
                      <span key={i} className="badge badge-blue text-[10px]">{String(tag)}</span>
                    ));
                  })()}
                </div>
              </div>
            )}

            {/* Metadata */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Evidence Metadata</h4>
              <div className="space-y-2 text-xs">
                <MetaRow label="Filename" value={selectedItem.filename} />
                <MetaRow label="Size" value={selectedItem.sizebytes ? `${(selectedItem.sizebytes / 1024).toFixed(1)} KB` : 'N/A'} />
                <MetaRow label="Type" value={selectedItem.mimetype || 'Unknown'} />
                <MetaRow label="Uploaded by" value={selectedItem.uploadedby || 'Unknown'} />
              </div>
            </div>

            {/* Reject Form */}
            <div className="bg-rose-500/5 rounded-xl p-4 border border-rose-500/10 space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-rose-400/80 mb-2 flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5" /> Rejection Requirements
              </h4>
              
              <div>
                <label className="input-label text-[11px] mb-1.5 text-gray-400">Reason Code</label>
                <div className="relative">
                  <select
                    className="w-full appearance-none bg-surface-200/50 border border-surface-300/50 rounded-lg pl-3 pr-8 py-2 text-sm font-medium text-gray-300 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                    value={rejectReasonCode}
                    onChange={e => {
                      setRejectReasonCode(e.target.value);
                      setValidationError('');
                    }}
                  >
                    <option value="" disabled>Select reason code...</option>
                    {REJECTION_CODES.map(code => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="input-label text-[11px] mb-1.5 text-gray-400">Reviewer Notes (optional)</label>
                <textarea
                  className="w-full bg-surface-200/50 border border-surface-300/50 rounded-lg p-3 text-sm text-gray-300 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-rose-500/30 min-h-[60px] resize-none"
                  placeholder="Provide context for the control owner..."
                  value={rejectReasonText}
                  onChange={e => {
                    setRejectReasonText(e.target.value);
                    setValidationError('');
                  }}
                />
              </div>

              {validationError && (
                <div className="flex items-start gap-2 text-rose-400 text-xs bg-rose-500/10 p-2 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="p-5 border-t border-surface-300/30 flex gap-3 bg-surface/50 backdrop-blur-md z-10">
            <button
              disabled={actionLoading}
              onClick={() => handleAction('Reject')}
              className="btn-danger flex-1 flex items-center justify-center gap-2 text-sm"
            >
              {actionLoading && rejectReasonCode ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
              Reject
            </button>
            <button
              disabled={actionLoading}
              onClick={() => handleAction('Approve')}
              className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm !bg-emerald-600 hover:!bg-emerald-500 !shadow-emerald-600/20"
            >
              {actionLoading && !rejectReasonCode ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Approve
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Sub-components ── */
function ConfidenceBadge({ score, large }: { score: number; large?: boolean }) {
  const cls = score >= 80 ? 'badge-green' : score >= 50 ? 'badge-amber' : 'badge-red';
  return (
    <span className={`badge ${cls} ${large ? 'text-sm px-3 py-1.5' : 'text-[11px]'}`}>
      {score >= 80 ? '✓ High' : score >= 50 ? '⚠ Medium' : '✗ Low'}
    </span>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-surface-300/15">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-300 font-medium truncate max-w-[200px]">{value}</span>
    </div>
  );
}
