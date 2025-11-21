
import React, { useState } from 'react';
import { Project, Person } from '../../types';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';

interface GovernanceViewProps {
  projects: Project[];
  people: Person[];
  onUpdatePerson: (p: Person) => void;
  onAddPerson: (p: Person) => void;
  onDeletePerson: (id: string) => void;
}

export const GovernanceView: React.FC<GovernanceViewProps> = ({ 
  projects, 
  people, 
  onUpdatePerson, 
  onAddPerson, 
  onDeletePerson 
}) => {
  const [activeTab, setActiveTab] = useState<'Health' | 'Resources'>('Resources');
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null); // Null means adding new

  // Person Modal State
  const [personForm, setPersonForm] = useState<Partial<Person>>({});
  const [personModalTab, setPersonModalTab] = useState<'Profile' | 'Allocations'>('Profile');

  const handleOpenAddPerson = () => {
      setEditingPerson(null);
      setPersonForm({
          id: `person-${Date.now()}`,
          name: '',
          email: '',
          role: 'Project Manager',
          dailyRate: 800,
          availability: 100,
          department: 'IT',
          avatarInitials: '??'
      });
      setPersonModalTab('Profile');
      setIsPersonModalOpen(true);
  };

  const handleOpenEditPerson = (person: Person) => {
      setEditingPerson(person);
      setPersonForm({ ...person });
      setPersonModalTab('Profile');
      setIsPersonModalOpen(true);
  };

  const handleSavePerson = () => {
      if (!personForm.name || !personForm.id) return;
      
      // Generate Initials if missing
      if (!personForm.avatarInitials && personForm.name) {
          personForm.avatarInitials = personForm.name.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase();
      }

      if (editingPerson) {
          onUpdatePerson(personForm as Person);
      } else {
          onAddPerson(personForm as Person);
      }
      setIsPersonModalOpen(false);
  };

  const handleDelete = () => {
      if (editingPerson && confirm(`Are you sure you want to remove ${editingPerson.name}?`)) {
          onDeletePerson(editingPerson.id);
          setIsPersonModalOpen(false);
      }
  }

  // --- Renders ---

  const renderPersonModal = () => {
      if (!isPersonModalOpen) return null;

      // Calculate Allocations for this person
      const allocations = projects.flatMap(p => 
         (p.allocations || [])
            .filter(a => a.personId === personForm.id)
            .map(a => ({ ...a, projectName: p.name, projectId: p.id }))
      );

      const totalAllocated = allocations.reduce((sum, a) => sum + a.percentage, 0);
      const capexAlloc = allocations.filter(a => a.type === 'CAPEX').reduce((sum, a) => sum + a.percentage, 0);
      const opexAlloc = allocations.filter(a => a.type === 'OPEX').reduce((sum, a) => sum + a.percentage, 0);

      return (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-background border border-border rounded-lg shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh]">
                
                {/* Header */}
                <div className="p-6 border-b border-border flex justify-between items-start bg-surface rounded-t-lg">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center text-xl font-bold text-white border-2 border-surface shadow-lg">
                            {personForm.avatarInitials}
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">{editingPerson ? 'Edit Person' : 'Add New Person'}</h2>
                            <p className="text-sm text-muted">{personForm.role} • {personForm.department}</p>
                        </div>
                    </div>
                    <button onClick={() => setIsPersonModalOpen(false)} className="text-muted hover:text-text transition-colors">✕</button>
                </div>

                {/* Modal Tabs */}
                <div className="flex border-b border-border px-6 bg-surface/50">
                    <button 
                        onClick={() => setPersonModalTab('Profile')}
                        className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${personModalTab === 'Profile' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text'}`}
                    >
                        Profile & Details
                    </button>
                    <button 
                         onClick={() => setPersonModalTab('Allocations')}
                         className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${personModalTab === 'Allocations' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text'}`}
                    >
                        Allocations & Availability
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                    {personModalTab === 'Profile' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted uppercase">Full Name</label>
                                <input 
                                    type="text" 
                                    className="w-full bg-background border border-border rounded px-3 py-2 focus:border-primary outline-none"
                                    value={personForm.name}
                                    onChange={e => setPersonForm({...personForm, name: e.target.value})}
                                />
                            </div>
                             <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted uppercase">Role</label>
                                <select 
                                    className="w-full bg-background border border-border rounded px-3 py-2 focus:border-primary outline-none"
                                    value={personForm.role}
                                    onChange={e => setPersonForm({...personForm, role: e.target.value as any})}
                                >
                                    <option value="Project Manager">Project Manager</option>
                                    <option value="Developer">Developer</option>
                                    <option value="Architect">Architect</option>
                                    <option value="Business Analyst">Business Analyst</option>
                                    <option value="QA">QA</option>
                                    <option value="Governance Lead">Governance Lead</option>
                                    <option value="Project Lead">Project Lead</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted uppercase">Email Address</label>
                                <input 
                                    type="email" 
                                    className="w-full bg-background border border-border rounded px-3 py-2 focus:border-primary outline-none"
                                    value={personForm.email}
                                    onChange={e => setPersonForm({...personForm, email: e.target.value})}
                                />
                            </div>
                             <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted uppercase">Phone</label>
                                <input 
                                    type="text" 
                                    className="w-full bg-background border border-border rounded px-3 py-2 focus:border-primary outline-none"
                                    value={personForm.phone || ''}
                                    onChange={e => setPersonForm({...personForm, phone: e.target.value})}
                                />
                            </div>
                             <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted uppercase">Department</label>
                                <input 
                                    type="text" 
                                    className="w-full bg-background border border-border rounded px-3 py-2 focus:border-primary outline-none"
                                    value={personForm.department}
                                    onChange={e => setPersonForm({...personForm, department: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted uppercase">Daily Rate (Cost)</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-2 text-muted">$</span>
                                    <input 
                                        type="number" 
                                        className="w-full bg-background border border-border rounded pl-6 pr-3 py-2 focus:border-primary outline-none"
                                        value={personForm.dailyRate}
                                        onChange={e => setPersonForm({...personForm, dailyRate: Number(e.target.value)})}
                                    />
                                </div>
                            </div>
                             <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted uppercase">FTE Capacity (%)</label>
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="range" min="0" max="100" step="10"
                                        className="flex-1 accent-primary"
                                        value={personForm.availability}
                                        onChange={e => setPersonForm({...personForm, availability: Number(e.target.value)})}
                                    />
                                    <span className="text-sm font-mono w-12 text-right">{personForm.availability}%</span>
                                </div>
                                <p className="text-xs text-muted">Base capacity (e.g. 100% = Full Time, 80% = 4 days/wk)</p>
                            </div>
                        </div>
                    )}

                    {personModalTab === 'Allocations' && (
                        <div className="space-y-6">
                            {/* Utilization Summary */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="p-4 bg-surface rounded border border-border text-center">
                                    <div className="text-xs text-muted uppercase mb-1">Total Allocated</div>
                                    <div className={`text-2xl font-bold ${totalAllocated > (personForm.availability || 100) ? 'text-danger' : 'text-text'}`}>
                                        {totalAllocated}%
                                    </div>
                                    <div className="text-xs text-muted">of {personForm.availability}% Capacity</div>
                                </div>
                                <div className="p-4 bg-surface rounded border border-border text-center">
                                    <div className="text-xs text-muted uppercase mb-1">CAPEX Work</div>
                                    <div className="text-2xl font-bold text-purple-400">
                                        {capexAlloc}%
                                    </div>
                                    <div className="text-xs text-muted">Capitalizable</div>
                                </div>
                                <div className="p-4 bg-surface rounded border border-border text-center">
                                    <div className="text-xs text-muted uppercase mb-1">OPEX Work</div>
                                    <div className="text-2xl font-bold text-blue-400">
                                        {opexAlloc}%
                                    </div>
                                    <div className="text-xs text-muted">Operational</div>
                                </div>
                            </div>
                            
                            {/* Project List */}
                            <div>
                                <h4 className="font-medium mb-3 flex justify-between items-center">
                                    <span>Active Projects</span>
                                    <span className="text-xs text-muted italic">To edit allocations, go to Project Details</span>
                                </h4>
                                {allocations.length === 0 ? (
                                    <div className="text-center py-8 border border-dashed border-border rounded text-muted text-sm">
                                        Not currently assigned to any projects.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {allocations.map((alloc, i) => (
                                            <div key={i} className="flex items-center justify-between p-3 bg-surface border border-border rounded">
                                                <div>
                                                    <div className="font-medium text-sm">{alloc.projectName}</div>
                                                    <div className="text-xs text-muted">
                                                        {new Date(alloc.startDate).toLocaleDateString()} - {new Date(alloc.endDate).toLocaleDateString()}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4 text-sm">
                                                     <span className={`px-2 py-0.5 rounded-full text-xs border ${
                                                        alloc.type === 'CAPEX' 
                                                        ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' 
                                                        : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                                                    }`}>
                                                        {alloc.type}
                                                    </span>
                                                    <div className="font-bold w-12 text-right">{alloc.percentage}%</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Leave / Other */}
                            <div className="p-4 bg-yellow-900/10 border border-yellow-700/30 rounded text-sm text-yellow-200/80">
                                <strong>Availability Note:</strong> 
                                {" "}Remaining capacity for leave or other duties is 
                                <strong className="text-white ml-1">{Math.max(0, (personForm.availability || 100) - totalAllocated)}%</strong>.
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-border bg-surface rounded-b-lg flex justify-between">
                     {editingPerson ? (
                         <Button variant="danger" size="md" onClick={handleDelete}>Delete Person</Button>
                     ) : <div></div>}
                     <div className="flex gap-3">
                        <Button variant="secondary" onClick={() => setIsPersonModalOpen(false)}>Cancel</Button>
                        <Button variant="primary" onClick={handleSavePerson}>Save Person</Button>
                     </div>
                </div>
            </div>
        </div>
      );
  };

  const renderHealth = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Compliance Heatmap">
            <div className="h-64 flex flex-col items-center justify-center text-muted bg-black/20 rounded">
                 <div className="grid grid-cols-3 gap-1 w-full max-w-md p-4">
                    {projects.slice(0,9).map((p, i) => (
                        <div key={i} className={`h-12 rounded flex items-center justify-center text-xs font-bold text-white ${
                            p.health > 80 ? 'bg-success' : p.health > 50 ? 'bg-warning' : 'bg-danger'
                        }`}>
                            {p.name.substring(0, 3)}
                        </div>
                    ))}
                 </div>
                 <span className="mt-2 text-xs">Portfolio RAG Status</span>
            </div>
        </Card>
        <Card title="Pending Stage Gates">
            <ul className="space-y-3">
                {projects.slice(0, 3).map((p, i) => (
                    <li key={i} className="flex items-center justify-between p-3 bg-background rounded border border-border">
                        <div>
                            <div className="font-medium">{p.name}</div>
                            <div className="text-xs text-muted">Gate: Design Authority Approval</div>
                        </div>
                        <Button size="sm" variant="secondary">Review</Button>
                    </li>
                ))}
            </ul>
        </Card>
    </div>
  );

  const renderResources = () => (
    <div className="space-y-6">
         <div className="flex justify-between items-center">
            <div>
                <h2 className="text-lg font-semibold">Resource Directory</h2>
                <p className="text-xs text-muted">Manage personnel, roles, and availability.</p>
            </div>
            <Button size="sm" onClick={handleOpenAddPerson}>+ Add Person</Button>
         </div>
         
         <Card className="overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b border-border text-muted bg-surface/50">
                            <th className="p-3 font-medium">Name</th>
                            <th className="p-3 font-medium">Role</th>
                            <th className="p-3 font-medium">Department</th>
                            <th className="p-3 font-medium">Daily Rate</th>
                            <th className="p-3 font-medium">Availability (Load)</th>
                            <th className="p-3 font-medium">Active Projects</th>
                            <th className="p-3"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {people.map(person => {
                            // Find projects this person is allocated to
                            const personProjects = projects.filter(proj => 
                                proj.allocations?.some(alloc => alloc.personId === person.id)
                            );
                            
                            const currentLoad = personProjects.reduce((acc, proj) => {
                                const alloc = proj.allocations?.find(a => a.personId === person.id);
                                return acc + (alloc?.percentage || 0);
                            }, 0);

                            return (
                                <tr key={person.id} className="border-b border-border hover:bg-white/5 transition-colors group">
                                    <td className="p-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/50 flex items-center justify-center text-xs font-bold text-primary">
                                                {person.avatarInitials}
                                            </div>
                                            <div>
                                                <div className="font-medium">{person.name}</div>
                                                <div className="text-xs text-muted">{person.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-3">
                                        <span className={`inline-block px-2 py-0.5 rounded text-xs border ${
                                            person.role.includes('Lead') 
                                            ? 'bg-purple-900/30 text-purple-300 border-purple-800' 
                                            : 'bg-blue-900/30 text-blue-300 border-blue-800'
                                        }`}>
                                            {person.role}
                                        </span>
                                    </td>
                                    <td className="p-3 text-muted">{person.department}</td>
                                    <td className="p-3 font-mono text-muted">${person.dailyRate}/day</td>
                                    <td className="p-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-20 h-2 bg-background rounded-full overflow-hidden">
                                                <div 
                                                    className={`h-full ${currentLoad > person.availability ? 'bg-danger' : 'bg-success'}`} 
                                                    style={{ width: `${Math.min(currentLoad, 100)}%` }}
                                                />
                                            </div>
                                            <span className={`text-xs ${currentLoad > person.availability ? 'text-danger font-bold' : ''}`}>
                                                {currentLoad}%
                                            </span>
                                        </div>
                                    </td>
                                    <td className="p-3">
                                        <div className="flex -space-x-2 overflow-hidden">
                                            {personProjects.length > 0 ? personProjects.map(p => (
                                                <div key={p.id} className="w-6 h-6 rounded-full bg-surface border border-border flex items-center justify-center text-[9px] cursor-help" title={p.name}>
                                                    {p.name.substring(0,1)}
                                                </div>
                                            )) : <span className="text-muted text-xs italic">Free</span>}
                                        </div>
                                    </td>
                                    <td className="p-3 text-right">
                                        <Button size="sm" variant="ghost" onClick={() => handleOpenEditPerson(person)}>Edit</Button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
         </Card>
    </div>
  );

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="flex space-x-1 mb-6 bg-surface p-1 rounded-lg w-fit border border-border">
         <button 
            onClick={() => setActiveTab('Resources')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'Resources' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-text'}`}
         >
            Resource Management
         </button>
         <button 
            onClick={() => setActiveTab('Health')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'Health' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-text'}`}
         >
            Governance & Compliance
         </button>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar">
        {activeTab === 'Health' ? renderHealth() : renderResources()}
      </div>

      {renderPersonModal()}
    </div>
  );
};
