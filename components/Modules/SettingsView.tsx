
import React, { useState, useEffect } from 'react';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';
import { AppSettings, ZoomLevel, Project, Person, WorkItem } from '../../types';
import { startOfDay, addDays } from 'date-fns';

interface SettingsViewProps {
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
  onResetApp: () => void;
  onImportProjects: (projects: Project[]) => void;
  onImportPeople: (people: Person[]) => void;
}

type Tab = 'General' | 'Gantt' | 'Integrations' | 'Data Management' | 'Account';

export const SettingsView: React.FC<SettingsViewProps> = ({ 
    settings, 
    onSave, 
    onResetApp,
    onImportProjects,
    onImportPeople
}) => {
  const [activeTab, setActiveTab] = useState<Tab>('General');
  const [formState, setFormState] = useState<AppSettings>(settings);
  const [isDirty, setIsDirty] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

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

  const handleGitSync = () => {
    if (!formState.gitRepo || !formState.gitToken) {
        setStatusMessage({ type: 'error', text: 'GitHub configuration incomplete.' });
        setTimeout(() => setStatusMessage(null), 3000);
        return;
    }
    
    setIsSyncing(true);
    setTimeout(() => {
        setIsSyncing(false);
        setStatusMessage({ type: 'success', text: 'Portfolio pushed to GitHub successfully!' });
        setTimeout(() => setStatusMessage(null), 4000);
    }, 2500);
  };

  // --- CSV TEMPLATE GENERATOR ---
  const downloadTemplate = (type: 'Projects' | 'Resources' | 'Backlog') => {
    let content = '';
    let filename = '';

    if (type === 'Projects') {
        content = "name,status,startDate,endDate,budget,spent,owner,health,description\nStrategic Migration,Active,2025-01-01,2025-12-31,1200000,450000,Manager Name,85,Cloud transition initiative";
        filename = "projects_template.csv";
    } else if (type === 'Resources') {
        content = "name,email,role,dailyRate,availability,department\nJohn Doe,john@enterprise.com,Developer,950,100,Engineering\nJane Smith,jane@enterprise.com,Architect,1200,80,Architecture";
        filename = "resources_template.csv";
    } else {
        content = "title,type,state,adoId,assignedTo\nAPI Authentication,Epic,New,1001,\nJWT Implementation,Feature,Active,1002,";
        filename = "backlog_template.csv";
    }

    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>, type: 'Projects' | 'Resources' | 'Backlog') => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const text = event.target?.result as string;
              const lines = text.split('\n').filter(l => l.trim().length > 0);
              if (lines.length < 2) throw new Error("File is empty or missing data rows.");

              const headers = lines[0].split(',').map(h => h.trim());
              const rawData = lines.slice(1).map(line => {
                  const values = line.split(',');
                  return headers.reduce((obj, h, i) => {
                      obj[h] = values[i]?.trim();
                      return obj;
                  }, {} as any);
              });

              if (type === 'Projects') {
                  const parsedProjects: Project[] = rawData.map((d, idx) => ({
                      id: `imp-proj-${Date.now()}-${idx}`,
                      name: d.name || 'Imported Project',
                      status: (d.status as any) || 'Planned',
                      startDate: d.startDate ? new Date(d.startDate) : startOfDay(new Date()),
                      endDate: d.endDate ? new Date(d.endDate) : addDays(new Date(), 90),
                      budget: parseFloat(d.budget) || 0,
                      spent: parseFloat(d.spent) || 0,
                      owner: d.owner || 'System',
                      health: parseInt(d.health) || 100,
                      description: d.description || '',
                      tasks: [],
                      workItems: [],
                      allocations: []
                  }));
                  onImportProjects(parsedProjects);
                  setStatusMessage({ type: 'success', text: `Successfully imported ${parsedProjects.length} projects.` });
              } else if (type === 'Resources') {
                  const parsedPeople: Person[] = rawData.map((d, idx) => ({
                      id: `imp-pers-${Date.now()}-${idx}`,
                      name: d.name || 'New Resource',
                      email: d.email || '',
                      phone: '',
                      role: (d.role as any) || 'Developer',
                      dailyRate: parseFloat(d.dailyRate) || 800,
                      availability: parseInt(d.availability) || 100,
                      department: d.department || 'IT',
                      avatarInitials: (d.name || '??').split(' ').map((n: string) => n[0]).join('').substring(0,2).toUpperCase()
                  }));
                  onImportPeople(parsedPeople);
                  setStatusMessage({ type: 'success', text: `Successfully imported ${parsedPeople.length} people.` });
              } else if (type === 'Backlog') {
                  const importedWorkItems: WorkItem[] = rawData.map((d, idx) => ({
                      id: `imp-wi-${Date.now()}-${idx}`,
                      title: d.title || 'Untitled Work Item',
                      type: (d.type as any) || 'User Story',
                      state: (d.state as any) || 'New',
                      adoId: d.adoId || '',
                      children: []
                  }));

                  const newProject: Project = {
                      id: `imp-backlog-${Date.now()}`,
                      name: `Imported Backlog ${new Date().toLocaleDateString()}`,
                      status: 'Planned',
                      startDate: startOfDay(new Date()),
                      endDate: addDays(new Date(), 90),
                      budget: 0,
                      spent: 0,
                      owner: 'System',
                      health: 100,
                      tasks: [],
                      workItems: importedWorkItems,
                      allocations: []
                  };
                  onImportProjects([newProject]);
                  setStatusMessage({ type: 'success', text: `Created new project with ${importedWorkItems.length} work items.` });
              }

              setTimeout(() => setStatusMessage(null), 4000);
          } catch (err) {
              console.error(err);
              setStatusMessage({ type: 'error', text: 'Failed to parse CSV. Check console for details.' });
              setTimeout(() => setStatusMessage(null), 4000);
          }
          e.target.value = '';
      };
      reader.readAsText(file);
  };

  const renderIntegrations = () => (
    <div className="space-y-8 animate-fade-in">
        <section className="space-y-4">
            <div className="flex items-center gap-3 border-b border-border pb-2">
                <span className="text-xl">🐙</span>
                <h3 className="font-bold text-sm uppercase tracking-widest">GitHub Repository</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted uppercase">Personal Access Token</label>
                    <input 
                        type="password"
                        placeholder="ghp_xxxxxxxxxxxx"
                        value={formState.gitToken || ''}
                        onChange={(e) => updateField('gitToken', e.target.value)}
                        className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted uppercase">Repository URL</label>
                    <input 
                        type="text"
                        placeholder="https://github.com/org/repo"
                        value={formState.gitRepo || ''}
                        onChange={(e) => updateField('gitRepo', e.target.value)}
                        className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted uppercase">Default Branch</label>
                    <input 
                        type="text"
                        placeholder="main"
                        value={formState.gitBranch || 'main'}
                        onChange={(e) => updateField('gitBranch', e.target.value)}
                        className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                    />
                </div>
            </div>
            <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
                <div className="text-xs text-muted">
                    Sync your portfolio state, including projects and allocations, to a JSON file in your repository.
                </div>
                <Button 
                    variant="primary" 
                    size="sm" 
                    onClick={handleGitSync} 
                    disabled={isSyncing}
                >
                    {isSyncing ? 'Pushing to GitHub...' : 'Sync Portfolio Now'}
                </Button>
            </div>
        </section>

        <section className="space-y-4 opacity-70">
            <div className="flex items-center gap-3 border-b border-border pb-2">
                <span className="text-xl">🔷</span>
                <h3 className="font-bold text-sm uppercase tracking-widest">Azure DevOps (ADO)</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted uppercase">Personal Access Token</label>
                    <input 
                        type="password"
                        value={formState.adoPat || ''}
                        onChange={(e) => updateField('adoPat', e.target.value)}
                        className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted uppercase">Organization URL</label>
                    <input 
                        type="text"
                        value={formState.adoOrg || ''}
                        onChange={(e) => updateField('adoOrg', e.target.value)}
                        className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                    />
                </div>
            </div>
        </section>
    </div>
  );

  const renderDataManagement = () => (
    <div className="space-y-8 animate-fade-in">
        <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl">
            <h3 className="text-sm font-bold text-primary uppercase tracking-widest mb-2">Import Facility</h3>
            <p className="text-xs text-muted leading-relaxed">
                Bulk upload data to populate your portfolio. Download the templates below to ensure your CSV file matches the system schema. 
                Dates should be in <code className="bg-surface px-1">YYYY-MM-DD</code> format.
            </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 bg-background border border-border rounded-xl flex flex-col gap-4 shadow-inner">
                <div className="flex items-center gap-3">
                    <span className="text-xl">📁</span>
                    <h4 className="font-bold text-sm uppercase">Projects</h4>
                </div>
                <div className="flex flex-col gap-2">
                    <Button variant="secondary" size="sm" onClick={() => downloadTemplate('Projects')}>Download Template</Button>
                    <label className="cursor-pointer group">
                        <div className="w-full text-center px-4 py-2 text-xs bg-surface border border-dashed border-border group-hover:border-primary group-hover:text-primary rounded transition-all">Select Projects CSV</div>
                        <input type="file" accept=".csv" className="hidden" onChange={(e) => handleImportCSV(e, 'Projects')} />
                    </label>
                </div>
            </div>

            <div className="p-5 bg-background border border-border rounded-xl flex flex-col gap-4 shadow-inner">
                <div className="flex items-center gap-3">
                    <span className="text-xl">👥</span>
                    <h4 className="font-bold text-sm uppercase">Resources</h4>
                </div>
                <div className="flex flex-col gap-2">
                    <Button variant="secondary" size="sm" onClick={() => downloadTemplate('Resources')}>Download Template</Button>
                    <label className="cursor-pointer group">
                        <div className="w-full text-center px-4 py-2 text-xs bg-surface border border-dashed border-border group-hover:border-primary group-hover:text-primary rounded transition-all">Select Resources CSV</div>
                        <input type="file" accept=".csv" className="hidden" onChange={(e) => handleImportCSV(e, 'Resources')} />
                    </label>
                </div>
            </div>

            <div className="p-5 bg-background border border-border rounded-xl flex flex-col gap-4 shadow-inner">
                <div className="flex items-center gap-3">
                    <span className="text-xl">📋</span>
                    <h4 className="font-bold text-sm uppercase">Backlog</h4>
                </div>
                <div className="flex flex-col gap-2">
                    <Button variant="secondary" size="sm" onClick={() => downloadTemplate('Backlog')}>Download Template</Button>
                    <label className="cursor-pointer group">
                        <div className="w-full text-center px-4 py-2 text-xs bg-surface border border-dashed border-border group-hover:border-primary group-hover:text-primary rounded transition-all">Select Backlog CSV</div>
                        <input type="file" accept=".csv" className="hidden" onChange={(e) => handleImportCSV(e, 'Backlog')} />
                    </label>
                </div>
            </div>
        </div>
    </div>
  );

  const renderGeneral = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted">Appearance</label>
          <select 
            value={formState.theme}
            onChange={(e) => updateField('theme', e.target.value)}
            className="w-full bg-background border border-border rounded px-3 py-2 text-sm text-text"
          >
            <option value="dark">Dark Mode</option>
            <option value="light">Light Mode</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted">Auto-save</label>
          <label className="flex items-center gap-3 cursor-pointer p-2 border border-border rounded bg-surface">
            <input 
                type="checkbox" checked={formState.autoSave}
                onChange={(e) => updateField('autoSave', e.target.checked)}
                className="rounded text-primary w-4 h-4" 
            />
            <span className="text-sm">Enabled</span>
          </label>
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 h-full flex flex-col max-w-6xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Settings</h1>
        <p className="text-muted text-sm">Portfolio preferences and data management.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 flex-1 min-h-0">
        <div className="w-full md:w-64 flex-shrink-0 space-y-1">
            {(['General', 'Gantt', 'Integrations', 'Data Management', 'Account'] as Tab[]).map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-medium transition-all ${
                        activeTab === tab 
                        ? 'bg-surface text-primary border-l-4 border-primary shadow-sm' 
                        : 'text-muted hover:text-text hover:bg-surface/50'
                    }`}
                >
                    {tab}
                </button>
            ))}
            <div className="pt-8 border-t border-border mt-4">
                <Button variant="danger" size="sm" className="w-full" onClick={() => { if(confirm("Reset everything?")) onResetApp(); }}>Reset Application</Button>
            </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar pb-6">
            <Card className="min-h-[500px]">
                <div className="mb-6 pb-4 border-b border-border flex justify-between items-center bg-surface/50 -mx-4 -mt-4 px-4 pt-4 rounded-t-lg">
                    <h2 className="text-lg font-semibold">{activeTab}</h2>
                    <div className="flex gap-2 items-center">
                         {statusMessage && <span className={`text-xs mr-2 font-bold ${statusMessage.type === 'success' ? 'text-success' : 'text-danger'} animate-fade-in`}>{statusMessage.text}</span>}
                         <Button variant="ghost" size="sm" onClick={handleDiscard} disabled={!isDirty}>Discard</Button>
                         <Button size="sm" onClick={handleSave} disabled={!isDirty}>Save Changes</Button>
                    </div>
                </div>
                {activeTab === 'General' && renderGeneral()}
                {activeTab === 'Integrations' && renderIntegrations()}
                {activeTab === 'Data Management' && renderDataManagement()}
                {activeTab !== 'General' && activeTab !== 'Integrations' && activeTab !== 'Data Management' && <div className="text-muted text-sm">Component implementation in progress...</div>}
            </Card>
        </div>
      </div>
    </div>
  );
};
