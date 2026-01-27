
import React, { useState, useEffect, useCallback } from 'react';
import { Project, WorkItem, Person, WorkItemType, Task, ResourceAllocation } from '../../types';
import { Button } from '../UI/Button';
import { generateWorkBreakdown } from '../../services/geminiService';
import { format, isValid, parseISO } from 'date-fns';

interface ProjectDetailViewProps {
  project: Project;
  people: Person[];
  onClose: () => void;
  onUpdateProject: (updated: Project) => void;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({ project, people, onClose, onUpdateProject }) => {
  const [activeTab, setActiveTab] = useState<'Overview' | 'Work' | 'Team'>('Overview');
  
  const [overviewForm, setOverviewForm] = useState<Project>(project);
  const [isOverviewDirty, setIsOverviewDirty] = useState(false);
  
  const [tasksForm, setTasksForm] = useState<Task[]>(project.tasks || []);
  const [workItemsForm, setWorkItemsForm] = useState<WorkItem[]>(project.workItems || []);
  const [allocationsForm, setAllocationsForm] = useState<ResourceAllocation[]>(project.allocations || []);
  const [isWorkDirty, setIsWorkDirty] = useState(false);
  const [isTeamDirty, setIsTeamDirty] = useState(false);

  useEffect(() => {
    setOverviewForm(project);
    setTasksForm(project.tasks || []);
    setWorkItemsForm(project.workItems || []);
    setAllocationsForm(project.allocations || []);
    setIsOverviewDirty(false);
    setIsWorkDirty(false);
    setIsTeamDirty(false);
  }, [project]);

  const handleOverviewChange = (field: keyof Project, value: any) => {
    setOverviewForm(prev => ({ ...prev, [field]: value }));
    setIsOverviewDirty(true);
  };

  const handleSaveOverview = () => {
    onUpdateProject(overviewForm);
    setIsOverviewDirty(false);
  };

  const handleTaskChange = (taskId: string, field: keyof Task, value: any) => {
    setTasksForm(prev => prev.map(t => t.id === taskId ? { ...t, [field]: value } : t));
    setIsWorkDirty(true);
  };

  const updateWorkItemInList = useCallback((items: WorkItem[], id: string, updates: Partial<WorkItem>): WorkItem[] => {
    return items.map(item => {
      if (item.id === id) return { ...item, ...updates };
      if (item.children) return { ...item, children: updateWorkItemInList(item.children, id, updates) };
      return item;
    });
  }, []);

  const handleWorkItemChange = (itemId: string, updates: Partial<WorkItem>) => {
    setWorkItemsForm(prev => updateWorkItemInList(prev, itemId, updates));
    setIsWorkDirty(true);
  };

  const handleSaveWork = () => {
    onUpdateProject({ ...project, tasks: tasksForm, workItems: workItemsForm });
    setIsWorkDirty(false);
  };

  const handleSaveTeam = () => {
    onUpdateProject({ ...project, allocations: allocationsForm });
    setIsTeamDirty(false);
  };

  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEpicModalOpen, setIsEpicModalOpen] = useState(false);
  const [isAddResourceModalOpen, setIsAddResourceModalOpen] = useState(false);
  const [epicTitle, setEpicTitle] = useState('');

  const safeFormat = (date: Date | number | string, formatStr: string) => {
    const d = new Date(date);
    if (!isValid(d)) return '';
    return format(d, formatStr);
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedItemIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedItemIds(newSet);
  };

  const handleAIGenerateWBS = async () => {
    setIsGenerating(true);
    try {
      const generated = await generateWorkBreakdown(project.description || project.name);
      setWorkItemsForm(generated);
      setIsWorkDirty(true);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAllocationChange = (personId: string, updates: Partial<ResourceAllocation>) => {
    setAllocationsForm(prev => prev.map(a => a.personId === personId ? { ...a, ...updates } : a));
    setIsTeamDirty(true);
  };

  const handleRemoveAllocation = (personId: string) => {
    setAllocationsForm(prev => prev.filter(a => a.personId !== personId));
    setIsTeamDirty(true);
  };

  const handleAddResource = (personId: string) => {
    const newAlloc: ResourceAllocation = {
      personId,
      projectId: project.id,
      percentage: 100,
      type: 'OPEX',
      startDate: project.startDate,
      endDate: project.endDate
    };
    setAllocationsForm(prev => [...prev, newAlloc]);
    setIsTeamDirty(true);
    setIsAddResourceModalOpen(false);
  };

  const renderWorkItem = (item: WorkItem, level: number = 0) => {
    const paddingLeft = level * 20 + 12;
    const isSelected = selectedItemIds.has(item.id);
    const typeColors: Record<string, string> = {
      'Epic': 'text-orange-400',
      'Feature': 'text-purple-400',
      'User Story': 'text-blue-400',
      'Bug': 'text-red-400'
    };

    return (
      <div key={item.id}>
        <div className={`flex items-center border-b border-border group text-sm py-1.5 transition-colors ${isSelected ? 'bg-primary/10 hover:bg-primary/15' : 'hover:bg-surface/50'}`}>
          <div className="pl-4 pr-2">
            <input 
              type="checkbox" checked={isSelected}
              onChange={() => toggleSelection(item.id)}
              className="rounded border-border bg-surface text-primary w-4 h-4 cursor-pointer"
            />
          </div>
          <div style={{ paddingLeft: `${paddingLeft}px` }} className="flex-1 flex items-center gap-2">
            <span className={`text-[9px] font-mono opacity-40 uppercase w-4`}>{item.type[0]}</span>
            <input 
              className={`flex-1 bg-transparent border-transparent hover:border-border/50 focus:border-primary focus:bg-background/50 rounded px-1.5 py-0.5 outline-none font-medium ${typeColors[item.type] || 'text-text'} transition-all`}
              value={item.title}
              onChange={(e) => handleWorkItemChange(item.id, { title: e.target.value })}
            />
          </div>
          <div className="px-4 w-32">
            <select 
              value={item.state}
              onChange={(e) => handleWorkItemChange(item.id, { state: e.target.value as any })}
              className={`w-full bg-transparent border-transparent hover:border-border/50 rounded px-1 text-xs focus:bg-background outline-none ${
                item.state === 'Active' ? 'text-blue-300' :
                item.state === 'Closed' ? 'text-green-300' : 'text-muted'
              }`}
            >
              <option value="New">New</option>
              <option value="Active">Active</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>
        {item.children?.map(child => renderWorkItem(child, level + 1))}
      </div>
    );
  };

  const renderWorkTab = () => (
    <div className="h-full flex flex-col relative bg-background">
      <div className="p-4 bg-surface border-b border-border flex justify-between items-center shadow-sm z-10">
        <div>
          <h3 className="font-bold text-lg">Initiative Execution</h3>
          <p className="text-xs text-muted">Directly edit phases and backlog items below.</p>
        </div>
        <div className="flex gap-2">
          {isWorkDirty && (
            <Button size="sm" variant="primary" className="shadow-lg shadow-primary/20" onClick={handleSaveWork}>
              Save All Changes
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => setIsEpicModalOpen(true)}>+ New Epic</Button>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-10">
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <span className="text-xl">📅</span>
            <h4 className="font-bold text-text uppercase tracking-wider text-xs">Gantt Schedule (Phases)</h4>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {tasksForm.map((task: Task) => (
              <div key={task.id} className="bg-surface border border-border p-4 rounded-xl flex items-center justify-between group hover:border-primary/50 transition-all shadow-sm">
                <div className="flex items-center gap-6 flex-1">
                  <div className={`w-2 h-12 rounded-full ${task.percentComplete === 100 ? 'bg-success' : 'bg-primary shadow-[0_0_10px_rgba(37,99,235,0.3)]'}`}></div>
                  <div className="flex-1 space-y-2">
                    <input 
                      className="w-full bg-background border border-border/40 hover:border-primary/50 focus:border-primary focus:bg-background rounded-lg px-3 py-1.5 outline-none font-bold text-base text-text transition-all"
                      value={task.name}
                      onChange={(e) => handleTaskChange(task.id, 'name', e.target.value)}
                    />
                    <div className="flex gap-6 items-center px-1">
                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] text-muted uppercase font-black tracking-tighter">Start Date</label>
                        <div className="relative group/date">
                             <input 
                                type="date"
                                value={safeFormat(task.startDate, 'yyyy-MM-dd')}
                                onChange={(e) => handleTaskChange(task.id, 'startDate', new Date(e.target.value))}
                                className="bg-background border border-border rounded-md px-2 py-1 text-xs text-primary font-mono outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer"
                             />
                             <span className="absolute right-2 top-1.5 pointer-events-none text-muted opacity-40 group-hover/date:opacity-100 transition-opacity">📅</span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] text-muted uppercase font-black tracking-tighter">End Date</label>
                        <div className="relative group/date">
                             <input 
                                type="date"
                                value={safeFormat(task.endDate, 'yyyy-MM-dd')}
                                onChange={(e) => handleTaskChange(task.id, 'endDate', new Date(e.target.value))}
                                className="bg-background border border-border rounded-md px-2 py-1 text-xs text-primary font-mono outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer"
                             />
                             <span className="absolute right-2 top-1.5 pointer-events-none text-muted opacity-40 group-hover/date:opacity-100 transition-opacity">📅</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="w-56 px-6 flex flex-col items-end gap-2 border-l border-border/50 ml-6">
                   <div className="flex items-center gap-3 w-full">
                      <input 
                        type="range" min="0" max="100" step="5"
                        value={task.percentComplete}
                        onChange={(e) => handleTaskChange(task.id, 'percentComplete', parseInt(e.target.value))}
                        className="flex-1 h-1.5 accent-primary bg-background rounded-full appearance-none cursor-pointer"
                      />
                      <span className="text-sm font-black text-primary w-10 text-right">{task.percentComplete}%</span>
                   </div>
                   <span className="text-[10px] text-muted font-black uppercase tracking-widest opacity-60">Completion Status</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 pb-20">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <div className="flex items-center gap-2">
              <span className="text-xl">📋</span>
              <h4 className="font-bold text-text uppercase tracking-wider text-xs">Project Backlog (Work Items)</h4>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
            <div className="border-b border-border bg-background/40 flex text-[10px] font-bold text-muted uppercase py-2.5 sticky top-0 z-10">
              <div className="w-10 text-center">✔</div>
              <div className="flex-1 px-4">Title</div>
              <div className="w-32 px-4">State</div>
            </div>
            {workItemsForm.length > 0 ? workItemsForm.map(item => renderWorkItem(item)) : (
              <div className="p-16 text-center bg-background/10">
                <Button variant="primary" size="lg" onClick={handleAIGenerateWBS} disabled={isGenerating}>
                  {isGenerating ? 'Architecting...' : 'Build Roadmap with AI'}
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );

  const renderOverview = () => (
    <div className="p-8 max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-8">
      <div className="md:col-span-8 space-y-8">
        <div className="space-y-2">
          <label className="text-xs font-bold text-primary uppercase tracking-wider">Project Name</label>
          <input 
            type="text" value={overviewForm.name}
            onChange={(e) => handleOverviewChange('name', e.target.value)}
            className="w-full bg-background border border-border rounded-lg p-3 text-2xl font-bold text-text focus:border-primary outline-none"
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold text-muted uppercase tracking-wider">Description</label>
          <textarea 
            value={overviewForm.description}
            onChange={(e) => handleOverviewChange('description', e.target.value)}
            rows={8}
            className="w-full bg-surface border border-border rounded-xl p-5 text-base text-gray-300 leading-relaxed focus:border-primary outline-none resize-none"
          />
        </div>
      </div>
      
      <div className="md:col-span-4 space-y-6">
        <div className="p-6 bg-surface rounded-2xl border border-border shadow-xl">
          <h4 className="font-bold text-xs text-muted uppercase tracking-widest mb-6 border-b border-border pb-2">Governance & Status</h4>
          <div className="space-y-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] text-muted uppercase font-bold">Health Score ({overviewForm.health}%)</label>
              <input 
                type="range" min="0" max="100" value={overviewForm.health}
                onChange={(e) => handleOverviewChange('health', parseInt(e.target.value))}
                className="flex-1 h-2 accent-primary bg-background rounded-full appearance-none cursor-pointer"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] text-muted uppercase font-bold">Execution Status</label>
              <select 
                value={overviewForm.status}
                onChange={(e) => handleOverviewChange('status', e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm text-text focus:border-primary outline-none"
              >
                <option value="Planned">Planned</option>
                <option value="Active">Active</option>
                <option value="At Risk">At Risk</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>
        </div>

        {isOverviewDirty && (
          <div className="p-5 bg-primary/10 border border-primary/30 rounded-2xl animate-fade-in shadow-2xl shadow-primary/10">
            <Button variant="primary" className="w-full py-3" onClick={handleSaveOverview}>Confirm Overview Changes</Button>
          </div>
        )}
      </div>
    </div>
  );

  const renderTeamTab = () => (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 bg-surface border-b border-border flex justify-between items-center shadow-sm z-10">
        <div>
          <h3 className="font-bold text-lg">Initiative Team</h3>
          <p className="text-xs text-muted">Manage assigned resources and their project effort.</p>
        </div>
        <div className="flex gap-2">
          {isTeamDirty && (
            <Button size="sm" variant="primary" className="shadow-lg shadow-primary/20" onClick={handleSaveTeam}>
              Save Team Configuration
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => setIsAddResourceModalOpen(true)}>+ Add Team Member</Button>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar p-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {allocationsForm.map((alloc, idx) => {
              const person = people.find(p => p.id === alloc.personId);
              if (!person) return null;
              return (
                <div key={idx} className="bg-surface border border-border rounded-2xl p-6 shadow-sm group hover:border-primary/50 transition-all relative">
                  <button 
                    onClick={() => handleRemoveAllocation(person.id)}
                    className="absolute top-4 right-4 text-muted hover:text-danger opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove Member"
                  >
                    ✕
                  </button>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-primary font-black text-sm">
                      {person.avatarInitials}
                    </div>
                    <div>
                      <h4 className="font-bold text-text leading-tight">{person.name}</h4>
                      <p className="text-[10px] text-muted uppercase font-black tracking-widest">{person.role}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] text-muted uppercase font-bold tracking-tighter">Allocation Effort</label>
                        <span className="text-sm font-black text-primary">{alloc.percentage}%</span>
                      </div>
                      <input 
                        type="range" min="0" max="100" step="10"
                        value={alloc.percentage}
                        onChange={(e) => handleAllocationChange(person.id, { percentage: parseInt(e.target.value) })}
                        className="w-full h-1.5 accent-primary bg-background rounded-full appearance-none cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-border/40">
                      <label className="text-[10px] text-muted uppercase font-bold tracking-tighter">Financial Type</label>
                      <div className="flex bg-background rounded-lg p-0.5 border border-border">
                        <button 
                          onClick={() => handleAllocationChange(person.id, { type: 'CAPEX' })}
                          className={`px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-md transition-all ${
                            alloc.type === 'CAPEX' ? 'bg-primary text-white shadow-md' : 'text-muted hover:text-text'
                          }`}
                        >
                          CAPEX
                        </button>
                        <button 
                          onClick={() => handleAllocationChange(person.id, { type: 'OPEX' })}
                          className={`px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-md transition-all ${
                            alloc.type === 'OPEX' ? 'bg-primary text-white shadow-md' : 'text-muted hover:text-text'
                          }`}
                        >
                          OPEX
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            
            {allocationsForm.length === 0 && (
              <div className="col-span-full py-24 text-center border-2 border-dashed border-border rounded-3xl bg-surface/30">
                <span className="text-4xl mb-4 block">🤝</span>
                <p className="text-muted font-bold">No resources assigned to this initiative.</p>
                <Button variant="ghost" className="mt-4" onClick={() => setIsAddResourceModalOpen(true)}>Assemble Your Team</Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isAddResourceModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-8 animate-fade-in">
          <div className="bg-surface border border-border rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[80vh]">
            <div className="p-8 border-b border-border flex justify-between items-center">
              <h3 className="text-2xl font-black">Assign Project Resource</h3>
              <button onClick={() => setIsAddResourceModalOpen(false)} className="text-muted hover:text-text text-xl">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
              {people
                .filter(p => !allocationsForm.some(a => a.personId === p.id))
                .map(person => (
                  <div 
                    key={person.id} 
                    className="flex items-center justify-between p-4 bg-background/50 hover:bg-primary/10 border border-border rounded-2xl group transition-all cursor-pointer"
                    onClick={() => handleAddResource(person.id)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center text-muted font-bold text-xs group-hover:border-primary group-hover:text-primary transition-colors">
                        {person.avatarInitials}
                      </div>
                      <div>
                        <div className="font-bold text-text group-hover:text-primary transition-colors">{person.name}</div>
                        <div className="text-[10px] text-muted font-bold uppercase tracking-widest">{person.role} • {person.department}</div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100">+ Assign</Button>
                  </div>
                ))
              }
              {people.filter(p => !allocationsForm.some(a => a.personId === p.id)).length === 0 && (
                <div className="p-12 text-center text-muted italic">All available resources are already assigned.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col animate-scale-in">
      <div className="h-16 border-b border-border flex items-center justify-between px-6 bg-surface flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-primary/10 border border-primary/30 rounded-xl flex items-center justify-center text-primary font-black text-xl shadow-inner">
            {project.name.charAt(0)}
          </div>
          <div>
            <h2 className="font-bold text-xl leading-tight tracking-tight">{project.name}</h2>
            <div className="text-[10px] text-muted font-black uppercase tracking-widest flex items-center gap-2">Control Center</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
           <Button variant="ghost" onClick={onClose} className="hover:bg-white/5 border border-transparent hover:border-border px-4">✕ Exit</Button>
        </div>
      </div>

      <div className="border-b border-border bg-surface/30 px-8 flex-shrink-0">
        <div className="flex gap-10">
          {(['Overview', 'Work', 'Team'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-4 text-sm font-bold uppercase tracking-widest border-b-4 transition-all ${
                activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text hover:border-border'
              }`}
            >
              {tab === 'Team' ? 'Initiative Team' : (tab === 'Work' ? 'Work & Schedule' : tab)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden bg-background">
        {activeTab === 'Overview' && <div className="h-full overflow-y-auto custom-scrollbar">{renderOverview()}</div>}
        {activeTab === 'Work' && renderWorkTab()}
        {activeTab === 'Team' && renderTeamTab()}
      </div>

      {isEpicModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-md flex items-center justify-center p-8 animate-fade-in">
          <div className="bg-surface border border-border rounded-3xl shadow-2xl w-full max-w-xl flex flex-col p-8">
            <h3 className="text-xl font-bold mb-6">Create Strategic Epic</h3>
            <div className="space-y-4">
                <input 
                    type="text" value={epicTitle} onChange={e => setEpicTitle(e.target.value)} 
                    className="w-full bg-background border border-border rounded-xl p-4 text-text outline-none" 
                    placeholder="Epic Title..." 
                />
            </div>
            <div className="flex justify-end gap-3 mt-8">
              <Button variant="ghost" onClick={() => setIsEpicModalOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                const newEpic: WorkItem = {
                  id: `ep-${Date.now()}`, title: epicTitle, type: 'Epic', state: 'New', children: []
                };
                setWorkItemsForm(prev => [...prev, newEpic]);
                setIsWorkDirty(true);
                setIsEpicModalOpen(false);
              }}>Create</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
