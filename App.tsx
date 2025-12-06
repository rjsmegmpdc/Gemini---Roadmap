
import React, { useState, useEffect } from 'react';
import { MainLayout } from './components/Layout/MainLayout';
import { GanttView } from './components/Gantt/GanttView';
import { CoordinatorView } from './components/Modules/CoordinatorView';
import { GovernanceView } from './components/Modules/GovernanceView';
import { ResourcesView } from './components/Modules/ResourcesView';
import { ReportingView } from './components/Modules/ReportingView';
import { SettingsView } from './components/Modules/SettingsView';
import { AssistantPanel } from './components/AI/AssistantPanel';
import { ProjectDetailView } from './components/Modules/ProjectDetailView';
import { Button } from './components/UI/Button';
import { generateProjects, generatePeople } from './services/mockData';
import { Project, ViewMode, ZoomLevel, AppSettings, Person } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.Roadmap);
  const [projects, setProjects] = useState<Project[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  
  // Default Settings
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'dark',
    language: 'en-US',
    dateFormat: 'dd/MMM/yyyy',
    fiscalYearStart: '07',
    defaultZoom: ZoomLevel.Week,
    adoPat: '',
    adoOrg: '',
    userName: 'Portfolio Manager',
    email: 'manager@enterprise.com',
    autoSave: true,
    showArchived: false,
  });

  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(settings.defaultZoom);
  const [showArchivedOverride, setShowArchivedOverride] = useState<boolean | null>(null);
  const effectiveShowArchived = showArchivedOverride !== null ? showArchivedOverride : settings.showArchived;

  // Initialize Data
  useEffect(() => {
    const projData = generateProjects(15);
    const peopleData = generatePeople();
    setProjects(projData);
    setPeople(peopleData);
  }, []);

  // Apply Theme
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'light') {
      root.style.setProperty('--color-background', '#f8fafc');
      root.style.setProperty('--color-surface', '#ffffff');
      root.style.setProperty('--color-text', '#0f172a');
      root.style.setProperty('--color-muted', '#64748b');
      root.style.setProperty('--color-border', '#e2e8f0');
      root.style.setProperty('--color-secondary', '#cbd5e1');
    } else {
      root.style.setProperty('--color-primary', '#2563eb');
      root.style.setProperty('--color-secondary', '#475569');
      root.style.setProperty('--color-background', '#0f172a');
      root.style.setProperty('--color-surface', '#1e293b');
      root.style.setProperty('--color-text', '#f8fafc');
      root.style.setProperty('--color-muted', '#94a3b8');
      root.style.setProperty('--color-border', '#334155');
    }
  }, [settings.theme]);

  // Actions
  const handleToggleArchive = (id: string) => {
    setProjects(prev => prev.map(p => 
      p.id === id ? { ...p, isArchived: !p.isArchived } : p
    ));
  };

  const handleDeleteProject = (id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id));
  };

  const handleUpdateProject = (updated: Project) => {
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
  };

  // Person Actions
  const handleUpdatePerson = (updated: Person) => {
      setPeople(prev => prev.map(p => p.id === updated.id ? updated : p));
  };

  const handleAddPerson = (newPerson: Person) => {
      setPeople(prev => [...prev, newPerson]);
  };

  const handleDeletePerson = (id: string) => {
      setPeople(prev => prev.filter(p => p.id !== id));
  };

  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    setZoomLevel(newSettings.defaultZoom);
    if (newSettings.showArchived !== settings.showArchived) {
      setShowArchivedOverride(null);
    }
  };

  const handleResetData = () => {
    setProjects(generateProjects(15));
    setPeople(generatePeople());
    setSettings({
      theme: 'dark',
      language: 'en-US',
      dateFormat: 'dd/MMM/yyyy',
      fiscalYearStart: '07',
      defaultZoom: ZoomLevel.Week,
      adoPat: '',
      adoOrg: '',
      userName: 'Portfolio Manager',
      email: 'manager@enterprise.com',
      autoSave: true,
      showArchived: false,
    });
    setZoomLevel(ZoomLevel.Week);
    setShowArchivedOverride(null);
  };

  // Only for double-clicking gantt bars or clicking 'Edit' in coordinator
  const handleProjectSelect = (id: string) => {
      setSelectedProjectId(id);
  };

  const visibleProjects = projects.filter(p => effectiveShowArchived || !p.isArchived);

  // Toolbar for Gantt
  const GanttToolbar = (
    <div className="h-12 border-b border-border bg-surface flex items-center px-4 justify-between">
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted">Zoom:</span>
                {Object.values(ZoomLevel).map(lvl => (
                    <button
                        key={lvl}
                        onClick={() => setZoomLevel(lvl)}
                        className={`px-2 py-1 text-xs rounded border transition-colors ${
                            zoomLevel === lvl 
                            ? 'bg-primary text-white border-primary' 
                            : 'bg-transparent text-muted border-border hover:border-gray-500'
                        }`}
                    >
                        {lvl}
                    </button>
                ))}
            </div>
            <label className="flex items-center gap-2 text-sm text-muted cursor-pointer select-none hover:text-text">
                <input 
                    type="checkbox" 
                    checked={effectiveShowArchived} 
                    onChange={e => setShowArchivedOverride(e.target.checked)}
                    className="rounded border-border bg-background focus:ring-primary text-primary"
                />
                Show Archived
            </label>
        </div>
        <div className="flex items-center gap-2">
             <Button size="sm" variant="secondary" onClick={() => setProjects(generateProjects(15))}>
                Refresh Data
             </Button>
             <Button size="sm" variant="primary">
                + New Project
             </Button>
        </div>
    </div>
  );

  const renderContent = () => {
    switch (currentView) {
      case ViewMode.Roadmap:
        return (
            <>
                {GanttToolbar}
                <div className="flex-1 overflow-hidden relative">
                    <GanttView 
                        projects={visibleProjects} 
                        zoomLevel={zoomLevel} 
                        onProjectSelect={handleProjectSelect}
                        onUpdateProject={handleUpdateProject}
                    />
                    {/* Hint for user */}
                    <div className="absolute bottom-4 right-4 bg-surface border border-border p-2 rounded shadow text-xs text-muted opacity-75 pointer-events-none">
                        Tip: Double click project bar to view details. Drag tasks to move.
                    </div>
                </div>
            </>
        );
      case ViewMode.Coordinator:
        return (
          <div className="flex-1 overflow-auto custom-scrollbar">
            <CoordinatorView 
              projects={projects}
              onToggleArchive={handleToggleArchive}
              onDelete={handleDeleteProject}
            />
            {/* Add specific open details buttons in Coordinator later, for now rely on global click or enhance CoordinatorView */}
            <div className="p-4 text-center">
                 <span className="text-xs text-muted">Click a project name to view details</span>
                 <div className="mt-2 flex gap-2 justify-center">
                    {visibleProjects.slice(0, 5).map(p => (
                        <Button key={p.id} size="sm" variant="secondary" onClick={() => handleProjectSelect(p.id)}>
                            Edit {p.name.substring(0, 10)}...
                        </Button>
                    ))}
                 </div>
            </div>
          </div>
        );
      case ViewMode.Resources:
        return (
            <div className="flex-1 overflow-auto custom-scrollbar">
                <ResourcesView 
                    projects={visibleProjects} 
                    people={people}
                    onUpdatePerson={handleUpdatePerson}
                    onAddPerson={handleAddPerson}
                    onDeletePerson={handleDeletePerson}
                />
            </div>
        );
      case ViewMode.Reporting:
        return (
            <div className="flex-1 overflow-auto custom-scrollbar">
                <ReportingView projects={projects} />
            </div>
        );
      case ViewMode.Governance:
        return (
            <div className="flex-1 overflow-auto custom-scrollbar">
                <GovernanceView 
                    projects={visibleProjects} 
                />
            </div>
        );
      case ViewMode.Settings:
        return (
          <div className="flex-1 overflow-hidden bg-background">
            <SettingsView 
              settings={settings}
              onSave={handleSaveSettings}
              onResetApp={handleResetData}
            />
          </div>
        );
      default:
        return <div className="p-10 text-center text-muted">Module not found</div>;
    }
  };

  return (
    <MainLayout
      currentView={currentView}
      onViewChange={setCurrentView}
      sidebar={
        <div className="text-xs text-muted">
            <div className="mb-2 font-bold text-text">Quick Stats</div>
            <div className="flex justify-between mb-1"><span>Projects:</span> <span>{visibleProjects.length}</span></div>
            <div className="flex justify-between mb-1"><span>People:</span> <span>{people.length}</span></div>
        </div>
      }
      infoPane={<AssistantPanel projects={visibleProjects} />}
    >
      {renderContent()}

      {/* Project Detail Overlay */}
      {selectedProjectId && (
          <ProjectDetailView 
            project={projects.find(p => p.id === selectedProjectId)!}
            people={people}
            onClose={() => setSelectedProjectId(null)}
            onUpdateProject={handleUpdateProject}
          />
      )}
    </MainLayout>
  );
};

export default App;
