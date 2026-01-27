
import React, { useState, useEffect, useCallback } from 'react';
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
import { Project, ViewMode, ZoomLevel, AppSettings, Person, WorkItem } from './types';
import { addDays, startOfDay } from 'date-fns';

const STORAGE_KEY = 'roadmap_electron_state';

const App: React.FC = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.Roadmap);
  const [projects, setProjects] = useState<Project[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'dark',
    language: 'en-US',
    dateFormat: 'dd/MMM/yyyy',
    fiscalYearStart: '07',
    defaultZoom: ZoomLevel.Week,
    adoPat: '',
    adoOrg: '',
    gitToken: '',
    gitRepo: '',
    gitBranch: 'main',
    userName: 'Portfolio Manager',
    email: 'manager@enterprise.com',
    autoSave: true,
    showArchived: false,
  });

  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(settings.defaultZoom);
  const [showArchivedOverride, setShowArchivedOverride] = useState<boolean | null>(null);
  const effectiveShowArchived = showArchivedOverride !== null ? showArchivedOverride : settings.showArchived;

  // Persistence Load
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const rehydrateDate = (d: any) => d ? new Date(d) : new Date();
        const rehydratedProjects = parsed.projects.map((p: any) => ({
            ...p,
            startDate: rehydrateDate(p.startDate),
            endDate: rehydrateDate(p.endDate),
            tasks: (p.tasks || []).map((t: any) => ({
                ...t,
                startDate: rehydrateDate(t.startDate),
                endDate: rehydrateDate(t.endDate)
            }))
        }));
        setProjects(rehydratedProjects);
        setPeople(parsed.people || generatePeople());
        setSettings(parsed.settings || settings);
        setZoomLevel(parsed.settings?.defaultZoom || ZoomLevel.Week);
      } catch (e) {
        console.error("Failed to rehydrate", e);
        setProjects(generateProjects(15));
        setPeople(generatePeople());
      }
    } else {
      setProjects(generateProjects(15));
      setPeople(generatePeople());
    }
    setIsLoaded(true);
  }, []);

  // Persistence Save
  useEffect(() => {
    if (isLoaded && settings.autoSave) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            projects,
            people,
            settings
        }));
    }
  }, [projects, people, settings, isLoaded]);

  // Apply Theme
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'light') {
      root.style.setProperty('--color-background', '#f1f5f9');
      root.style.setProperty('--color-surface', '#ffffff');
      root.style.setProperty('--color-text', '#0f172a');
      root.style.setProperty('--color-muted', '#64748b');
      root.style.setProperty('--color-border', '#e2e880');
      root.style.setProperty('--color-secondary', '#94a3b8');
      root.style.setProperty('--color-primary', '#2563eb');
    } else {
      root.style.setProperty('--color-primary', '#3b82f6');
      root.style.setProperty('--color-secondary', '#64748b');
      root.style.setProperty('--color-background', '#0f172a');
      root.style.setProperty('--color-surface', '#1e293b');
      root.style.setProperty('--color-text', '#f1f5f9');
      root.style.setProperty('--color-muted', '#94a3b8');
      root.style.setProperty('--color-border', '#334155');
    }
  }, [settings.theme]);

  // Actions
  const handleToggleArchive = useCallback((id: string) => {
    setProjects(prev => prev.map(p => 
      p.id === id ? { ...p, isArchived: !p.isArchived } : p
    ));
  }, []);

  const handleDeleteProject = useCallback((id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id));
    if (selectedProjectId === id) setSelectedProjectId(null);
  }, [selectedProjectId]);

  const handleUpdateProject = useCallback((updated: Project) => {
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
  }, []);

  const handleImportProjects = useCallback((newProjects: Project[]) => {
      setProjects(prev => [...newProjects, ...prev]);
  }, []);

  const handleImportPeople = useCallback((newPeople: Person[]) => {
      setPeople(prev => [...newPeople, ...prev]);
  }, []);

  const handleCreateProject = () => {
    const newId = `proj-${Date.now()}`;
    const newProj: Project = {
      id: newId,
      name: 'New Strategic Initiative',
      status: 'Planned',
      startDate: startOfDay(new Date()),
      endDate: startOfDay(addDays(new Date(), 90)),
      budget: 150000,
      spent: 0,
      tasks: [],
      owner: settings.userName || 'Portfolio Manager',
      health: 100,
      isArchived: false,
      allocations: [],
      workItems: [],
      description: 'Define your strategic objective and roadmap here.'
    };
    setProjects(prev => [newProj, ...prev]);
    setSelectedProjectId(newId);
  };

  const handleUpdatePerson = useCallback((updated: Person) => {
      setPeople(prev => prev.map(p => p.id === updated.id ? updated : p));
  }, []);

  const handleAddPerson = useCallback((newPerson: Person) => {
      setPeople(prev => [...prev, newPerson]);
  }, []);

  const handleDeletePerson = useCallback((id: string) => {
      setPeople(prev => prev.filter(p => p.id !== id));
  }, []);

  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    setZoomLevel(newSettings.defaultZoom);
    setShowArchivedOverride(null);
  };

  const handleResetData = () => {
    if (confirm("Reset everything?")) {
        localStorage.removeItem(STORAGE_KEY);
        setProjects(generateProjects(15));
        setPeople(generatePeople());
    }
  };

  const handleProjectSelect = (id: string) => {
    setSelectedProjectId(id);
  };

  const visibleProjects = projects.filter(p => effectiveShowArchived || !p.isArchived);
  const selectedProject = selectedProjectId ? projects.find(p => p.id === selectedProjectId) : null;

  const renderContent = () => {
    if (!isLoaded) return <div className="flex-1 flex items-center justify-center text-muted">Initializing Portfolio...</div>;

    switch (currentView) {
      case ViewMode.Roadmap:
        return (
            <>
                <div className="h-12 border-b border-border bg-surface flex items-center px-4 justify-between sticky top-0 z-30 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="flex bg-background/50 rounded-lg p-0.5 border border-border">
                            {Object.values(ZoomLevel).map(lvl => (
                                <button
                                    key={lvl}
                                    onClick={() => setZoomLevel(lvl)}
                                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${
                                        zoomLevel === lvl 
                                        ? 'bg-primary text-white shadow-lg' 
                                        : 'text-muted hover:text-text'
                                    }`}
                                >
                                    {lvl}
                                </button>
                            ))}
                        </div>
                        <label className="flex items-center gap-2 text-xs font-semibold text-muted cursor-pointer hover:text-text transition-colors">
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
                        <Button size="sm" variant="secondary" onClick={() => setProjects(generateProjects(15))}>Reset Demo</Button>
                        <Button size="sm" variant="primary" icon="+" onClick={handleCreateProject}>New Initiative</Button>
                    </div>
                </div>
                <div className="flex-1 overflow-hidden relative">
                    <GanttView 
                        projects={visibleProjects} 
                        zoomLevel={zoomLevel} 
                        onProjectSelect={handleProjectSelect}
                        onUpdateProject={handleUpdateProject}
                    />
                </div>
            </>
        );
      case ViewMode.Coordinator:
        return (
          <CoordinatorView 
            projects={projects} 
            onToggleArchive={handleToggleArchive} 
            onDelete={handleDeleteProject}
            onOpenProject={handleProjectSelect}
          />
        );
      case ViewMode.Resources:
        return <ResourcesView projects={visibleProjects} people={people} onUpdatePerson={handleUpdatePerson} onAddPerson={handleAddPerson} onDeletePerson={handleDeletePerson} />;
      case ViewMode.Reporting:
        return <ReportingView projects={projects} />;
      case ViewMode.Governance:
        return <GovernanceView projects={visibleProjects} />;
      case ViewMode.Settings:
        return (
            <SettingsView 
                settings={settings} 
                onSave={handleSaveSettings} 
                onResetApp={handleResetData}
                onImportProjects={handleImportProjects}
                onImportPeople={handleImportPeople}
            />
        );
      default:
        return <div className="p-10 text-center text-muted">Module Under Construction</div>;
    }
  };

  return (
    <MainLayout
      currentView={currentView}
      onViewChange={setCurrentView}
      sidebar={
        <div className="space-y-4">
            <div className="bg-background/40 p-3 rounded-lg border border-border">
                <div className="text-[10px] font-bold text-muted uppercase tracking-widest mb-2">Portfolio Health</div>
                <div className="flex items-end gap-2">
                    <div className="text-2xl font-bold text-success">
                        {Math.round(projects.reduce((acc, p) => acc + p.health, 0) / (projects.length || 1))}%
                    </div>
                    <div className="text-[10px] text-muted mb-1">AGGREGATE</div>
                </div>
                <div className="mt-2 h-1 w-full bg-border rounded-full overflow-hidden">
                    <div className="h-full bg-success" style={{ width: `${Math.round(projects.reduce((acc, p) => acc + p.health, 0) / (projects.length || 1))}%` }}></div>
                </div>
            </div>
            <div className="px-1 space-y-2">
                <div className="flex justify-between text-[10px] text-muted font-bold uppercase"><span>Inventory</span></div>
                <div className="flex justify-between text-xs"><span>Projects</span> <span className="font-mono">{projects.length}</span></div>
                <div className="flex justify-between text-xs"><span>FTEs</span> <span className="font-mono">{people.length}</span></div>
            </div>
        </div>
      }
      infoPane={<AssistantPanel projects={visibleProjects} />}
    >
      {renderContent()}

      {selectedProject && (
          <ProjectDetailView 
            project={selectedProject}
            people={people}
            onClose={() => setSelectedProjectId(null)}
            onUpdateProject={handleUpdateProject}
          />
      )}
    </MainLayout>
  );
};

export default App;
