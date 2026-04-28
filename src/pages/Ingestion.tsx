import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  X,
  CloudUpload,
} from 'lucide-react';

const TSC_CATEGORIES = [
  'Security',
  'Availability',
  'Processing Integrity',
  'Confidentiality',
  'Privacy',
];

const SENSITIVITY_LEVELS = ['Public', 'Internal', 'Confidential', 'Restricted'];

export default function Ingestion() {
  const [controls, setControls] = useState<{ id: string; code: string; title: string }[]>([]);
  const [form, setForm] = useState({
    controlId: '',
    title: '',
    description: '',
    tscCategory: '',
    sensitivity: 'Internal',
    environment: 'Production',
  });
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'analyzing' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    async function fetchControls() {
      const { data } = await supabase.from('control').select('id, code, title').order('code');
      if (data) setControls(data);
    }
    fetchControls();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles(prev => [...prev, ...droppedFiles].slice(0, 10));
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      setFiles(prev => [...prev, ...selected].slice(0, 10));
    }
  };

  const removeFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleUpload = async () => {
    if (files.length === 0 || !form.controlId) {
      setStatus('error');
      setMessage('Please select at least one file and a target control.');
      return;
    }

    try {
      setStatus('uploading');
      setProgress(0);

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setMessage(`Uploading ${file.name} (${i + 1}/${files.length})...`);
        setProgress(Math.round(((i) / files.length) * 60));

        // 1. Upload file
        const filePath = `${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('evidence-vault')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // 2. Create EvidenceArtifact record
        const { data: evidence, error: dbError } = await supabase
          .from('evidenceartifact')
          .insert({
            controlid: form.controlId,
            filename: file.name,
            storagepath: filePath,
            mimetype: file.type,
            sizebytes: file.size,
            uploadedby: 'admin@finacle.com',
            status: 'Pending Review',
          })
          .select('id')
          .single();

        if (dbError) throw dbError;

        setProgress(Math.round(((i + 0.5) / files.length) * 60) + 30);
        setStatus('analyzing');
        setMessage(`AI Analyst processing ${file.name}...`);

        // 3. Invoke AI Analyst
        const { error: funcError, data: funcData } = await supabase.functions.invoke('ai-analyst', {
          body: { evidenceId: evidence.id, controlId: form.controlId }
        });

        if (funcError) throw funcError;

        // 4. Save Reasoning Token
        await supabase.from('reasoningtoken').insert({
          evidenceid: evidence.id,
          modelname: 'Gemini-AI-Analyst',
          analysis: funcData.analysis,
          identifiedentities: funcData.identifiedEntities,
        });

        // 5. Update confidence score
        await supabase.from('evidenceartifact').update({
          aiconfidencescore: funcData.confidenceScore,
        }).eq('id', evidence.id);

        setProgress(Math.round(((i + 1) / files.length) * 100));
      }

      setStatus('success');
      setMessage(`${files.length} artifact${files.length > 1 ? 's' : ''} ingested and analyzed successfully.`);
      setFiles([]);
      setForm({ controlId: '', title: '', description: '', tscCategory: '', sensitivity: 'Internal', environment: 'Production' });
    } catch (err: any) {
      console.error(err);
      setStatus('error');
      setMessage(err.message || 'An error occurred during ingestion.');
    }
  };

  const isProcessing = status === 'uploading' || status === 'analyzing';

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <div className="glass-card">
        <div className="section-header">
          <h3 className="section-title">Upload Evidence Artifacts</h3>
          <p className="section-subtitle">Upload SOC 2 evidence documents for AI analysis and control mapping.</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Drag & Drop Zone */}
          <div
            className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-300 ${
              dragOver
                ? 'border-brand-500 bg-brand-500/5 scale-[1.01]'
                : 'border-surface-300/50 bg-surface-200/20 hover:border-surface-400/60'
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <input
              type="file"
              multiple
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileSelect}
              accept=".pdf,.docx,.doc,.xlsx,.xls,.png,.jpg,.jpeg,.csv"
            />
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all ${
              dragOver ? 'bg-brand-500/20 text-brand-400 scale-110' : 'bg-surface-200/60 text-gray-500'
            }`}>
              <CloudUpload className="w-7 h-7" />
            </div>
            <h4 className="text-base font-semibold text-gray-300 mb-1">
              {dragOver ? 'Drop files here' : 'Click to upload or drag and drop'}
            </h4>
            <p className="text-sm text-gray-500">PDF, DOCX, XLSX, or images — up to 10 files, 10MB each</p>
          </div>

          {/* Selected Files */}
          {files.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{files.length} file{files.length > 1 ? 's' : ''} selected</p>
              <div className="space-y-2">
                {files.map((file, i) => (
                  <div key={i} className="flex items-center gap-3 bg-surface-200/40 rounded-xl px-4 py-3 group">
                    <FileText className="w-4 h-4 text-brand-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-300 truncate">{file.name}</p>
                      <p className="text-[11px] text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button
                      onClick={() => removeFile(i)}
                      className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-rose-400 transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Metadata Form */}
      <div className="glass-card">
        <div className="section-header">
          <h3 className="section-title">Evidence Metadata</h3>
          <p className="section-subtitle">Provide context for accurate AI mapping.</p>
        </div>

        <div className="p-6 grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="input-label">Target Control *</label>
            <select
              className="input"
              value={form.controlId}
              onChange={e => setForm(p => ({ ...p, controlId: e.target.value }))}
            >
              <option value="">Select a control...</option>
              {controls.map(c => (
                <option key={c.id} value={c.id}>{c.code}: {c.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="input-label">Evidence Title</label>
            <input
              className="input"
              placeholder="e.g. Q4 Access Review Report"
              value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            />
          </div>

          <div>
            <label className="input-label">TSC Category</label>
            <select
              className="input"
              value={form.tscCategory}
              onChange={e => setForm(p => ({ ...p, tscCategory: e.target.value }))}
            >
              <option value="">Auto-detect</option>
              {TSC_CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="input-label">Sensitivity Level</label>
            <select
              className="input"
              value={form.sensitivity}
              onChange={e => setForm(p => ({ ...p, sensitivity: e.target.value }))}
            >
              {SENSITIVITY_LEVELS.map(l => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="input-label">Environment</label>
            <select
              className="input"
              value={form.environment}
              onChange={e => setForm(p => ({ ...p, environment: e.target.value }))}
            >
              <option value="Production">Production</option>
              <option value="Staging">Staging</option>
              <option value="Development">Development</option>
              <option value="All">All Environments</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="input-label">Description / Notes</label>
            <textarea
              className="input min-h-[80px] resize-none"
              placeholder="Describe the evidence and its relevance to the selected control..."
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {/* Progress + Submit */}
      <div className="glass-card p-6 space-y-4">
        {/* Progress bar */}
        {isProcessing && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400 font-medium flex items-center gap-2">
                {status === 'analyzing' ? (
                  <Sparkles className="w-3.5 h-3.5 text-brand-400 animate-pulse" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-brand-400" />
                )}
                {message}
              </span>
              <span className="text-gray-500">{progress}%</span>
            </div>
            <div className="h-1.5 bg-surface-300/40 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Status messages */}
        {!isProcessing && message && (
          <div className={`flex items-center gap-3 p-4 rounded-xl text-sm ${
            status === 'error'
              ? 'bg-rose-500/10 text-rose-400 ring-1 ring-rose-500/20'
              : 'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20'
          }`}>
            {status === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {message}
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={isProcessing}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {isProcessing ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
          ) : (
            <><Upload className="w-4 h-4" /> Submit Evidence</>
          )}
        </button>
      </div>
    </div>
  );
}
