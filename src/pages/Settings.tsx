import { useState } from 'react';
import {
  Sparkles,
  Bell,
  Palette,
  Save,
  CheckCircle2,
} from 'lucide-react';

export default function Settings() {
  const [saved, setSaved] = useState(false);
  const [config, setConfig] = useState({
    aiModel: 'gemini-1.5-pro',
    confidenceThreshold: '70',
    stalenessDays: '90',
    notifySlack: false,
    notifyEmail: true,
    darkMode: true,
  });

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* AI Configuration */}
      <div className="glass-card">
        <div className="section-header flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-brand-400" />
          <div>
            <h3 className="section-title">AI Analyst Configuration</h3>
            <p className="section-subtitle">Configure the AI model and analysis thresholds.</p>
          </div>
        </div>
        <div className="p-6 grid gap-5 md:grid-cols-2">
          <div>
            <label className="input-label">AI Model</label>
            <select
              className="input"
              value={config.aiModel}
              onChange={e => setConfig(p => ({ ...p, aiModel: e.target.value }))}
            >
              <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
              <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
              <option value="claude-3.5-sonnet">Claude 3.5 Sonnet</option>
              <option value="gpt-4o">GPT-4o</option>
            </select>
          </div>
          <div>
            <label className="input-label">Confidence Threshold (%)</label>
            <input
              className="input"
              type="number"
              min="0"
              max="100"
              value={config.confidenceThreshold}
              onChange={e => setConfig(p => ({ ...p, confidenceThreshold: e.target.value }))}
            />
            <p className="text-[11px] text-gray-500 mt-1">Mappings below this score are flagged as "Weak Coverage".</p>
          </div>
          <div>
            <label className="input-label">Staleness Window (days)</label>
            <input
              className="input"
              type="number"
              min="1"
              max="365"
              value={config.stalenessDays}
              onChange={e => setConfig(p => ({ ...p, stalenessDays: e.target.value }))}
            />
            <p className="text-[11px] text-gray-500 mt-1">Evidence older than this is considered stale in gap analysis.</p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="glass-card">
        <div className="section-header flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-400" />
          <div>
            <h3 className="section-title">Notification Preferences</h3>
            <p className="section-subtitle">Configure alert channels for review reminders and gap notifications.</p>
          </div>
        </div>
        <div className="p-6 space-y-4">
          <label className="flex items-center justify-between p-4 bg-surface-200/30 rounded-xl cursor-pointer hover:bg-surface-200/40 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center">
                <Bell className="w-4 h-4 text-brand-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-300">Email Notifications</p>
                <p className="text-[11px] text-gray-500">Receive digest emails for pending reviews and gaps.</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.notifyEmail}
              onChange={e => setConfig(p => ({ ...p, notifyEmail: e.target.checked }))}
              className="w-4 h-4 accent-brand-500 rounded"
            />
          </label>
          <label className="flex items-center justify-between p-4 bg-surface-200/30 rounded-xl cursor-pointer hover:bg-surface-200/40 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <Bell className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-300">Slack Integration</p>
                <p className="text-[11px] text-gray-500">Push alerts to a Slack channel for real-time awareness.</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.notifySlack}
              onChange={e => setConfig(p => ({ ...p, notifySlack: e.target.checked }))}
              className="w-4 h-4 accent-brand-500 rounded"
            />
          </label>
        </div>
      </div>

      {/* Appearance */}
      <div className="glass-card">
        <div className="section-header flex items-center gap-2">
          <Palette className="w-4 h-4 text-brand-400" />
          <div>
            <h3 className="section-title">Appearance</h3>
            <p className="section-subtitle">Customize the visual theme.</p>
          </div>
        </div>
        <div className="p-6">
          <label className="flex items-center justify-between p-4 bg-surface-200/30 rounded-xl cursor-pointer hover:bg-surface-200/40 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-surface-300/30 flex items-center justify-center">
                <Palette className="w-4 h-4 text-gray-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-300">Dark Mode</p>
                <p className="text-[11px] text-gray-500">Use the dark theme (recommended for extended use).</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.darkMode}
              onChange={e => setConfig(p => ({ ...p, darkMode: e.target.checked }))}
              className="w-4 h-4 accent-brand-500 rounded"
            />
          </label>
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center justify-end gap-3">
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-emerald-400 animate-fade-in">
            <CheckCircle2 className="w-4 h-4" /> Settings saved
          </span>
        )}
        <button onClick={handleSave} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </div>
    </div>
  );
}
