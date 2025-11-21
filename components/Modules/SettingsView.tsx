
import React, { useState, useEffect } from 'react';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';
import { AppSettings, ZoomLevel } from '../../types';

interface SettingsViewProps {
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
  onResetApp: () => void;
}

type Tab = 'General' | 'Gantt' | 'Integrations' | 'Account';

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onSave, onResetApp }) => {
  const [activeTab, setActiveTab] = useState<Tab>('General');
  const [formState, setFormState] = useState<AppSettings>(settings);
  const [isDirty, setIsDirty] = useState(false);
  
  // Simulation States
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Update form state when props change (e.g. if reset happened externally)
  useEffect(() => {
    setFormState(settings);
    setIsDirty(false);
  }, [settings]);

  const updateField = (field: keyof AppSettings, value: any) => {
    setFormState(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleSave = () => {
    onSave(formState);
    setIsDirty(false);
    setStatusMessage({ type: 'success', text: 'Settings saved successfully!' });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleDiscard = () => {
    setFormState(settings);
    setIsDirty(false);
  };

  const handleTestConnection = () => {
    setIsTestingConnection(true);
    setTimeout(() => {
        setIsTestingConnection(false);
        if (formState.adoOrg && formState.adoPat) {
            alert("Connection Successful! \nVerified access to: " + formState.adoOrg);
        } else {
            alert("Connection Failed. Please check Organization URL and PAT.");
        }
    }, 1500);
  };

  const handleSyncNow = () => {
    setIsSyncing(true);
    setTimeout(() => {
        setIsSyncing(false);
         if (formState.adoOrg && formState.adoPat) {
             alert("Sync Complete. \nUpdated 12 Feature(s) and 4 Epic(s).");
         } else {
             alert("Sync Failed. Missing connection details.");
         }
    }, 2000);
  };

  const handleResetData = () => {
      if (confirm("DANGER: This will permanently delete all local project data and reset settings to default. Are you sure?")) {
          onResetApp();
          alert("Application data has been reset.");
      }
  };

  const renderGeneral = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted">Appearance</label>
          <select 
            value={formState.theme}
            onChange={(e) => updateField('theme', e.target.value)}
            className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none text-text"
          >
            <option value="dark">Dark Mode</option>
            <option value="light">Light Mode</option>
          </select>
          <p className="text-xs text-muted">Select your preferred color theme.</p>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted">Date Format</label>
          <select 
            value={formState.dateFormat}
            onChange={(e) => updateField('dateFormat', e.target.value)}
            className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none text-text"
          >
            <option value="dd/MMM/yyyy">31/Jan/2024</option>
            <option value="MM/dd/yyyy">01/31/2024</option>
            <option value="yyyy-MM-dd">2024-01-31</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-muted">Language & Region</label>
          <select 
            value={formState.language}
            onChange={(e) => updateField('language', e.target.value)}
            className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none text-text"
          >
            <option value="en-US">English (US)</option>
            <option value="en-GB">English (UK)</option>
            <option value="de-DE">German</option>
            <option value="fr-FR">French</option>
          </select>
        </div>

        <div className="space-y-2 flex flex-col justify-end">
             <label className="flex items-center gap-3 cursor-pointer p-2 border border-border rounded bg-surface hover:bg-white/5 transition-colors">
                <input 
                    type="checkbox" 
                    checked={formState.autoSave}
                    onChange={(e) => updateField('autoSave', e.target.checked)}
                    className="rounded border-border bg-background text-primary focus:ring-0 w-4 h-4" 
                />
                <div>
                    <div className="text-sm font-medium">Auto-save Changes</div>
                    <div className="text-xs text-muted">Save data automatically every 5 minutes</div>
                </div>
            </label>
        </div>
      </div>
    </div>
  );

  const renderGantt = () => (
    <div className="space-y-6">
       <div className="space-y-2">
          <label className="text-sm font-medium text-muted">Fiscal Year Start</label>
          <select 
            value={formState.fiscalYearStart}
            onChange={(e) => updateField('fiscalYearStart', e.target.value)}
            className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none text-text"
          >
            <option value="01">January</option>
            <option value="04">April</option>
            <option value="07">July (Default)</option>
            <option value="10">October</option>
          </select>
           <p className="text-xs text-muted">Determines how Q1, Q2, Q3, Q4 are calculated on the timeline.</p>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted">Default Zoom Level</label>
           <select 
            value={formState.defaultZoom}
            onChange={(e) => updateField('defaultZoom', e.target.value as ZoomLevel)}
            className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none text-text"
          >
            <option value={ZoomLevel.Day}>Day</option>
            <option value={ZoomLevel.Week}>Week</option>
            <option value={ZoomLevel.Month}>Month</option>
            <option value={ZoomLevel.Quarter}>Quarter</option>
          </select>
        </div>

         <div className="pt-4 border-t border-border">
            <h4 className="text-sm font-medium text-text mb-3">View Defaults</h4>
            <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-border bg-background text-primary focus:ring-0" />
                    <span className="text-sm text-muted">Show Dependencies lines by default</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-border bg-background text-primary focus:ring-0" />
                    <span className="text-sm text-muted">Highlight Critical Path items</span>
                </label>
                 <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                        type="checkbox" 
                        checked={formState.showArchived}
                        onChange={(e) => updateField('showArchived', e.target.checked)}
                        className="rounded border-border bg-background text-primary focus:ring-0" 
                    />
                    <span className="text-sm text-muted">Show Archived Projects by default</span>
                </label>
            </div>
        </div>
    </div>
  );

  const renderIntegrations = () => (
     <div className="space-y-6">
        <div className="p-4 bg-blue-900/20 border border-blue-800 rounded mb-4">
            <div className="flex items-center gap-2 text-blue-400 font-medium text-sm mb-1">
                <span>ℹ️</span> Azure DevOps Integration
            </div>
            <p className="text-xs text-blue-300/80">
                Connect to ADO to sync work items, features, and epics directly into your roadmap.
            </p>
        </div>

        <div className="space-y-2">
            <label className="text-sm font-medium text-muted">Organization URL</label>
            <input 
                type="text" 
                placeholder="https://dev.azure.com/my-org"
                value={formState.adoOrg}
                onChange={(e) => updateField('adoOrg', e.target.value)}
                className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none placeholder-gray-600 text-text"
            />
        </div>

         <div className="space-y-2">
            <label className="text-sm font-medium text-muted">Personal Access Token (PAT)</label>
            <input 
                type="password" 
                placeholder="••••••••••••••••••••••"
                value={formState.adoPat}
                onChange={(e) => updateField('adoPat', e.target.value)}
                className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none placeholder-gray-600 text-text"
            />
             <p className="text-xs text-muted">Requires 'Work Items (Read)' scope.</p>
        </div>

        <div className="pt-2 flex gap-3">
            <Button 
                variant="secondary" 
                size="sm" 
                onClick={handleTestConnection}
                disabled={isTestingConnection}
            >
                {isTestingConnection ? 'Connecting...' : 'Test Connection'}
            </Button>
            <Button 
                variant="primary" 
                size="sm" 
                disabled={!formState.adoOrg || !formState.adoPat || isSyncing}
                onClick={handleSyncNow}
            >
                 {isSyncing ? 'Syncing...' : 'Sync Now'}
            </Button>
        </div>

        <div className="border-t border-border pt-6 mt-6 opacity-50">
            <h4 className="text-sm font-medium text-muted mb-2">SAP S/4HANA (Coming Soon)</h4>
            <div className="p-3 bg-surface border border-border rounded text-xs text-muted">
                Financial integration modules are currently disabled.
            </div>
        </div>
     </div>
  );

   const renderAccount = () => (
    <div className="space-y-6">
        <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
                {formState.userName.charAt(0)}
            </div>
            <div>
                <h3 className="text-lg font-medium text-text">{formState.userName}</h3>
                <p className="text-sm text-muted">{formState.email}</p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded text-xs bg-green-900/30 text-green-400 border border-green-900">Administrator</span>
            </div>
        </div>

        <div className="space-y-2">
             <label className="text-sm font-medium text-muted">Display Name</label>
            <input 
                type="text" 
                value={formState.userName}
                onChange={(e) => updateField('userName', e.target.value)}
                className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none text-text"
            />
        </div>
        
        <div className="space-y-2">
             <label className="text-sm font-medium text-muted">Email Address</label>
            <input 
                type="email" 
                value={formState.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none text-text"
            />
        </div>

        <div className="pt-6 border-t border-border">
            <h4 className="text-sm font-medium text-danger mb-3">Danger Zone</h4>
            <div className="flex items-center justify-between p-4 border border-danger/30 bg-danger/5 rounded-lg">
                <div>
                    <div className="text-sm font-medium text-danger/90">Reset Application Data</div>
                    <div className="text-xs text-danger/60">Permanently delete all local projects and settings.</div>
                </div>
                <Button variant="danger" size="sm" onClick={handleResetData}>Reset Data</Button>
            </div>
        </div>
    </div>
  );

  return (
    <div className="p-6 h-full flex flex-col max-w-6xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2 text-text">Settings</h1>
        <p className="text-muted text-sm">Manage your preferences, integrations, and account settings.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 flex-1 min-h-0">
        {/* Sidebar Tabs */}
        <div className="w-full md:w-64 flex-shrink-0 space-y-1">
            {(['General', 'Gantt', 'Integrations', 'Account'] as Tab[]).map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-medium transition-all ${
                        activeTab === tab 
                        ? 'bg-surface text-primary border-l-4 border-primary shadow-sm' 
                        : 'text-muted hover:text-text hover:bg-surface/50 border-l-4 border-transparent'
                    }`}
                >
                    {tab}
                </button>
            ))}
            
             <div className="pt-6 mt-6 border-t border-border px-4">
                <div className="text-xs text-muted font-mono">
                    Version: 2.0.0-beta<br/>
                    Build: 2024.10.15
                </div>
            </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pb-6">
            <Card className="min-h-[500px] shadow-lg">
                <div className="mb-6 pb-4 border-b border-border flex justify-between items-center bg-surface/50 -mx-4 -mt-4 px-4 pt-4 rounded-t-lg">
                    <h2 className="text-lg font-semibold text-text">{activeTab} Settings</h2>
                    <div className="flex gap-2 items-center">
                         {statusMessage && <span className={`text-xs mr-2 ${statusMessage.type === 'success' ? 'text-success' : 'text-danger'}`}>{statusMessage.text}</span>}
                         <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={handleDiscard} 
                            disabled={!isDirty}
                        >
                            Discard
                        </Button>
                         <Button 
                            size="sm" 
                            onClick={handleSave}
                            disabled={!isDirty}
                        >
                            Save Changes
                        </Button>
                    </div>
                </div>
                <div className="animate-fade-in">
                    {activeTab === 'General' && renderGeneral()}
                    {activeTab === 'Gantt' && renderGantt()}
                    {activeTab === 'Integrations' && renderIntegrations()}
                    {activeTab === 'Account' && renderAccount()}
                </div>
            </Card>
        </div>
      </div>
    </div>
  );
};
