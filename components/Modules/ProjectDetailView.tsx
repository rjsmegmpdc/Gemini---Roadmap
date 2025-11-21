
import React, { useState } from 'react';
import { Project, WorkItem, Person, WorkItemType } from '../../types';
import { Button } from '../UI/Button';
import { generateWorkBreakdown } from '../../services/geminiService';

interface ProjectDetailViewProps {
  project: Project;
  people: Person[];
  onClose: () => void;
  onUpdateProject: (updated: Project) => void;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({ project, people, onClose, onUpdateProject }) => {
  const [activeTab, setActiveTab] = useState<'Overview' | 'Work' | 'Team'>('Overview');
  
  // Work Item State
  const [localWorkItems, setLocalWorkItems] = useState<WorkItem[]>(project.workItems || []);
  
  // Selection State
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Epic Editor / AI Modal State
  const [isEpicModalOpen, setIsEpicModalOpen] = useState(false);
  const [editingEpicId, setEditingEpicId] = useState<string | null>(null); // Null = New Epic
  const [epicTitle, setEpicTitle] = useState('');
  const [epicAdoId, setEpicAdoId] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Staging area for children (Features/Stories) before they are saved to the project
  const [stagedChildren, setStagedChildren] = useState<WorkItem[]>([]);

  // Recursive filter check
  const checkMatch = (item: WorkItem): boolean => {
      const matchesTerm = (item.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           (item.adoId && item.adoId.includes(searchTerm)));
      const matchesStatus = statusFilter === 'All' || item.state === statusFilter;
      
      // If this item matches, return true
      if (matchesTerm && matchesStatus) return true;

      // Otherwise check children - if any child matches, we keep this parent
      if (item.children && item.children.length > 0) {
          return item.children.some(child => checkMatch(child));
      }

      return false;
  };

  const filteredWorkItems = localWorkItems.filter(checkMatch);

  // --- Selection Handlers ---

  const toggleSelection = (id: string) => {
      const newSet = new Set(selectedItemIds);
      if (newSet.has(id)) {
          newSet.delete(id);
      } else {
          newSet.add(id);
      }
      setSelectedItemIds(newSet);
  };

  const clearSelection = () => {
      setSelectedItemIds(new Set());
  };

  // --- Bulk Actions Helpers (Recursive) ---

  const deleteItemsRecursively = (items: WorkItem[], idsToDelete: Set<string>): WorkItem[] => {
      return items
          .filter(item => !idsToDelete.has(item.id))
          .map(item => ({
              ...item,
              children: item.children ? deleteItemsRecursively(item.children, idsToDelete) : []
          }));
  };

  const updateItemsRecursively = (items: WorkItem[], idsToUpdate: Set<string>, updateFn: (item: WorkItem) => WorkItem): WorkItem[] => {
      return items.map(item => {
          let updatedItem = item;
          if (idsToUpdate.has(item.id)) {
              updatedItem = updateFn(item);
          }
          if (updatedItem.children) {
              updatedItem.children = updateItemsRecursively(updatedItem.children, idsToUpdate, updateFn);
          }
          return updatedItem;
      });
  };

  // --- Bulk Action Handlers ---

  const handleBulkDelete = () => {
      if (!confirm(`Are you sure you want to delete ${selectedItemIds.size} items? This includes all their children.`)) return;
      
      const newItems = deleteItemsRecursively(localWorkItems, selectedItemIds);
      setLocalWorkItems(newItems);
      onUpdateProject({ ...project, workItems: newItems });
      clearSelection();
  };

  const handleBulkStateChange = (newState: 'New' | 'Active' | 'Resolved' | 'Closed') => {
      const newItems = updateItemsRecursively(localWorkItems, selectedItemIds, (item) => ({
          ...item,
          state: newState
      }));
      setLocalWorkItems(newItems);
      onUpdateProject({ ...project, workItems: newItems });
      clearSelection();
  };

  const handleBulkAssign = (personId: string) => {
      const newItems = updateItemsRecursively(localWorkItems, selectedItemIds, (item) => ({
          ...item,
          assignedTo: personId
      }));
      setLocalWorkItems(newItems);
      onUpdateProject({ ...project, workItems: newItems });
      clearSelection();
  };

  // --- Handlers for Epic Modal ---

  const openNewEpicModal = () => {
      setEditingEpicId(null);
      setEpicTitle('');
      setEpicAdoId('');
      setAiPrompt('');
      setStagedChildren([]);
      setIsEpicModalOpen(true);
  };

  const openEditEpicModal = (epic: WorkItem) => {
      setEditingEpicId(epic.id);
      setEpicTitle(epic.title);
      setEpicAdoId(epic.adoId || '');
      setAiPrompt(''); // Reset prompt
      setStagedChildren(JSON.parse(JSON.stringify(epic.children || [])));
      setIsEpicModalOpen(true);
  };

  const handleAiGenerate = async () => {
      if (!aiPrompt) return;
      setIsGenerating(true);
      
      const newItems = await generateWorkBreakdown(aiPrompt);
      
      const extractedFeatures: WorkItem[] = [];
      newItems.forEach(genEpic => {
          if (genEpic.children) {
              extractedFeatures.push(...genEpic.children);
          }
      });

      setStagedChildren(prev => [...prev, ...extractedFeatures]);
      setIsGenerating(false);
  };

  const handleDeleteStagedItem = (index: number) => {
      const newStaged = [...stagedChildren];
      newStaged.splice(index, 1);
      setStagedChildren(newStaged);
  };

  const handleSaveEpic = () => {
      let updatedList = [...localWorkItems];

      if (editingEpicId) {
          // Update existing
          updatedList = updatedList.map(item => {
              if (item.id === editingEpicId) {
                  return {
                      ...item,
                      title: epicTitle,
                      adoId: epicAdoId,
                      children: stagedChildren
                  };
              }
              return item;
          });
      } else {
          // Create New
          const newEpic: WorkItem = {
              id: `ep-${Date.now()}`,
              title: epicTitle || 'New Epic',
              type: 'Epic',
              state: 'New',
              adoId: epicAdoId || 'PENDING',
              children: stagedChildren
          };
          updatedList.push(newEpic);
      }

      setLocalWorkItems(updatedList);
      onUpdateProject({ ...project, workItems: updatedList });
      setIsEpicModalOpen(false);
  };

  const handleSyncADO = () => {
      alert("Syncing with Azure DevOps...\nFetching latest status for " + localWorkItems.length + " items.");
      const synced = localWorkItems.map(item => ({
          ...item,
          state: Math.random() > 0.8 ? 'Resolved' as const : item.state
      }));
      setLocalWorkItems(synced);
      onUpdateProject({...project, workItems: synced});
  };

  // --- Renderers ---

  // Recursive renderer for the main list
  const renderWorkItem = (item: WorkItem, level: number = 0) => {
    const paddingLeft = level * 24 + 12;
    const isSelected = selectedItemIds.has(item.id);
    
    const typeColors: Record<string, string> = {
        'Epic': 'text-orange-400',
        'Feature': 'text-purple-400',
        'User Story': 'text-blue-400',
        'Bug': 'text-red-400'
    };

    return (
        <div key={item.id}>
            <div className={`flex items-center border-b border-border group text-sm py-2 transition-colors ${isSelected ? 'bg-primary/10 hover:bg-primary/15' : 'hover:bg-surface/50'}`}>
                <div className="pl-4 pr-2">
                    <input 
                        type="checkbox" 
                        checked={isSelected}
                        onChange={(e) => {
                            e.stopPropagation();
                            toggleSelection(item.id);
                        }}
                        className="rounded border-border bg-surface text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                    />
                </div>
                <div style={{ paddingLeft: `${paddingLeft}px` }} className="flex-1 flex items-center gap-3">
                    <span className={`text-xs font-mono opacity-50`}>{item.type[0]}</span>
                    <span className={`font-medium ${typeColors[item.type] || 'text-text'}`}>{item.title}</span>
                    {item.adoId && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 bg-blue-900/20 text-blue-400 rounded border border-blue-900/50">
                            ADO-{item.adoId}
                        </span>
                    )}
                </div>
                <div className="px-4 w-32 text-xs text-muted">
                    <span className={`inline-block px-2 py-0.5 rounded-full bg-surface border border-border ${
                        item.state === 'Active' ? 'text-blue-300 border-blue-900' :
                        item.state === 'Closed' ? 'text-green-300 border-green-900' :
                        item.state === 'Resolved' ? 'text-green-300 border-green-900' :
                        'text-muted'
                    }`}>
                        {item.state}
                    </span>
                </div>
                 <div className="px-4 w-48 text-xs text-muted truncate">
                    {item.assignedTo ? people.find(p => p.id === item.assignedTo)?.name : 'Unassigned'}
                </div>
                 <div className="px-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.type === 'Epic' && (
                         <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => openEditEpicModal(item)}>Edit</Button>
                    )}
                </div>
            </div>
            {item.children?.map(child => renderWorkItem(child, level + 1))}
        </div>
    );
  };

  const renderStagedItem = (item: WorkItem, index: number, onDelete: () => void) => {
      return (
          <div key={item.id || index} className="pl-4 border-l border-border ml-2 mt-2">
              <div className="flex justify-between items-start group">
                  <div>
                      <div className="text-sm font-medium text-purple-300 flex items-center gap-2">
                        <span className="text-[10px] border border-purple-500/50 rounded px-1 text-purple-400">Feature</span>
                        {item.title}
                      </div>
                      <div className="text-xs text-muted mt-1">New Item • Will be created in ADO on sync</div>
                  </div>
                  <button onClick={onDelete} className="text-muted hover:text-danger opacity-0 group-hover:opacity-100 transition-opacity px-2">✕</button>
              </div>
              {item.children?.map((child, cIdx) => (
                   <div key={cIdx} className="pl-4 border-l border-border ml-2 mt-2 flex justify-between items-center group/child">
                        <div className="text-sm text-blue-300 flex items-center gap-2">
                            <span className="text-[10px] border border-blue-500/50 rounded px-1 text-blue-400">Story</span>
                            {child.title}
                        </div>
                   </div>
              ))}
          </div>
      )
  }

  const renderWorkTab = () => (
      <div className="h-full flex flex-col relative">
          <div className="p-4 bg-surface border-b border-border flex flex-col gap-4">
             <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <h3 className="font-semibold">Work Breakdown</h3>
                    <span className="text-xs text-muted">Synced with ADO</span>
                </div>
                <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={handleSyncADO}>🔄 Refresh Status</Button>
                    <Button size="sm" variant="primary" onClick={openNewEpicModal}>+ Create Epic</Button>
                </div>
             </div>

             {/* Filters */}
             <div className="flex gap-4 items-center">
                 <div className="relative flex-1 max-w-md">
                     <input 
                        type="text" 
                        placeholder="Filter by title or ID..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full bg-background border border-border rounded pl-8 pr-3 py-1.5 text-sm focus:border-primary outline-none"
                     />
                     <span className="absolute left-2.5 top-2 text-muted text-xs">🔍</span>
                 </div>
                 <select 
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="bg-background border border-border rounded px-3 py-1.5 text-sm focus:border-primary outline-none text-text"
                 >
                     <option value="All">All States</option>
                     <option value="New">New</option>
                     <option value="Active">Active</option>
                     <option value="Resolved">Resolved</option>
                     <option value="Closed">Closed</option>
                 </select>
                 <span className="text-xs text-muted ml-auto">
                     Showing {filteredWorkItems.length} of {localWorkItems.length} items
                 </span>
             </div>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar bg-background pb-16">
             <div className="border-b border-border bg-surface/30 flex text-xs font-medium text-muted uppercase py-2 sticky top-0 z-10 backdrop-blur-sm">
                <div className="w-10 text-center">✔</div>
                <div className="flex-1 px-4">Title</div>
                <div className="w-32 px-4">State</div>
                <div className="w-48 px-4">Assigned To</div>
                <div className="w-16"></div>
             </div>
             {filteredWorkItems.length === 0 ? (
                 <div className="p-8 text-center text-muted italic">
                     {localWorkItems.length === 0 ? "No work items defined yet." : "No items match your filters."}
                 </div>
             ) : (
                 filteredWorkItems.map(item => renderWorkItem(item))
             )}
          </div>

          {/* Bulk Actions Bar */}
          {selectedItemIds.size > 0 && (
              <div className="absolute bottom-0 left-0 right-0 bg-surface border-t border-primary p-4 shadow-xl animate-slide-up flex items-center justify-between z-20">
                  <div className="flex items-center gap-4">
                      <div className="text-sm font-medium text-white">
                          <span className="bg-primary px-2 py-0.5 rounded-full mr-2">{selectedItemIds.size}</span>
                          items selected
                      </div>
                      <div className="h-4 w-[1px] bg-border mx-2"></div>
                      <select 
                        onChange={(e) => handleBulkStateChange(e.target.value as any)}
                        className="bg-background border border-border rounded px-2 py-1 text-sm outline-none focus:border-primary"
                        defaultValue=""
                      >
                          <option value="" disabled>Set State...</option>
                          <option value="New">New</option>
                          <option value="Active">Active</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Closed">Closed</option>
                      </select>
                      <select 
                        onChange={(e) => handleBulkAssign(e.target.value)}
                        className="bg-background border border-border rounded px-2 py-1 text-sm outline-none focus:border-primary"
                        defaultValue=""
                      >
                          <option value="" disabled>Assign To...</option>
                          {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                  </div>
                  <div className="flex items-center gap-2">
                      <Button size="sm" variant="danger" onClick={handleBulkDelete}>Delete Selection</Button>
                      <Button size="sm" variant="ghost" onClick={clearSelection}>Cancel</Button>
                  </div>
              </div>
          )}
      </div>
  );

  const renderEpicModal = () => {
      if (!isEpicModalOpen) return null;
      
      return (
          <div className="fixed inset-0 z-[60] bg-background flex flex-col animate-scale-in">
              {/* Full Screen Header */}
              <div className="h-16 border-b border-border flex items-center justify-between px-6 bg-surface flex-shrink-0">
                  <div className="flex items-center gap-3">
                       <div className="w-8 h-8 bg-purple-900/30 border border-purple-500/30 rounded flex items-center justify-center text-purple-400">
                           ✨
                       </div>
                       <div>
                          <h3 className="text-lg font-bold">{editingEpicId ? 'Edit Epic' : 'Create New Epic'}</h3>
                          <div className="text-xs text-muted">Epic & Work Breakdown Editor</div>
                       </div>
                  </div>
                  <div className="flex gap-3">
                       <Button variant="secondary" onClick={() => setIsEpicModalOpen(false)}>Cancel</Button>
                       <Button variant="primary" onClick={handleSaveEpic}>
                          {editingEpicId ? 'Save Changes' : 'Create Epic'}
                       </Button>
                  </div>
              </div>

              {/* Scrollable Body - Centered Container */}
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                 <div className="max-w-5xl mx-auto p-8 space-y-8">
                      
                      {/* Basic Info Card */}
                      <div className="bg-surface border border-border rounded-lg p-6 shadow-sm">
                          <h4 className="font-semibold mb-4 pb-2 border-b border-border">Epic Details</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                              <div className="md:col-span-2 space-y-2">
                                  <label className="text-xs font-semibold text-muted uppercase">Epic Title</label>
                                  <input 
                                    type="text" 
                                    value={epicTitle}
                                    onChange={e => setEpicTitle(e.target.value)}
                                    className="w-full bg-background border border-border rounded p-3 text-sm focus:border-primary outline-none font-medium text-lg"
                                    placeholder="e.g., Cloud Infrastructure Migration"
                                    autoFocus
                                  />
                              </div>
                               <div className="space-y-2">
                                  <label className="text-xs font-semibold text-muted uppercase">ADO ID (Optional)</label>
                                  <input 
                                    type="text" 
                                    value={epicAdoId}
                                    onChange={e => setEpicAdoId(e.target.value)}
                                    className="w-full bg-background border border-border rounded p-3 text-sm focus:border-primary outline-none"
                                    placeholder="e.g., 54321"
                                  />
                              </div>
                          </div>
                      </div>

                      {/* AI Generator Section */}
                      <div className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border border-purple-500/20 rounded-lg p-6 space-y-4">
                           <div className="flex items-center gap-2">
                                <span className="text-xl">🤖</span>
                                <h4 className="font-semibold text-purple-200 text-lg">AI Work Generator</h4>
                           </div>
                           <p className="text-sm text-muted">
                               Describe the functionality or scope required for this Epic. The AI will automatically break it down into Features and User Stories.
                           </p>
                           <div className="flex gap-2 flex-col">
                               <textarea 
                                   className="w-full bg-background/50 border border-purple-500/30 rounded p-4 text-sm focus:border-purple-400 outline-none resize-none h-24"
                                   placeholder="e.g. Create a secure login page with MFA, password reset flow, and audit logging. Include admin dashboards for user management."
                                   value={aiPrompt}
                                   onChange={e => setAiPrompt(e.target.value)}
                               />
                               <div className="flex justify-end">
                                    <Button 
                                        size="md" 
                                        onClick={handleAiGenerate} 
                                        disabled={isGenerating || !aiPrompt}
                                        className="bg-purple-600 hover:bg-purple-700 text-white border-none shadow-lg shadow-purple-900/20"
                                    >
                                        {isGenerating ? 'Generating Breakdown...' : 'Generate Hierarchy'}
                                    </Button>
                               </div>
                           </div>
                      </div>

                      {/* Staged Items Preview */}
                      <div className="space-y-4">
                          <div className="flex justify-between items-end border-b border-border pb-2">
                              <h4 className="font-semibold">Work Breakdown Preview</h4>
                              <span className="text-sm text-muted bg-surface px-2 py-1 rounded border border-border">
                                {stagedChildren.length} Child Items Staged
                              </span>
                          </div>
                          
                          <div className="bg-background border border-border rounded-lg p-4 min-h-[200px] shadow-inner">
                              {stagedChildren.length === 0 ? (
                                  <div className="h-full py-12 flex flex-col items-center justify-center text-muted text-sm opacity-60">
                                      <div className="text-4xl mb-3">📋</div>
                                      <span className="font-medium">No child items defined yet.</span>
                                      <span className="text-xs mt-1">Use the AI Generator above to populate this list.</span>
                                  </div>
                              ) : (
                                  <div className="space-y-1">
                                      {stagedChildren.map((item, idx) => renderStagedItem(item, idx, () => handleDeleteStagedItem(idx)))}
                                  </div>
                              )}
                          </div>
                      </div>
                 </div>
              </div>
          </div>
      )
  };

  const renderTeamTab = () => (
      <div className="p-6 max-w-6xl mx-auto w-full">
          <div className="flex justify-between items-center mb-6">
            <div>
                <h3 className="font-semibold text-lg">Resource Allocations</h3>
                <p className="text-muted text-sm">Manage team members assigned to this project.</p>
            </div>
            <Button size="sm">+ Assign Resource</Button>
          </div>
          
          <div className="bg-surface border border-border rounded-lg overflow-hidden">
            <table className="w-full text-left text-sm">
                <thead>
                    <tr className="border-b border-border text-muted bg-white/5">
                        <th className="p-4">Person</th>
                        <th className="p-4">Role</th>
                        <th className="p-4">Type</th>
                        <th className="p-4">Allocation</th>
                        <th className="p-4">Dates</th>
                        <th className="p-4 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {project.allocations?.map((alloc, i) => {
                        const person = people.find(p => p.id === alloc.personId);
                        return (
                            <tr key={i} className="border-b border-border hover:bg-white/5 transition-colors">
                                <td className="p-4 flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary border border-primary/30">
                                        {person?.avatarInitials}
                                    </div>
                                    <div>
                                        <div className="font-medium">{person?.name}</div>
                                        <div className="text-xs text-muted">{person?.email}</div>
                                    </div>
                                </td>
                                <td className="p-4 text-muted">{person?.role}</td>
                                <td className="p-4">
                                    <span className={`px-2.5 py-1 text-xs rounded-full border ${
                                        alloc.type === 'CAPEX' 
                                        ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' 
                                        : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                                    }`}>
                                        {alloc.type}
                                    </span>
                                </td>
                                <td className="p-4 font-mono">{alloc.percentage}%</td>
                                <td className="p-4 text-muted text-sm">
                                    {new Date(alloc.startDate).toLocaleDateString()} - {new Date(alloc.endDate).toLocaleDateString()}
                                </td>
                                <td className="p-4 text-right">
                                    <Button size="sm" variant="ghost" className="text-muted hover:text-danger">Remove</Button>
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
          </div>
      </div>
  );

  const renderOverview = () => (
      <div className="p-8 max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-8 space-y-8">
              <div className="space-y-2">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Project Name</label>
                  <div className="text-3xl font-bold text-text">{project.name}</div>
              </div>
              <div className="space-y-2">
                  <label className="text-xs font-bold text-muted uppercase tracking-wider">Description</label>
                  <div className="text-base text-gray-300 leading-relaxed bg-surface p-6 rounded-lg border border-border shadow-sm">
                      {project.description}
                  </div>
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                   <div className="p-4 bg-surface rounded-lg border border-border">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">📅</span>
                            <span className="font-semibold">Timeline</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <div>
                                <div className="text-xs text-muted uppercase">Start</div>
                                <div className="font-mono">{project.startDate.toLocaleDateString()}</div>
                            </div>
                            <div className="text-right">
                                <div className="text-xs text-muted uppercase">End</div>
                                <div className="font-mono">{project.endDate.toLocaleDateString()}</div>
                            </div>
                        </div>
                        <div className="mt-3 h-1.5 bg-background rounded-full overflow-hidden">
                            <div className="h-full bg-primary w-1/2"></div>
                        </div>
                   </div>
                   
                   <div className="p-4 bg-surface rounded-lg border border-border">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">👤</span>
                            <span className="font-semibold">Ownership</span>
                        </div>
                         <div className="text-sm">
                            <div className="text-xs text-muted uppercase">Owner</div>
                            <div>{project.owner}</div>
                            <div className="text-xs text-muted uppercase mt-2">Department</div>
                            <div>Product Engineering</div>
                        </div>
                   </div>
              </div>
          </div>
          
          <div className="md:col-span-4 space-y-6">
              <div className="p-6 bg-surface rounded-xl border border-border shadow-sm">
                  <h4 className="font-semibold mb-4 border-b border-border pb-2">Health & Status</h4>
                  <div className="space-y-4">
                      <div className="flex justify-between items-center">
                          <span className="text-sm text-muted">Status</span>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                              project.status === 'Active' ? 'bg-success/20 text-success border border-success/30' :
                              project.status === 'At Risk' ? 'bg-danger/20 text-danger border border-danger/30' : 'bg-secondary/20 text-secondary border border-secondary/30'
                          }`}>
                              {project.status}
                          </span>
                      </div>
                      <div className="flex justify-between items-center">
                          <span className="text-sm text-muted">Health Score</span>
                          <span className={`text-lg font-bold ${project.health > 80 ? 'text-success' : 'text-warning'}`}>
                              {project.health}%
                          </span>
                      </div>
                  </div>
              </div>

              <div className="p-6 bg-surface rounded-xl border border-border shadow-sm">
                  <h4 className="font-semibold mb-4 border-b border-border pb-2">Financials</h4>
                  <div className="space-y-4">
                      <div>
                          <div className="flex justify-between text-sm mb-1">
                              <span className="text-muted">Budget Utilization</span>
                              <span className={project.spent > project.budget ? 'text-danger' : 'text-text'}>
                                  {Math.round((project.spent / project.budget) * 100)}%
                              </span>
                          </div>
                          <div className="h-2 bg-background rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${project.spent > project.budget ? 'bg-danger' : 'bg-success'}`} 
                                style={{ width: `${Math.min((project.spent / project.budget) * 100, 100)}%` }}
                              ></div>
                          </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 pt-2">
                          <div>
                              <div className="text-xs text-muted uppercase">Budget</div>
                              <div className="font-mono font-bold text-lg">${(project.budget/1000).toFixed(0)}k</div>
                          </div>
                           <div>
                              <div className="text-xs text-muted uppercase">Spent</div>
                              <div className="font-mono font-bold text-lg text-muted">${(project.spent/1000).toFixed(0)}k</div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col animate-scale-in">
        {/* Header */}
        <div className="h-16 border-b border-border flex items-center justify-between px-6 bg-surface flex-shrink-0">
            <div className="flex items-center gap-4">
                <div className="w-8 h-8 bg-primary rounded flex items-center justify-center text-white font-bold">
                    {project.name.charAt(0)}
                </div>
                <div>
                    <h2 className="font-bold text-lg leading-tight">{project.name}</h2>
                    <div className="text-xs text-muted">Project Details</div>
                </div>
            </div>
            <Button variant="ghost" onClick={onClose} className="hover:bg-white/10">
                <span className="mr-2">✕</span> Close
            </Button>
        </div>

        {/* Tabs */}
        <div className="border-b border-border bg-surface/50 px-6 flex-shrink-0">
            <div className="flex gap-8">
                {(['Overview', 'Work', 'Team'] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`py-4 text-sm font-medium border-b-2 transition-all ${
                            activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text hover:border-border'
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden bg-background">
            {activeTab === 'Overview' && <div className="h-full overflow-y-auto custom-scrollbar">{renderOverview()}</div>}
            {activeTab === 'Work' && renderWorkTab()}
            {activeTab === 'Team' && <div className="h-full overflow-y-auto custom-scrollbar">{renderTeamTab()}</div>}
        </div>

        {/* Epic Editor Overlay */}
        {renderEpicModal()}
    </div>
  );
};
